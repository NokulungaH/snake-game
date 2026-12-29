const { AxeBuilder } = require('@axe-core/playwright');
// The plain Playwright test, not our fixture: axe needs real timers, which a frozen clock stops.
const { test, expect } = require('@playwright/test');

const scan = async (page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
};

const status = (page, value) => expect(page.locator('#frame')).toHaveAttribute('data-status', value);

test('no accessibility violations before and after a game', async ({ page }) => {
  await page.goto('./');
  await scan(page);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await status(page, 'over'); // runs straight into the wall
  await scan(page);
});

test('no accessibility violations while playing and paused', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Edges').selectOption('open'); // going straight, the snake never dies
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await scan(page);
  await status(page, 'playing');
  await page.getByRole('button', { name: 'Pause' }).click();
  await status(page, 'paused');
  await scan(page);
});
