const { test, expect } = require('./fixtures');

test('waits for the player, then moves', async ({ game }) => {
  await game.moves(5);
  await expect(game.frame).toHaveAttribute('data-status', 'ready');
  await expect(game.frame).toHaveAttribute('data-head', '7,10');
  await game.play();
  await game.moves(1);
  await expect(game.frame).toHaveAttribute('data-head', '8,10');
});

test('eating a mango scores a point', async ({ game }) => {
  await game.play();
  await game.moves(2);
  await expect(game.page.locator('#score')).toHaveText('1');
  await expect(game.page.getByRole('status')).toHaveText('Score 1');
});

test('arrow keys and WASD steer, and an arrow key starts the game', async ({ game }) => {
  await game.page.keyboard.press('ArrowUp');
  await game.moves(1);
  await expect(game.frame).toHaveAttribute('data-head', '7,9');
  await game.page.keyboard.press('a');
  await game.moves(1);
  await expect(game.frame).toHaveAttribute('data-head', '6,9');
});

test('pressing the opposite direction does not kill the snake', async ({ game }) => {
  await game.play();
  await game.page.keyboard.press('ArrowLeft');
  await game.moves(1);
  await expect(game.frame).toHaveAttribute('data-head', '8,10');
  await expect(game.frame).toHaveAttribute('data-status', 'playing');
});

test('hitting a wall ends the game and saves the best score', async ({ game }) => {
  const { page } = game;
  await game.play();
  await game.moves(20);
  await expect(page.getByRole('heading', { name: 'You hit the wall' })).toBeVisible();
  await expect(page.getByText('New best: 1', { exact: true })).toBeVisible();
  await expect(page.locator('#best')).toHaveText('1');

  await page.reload();
  await expect(page.locator('#best')).toHaveText('1');
  await page.getByLabel('Speed').selectOption('fast');
  await expect(page.locator('#best')).toHaveText('0');
});

test('play again starts from a clean board', async ({ game }) => {
  await game.play();
  await game.moves(20);
  const again = game.page.getByRole('button', { name: 'Play again' });
  await expect(again).toBeFocused();
  await game.page.keyboard.press('Enter');
  await expect(game.frame).toHaveAttribute('data-status', 'playing');
  await expect(game.frame).toHaveAttribute('data-head', '7,10');
  await expect(game.page.locator('#score')).toHaveText('0');
});

test('Space pauses and resumes', async ({ game }) => {
  await game.play();
  await game.moves(1);
  await game.page.keyboard.press('Space');
  await expect(game.page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await game.moves(10);
  await expect(game.frame).toHaveAttribute('data-head', '8,10');
  await game.page.keyboard.press('Space');
  await game.moves(1);
  await expect(game.frame).toHaveAttribute('data-head', '9,10');
});

test('pauses by itself when the window loses focus', async ({ game }) => {
  await game.play();
  await game.page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(game.frame).toHaveAttribute('data-status', 'paused');
});

test('wrap around carries the snake across the edge', async ({ game }) => {
  await game.page.getByLabel('Edges').selectOption('open');
  await game.play();
  await game.moves(20);
  await expect(game.frame).toHaveAttribute('data-status', 'playing');
  const x = Number((await game.frame.getAttribute('data-head')).split(',')[0]);
  expect(x).toBeLessThan(12);
});

test('settings are locked during a game and remembered afterwards', async ({ game }) => {
  const { page } = game;
  await page.getByLabel('Speed').selectOption('relaxed');
  await game.play();
  await expect(page.getByLabel('Speed')).toBeDisabled();
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.getByLabel('Speed')).toBeEnabled();
  await page.reload();
  await expect(page.getByLabel('Speed')).toHaveValue('relaxed');
});

test('damaged saved data does not break the page', async ({ game }) => {
  await game.page.evaluate(() => {
    localStorage.setItem('mamba.speed', 'warp');
    localStorage.setItem('mamba.best.normal.solid', 'lots');
  });
  await game.page.reload();
  await expect(game.page.getByLabel('Speed')).toHaveValue('normal');
  await expect(game.page.locator('#best')).toHaveText('0');
});
