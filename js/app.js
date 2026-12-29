(() => {
  const Core = window.SnakeCore;
  const $ = (id) => document.getElementById(id);
  const canvas = $('board');
  const ctx = canvas.getContext('2d');
  const frame = $('frame');
  const overlay = $('overlay');
  const speedEl = $('speed');
  const wallsEl = $('walls');
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(`--color-${name}`).trim();

  let game;
  let status = 'ready'; // ready | playing | paused | over
  let timer = 0;

  /* ---------- Saved settings and best scores ---------- */

  const store = {
    get(key) { try { return localStorage.getItem(`mamba.${key}`); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(`mamba.${key}`, value); } catch { /* private mode */ } },
  };
  const bestKey = () => `best.${speedEl.value}.${wallsEl.value}`;
  const getBest = () => {
    const n = Number(store.get(bestKey()));
    return Number.isInteger(n) && n > 0 ? n : 0;
  };

  /* ---------- Drawing ---------- */

  function draw() {
    const size = canvas.width;
    const c = size / game.cols;
    const mid = (n) => (n + 0.5) * c;

    ctx.fillStyle = color('grass');
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = color('grass-alt');
    for (let y = 0; y < game.rows; y++) {
      for (let x = y % 2; x < game.cols; x += 2) ctx.fillRect(x * c, y * c, c + 0.5, c + 0.5);
    }

    if (game.food) {
      const fx = mid(game.food.x);
      const fy = mid(game.food.y);
      ctx.fillStyle = color('mango');
      ctx.beginPath();
      ctx.ellipse(fx, fy + c * 0.05, c * 0.42, c * 0.35, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color('snake');
      ctx.beginPath();
      ctx.ellipse(fx + c * 0.2, fy - c * 0.34, c * 0.2, c * 0.09, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body: one thick rounded line, broken where the snake wraps round an edge.
    ctx.strokeStyle = color('snake');
    ctx.lineWidth = c * 0.78;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    game.snake.forEach((s, i) => {
      const p = game.snake[i - 1];
      const joined = p && Math.abs(p.x - s.x) + Math.abs(p.y - s.y) === 1;
      if (!joined) ctx.moveTo(mid(s.x), mid(s.y));
      ctx.lineTo(mid(s.x), mid(s.y));
    });
    ctx.stroke();

    // Eyes sit either side of the direction of travel.
    const d = Core.DIRS[game.dir];
    const h = game.snake[0];
    for (const side of [-1, 1]) {
      const ex = mid(h.x) + (d.x * 0.12 - d.y * side * 0.19) * c;
      const ey = mid(h.y) + (d.y * 0.12 + d.x * side * 0.19) * c;
      ctx.fillStyle = color('surface');
      ctx.beginPath();
      ctx.arc(ex, ey, c * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color('ink');
      ctx.beginPath();
      ctx.arc(ex + d.x * c * 0.05, ey + d.y * c * 0.05, c * 0.065, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function resize() {
    const px = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
    if (px && canvas.width !== px) canvas.width = canvas.height = px;
    draw();
  }

  /* ---------- Screen state ---------- */

  function render() {
    frame.dataset.status = status;
    frame.dataset.head = `${game.snake[0].x},${game.snake[0].y}`;
    $('score').textContent = game.score;
    $('best').textContent = getBest();
    const running = status === 'playing' || status === 'paused';
    speedEl.disabled = wallsEl.disabled = running;
    $('pause').disabled = !running;
    $('pause').textContent = status === 'paused' ? 'Resume' : 'Pause';
    $('restart').disabled = !running;
    overlay.hidden = status === 'playing';
    draw();
  }

  function showOverlay(title, text, button) {
    $('overlay-title').textContent = title;
    $('overlay-text').textContent = text;
    $('overlay-button').textContent = button;
  }

  const announce = (text) => { $('announce').textContent = text; };

  /* ---------- Game flow ---------- */

  function newGame() {
    clearTimeout(timer);
    game = Core.createGame({ wrap: wallsEl.value === 'open' });
    status = 'ready';
    showOverlay('Ready?', 'Press Play, or just start steering.', 'Play');
    render();
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(tick, Core.tickMs(speedEl.value, game.score));
  }

  function play() {
    if (status === 'over') newGame();
    status = 'playing';
    render();
    canvas.focus({ preventScroll: true });
    schedule();
  }

  function pause() {
    if (status !== 'playing') return;
    clearTimeout(timer);
    status = 'paused';
    showOverlay('Paused', `Score so far: ${game.score}`, 'Resume');
    render();
    announce('Paused');
  }

  function tick() {
    const before = game.score;
    game = Core.step(game);
    if (game.over) return end();
    if (game.score !== before) announce(`Score ${game.score}`);
    render();
    schedule();
  }

  function end() {
    status = 'over';
    const isBest = game.score > getBest();
    if (isBest) store.set(bestKey(), game.score);
    const title = { wall: 'You hit the wall', self: 'You bit your tail', won: 'You filled the board!' }[game.over];
    const text = `${isBest ? 'New best' : 'Score'}: ${game.score}`;
    showOverlay(title, text, 'Play again');
    render();
    announce(`${title}. ${text}`);
    $('overlay-button').focus({ preventScroll: true });
  }

  function steer(dir) {
    if (status === 'ready') play();
    if (status === 'playing') game = Core.turn(game, dir);
  }

  /* ---------- Controls ---------- */

  const KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  };

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('select')) return;
    const dir = KEYS[e.code];
    if (dir) {
      if (status === 'ready' || status === 'playing') {
        e.preventDefault(); // stop the page scrolling mid-game
        if (!e.repeat) steer(dir);
      }
      return;
    }
    // Let Space press whichever button or link has focus.
    const isSpace = e.code === 'Space' && !e.target.closest('button, a');
    if (e.repeat || !(isSpace || e.code === 'KeyP')) return;
    e.preventDefault();
    if (status === 'playing') pause();
    else if (isSpace || status === 'paused') play();
  });

  $('overlay-button').addEventListener('click', play);
  $('pause').addEventListener('click', () => (status === 'paused' ? play() : pause()));
  $('restart').addEventListener('click', () => {
    newGame();
    $('overlay-button').focus({ preventScroll: true });
  });

  for (const btn of document.querySelectorAll('[data-dir]')) {
    // pointerdown reacts faster than click; click with detail 0 is a keyboard press.
    btn.addEventListener('pointerdown', () => steer(btn.dataset.dir));
    btn.addEventListener('click', (e) => { if (e.detail === 0) steer(btn.dataset.dir); });
  }

  // Swipe anywhere on the board. Turns register mid-swipe, without lifting the finger.
  const SWIPE = 22;
  let origin = null;
  frame.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' && e.isPrimary) origin = { x: e.clientX, y: e.clientY };
  });
  frame.addEventListener('pointermove', (e) => {
    if (!origin || !e.isPrimary) return;
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    origin = { x: e.clientX, y: e.clientY };
    if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 'right' : 'left');
    else steer(dy > 0 ? 'down' : 'up');
  });
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { origin = null; });

  // Don't let the snake crash while the player is looking at something else.
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  /* ---------- Start ---------- */

  for (const [el, key] of [[speedEl, 'speed'], [wallsEl, 'walls']]) {
    const saved = store.get(key);
    if ([...el.options].some((o) => o.value === saved)) el.value = saved;
    el.addEventListener('change', () => { store.set(key, el.value); newGame(); });
  }
  newGame();
  new ResizeObserver(resize).observe(canvas);
})();
