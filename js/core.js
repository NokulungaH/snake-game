// Game rules only: no DOM, no timers. Works in the browser (window.SnakeCore) and in Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SnakeCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const SPEEDS = { relaxed: 180, normal: 130, fast: 90 };
  const MAX_QUEUE = 2;

  const same = (a, b) => a.x === b.x && a.y === b.y;

  // Picks a random free cell, or null when the snake fills the board.
  function placeFood(cols, rows, snake, rng) {
    const taken = new Set(snake.map((c) => c.y * cols + c.x));
    const free = [];
    for (let i = 0; i < cols * rows; i++) if (!taken.has(i)) free.push(i);
    if (!free.length) return null;
    const i = free[Math.floor(rng() * free.length)];
    return { x: i % cols, y: Math.floor(i / cols) };
  }

  function createGame({ cols = 20, rows = 20, wrap = false, rng = Math.random } = {}) {
    const y = Math.floor(rows / 2);
    const x = Math.floor(cols / 3) + 1;
    const snake = [{ x, y }, { x: x - 1, y }, { x: x - 2, y }]; // head first
    return {
      cols, rows, wrap, snake,
      dir: 'right',
      queue: [],
      food: placeFood(cols, rows, snake, rng),
      score: 0,
      over: null, // null | 'wall' | 'self' | 'won'
    };
  }

  // Queues a turn. Up to two are remembered, so a quick U-turn (up, left) isn't lost.
  // Repeats and direct reversals are ignored.
  function turn(game, dir) {
    if (!DIRS[dir] || game.over || game.queue.length >= MAX_QUEUE) return game;
    const last = game.queue.length ? game.queue[game.queue.length - 1] : game.dir;
    if (dir === last || dir === OPPOSITE[last]) return game;
    return { ...game, queue: [...game.queue, dir] };
  }

  // Moves the snake one cell and returns the new game.
  function step(game, rng = Math.random) {
    if (game.over) return game;
    const { cols, rows, snake } = game;
    const [next, ...queue] = game.queue;
    const dir = next || game.dir;
    const head = { x: snake[0].x + DIRS[dir].x, y: snake[0].y + DIRS[dir].y };

    if (game.wrap) {
      head.x = (head.x + cols) % cols;
      head.y = (head.y + rows) % rows;
    } else if (head.x < 0 || head.y < 0 || head.x >= cols || head.y >= rows) {
      return { ...game, dir, queue: [], over: 'wall' };
    }

    const eats = Boolean(game.food) && same(head, game.food);
    // The tail moves out of the way unless the snake is growing.
    const body = eats ? snake : snake.slice(0, -1);
    if (body.some((c) => same(c, head))) return { ...game, dir, queue: [], over: 'self' };

    const moved = [head, ...body];
    if (!eats) return { ...game, dir, queue, snake: moved };

    const food = placeFood(cols, rows, moved, rng);
    return { ...game, dir, queue, snake: moved, food, score: game.score + 1, over: food ? null : 'won' };
  }

  // Milliseconds per move: gets quicker with each mango, down to 60% of the start.
  function tickMs(speed, score) {
    const base = SPEEDS[speed] || SPEEDS.normal;
    return Math.round(Math.max(base * 0.6, base * (1 - score * 0.012)));
  }

  return { DIRS, SPEEDS, createGame, turn, step, placeFood, tickMs };
});
