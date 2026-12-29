const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, turn, step, placeFood, tickMs, SPEEDS } = require('../../js/core.js');

const at = (...cells) => cells.map(([x, y]) => ({ x, y }));
const make = (over) => ({ ...createGame({ cols: 6, rows: 6, rng: () => 0 }), ...over });

test('a new game starts with three cells, no score and food off the snake', () => {
  const g = createGame();
  assert.equal(g.snake.length, 3);
  assert.equal(g.score, 0);
  assert.equal(g.over, null);
  assert.ok(!g.snake.some((c) => c.x === g.food.x && c.y === g.food.y));
});

test('moves one cell without growing', () => {
  const g = step(make({ snake: at([2, 3], [1, 3], [0, 3]) }));
  assert.deepEqual(g.snake, at([3, 3], [2, 3], [1, 3]));
  assert.equal(g.score, 0);
});

test('eating grows the snake, scores a point and places new food on a free cell', () => {
  const g = step(make({ snake: at([2, 3], [1, 3], [0, 3]), food: { x: 3, y: 3 } }), () => 0.5);
  assert.deepEqual(g.snake, at([3, 3], [2, 3], [1, 3], [0, 3]));
  assert.equal(g.score, 1);
  assert.ok(!g.snake.some((c) => c.x === g.food.x && c.y === g.food.y));
});

test('solid walls end the game on all four sides', () => {
  const cases = {
    right: at([5, 2], [4, 2], [3, 2]),
    left: at([0, 2], [1, 2], [2, 2]),
    up: at([2, 0], [2, 1], [2, 2]),
    down: at([2, 5], [2, 4], [2, 3]),
  };
  for (const [dir, snake] of Object.entries(cases)) {
    const g = step(make({ dir, snake }));
    assert.equal(g.over, 'wall', dir);
    assert.deepEqual(g.snake, snake, `${dir}: the snake stays on the board`);
  }
});

test('open edges wrap to the other side on all four sides', () => {
  const cases = {
    right: [at([5, 2], [4, 2], [3, 2]), { x: 0, y: 2 }],
    left: [at([0, 2], [1, 2], [2, 2]), { x: 5, y: 2 }],
    up: [at([2, 0], [2, 1], [2, 2]), { x: 2, y: 5 }],
    down: [at([2, 5], [2, 4], [2, 3]), { x: 2, y: 0 }],
  };
  for (const [dir, [snake, head]] of Object.entries(cases)) {
    const g = step(make({ dir, snake, wrap: true }));
    assert.equal(g.over, null, dir);
    assert.deepEqual(g.snake[0], head, dir);
  }
});

test('hitting the body ends the game', () => {
  const g = step(make({ dir: 'down', snake: at([2, 2], [3, 2], [3, 3], [2, 3], [1, 3]) }));
  assert.equal(g.over, 'self');
});

test('following the tail into the cell it is leaving is allowed', () => {
  const g = step(make({ dir: 'down', food: { x: 5, y: 5 }, snake: at([2, 2], [3, 2], [3, 3], [2, 3]) }));
  assert.equal(g.over, null);
  assert.deepEqual(g.snake[0], { x: 2, y: 3 });
});

test('cannot reverse straight back, even through the queue', () => {
  const g = make({ dir: 'right' });
  assert.deepEqual(turn(g, 'left').queue, []);
  assert.deepEqual(turn(turn(g, 'up'), 'down').queue, ['up']);
});

test('two quick turns are both used, one per step; a third is dropped', () => {
  let g = make({ snake: at([3, 3], [2, 3], [1, 3]), food: { x: 0, y: 0 } });
  g = turn(turn(turn(g, 'up'), 'left'), 'down');
  assert.deepEqual(g.queue, ['up', 'left']);
  g = step(g);
  assert.deepEqual(g.snake[0], { x: 3, y: 2 });
  g = step(g);
  assert.deepEqual(g.snake[0], { x: 2, y: 2 });
});

test('unknown directions are ignored', () => {
  const g = make();
  assert.equal(turn(g, 'sideways'), g);
});

test('filling the last cell wins', () => {
  const g = step({
    cols: 2, rows: 2, wrap: false, dir: 'left', queue: [], score: 0, over: null,
    snake: at([1, 1], [1, 0], [0, 0]), food: { x: 0, y: 1 },
  });
  assert.equal(g.over, 'won');
  assert.equal(g.food, null);
  assert.equal(g.snake.length, 4);
});

test('nothing changes after the game is over', () => {
  const g = make({ over: 'wall' });
  assert.equal(step(g), g);
  assert.equal(turn(g, 'up'), g);
});

test('steps do not modify the previous game', () => {
  const g = make({ food: { x: 5, y: 5 } });
  const copy = structuredClone(g);
  step(turn(g, 'up'));
  assert.deepEqual(g, copy);
});

test('food can reach the first and last free cell but never a taken one', () => {
  const snake = at([0, 0], [1, 1]);
  assert.deepEqual(placeFood(2, 2, snake, () => 0), { x: 1, y: 0 });
  assert.deepEqual(placeFood(2, 2, snake, () => 0.999999), { x: 0, y: 1 });
  assert.equal(placeFood(1, 1, at([0, 0]), () => 0), null);
});

test('speed rises with the score, then levels off', () => {
  for (const speed of Object.keys(SPEEDS)) {
    assert.equal(tickMs(speed, 0), SPEEDS[speed]);
    assert.ok(tickMs(speed, 5) < tickMs(speed, 0));
    assert.equal(tickMs(speed, 500), Math.round(SPEEDS[speed] * 0.6));
  }
  assert.equal(tickMs('unknown', 0), SPEEDS.normal);
});
