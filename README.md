# AppLab — catch the AI's mistake

A short, mobile-first web game that teaches non-technical adults one skill: **checking what an AI builds for you**.

**▶ Play: https://oguzhanturkmen09.github.io/applab/**

Interface language: Turkish. Takes a few minutes; progress needs no account.

## The idea

You play a small-business app builder. A customer orders an appointment app (for a hair salon, a clinic or a gym). You write the request, the "AI" builds it, and you have to **check whether it really works** — instead of trusting that it looks right.

Each chapter is one realistic failure that looks fine on the surface:

| Chapter | The AI's mistake | What you learn to check |
|---|---|---|
| 1 | Appointments disappear when the page is refreshed (data kept in memory, in this phone only, or in a shared place) | Does the record survive a refresh and show on another device? |
| 2 | Two appointments are booked, but one is missing from the saved records | Is the record stored, or does it only appear on screen? |
| 3 | The same time slot is confirmed for two people | Is the second request rejected for a taken slot and accepted for a free one? |

The game opens with a choice: launch the app the AI says is ready, or try it first. Launching blind shows the next morning's complaints and costs a life; then you rewind and test it yourself.

Every chapter has five steps: catch the problem, find the evidence in the app's behind-the-scenes log, write a precise request (four parts: what you want, how it should work, two checks), choose a solution, and see the verdict with the reason. The wrong options are plausible ones, not obvious jokes. Each chapter has **3 lives**: a wrong log row, a failed request or a wrong solution costs one, and losing all three restarts the chapter.

After chapter 3 an optional screen names two full-version cases and asks whether the player would pay for them ("Evet, tam sürüm için öderim" / "Fiyata göre düşünürüm" / "Hayır"). No price is shown, nothing is charged and no data leaves the page.

## Highlights

- **No dependencies, no build, no network.** Three static files: `index.html`, `app.js`, `styles.css`.
- **Everything runs in the browser.** `localStorage` keeps a flag for the intro and, after the full-version question, a small test summary on that phone only: `applab-test-ozeti` (latest) and `applab-test-ozetleri` (last 50). The summary holds the answer, the business picked, whether the app was launched untested, mistakes and restarts per chapter. A tester can read it under "Test özeti" on the last screen or with `applabTestOzeti()` in the browser console.
- **Works on older iPhones.** No `Object.hasOwn`; the code uses `Object.prototype.hasOwnProperty.call`.
- **Two embedded fonts.** Body text uses [Onest](https://github.com/google/fonts/tree/main/ofl/onest) and headings use [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) (both SIL Open Font License 1.1). Each is subset to Turkish and embedded in `styles.css`, so they need no network and no extra file.
- **Built for small screens.** Phone-first layout, 44 px minimum touch targets, and motion that respects `prefers-reduced-motion`.
- **Accessible structure.** Screens use labelled sections, one progress bar with ARIA values, lives announced as an image label, and focus moves to each new screen's title.
- **Explains every choice.** Right and wrong options both get a short reason, so the game teaches the check, not just the answer.

## Run locally

Open `index.html` in a browser, or serve the folder with any static server (for example `python3 -m http.server`).

## Status

Prototype with three free chapters. Hosted on GitHub Pages from the `main` branch.
