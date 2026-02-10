import { test, expect } from '@playwright/test';

test('has title and renders app', async ({ page }) => {
  const logs: string[] = [];
  const errors: string[] = [];

  // Capture console logs and errors
  page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', err => errors.push(`[Error] ${err.message}`));

  try {
    await page.goto('http://localhost:5173');

    // Expect a title "to contain" a substring.
    await expect(page).toHaveTitle(/OSATI/);

    // Check if root element is not empty (blank screen check)
    const root = page.locator('#root');
    
    // Custom assertion with detailed error message
    const isEmpty = await root.evaluate(el => el.innerHTML.trim() === '');
    if (isEmpty) {
      const html = await page.content();
      console.log('--- PAGE HTML (Blank Screen Debug) ---');
      console.log(html);
      console.log('--- BROWSER CONSOLE ---');
      logs.forEach(log => console.log(log));
      console.log('--- BROWSER ERRORS ---');
      errors.forEach(err => console.log(err));
      
      // Take screenshot
      await page.screenshot({ path: 'blank-screen-debug.png', fullPage: true });
      
      throw new Error('Root element is empty! Check console logs above.');
    }

    await expect(root).not.toBeEmpty();

    // Check for critical UI elements
    // Sidebar icons should be visible
    await expect(page.locator('.lucide-image')).toBeVisible();
    await expect(page.locator('.lucide-folder-heart')).toBeVisible();
    
  } catch (e) {
    console.error('Test failed with error:', e);
    // Ensure logs are printed even on other failures
    if (logs.length > 0) {
        console.log('--- BROWSER CONSOLE (On Fail) ---');
        logs.forEach(log => console.log(log));
    }
    if (errors.length > 0) {
        console.log('--- BROWSER ERRORS (On Fail) ---');
        errors.forEach(err => console.log(err));
    }
    await page.screenshot({ path: 'test-failure.png' });
    throw e;
  }
});
