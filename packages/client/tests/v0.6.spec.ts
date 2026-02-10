import { test, expect } from '@playwright/test';

test.describe('v0.6 Features', () => {
  
  test('Dashboard loads with stats', async ({ page }) => {
    // Mock API
    await page.route('**/stats/summary', async route => {
      const json = {
        totalImages: 1234,
        todayCount: 56,
        bySource: { 'Sentinel-2': 1000, 'Landsat': 234 },
        recentActivity: [{ timestamp: '2024-02-01', count: 10 }]
      };
      await route.fulfill({ json });
    });

    await page.route('**/stats/distribution', async route => {
      const json = { type: 'FeatureCollection', features: [] };
      await route.fulfill({ json });
    });

    await page.goto('/dashboard');
    
    // Check Title (might be 'dashboard' if translation missing, or 'Collection Dashboard')
    await expect(page.locator('h1')).toBeVisible();
    // Allow case insensitive match or key match
    await expect(page.locator('h1')).toHaveText(/dashboard|Collection Dashboard/i);
    
    // Check Cards
    await expect(page.getByText(/1,234|1.234/)).toBeVisible(); // Total Images
    await expect(page.getByText('56')).toBeVisible();   // Today
    
    // Check Charts (Recharts renders usually SVG or div wrapper)
    await expect(page.getByText(/Source Distribution|소스 분포/i)).toBeVisible();
    await expect(page.locator('.recharts-wrapper')).toHaveCount(2); // Pie + Bar
  });

  test('Public Collection View works without auth', async ({ page }) => {
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('request', request => console.log('>>', request.method(), request.url()));

    // Mock API for Public Collection
    await page.route(/\/collections\/999$/, async route => {
      console.log('Mock hit: collection details');
      await route.fulfill({ json: { id: 999, name: 'My Public Map', is_public: true, user_id: 'user1' } });
    });

    await page.route(/\/collections\/999\/items/, async route => {
      console.log('Mock hit: collection items');
      await route.fulfill({ json: [
        { id: 1, url: 'http://test/1.tif', title: 'Test Image 1', thumbnail_url: 'http://test/thumb1.jpg', created_at: '2024-01-01' }
      ] });
    });

    // Navigate without login
    await page.goto('/collections/999');

    // Check Header
    await expect(page.locator('text=My Public Map')).toBeVisible();
    
    // Check for potential error message
    await expect(page.locator('text=Collection not found')).not.toBeVisible();

    // Check Items
    await expect(page.getByText('Test Image 1')).toBeVisible();
    
    // Ensure "Back to OSATI" link works
    await expect(page.getByText(/Back to OSATI|OSATI로 돌아가기/i)).toBeVisible();
  });

});
