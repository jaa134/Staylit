# Staylit

[![CI](https://github.com/jaa134/Staylit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jaa134/Staylit/actions/workflows/ci.yml) [![Nuxt 4](docs/images/badges/nuxt.svg)](nuxt.config.ts) [![Vue 3](docs/images/badges/vue.svg)](app/app.vue) [![TypeScript](docs/images/badges/typescript.svg)](tsconfig.json) [![Playwright](docs/images/badges/playwright.svg)](playwright.config.ts)

**Keep your screen awake without changing your sleep settings.** Pick a duration, start a session, and leave the lake in view. Listen to the water, watch the stars, or try to catch the golden koi.

**[Open Staylit](https://staylit.jacob-alspaw.com/)** · [Run locally](#run-locally) · [How it works](#how-it-works) · [Go fishing](#go-fishing) · [Development](docs/development.md) · [Deploy](#deploy)

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/staylit-small.webp">
  <img src="docs/images/staylit.webp" alt="Staylit’s 30-minute timer at Sunset Lake and an active countdown over Aurora Lake on a phone.">
</picture>

## How it works

1. **Choose a duration.** Use a preset, set **Custom** to anything from one minute to 24 hours, or choose **∞** to count up until you stop.
2. **Start a session.** Wait for the green dot and **Screen awake**. For a countdown, Staylit shows the end time on your local clock. **+ 5 minutes** extends this session only.
3. **Keep the tab visible.** When time runs out or you select **Stop session**, Staylit releases the screen and turns off lake sounds. Your device’s usual sleep settings take over.

Staylit uses the browser’s [Screen Wake Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API). It needs a supported browser and HTTPS or localhost. Keeping the display on uses extra battery.

| What happened?                            | What to expect                                                                                                                     |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| You switched tabs or minimized the window | The screen can sleep. The deadline stays the same. Return to the tab and Staylit requests a new lock if time remains.              |
| You see **Request timed out**             | The browser took more than 10 seconds to respond. Select **Retry**. The countdown starts with the first successful request.        |
| You see **Wake lock lost**                | The timer is still running, but the screen can sleep. Check power saving and select **Retry**, even while fishing.                 |
| You locked the device or closed the lid   | The device can still sleep. Staylit cannot override a manual lock or a closed lid.                                                 |
| You reloaded the page                     | The session ends. Your chosen duration, scenery, and motion preference return if browser storage is available. Sound starts muted. |

## Go fishing

Select **Go fishing** and **Cast line**. Wait for **You’ve got a bite!**, then **Reel in!** within three seconds. Opening the help dialog or switching tabs pauses the cast. When you return, you still have the same time to reel in. There are six species to discover. Your collection stays with you until you reload.

Use **Back to timer** or press **Esc** to return. The countdown keeps running while you fish. Use the arrows to switch between Sunset, Aurora, and Morning Lake, or open **How Staylit works** to pause the scenery. Staylit also respects your device’s reduced motion setting.

<details>
<summary>See a catch at Morning Lake</summary>

![A player catches an Ember perch while the screen stays awake. The live countdown and stop button sit below Cast again.](docs/images/fishing.webp)

</details>

## Run locally

Use **Node.js 24** and npm. With nvm, run `nvm install` inside the cloned repository to use [the project’s Node version](.nvmrc).

```sh
git clone https://github.com/jaa134/Staylit.git
cd Staylit
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) or the address Nuxt prints. The app runs in the browser without an account, API key, or database. For a phone on your network, use an HTTPS address. An ordinary HTTP address on your computer’s local network won’t enable the wake lock.

## Test a change

The deployment tests use Bash and Git.

```sh
npx playwright install chromium firefox webkit
npm run check
```

`npm run check` runs all three stages locally without publishing.
You can also run them separately.

| Command               | What it checks                                        |
| --------------------- | ----------------------------------------------------- |
| `npm run check:code`  | Lint, formatting, types and unit tests                |
| `npm run test:deploy` | Publishing and live verification with local test data |
| `npm run check:site`  | Static build, release files and browser tests         |

The [layout tests](tests/layout) exercise phone, tablet, desktop, and ultrawide screens from 320 × 320 to 5120 × 1440, including landscape phones.
CI also compares the timer and fishing screens with [reviewed reference images](docs/development.md#review-a-visual-change).

See the [development guide](docs/development.md) for individual commands, a map of the code, and a one-minute check on a real device.

## Deploy

Run `npm run build` followed by `npm run preview` to inspect the static site locally.

After a push to `main` passes both CI jobs, GitHub Actions publishes the tested static files to [`production`](https://github.com/jaa134/Staylit/tree/production).
Hostinger pulls that branch through its Git integration. CI then verifies the [live site](https://staylit.jacob-alspaw.com/).

[CI commands and troubleshooting](docs/ci.md) · [Hosting guide](hosting/README.md) · [GitHub Actions](https://github.com/jaa134/Staylit/actions/workflows/ci.yml)

[Report a bug](https://github.com/jaa134/Staylit/issues/new?template=bug_report.yml) · [Suggest an improvement](https://github.com/jaa134/Staylit/issues/new?template=suggestion.yml) · [Font and icon licenses](public/notices.txt)
