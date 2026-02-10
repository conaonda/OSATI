import { test, expect } from '@playwright/test';

test.describe('v0.7 Features', () => {

  test('Download/Export Flow', async ({ page }) => {
    // Mock API for Public Collection - ensuring we don't block the page navigation
    await page.route('**/collections/999', async (route, request) => {
        if (request.resourceType() === 'document') {
            return route.continue();
        }
        await route.fulfill({ json: { id: 999, name: 'My Public Map', is_public: true, user_id: 'user1' } });
    });

    await page.route('**/collections/999/items*', async route => {
      await route.fulfill({ json: [
        { 
            id: 1, 
            url: 'http://test/1.tif', 
            title: 'Test Image 1', 
            thumbnail_url: 'http://test/thumb1.jpg', 
            created_at: '2024-01-01',
            metadata: JSON.stringify({
                geometry: { type: 'Point', coordinates: [0, 0] },
                bbox: [0, 0, 10, 10],
                datetime: '2024-01-01T12:00:00Z',
                resolution: '10m',
                sourceId: 'S2',
                sourceName: 'Sentinel-2',
                dataType: 'optical',
                cloudCover: 0,
                provider_url: 'http://provider'
            })
        }
      ] });
    });

    // Navigate to collection
    await page.goto('/collections/999');

    // Hover over the first item to reveal the view button
    const firstItem = page.locator('.group').first();
    await firstItem.hover();

    // Click the view button (eye icon)
    await page.getByText(/View Details|view_details|상세 보기/i).first().click();

    // Verify Image Detail Modal opens
    await expect(page.getByRole('heading', { name: 'Test Image 1' })).toBeVisible();
    
    // Click Download button
    await page.getByRole('button', { name: /Download|download/i }).click();

    // Verify Export Modal opens
    await expect(page.getByText(/Export Format|export_format/i)).toBeVisible();

    // Verify Options
    await expect(page.getByText(/GeoTIFF Image|geotiff_image/i)).toBeVisible();
    await expect(page.getByText('GeoJSON')).toBeVisible();
    await expect(page.getByText('CSV')).toBeVisible();
  });

  test('Basemap Selector Flow', async ({ page }) => {
    // Mock images API to prevent hanging
    await page.route('**/images*', async route => {
        await route.fulfill({ json: [] });
    });

    await page.goto('/');

    // Locate Basemap Selector
    const basemapButton = page.getByTitle(/Select Basemap|selectBasemap/i);
    await expect(basemapButton).toBeVisible({ timeout: 10000 });

    // Open Selector
    await basemapButton.click();

    // Click "CartoDB Dark"
    const darkOption = page.getByRole('button', { name: 'CartoDB Dark' });
    await expect(darkOption).toBeVisible();
    await darkOption.click();

    // Verify it is selected
    await basemapButton.click();
    
    const selectedOption = page.getByRole('button', { name: 'CartoDB Dark' });
    // Check for active styling (text-blue-400)
    await expect(selectedOption).toHaveClass(/text-blue-400/);
  });

  test('Collection Export Flow', async ({ page }) => {
    // Mock API
    await page.route(/\/collections\/999$/, async (route, request) => {
        if (request.resourceType() === 'document') {
            return route.continue();
        }
        await route.fulfill({ json: { id: 999, name: 'My Public Map', is_public: true, user_id: 'user1' } });
    });

    await page.route(/\/collections\/999\/items/, async route => {
      await route.fulfill({ json: [] });
    });

    // Navigate
    await page.goto('/collections/999');

    // Find Export Button (Download icon in header)
    const exportButton = page.getByTitle(/Export Collection|export_collection/i);
    await expect(exportButton).toBeVisible();
    await exportButton.click();

    // Verify Export Modal
    await expect(page.getByText(/Export Format|export_format/i)).toBeVisible();

    // Verify GeoTIFF is NOT present
    await expect(page.getByText(/GeoTIFF Image|geotiff_image/i)).not.toBeVisible();

    // Verify other options are present
    await expect(page.getByText('GeoJSON')).toBeVisible();
    await expect(page.getByText('CSV')).toBeVisible();
  });

  test('Collection Search & Advanced Filters', async ({ page }) => {
    // Mock API for Collection
    await page.route('**/collections/999', async (route, request) => {
        if (request.resourceType() === 'document') return route.continue();
        await route.fulfill({ json: { id: 999, name: 'Searchable Collection', is_public: true, user_id: 'user1' } });
    });

    // Mock API for Sources (used in SearchFilters)
    await page.route('**/images/sources', async route => {
        await route.fulfill({ json: [
            { id: 'S2', name: 'Sentinel-2', dataType: 'optical', platform: 'Sentinel-2A' },
            { id: 'L8', name: 'Landsat 8', dataType: 'optical', platform: 'Landsat 8' }
        ] });
    });

    let lastRequestUrl = '';
    await page.route('**/collections/999/items*', async (route, request) => {
      lastRequestUrl = request.url();
      await route.fulfill({ json: [
        { 
            id: 1, 
            url: 'http://test/1.tif', 
            title: 'Filtered Image', 
            thumbnail_url: 'http://test/thumb1.jpg', 
            created_at: '2024-01-01',
            metadata: JSON.stringify({ sourceId: 'S2', cloudCover: 5 })
        }
      ] });
    });

    await page.goto('/collections/999');

    // Wait for the search input to be visible
    const searchInput = page.getByPlaceholder(/Search\.\.\.|search_placeholder/i);
    await expect(searchInput).toBeVisible({ timeout: 10000 });
    
    // 1. Test Text Search
    await searchInput.fill('TestQuery');
    
    // Click Search button instead of pressing Enter, to be sure
    await page.getByTitle(/Search|search/i).click();

    // Verify API call includes 'q' parameter
    await expect.poll(() => lastRequestUrl).toContain('q=TestQuery');

    // 2. Test Advanced Filters
    const advancedButton = page.getByRole('button', { name: /Filters|filters/i });
    await advancedButton.click();

    // Fill Date Range
    await page.locator('input[type="date"]').first().fill('2024-01-01');
    await page.locator('input[type="date"]').last().fill('2024-01-31');

    // Fill Cloud Cover (range input)
    await page.locator('input[type="range"]').fill('20');

    // Select Source (Sentinel-2)
    await page.getByText('Sentinel-2').click();

    // Click Apply
    await page.getByRole('button', { name: /Apply Filters|apply_filters/i }).click();

    // Verify API call includes all parameters
    await expect.poll(() => lastRequestUrl).toContain('start_date=2024-01-01');
    await expect.poll(() => lastRequestUrl).toContain('end_date=2024-01-31');
    await expect.poll(() => lastRequestUrl).toContain('max_cloud_cover=20');
    await expect.poll(() => lastRequestUrl).toContain('source=S2');
  });

  test('i18n Localization Verification', async ({ page }) => {
    // Mock for Collection page
    await page.route('**/collections/999', async (route, request) => {
        if (request.resourceType() === 'document') return route.continue();
        await route.fulfill({ json: { id: 999, name: 'i18n Collection', is_public: true } });
    });
    await page.route('**/collections/999/items*', async route => {
        await route.fulfill({ json: [] });
    });
    await page.route('**/images/sources', async route => {
        await route.fulfill({ json: [] });
    });

    // Test English (Default)
    await page.goto('/collections/999');
    
    // Check 'Export Collection' title
    await expect(page.getByTitle(/Export Collection|export_collection/i)).toBeVisible();
    
    // Check search placeholder
    await expect(page.getByPlaceholder(/Search\.\.\.|search_placeholder/i)).toBeVisible();

    // Check hint on map when no image is selected
    await expect(page.getByText(/Select an image to view|select_image_to_view/i)).toBeVisible();

    // Switch to Korean
    await page.evaluate(() => {
        window.localStorage.setItem('i18nextLng', 'ko');
    });
    await page.reload();

    // Check Korean labels
    await expect(page.getByTitle('컬렉션 내보내기')).toBeVisible();
    await expect(page.getByPlaceholder('검색...')).toBeVisible();
    await expect(page.getByText('이미지를 선택하여 보기')).toBeVisible();
    
    // Check filters toggle button
    await expect(page.getByRole('button', { name: '필터' })).toBeVisible();
  });

  test('Home Page i18n Verification', async ({ page }) => {
    // Mock images API
    await page.route('**/images*', async route => {
        await route.fulfill({ json: [] });
    });

    // Test English
    await page.goto('/');
    await expect(page.getByText('Select an image from Sidebar or Zoom in to map')).toBeVisible();

    // Switch to Korean
    await page.evaluate(() => {
        window.localStorage.setItem('i18nextLng', 'ko');
    });
    await page.reload();

    await expect(page.getByText('사이드바에서 이미지를 선택하거나 지도를 확대하세요')).toBeVisible();
  });

});
