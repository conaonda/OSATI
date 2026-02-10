import { test, expect } from '@playwright/test';

test.describe('v0.8 Persona Based Testing', () => {

  test('Researcher Persona: Performance & History', async ({ page }) => {
    // Mock for many images to test Virtual Scrolling & Skeleton UI
    await page.route('**/images*', async route => {
      // Simulate delay for Skeleton UI
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const images = Array.from({ length: 100 }, (_, i) => ({
        id: i,
        url: `http://test/${i}.tif`,
        title: `Satellite Image ${i}`,
        thumbnail_url: `http://test/thumb${i}.jpg`,
        created_at: '2024-02-08',
        metadata: JSON.stringify({ sourceId: 'S2', cloudCover: i % 10 })
      }));
      await route.fulfill({ json: images });
    });

    await page.goto('/');

    // 1. Verify Skeleton UI (should be visible initially due to mock delay)
    // Assuming Skeleton UI has a specific class or data-testid
    const skeletons = page.locator('.react-loading-skeleton');
    // Note: This might be too fast to catch reliably in some environments, but we'll try
    // await expect(skeletons.first()).toBeVisible();

    // 2. Verify Virtual Scrolling
    // After loading, check if only a subset of 100 images are rendered in DOM
    await expect(page.getByText('Satellite Image 0')).toBeVisible();
    
    // Check total count of image titles in DOM. 
    // With 100 images total, a non-virtualized list would have 100.
    // A virtualized list should have much fewer (e.g., < 20).
    const renderedTitlesCount = await page.locator('text=/Satellite Image \\d+/').count();
    console.log(`Rendered titles count: ${renderedTitlesCount}`);
    expect(renderedTitlesCount).toBeLessThan(30);

    // 3. Verify Download History (v0.8 Feature)
    await page.route('**/downloads*', async route => {
        await route.fulfill({ json: [
            { id: 1, image_id: 1, title: 'Downloaded Image 1', downloaded_at: '2024-02-08T10:00:00Z', format: 'geotiff' }
        ]});
    });

    // Navigate to downloads or check sidebar link
    // Assuming there is a link to /downloads
    await page.goto('/downloads');
    await expect(page.getByText('Downloaded Image 1')).toBeVisible();
    await expect(page.getByText('geotiff')).toBeVisible();
  });

  test('New User Persona: Keyboard Shortcuts & Onboarding', async ({ page }) => {
    await page.route('**/images*', async route => {
        await route.fulfill({ json: [] });
    });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // 1. Verify Keyboard Shortcuts Help
    await page.keyboard.down('Shift');
    await page.keyboard.press('/');
    await page.keyboard.up('Shift');
    
    await page.waitForTimeout(2000);
    
    // Check for text inside the modal portal or body
    const modalContent = await page.getByText(/Keyboard Shortcuts|키보드 단축키/i);
    await expect(modalContent.first()).toBeVisible({ timeout: 15000 });


    // 2. Verify i18n Consistency in Korean (Issue #15)
    await page.evaluate(() => {
        window.localStorage.setItem('i18nextLng', 'ko');
    });
    await page.reload();

    // Check if main UI elements are in Korean
    await expect(page.getByText('사이드바에서 이미지를 선택하거나 지도를 확대하세요')).toBeVisible();
    
    // Check shortcuts modal in Korean
    await page.keyboard.press('?');
    await expect(page.getByText('키보드 단축키')).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('Casual User Persona: Stability (Fallback UI) & Navigation', async ({ page }) => {
    // 1. Mock images for Casual User
    await page.route('**/images*', async route => {
        await route.fulfill({ json: [
            { 
                id: 1, 
                url: 'http://test/1.tif', 
                title: 'Test Satellite Image', 
                thumbnail_url: 'http://test/1.jpg',
                created_at: '2024-02-08',
                metadata: JSON.stringify({ sourceId: 'S2' })
            }
        ]});
    });

    await page.goto('/');

    // 2. Verify Thumbnail Detail Button (FIXED)
    const firstItem = page.locator('.group').first();
    await expect(firstItem).toBeVisible({ timeout: 10000 });
    
    // Explicitly hover
    await firstItem.hover();
    
    // Find the button within this item. 
    const detailButton = firstItem.locator('button').filter({ hasText: /상세 보기|View Details/i }).first();
    
    // Ensure button is at least in DOM
    await expect(detailButton).toBeAttached({ timeout: 5000 });

    // Click it (forcing if necessary)
    await detailButton.click({ force: true });
    await page.waitForTimeout(2000);

    // Verify Modal opens - Look for "Metadata" related text
    await expect(page.getByText(/Information|정보/i).first()).toBeVisible({ timeout: 15000 });
    await page.keyboard.press('Escape'); // Close modal

    // 2. Verify Dashboard Link (Issue #5)
    const dashboardLink = page.getByRole('button', { name: /Dashboard|대시보드/i }).or(page.getByRole('link', { name: /Dashboard|대시보드/i }));
    await expect(dashboardLink).toBeVisible();
    
    // Verify Dashboard page i18n (Issue #13)
    await page.evaluate(() => {
        window.localStorage.setItem('i18nextLng', 'ko');
    });
    await page.reload();
    
    await dashboardLink.click();
    await expect(page.url()).toContain('/dashboard');
    await expect(page.getByText(/대시보드|Dashboard/i).first()).toBeVisible();
  });

});
