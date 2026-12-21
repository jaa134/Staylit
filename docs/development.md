# Developing Staylit

[Run locally](../README.md#run-locally) · [Hosting](../hosting/README.md) · [CI workflow](../.github/workflows/ci.yml)

## Where to make a change

| Area              | Start here                                                                                                                                                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Session lifecycle | [useWakeTimer.ts](../app/composables/useWakeTimer.ts) requests and releases the screen, handles visibility changes, and owns the deadline. [duration.ts](../app/utils/duration.ts) validates durations and formats the clock.                          |
| Timer controls    | [WakeSession.vue](../app/components/WakeSession.vue) stays mounted while the player switches views. [DurationPicker.vue](../app/components/DurationPicker.vue) handles presets and custom input.                                                       |
| Saved choices     | [usePreferences.ts](../app/composables/usePreferences.ts) reads and writes `staylit.preferences` in local storage. Sound, catches, and active sessions live in memory.                                                                                 |
| Scenery and sound | [LakeScene.vue](../app/components/LakeScene.vue) selects artwork by aspect ratio. [useLakeAudio.ts](../app/composables/useLakeAudio.ts) generates waves and fishing cues with Web Audio.                                                               |
| Fishing           | [FishingGame.vue](../app/components/FishingGame.vue) keeps the catch count and discovered species across visits to the lake. It cancels the current cast on exit. [lake.ts](../app/utils/lake.ts) maps each catch to a sprite and a probability range. |
| Layout            | [main.css](../app/assets/main.css) imports the shared styles. [spacing.ts](../tests/layout/spacing.ts) measures visible controls and attaches screenshots to the browser report.                                                                       |

## Session rules

- The first successful request starts the clock. Returning to a visible tab or retrying after an interruption preserves the original deadline.
- The timer calculates remaining time from the deadline. A hidden tab schedules only the end of a countdown. On return, the timer checks for expiry before requesting another lock.
- A request can finish after a stop, tab switch, or expiry. The timer releases that late lock immediately. A release from an old session cannot interrupt a newer one.
- The selected duration and current deadline are separate. Extending a session leaves the next session’s duration unchanged.

## Run focused checks

Use Node.js 24, run `npm ci`, and [install the Playwright browsers](../README.md#test-a-change) before the first browser run.

| Command                                                       | What it checks                                                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `npm run lint` · `npm run format:check` · `npm run typecheck` | ESLint, Prettier, and TypeScript for the app and tests                                |
| `npm test`                                                    | Duration validation, clock calculations, and fish selection                           |
| `npm run test:deploy`                                         | The publisher against a temporary Git remote on your machine                          |
| `npm run test:e2e -- --project=chromium`                      | Session behavior, accessibility, and static assets in Chromium                        |
| `npm run test:e2e -- fishing.spec.ts`                         | Catching the same species twice, missing a bite, and leaving mid-cast                 |
| `npm run test:e2e -- --project=layout`                        | Clipping, overlapping controls, dialog spacing, and hit targets across viewport sizes |
| `npm run test:e2e`                                            | The complete browser suite, including Firefox and mobile WebKit                       |
| `npx playwright show-report`                                  | Open the latest report to compare screenshots and inspect failures                    |

Browser tests build and verify the static site before serving it on port 4397. They exercise real browser wake locks and simulate conditions such as permission denial, an unexpected release, and requests that finish late.

The Linux runner has no audio output for Firefox. Its audio test renders the waves in memory with `OfflineAudioContext` and checks for nonzero samples on both manual stop and expiry. A separate test simulates a stalled audio request and checks that the timer keeps running.

Use `npm run lint:fix` and `npm run format` for automatic fixes. Run `npm run check` before pushing.

## Verify a release on a device

```sh
npm run build
npm run verify:release
npm run preview
```

Open the [local preview](http://127.0.0.1:4395) on the same machine, or use an HTTPS deployment on a phone. To observe sleep prevention directly, use a device whose normal screen timeout is shorter than the session.

1. Set **Custom** to one minute. Turn on lake sounds and start the timer. Check that **Screen awake** appears.
2. Switch away for a few seconds. Return and check that the countdown reflects the time away.
3. Select **Go fishing**. Let the minute expire. Confirm that the timer disappears, **Time’s up** appears, and the sound stops.
4. Return to the timer, select **Start again**, and add five minutes. Stop early. The selected duration should still be one minute.
5. Change the scene and reload. Confirm that the scene and one-minute selection return, with sound muted and the timer ready to start.

## Refresh the artwork

Run `npm run icons` with Playwright Chromium installed to rebuild the favicons, touch icons, and sharing images. The [generator](../scripts/generate-brand.mjs) uses the [pixel sun](../public/sun.svg), lake sprites, and local Outfit font. Check the [manifest](../public/site.webmanifest) and run the [browser asset tests](../tests/e2e/brand.spec.ts) after changing filenames or sizes.

README screenshots live in [docs/images](images) and stay out of the deployed site. Refresh them from the static preview when the controls change.
