# Mamba

[![CI](https://github.com/NokulungaH/snake-game/actions/workflows/ci.yml/badge.svg)](https://github.com/NokulungaH/snake-game/actions/workflows/ci.yml)

A snake game: steer the mamba, eat the mangoes, mind your tail. Plain HTML, CSS and
JavaScript, with no libraries and no build step.

Live: https://nokulungah.github.io/snake-game/

## Playing

- **Keyboard:** arrow keys or WASD to steer, Space to play or pause.
- **Touch:** swipe on the board or use the on-screen arrows.
- **Options:** three speeds, and solid or wrap-around edges. Each combination keeps its
  own best score, saved in your browser.
- The game pauses by itself if you switch tab or window.

## Testing

Every push runs the full suite on GitHub Actions.

| Layer | Tool | What it covers |
| --- | --- | --- |
| Unit | Node's built-in test runner | Movement, growth, wall and tail collisions, wrap-around, quick double turns, blocked reversals, filling the board, food placement, speed curve |
| End-to-end | Playwright (Chromium) | Controls, scoring, pausing, game over and replay, best scores and settings after a reload, damaged saved data |
| Mobile | Playwright, Pixel 7 profile | Everything fits on one screen, on-screen arrows, swipes |
| Accessibility | axe-core | WCAG 2.1 A/AA checks before, during and after a game |

The browser tests use a fake clock and a fixed mango position, so every run plays out
the same way. Retries are off: a flaky test is a bug to fix.

```
npm install
npx playwright install chromium
npm test
```

## Structure

- `js/core.js`: the rules, with no page access, so they can be tested on their own
- `js/app.js`: drawing, controls, timing and saved scores
