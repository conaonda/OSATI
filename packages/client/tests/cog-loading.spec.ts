import { test, expect } from '@playwright/test';

/**
 * COG Loading and Timeout Verification
 * 
 * This test verifies that:
 * 1. Normal COG loading displays a spinner, then clears it and renders the layer.
 * 2. A hanging or invalid COG request times out after 30 seconds, shows an error, and clears the spinner.
 */
test.describe('COG Loading and Timeout Verification', () => {
  const TEST_USER = {
    email: `test_${Date.now()}@example.com`,
    password: 'Password123!',
    name: 'Test User',
  };

  test.beforeEach(async ({ page }) => {
    // Increase timeout for initial setup
    test.setTimeout(60000);

    // 1. Go to login page
    console.log('Navigating to login page...');
    await page.goto('/login', { waitUntil: 'load' });
    
    // If we see the Register button, click it to show registration form
    const registerButton = page.locator('button:has-text("Register")');
    if (await registerButton.isVisible()) {
        console.log('Clicking Register button...');
        await registerButton.click();
    }
    
    // Ensure we are on the sign up form
    await expect(page.locator('button[type="submit"]')).toHaveText(/Sign Up/i);

    // Fill registration details
    console.log('Filling registration details for', TEST_USER.email);
    await page.fill('input[placeholder*="Name"]', TEST_USER.name);
    await page.fill('input[type="email"]', TEST_USER.email);
    await page.fill('input[type="password"]', TEST_USER.password);
    await page.click('button[type="submit"]');

    // 3. Wait for the map viewport to be visible
    console.log('Waiting for map viewport...');
    await expect(page.locator('.ol-viewport')).toBeVisible({ timeout: 30000 });
    console.log('Map viewport visible.');
  });

  test('Scenario 1: Normal COG loading', async ({ page }) => {
    // Capture console logs to verify worker activity
    const logs: string[] = [];
    page.on('console', msg => {
      logs.push(msg.text());
    });

    // Select the first available image from the sidebar library
    // Items are rendered with 'group' class in SidebarItem.tsx
    const firstImage = page.locator('.group').first();
    await expect(firstImage).toBeVisible({ timeout: 10000 });
    console.log('Clicking first image...');
    await firstImage.click();

    // Verify loading spinner appears
    const loader = page.locator('text=Loading satellite image').locator('..').locator('.animate-spin');
    console.log('Waiting for loader to appear and then disappear...');
    
    // We expect the loader to eventually disappear
    await expect(loader).not.toBeVisible({ timeout: 40000 });

    // Verify success via logs
    // Worker sends 'Worker stats received' on success
    await expect.poll(() => logs.some(l => l.includes('Worker stats received')), {
        message: 'Should receive worker stats for successful load',
        timeout: 15000
    }).toBeTruthy();
    
    // Verify map canvas is visible
    await expect(page.locator('.ol-viewport canvas').first()).toBeVisible();
  });

  test('Scenario 2: Timeout error for hanging COG request', async ({ page }) => {
    // Intercept ANY .tif request and make it hang to trigger the 30s timeout
    await page.route('**/*.tif', async (route) => {
        console.log(`Intercepted hanging request for ${route.request().url()}, letting it hang...`);
        // Never resolve
        await new Promise(() => {});
    });

    // Select the first available image from the sidebar library
    const firstImage = page.locator('.group').first();
    await expect(firstImage).toBeVisible({ timeout: 10000 });
    await firstImage.click();

    // Verify loading spinner appears
    const loader = page.locator('text=Loading satellite image').locator('..').locator('.animate-spin');
    await expect(loader).toBeVisible();

    // Increase test timeout to accommodate the 30s app timeout
    test.setTimeout(70000);

    // Verify error message appears after ~30s
    // The error message from MapComponent is "Stats request timeout (30s)"
    const errorMsg = page.locator('text=Stats request timeout (30s)');
    await expect(errorMsg).toBeVisible({ timeout: 45000 });

    // Verify loader disappeared after failure
    await expect(loader).not.toBeVisible();
    
    // Check logs for fallback
    const logs: string[] = [];
    page.on('console', msg => logs.push(msg.text()));
    await expect.poll(() => logs.some(l => l.includes('Worker stats failed, falling back to defaults')), {
        timeout: 5000
    }).toBeTruthy();
  });
});
