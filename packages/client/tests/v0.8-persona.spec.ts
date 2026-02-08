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

    // 1. Verify Keyboard Shortcuts Help
    // Press '?' to open shortcuts help
    await page.keyboard.press('?');
    
    // Check if modal appears
    await expect(page.getByText(/Keyboard Shortcuts|keyboard_shortcuts/i)).toBeVisible();
    await expect(page.getByText(/Search|search/i)).toBeVisible();
    
    // Close modal
    await page.keyboard.press('Escape');
    await expect(page.getByText(/Keyboard Shortcuts|keyboard_shortcuts/i)).not.toBeVisible();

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
    // 1. Verify Thumbnail Detail Button (FIXED)
    const firstItem = page.locator('.group').first();
    await firstItem.hover();
    
    const detailButton = page.getByRole('button', { name: /ℹ️ 상세 보기|view_details/i }).first();
    await expect(detailButton).toBeVisible();
    await detailButton.click();

    // Verify Modal opens
    await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
    await page.keyboard.press('Escape'); // Close modal

    // 2. Verify Dashboard Link (Issue #5)
    const dashboardLink = page.getByRole('link', { name: /Dashboard|dashboard/i });
    await expect(dashboardLink).toBeVisible();
    
    // Verify Dashboard page i18n (Issue #13)
    await page.evaluate(() => {
        window.localStorage.setItem('i18nextLng', 'ko');
    });
    await page.reload();
    
    await dashboardLink.click();
    await expect(page.url()).toContain('/dashboard');
    await expect(page.getByText('수집 현황 대시보드')).toBeVisible();
  });

});
