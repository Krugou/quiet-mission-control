# Agent instructions

## Shipping

- Always push all completed changes directly to the `main` branch. Do not leave finished work on other branches or in open pull requests.
- Before pushing, run `npm run build`. It type-checks and bundles, and must finish without errors.
- Every push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`. Confirm the run succeeded (`gh run watch`) and that https://krugou.github.io/quiet-mission-control/ loads. If the deployment fails, fix it before doing anything else.

## Lively constraints

- Lively calls global functions on `window`; they are bound in `src/lively.ts`.
- Lively passes launch arguments and properties only to installed packages, not to wallpapers added by URL. The workflow publishes the package as `quiet-mission-control.zip`.
- Keep `public/LivelyProperties.json` and `setProperty` in `src/main.ts` in step. Names start with a lowercase letter.
- Keep asset paths relative and the bundle a classic script, so the package also loads from `file://`.
- Simulated data must always be labelled, and must never appear inside Lively.
- This runs all day on someone's desktop: keep the frame cap, and stop rendering while paused or hidden.
