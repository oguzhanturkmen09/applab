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

Every chapter has five steps: take the order, discover the problem, write a precise request (four parts: what you want, how it should work, two checks), choose a solution, and see the verdict with the reason. After chapter 3 an optional "ready to pay?" screen asks whether you would use a full version; nothing is charged and no data leaves the page.

## Highlights

- **No dependencies, no build, no network.** Three static files: `index.html`, `app.js`, `styles.css`.
- **Everything runs in the browser.** The only thing stored is a flag that remembers you have seen the intro (`localStorage`).
- **Built for small screens.** Phone-first layout, 44 px minimum touch targets, and motion that respects `prefers-reduced-motion`.
- **Accessible structure.** Screens use labelled sections, a step/chapter progress indicator with ARIA labels, and focus moves to each new screen's title.
- **Explains every choice.** Right and wrong options both get a short reason, so the game teaches the check, not just the answer.

## Run locally

Open `index.html` in a browser, or serve the folder with any static server (for example `python3 -m http.server`).

## Status

Prototype with three free chapters. Hosted on GitHub Pages from the `main` branch.
