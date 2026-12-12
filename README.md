# AppLab — check what the AI built

A short, mobile-first game in Turkish. You run a hair salon. An AI says the appointment app is ready. Try it, check the records and decide whether to release it.

[Play the published version](https://oguzhanturkmen09.github.io/applab/) · GitHub Pages serves `main`. To test a pilot branch, run that checkout locally.

## The three cases

| Case | What to check |
|---|---|
| A missing appointment | Does a saved booking survive a refresh and appear on the salon’s phone? Repeat both checks after the fix. |
| Duru’s cancellation | Cancel today’s booking and verify tomorrow’s appointment is still there. A correct result can be approved. |
| One chair, two customers | Try a taken slot and a free one. The first fix blocks both. After the second fix, check both slots again and open the original booking. |

Players can publish immediately and rewind after seeing the consequences. Hints guide the next check without resetting the chapter. The simulated app and the robot run entirely in the browser.

## Run the pilot

Serve this folder with a static server, for example `python3 -m http.server 8000`, then visit [localhost](http://localhost:8000/). The game needs only `index.html`, `app.js` and `styles.css`. No build, account, external libraries or third-party requests. [Onest](https://github.com/google/fonts/tree/main/ofl/onest) and [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) are embedded in the stylesheet under the SIL Open Font License 1.1.

Use a fictional customer name. After the personal recap, players can retry the last case with a randomly selected, undisclosed fix or choose **Geç**. A separate optional question asks about future cases. Either step can be skipped.

## Read the pilot results

Open **Test özeti** on the last screen for a short summary. In the browser console, `applabTestOzeti()` returns up to 50 sessions for the current origin. The game updates `applab-test-ozeti` and the matching entry in `applab-test-ozetleri` in local storage as the session progresses. Starting over creates a new session. Customer input stays out of these records.

| Field | Meaning |
|---|---|
| `ilkYayinKarari` | First release decision, preserved across retries |
| `bolumler[].kararlar` | Decisions with version, attempt and hint use |
| `anaOyunSaniye` | Elapsed seconds from opening the game to the recap, excluding optional replay and feedback |
| `devamTercihi` | Selected replay (`tekrar`) or skipped (`gec`) |
| `devamBasladi`, `devamTamamlandi`, `devamYaridaGecti` | Tried a slot, submitted a verdict, or left the replay early |
| `yeniVakaSorusuGoruldu`, `yeniVakaIlgisi` | Reached the question and answered yes (`evet`), no (`hayir`) or skip (`gec`). An unanswered question remains `null`. |

Use the session version to distinguish pilot records from earlier builds. Results stay on the device. If browser storage is blocked, the game still runs and the summary shows that saving failed.
