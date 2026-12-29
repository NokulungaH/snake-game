const base = require('@playwright/test');

// The board is 20 x 20 and the snake starts at (7,10) heading right.
// This random value puts the first mango at (9,10), two moves ahead.
const FOOD_AHEAD = (10 * 20 + 9 - 3 + 0.5) / 397;
const TICK = 130; // ms per move at Normal speed, before any mangoes

const test = base.test.extend({
  // A page with a fake clock and a predictable mango, so every run plays out the same.
  game: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.install({ time: new Date('2026-01-05T10:00:00') });
    await page.addInitScript((value) => { Math.random = () => value; }, FOOD_AHEAD);
    await page.goto('./');
    // Freeze time: from here it only moves when a test says so.
    await page.clock.pauseAt(new Date('2026-01-05T11:00:00'));
    await use({
      page,
      frame: page.locator('#frame'),
      play: () => page.getByRole('button', { name: 'Play', exact: true }).click(),
      moves: (n) => page.clock.runFor(TICK * n),
    });
    base.expect(errors).toEqual([]);
  },
});

module.exports = { test, expect: base.expect, TICK };
