# CLAUDE.md: Mamba (snake game)

Personal showcase project, hosted on GitHub Pages from `main` / root.

- Plain HTML, CSS and vanilla JavaScript. No frameworks or build step; the npm packages are only for tests.
- All paths relative. Colours and fonts come from the variables at the top of `css/styles.css`.
- Game rules live in `js/core.js` (pure, no DOM). Drawing, input and storage live in `js/app.js`.
- Check changes at 375px and desktop width. Keep keyboard, touch and screen reader support working.
- Rule changes need a unit test; behaviour changes need a browser test. Never skip or retry flaky tests: fix them.
- Keep `noindex` and `robots.txt` until the owner asks for the site to be public in search.
- Link only to this repo, not to other projects.
