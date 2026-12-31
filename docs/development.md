# Developing Staylit

[Run locally](../README.md#run-locally) · [Hosting](../hosting/README.md) · [CI workflow](../.github/workflows/ci.yml)

## Where to make a change

| Area              | Start here                                                                                                                                                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Session lifecycle | [useScreenWakeLock.ts](../app/composables/useScreenWakeLock.ts) handles browser requests, timeouts, and releases. [useWakeTimer.ts](../app/composables/useWakeTimer.ts) owns the deadline and decides when to retry. [duration.ts](../app/utils/duration.ts) validates durations and formats the clock. |
| Timer controls    | [WakeSession.vue](../app/components/WakeSession.vue) stays mounted while the player switches views. [DurationPicker.vue](../app/components/DurationPicker.vue) handles presets and custom input.                                                                                                        |
| Intro             | [LakeIntro.vue](../app/components/LakeIntro.vue) handles skipping and the transition to the timer. [SunriseMark.vue](../app/components/SunriseMark.vue) draws and animates the sun, clouds, title, and loading bar.                                                                                     |
| Saved choices     | [usePreferences.ts](../app/composables/usePreferences.ts) reads and writes `staylit.preferences` in local storage. Sound, catches, and active sessions live in memory.                                                                                                                                  |
| Scenery and sound | [LakeScene.vue](../app/components/LakeScene.vue) selects artwork by aspect ratio. [useLakeAudio.ts](../app/composables/useLakeAudio.ts) generates waves and fishing cues with Web Audio.                                                                                                                |
| Fishing           | [useFishingGame.ts](../app/composables/useFishingGame.ts) manages casts, bites, and the catch collection. [FishingGame.vue](../app/components/FishingGame.vue) presents the controls and messages. [lake.ts](../app/utils/lake.ts) maps each catch to a sprite and a probability range.                 |
| Layout            | [responsive.css](../app/assets/responsive.css) groups the shared layout rules by screen size. [Layout tests](../tests/layout/viewports.ts) share [browser helpers](../tests/support) with the session tests.                                                                                            |

## Session rules

- The first successful request starts the clock. Returning to a visible tab or retrying after an interruption preserves the original deadline.
- The timer calculates remaining time from the deadline. A hidden tab schedules only the end of a countdown. On return, the timer checks for expiry before requesting another lock.
- After 10 seconds without a response, Staylit offers **Retry**. A request that finishes after a timeout, stop, tab switch, or expiry releases its lock immediately. A release from an old session cannot interrupt a newer one.
- The selected duration and current deadline are separate. Extending a session leaves the next session’s duration unchanged.
- Fishing measures only time the player can act. A hidden tab or open dialog pauses both the wait for a bite and the three-second window to reel in. Both must clear before play resumes. Leaving the lake cancels the cast and keeps the collection.

## Code spacing

Keep short declarations that serve the same purpose together. Leave a blank line when the work changes, such as between dialog state and timer calculations. Separate groups of controls in templates, adjacent CSS rules, and the steps of longer tests.

Prettier preserves these breaks. Run `npm run lint:fix` to restore missing breaks after imports, around functions and multiline declarations, and between Vue blocks. CI checks the same rules.

## Run focused checks

Use Node.js 24, run `npm ci`, and [install the Playwright browsers](../README.md#test-a-change) before the first browser run.

Use `npm run check:code` for linting, formatting, type checks, and unit tests.
Use `npm run check:site` to build, verify, and test the static site.
See the [CI guide](ci.md) for all three stages, including deployment tests.

| Command                                                       | What it checks                                                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `npm run lint` · `npm run format:check` · `npm run typecheck` | ESLint, Prettier, and TypeScript for the app and tests                                |
| `npm test`                                                    | Duration validation, clock calculations, and fish selection                           |
| `npm run test:deploy`                                         | The publisher and live checks with local repositories and simulated responses         |
| `npm run test:e2e -- --project=chromium`                      | Session behavior, accessibility, and static assets in Chromium                        |
| `npm run test:e2e -- fishing.spec.ts`                         | Catches, missed bites, pauses, and leaving mid-cast                                   |
| `npm run test:e2e -- --project=layout`                        | Clipping, overlapping controls, dialog spacing, and hit targets across viewport sizes |
| `npm run test:visual`                                         | Compare the timer and fishing views with the Linux references using Docker            |
| `npm run test:e2e`                                            | The complete browser suite, including Firefox and mobile WebKit                       |
| `npx playwright show-report`                                  | Open the latest report to compare screenshots and inspect failures                    |

Run `npm run build` after changing the app. Browser tests serve the generated site on port 4397. They exercise real browser wake locks and simulate conditions such as permission denial, an unexpected release, and requests that finish late.

The Linux runner has no audio output for Firefox. Its audio test renders the waves in memory with `OfflineAudioContext` and checks for nonzero samples on both manual stop and expiry. A separate test simulates a stalled audio request and checks that the timer keeps running.

Use `npm run lint:fix` and `npm run format` for automatic fixes. Run `npm run check` before pushing.

## Review a visual change

Each browser checks the paused intro at every configured size. The sunrise must stay centered above the lake and the skip button must cover the screen.

The remaining layout tests check spacing, overflow, and button hit targets. They capture the timer and fishing views with reduced motion and a fixed clock.

CI compares both views against [the references](../tests/layout/snapshots) for that browser and viewport.
Playwright retries a mismatched frame so the browser can finish rendering.
The comparison allows a single differing pixel because Chromium can draw an artwork edge slightly differently on ARM and x86.
A missing reference or a persistent larger difference fails the check.

Local `npm run check` captures the same views. To compare pixels with the fonts and browsers used by CI, start Docker and run the following commands from the repository root.

```sh
npm run test:visual
npx playwright show-report
```

Review the expected image, actual image, and highlighted differences. For an intentional change, limit the update to the affected sizes. For example, to accept changes at the narrow landscape breakpoint, run

```sh
npm run test:visual -- --grep '449×390|450×390' --update-snapshots=changed
npm run test:visual
```

For a new size, add it to the appropriate browser spec and use `--update-snapshots=missing`. Inspect the new images and commit them with the change. Only the built site is deployed.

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
