const { test, expect } = require('./fixtures');

test('board and direction buttons fit on one screen without sideways scrolling', async ({ game }) => {
  await expect(game.page.locator('.pad')).toBeInViewport({ ratio: 1 });
  await expect(game.frame).toBeInViewport({ ratio: 1 });
  for (const name of ['Up', 'Down', 'Left', 'Right']) {
    const box = await game.page.getByRole('button', { name, exact: true }).boundingBox();
    expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(44);
  }
  const overflow = await game.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('direction buttons start the game and steer', async ({ game }) => {
  await game.page.getByRole('button', { name: 'Down' }).tap();
  await game.moves(1);
  await expect(game.frame).toHaveAttribute('data-head', '7,11');
});

test('swiping on the board steers without scrolling the page', async ({ game }) => {
  const { page } = game;
  await page.getByRole('button', { name: 'Play', exact: true }).tap();
  const box = await game.frame.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [{ x, y }]);
  for (let i = 1; i <= 4; i++) await touch('touchMove', [{ x, y: y - i * 10 }]);
  await touch('touchEnd', []);
  await game.moves(1);
  await expect(game.frame).toHaveAttribute('data-head', '7,9');
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
