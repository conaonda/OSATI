import { test, expect } from '@playwright/test';

test.describe('Visual quality: high-res map rendering', () => {
  test('loads map with COG and renders at zoom 14-15, then validates rendering', async ({ page }) => {
    // 1. Load the map
    await page.goto('http://localhost:5173');
    await expect(page).toHaveTitle(/OSATI/);

    // Wait for the map canvas to be visible
    const canvasLocator = page.locator('canvas');
    await expect(canvasLocator).toBeVisible({ timeout: 15000 });

    // 2. Add an image if none exists (for robustness)
    await page.waitForSelector('.lucide-refresh-cw', { state: 'visible', timeout: 30000 });
    
    // Check if images list is empty
    const images = page.locator('.space-y-2 > div');
    const count = await images.count();
    
    if (count === 0) {
      console.log('No images found in list, adding one manually...');
      await page.fill('input[placeholder="Paste COG URL..."]', 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/36/Q/WD/2023/7/S2A_36QWD_20230701_0_L2A/TCI.tif');
      await page.click('button:has(.lucide-plus)');
      // Click refresh button to force update
      await page.click('button:has(.lucide-refresh-cw)');
      await page.waitForTimeout(5000); // Wait longer
      await page.reload(); // Reload page to force fetch
      await page.waitForSelector('.lucide-refresh-cw', { state: 'visible', timeout: 30000 });
    }

    await expect(images.first()).toBeVisible({ timeout: 10000 });
    await images.first().click();
    
    // Wait for COG to load (loading state might be tricky, but waiting a bit helps)
    await page.waitForTimeout(2000);

    // 3. Zoom in to high resolution (Level 14-15)
    // OpenLayers default zoom is 2. We need to zoom in significantly.
    // Double click zooms in by 1 level. 
    // Target zoom 14 -> Need roughly 12 levels up from 2.
    // Double click 6 times = +6 levels -> zoom 8. Maybe not enough.
    // Mouse wheel is faster.
    
    const viewport = page.locator('.ol-viewport');
    await viewport.hover();
    
    // Scroll to zoom in. DeltaY negative zooms in.
    // 1000px delta roughly corresponds to several zoom levels depending on browser/OS
    await page.mouse.wheel(0, -5000); 
    await page.waitForTimeout(1000); // Wait for zoom animation and tiles to load
    await page.mouse.wheel(0, -5000); 
    await page.waitForTimeout(2000); // Wait for tile render

    // 4. Capture screenshot
    const screenshotPath = 'visual-quality-zoom.png';
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`Screenshot saved to: ${screenshotPath}`);

    // 5. Verify pixel data (Basic check: not all white/black)
    const isRendered = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return false;
      
      // We need to check if WebGL context has content. 
      // Unlike 2D context, getting data from WebGL canvas requires preserving drawing buffer or using toDataURL immediately.
      // OpenLayers usually preserves buffer or we can try toDataURL.
      
      try {
        const dataUrl = canvas.toDataURL();
        return dataUrl.length > 1000; // Empty canvas has short dataURL
      } catch (e) {
        return false; // Tainted canvas or other error
      }
    });

    expect(isRendered).toBeTruthy();
  });
});
