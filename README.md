# Staylit

Staylit keeps a visible screen awake for a chosen time. Watch the lake, play ambient audio, or fish for six species. Everything runs in the browser. The site uses Nuxt 4, Vue 3, TypeScript and npm.

## Run locally

Use Node 24, as specified in `.nvmrc`.

```sh
npm ci
npm run dev
```

Open [localhost](http://localhost:3000). Choose a preset, a custom duration from 1 minute to 24 hours, or ∞ for an open-ended session. Select **Start session**. Add five minutes during a countdown or select **Stop session** to release the screen early.

Staylit uses the [Screen Wake Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API). It requires HTTPS or localhost. Keep this tab visible. Hiding it releases the lock while the clock keeps running. Returning requests a new lock if time remains. Closing the tab, locking the device, closing a lid or entering power saving mode may end protection.

Use the arrows to change the time of day. **Go fishing** opens a game without resetting the timer. Cast your line and wait for a bite, then reel in within three seconds. Catches last until you reload. The sound control plays synthesized waves and fishing cues. The info menu can pause the scenery, and the site respects reduced motion preferences.

## Development

| Command                                     | Purpose                                                                       |
| ------------------------------------------- | ----------------------------------------------------------------------------- |
| `npm run lint` and `npm run lint:fix`       | Check and fix ESLint issues                                                   |
| `npm run format:check` and `npm run format` | Check and apply Prettier formatting                                           |
| `npm run typecheck`                         | Check the app and tests with TypeScript                                       |
| `npm test`                                  | Run duration and timer tests                                                  |
| `npm run test:deploy`                       | Exercise the publisher against a local Git remote                             |
| `npm run test:e2e`                          | Build, verify and test the static site in Chromium, Firefox and mobile WebKit |
| `npm run check`                             | Run all local checks                                                          |
| `npm run build` and `npm run preview`       | Generate and serve [the static preview](http://127.0.0.1:4395)                |

Install Playwright browsers once with `npx playwright install chromium firefox webkit`. The tests exercise native screen wake requests and use simulated locks for rejection, interruption, visibility and deadline scenarios.

The [layout suite](tests/layout) checks 30 viewport sizes, from 320 × 480 through 5120 × 1440. It measures spacing, checks for clipped or blocked controls, and saves timer and fishing screenshots in the Playwright report. Run just these checks with `npm run test:e2e -- --project=layout`.

See the [hosting guide](hosting/README.md) for GitHub Actions and Hostinger setup. Fonts and icon licenses are included in [third-party notices](public/notices.txt).

## Icons and sharing

Run `npm run icons` with Playwright Chromium installed to regenerate the favicon set, home screen icons, and sharing images. The generator uses the [pixel sun](public/sun.svg), lake sprites and local Outfit font. The [manifest](public/site.webmanifest) provides regular and maskable icons. Apple devices also have dedicated touch icons and a monochrome Safari pinned tab.

Set `HOSTINGER_URL` to the production HTTPS site root before generating the site if it differs from `https://staylit.jacob-alspaw.com/`. The static homepage includes a canonical link and absolute image URLs for the [Open Graph preview](public/social-preview.png) and [X card](public/twitter-card.png). The browser suite checks these links with JavaScript disabled.
