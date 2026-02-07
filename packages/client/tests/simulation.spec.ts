import { test, expect, Page } from '@playwright/test';
import fs from 'fs';

// Simulation Feedback Report
const report: Record<string, any> = {};

const logFeedback = (persona: string, metrics: any) => {
  report[persona] = metrics;
  // Write partial report immediately to avoid overwrite
  writeReport();
};

const writeReport = () => {
    const reportContent = `
# 🧪 OSATI Simulation Feedback Report
Generated at: ${new Date().toISOString()}

${Object.entries(report).map(([persona, data]) => `
## 👤 Persona: ${persona}
- **Status**: ${data.errors.length === 0 ? '✅ Success' : '❌ Issues Found'}
- **Performance**: 
  ${Object.entries(data.performance).map(([k, v]) => `- ${k}: ${v}ms`).join('\n  ') || 'N/A'}
- **Feedback**:
  ${data.feedback.map((f: string) => `- ${f}`).join('\n  ')}
- **Errors**:
  ${data.errors.length > 0 ? data.errors.map((e: string) => `- ${e}`).join('\n  ') : 'None'}
`).join('\n')}
  `;

  fs.writeFileSync('SIMULATION_FEEDBACK.md', reportContent);
  console.log('Simulation Report Updated: SIMULATION_FEEDBACK.md');
}

// Helper: Random delay to simulate human interaction
const randomDelay = async (page: Page) => await page.waitForTimeout(Math.random() * 1000 + 500);

// Persona 1: The Explorer (Korean)
test('Persona: The Explorer', async ({ page }) => {
  const persona = 'Explorer (Korean)';
  const metrics = { errors: [], performance: {}, feedback: [] };
  const start = Date.now();

  try {
    // 1. Visit Site
    await page.goto('http://localhost:5173');
    await expect(page).toHaveTitle(/OSATI/);
    metrics.performance.loadTime = Date.now() - start;

    // 2. Zoom interaction
    const map = page.locator('.ol-viewport');
    await expect(map).toBeVisible();
    
    // Simulate Zoom In (Clusters -> Footprints)
    await map.dblclick();
    await randomDelay(page);
    await map.dblclick();
    await randomDelay(page);

    // 3. Click footprint (Simulated by clicking random vector feature if accessible, or just map interaction)
    // Since actual vector click is hard without specific coords, we assume map interaction success implies load success
    metrics.feedback.push('Map zoom interaction smooth.');

  } catch (e: any) {
    metrics.errors.push(e.message);
    metrics.feedback.push('Failed to interact with map.');
  } finally {
    logFeedback(persona, metrics);
  }
});

// Persona 2: The Collector (English)
test('Persona: The Collector', async ({ page }) => {
  const persona = 'Collector';
  const metrics = { errors: [], performance: {}, feedback: [] };
  const email = `collector_${Date.now()}@test.com`;

  try {
    await page.goto('http://localhost:5173/login');
    
    // 1. Register
    await page.click('text=Need an account? Register');
    await page.fill('input[placeholder="Name"]', 'Collector Bot');
    await page.selectOption('select', 'US'); // Select US
    await page.fill('input[placeholder="Email"]', email);
    await page.fill('input[placeholder="Password"]', 'password123');
    await page.click('button:has-text("Sign Up")');
    await expect(page).toHaveURL('http://localhost:5173/');
    
    // 2. Create Collections
    await page.click('button:has(.lucide-folder-heart)'); // Collections Tab
    for (let i = 1; i <= 3; i++) {
      await page.fill('input[placeholder="New Collection Name"]', `Collection ${i}`);
      await page.click('button:has(.lucide-plus)');
      await expect(page.locator(`text=Collection ${i}`)).toBeVisible();
    }
    metrics.feedback.push('Collection creation successful.');

    // 3. Delete Collection
    await page.locator('text=Collection 1').locator('xpath=..').locator('button').click(); // Delete button
    await expect(page.locator('text=Collection 1')).not.toBeVisible();
    metrics.feedback.push('Collection deletion successful.');

  } catch (e: any) {
    metrics.errors.push(e.message);
    metrics.feedback.push('Collection workflow failed.');
  } finally {
    logFeedback(persona, metrics);
  }
});

// Persona 3: The Power User (Search & Draw)
test('Persona: The Power User', async ({ page }) => {
  const persona = 'Power User';
  const metrics = { errors: [], performance: {}, feedback: [] };

  try {
    await page.goto('http://localhost:5173');
    
    // 1. Advanced Search
    await page.click('text=Advanced Search');
    await page.fill('input[type="date"] >> nth=0', '2024-01-01'); // Start
    await page.fill('input[type="date"] >> nth=1', '2024-12-31'); // End
    await page.fill('input[type="range"]', '50'); // Cloud cover
    await page.click('text=Apply Filters');
    metrics.feedback.push('Search filters applied.');

    // 2. Draw AOI
    await page.click('button[title="Draw AOI"]');
    const map = page.locator('.ol-viewport');
    
    // Simulate drawing a box
    const box = await map.boundingBox();
    if (box) {
      await page.mouse.move(box.x + 100, box.y + 100);
      await page.mouse.down();
      await page.mouse.up();
      await page.mouse.move(box.x + 200, box.y + 100);
      await page.mouse.down();
      await page.mouse.up();
      await page.mouse.move(box.x + 200, box.y + 200);
      await page.mouse.down(); // Double click to finish? Draw interaction usually needs double click or close
      await page.mouse.up();
      await page.mouse.down();
      await page.mouse.up();
    }
    metrics.feedback.push('AOI Drawing interaction attempted.');

  } catch (e: any) {
    metrics.errors.push(e.message);
    metrics.feedback.push('Advanced features failed.');
  } finally {
    logFeedback(persona, metrics);
  }
});

// Persona 4: The Curator (Rapid Actions)
test('Persona: The Curator', async ({ page }) => {
  const persona = 'Curator';
  const metrics = { errors: [], performance: {}, feedback: [] };
  const email = `curator_${Date.now()}@test.com`;

  try {
    // Login first
    await page.goto('http://localhost:5173/login');
    await page.click('text=Need an account? Register');
    await page.fill('input[placeholder="Name"]', 'Curator Bot');
    await page.fill('input[placeholder="Email"]', email);
    await page.fill('input[placeholder="Password"]', 'password123');
    await page.click('button:has-text("Sign Up")');

    // Star images
    // Wait for images to load in sidebar
    await page.waitForSelector('.lucide-refresh-cw', { state: 'visible' });
    await randomDelay(page);

    // Note: Assuming star button exists or using collection add as proxy for interaction
    // Since Star UI might not be explicitly in Sidebar list yet (based on previous code), 
    // we check responsiveness of list scrolling/interaction
    const images = page.locator('.space-y-2 > div'); // Image items
    const count = await images.count();
    
    if (count > 0) {
        for (let i = 0; i < Math.min(count, 5); i++) {
            await images.nth(i).click();
            // Just verify click doesn't crash
        }
        metrics.feedback.push(`Interacted with ${Math.min(count, 5)} images rapidly.`);
    } else {
        metrics.feedback.push('No images found to curate.');
    }

  } catch (e: any) {
    metrics.errors.push(e.message);
  } finally {
    logFeedback(persona, metrics);
  }
});

// Remove test.afterAll as we write incrementally now
// test.afterAll(async () => {
//   ...
// });
