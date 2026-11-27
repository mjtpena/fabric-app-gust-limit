import { expect, test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const ADMIN = 'Maren Solberg';

test.describe('Gust Limit E2E', () => {
  test('AC5: renders windsock row, switches lenses, focuses Today item, and list view agrees', async ({ page }, info) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await openApp(page, '/', ADMIN);
    await expect(page.getByTestId('windsock-row-stage')).toBeVisible();

    // Switch lens to Overturning FS
    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Overturning/ }).click();

    // Focus a Today item
    const phone = info.project.name === 'phone';
    if (phone) {
      await page.getByRole('button', { name: /^Today/ }).click();
      await page.getByRole('dialog').getByRole('button', { name: /Snow Globe Bounce|Harbour Wheel/ }).first().click();
      await page.keyboard.press('Escape');
    } else {
      await page.getByRole('button', { name: /Snow Globe Bounce · / }).first().click();
      await expect(page.getByTestId('structure-inspector')).toBeVisible();
    }

    // Switch to List view and verify structures render
    await page.getByRole('radio', { name: 'List' }).click();
    await expect(page.getByRole('cell', { name: /Snow Globe Bounce/ })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('AC3: Strike call refuses overriding inflatable close limit', async ({ page }) => {
    await openApp(page, '/strike', ADMIN);
    await expect(page.getByRole('heading', { name: 'Strike call', exact: true })).toBeVisible();

    await page.getByLabel('Call action').selectOption('open');
    await page
      .getByLabel(/Reason/)
      .fill('Attempted to keep the inflatable open during peak winter market trading hours.');
    await page.getByRole('button', { name: 'Record call' }).click();
    await expect(page.getByText(/Manufacturer close limit on an inflatable/i)).toBeVisible();
  });

  test('Anemometer records a new wind hour', async ({ page }) => {
    await openApp(page, '/anemometer', ADMIN);
    await expect(page.getByRole('heading', { name: 'Anemometer', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Record wind hour' }).click();
    await expect(page.getByText(/Wind hour recorded/i)).toBeVisible();
  });
});
