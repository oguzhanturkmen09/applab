# AppLab — check what the AI built

A short, mobile-first game in Turkish. You run a hair salon. An AI says the appointment app is ready. Try it, check the records and decide whether to release it.

[Play the published version](https://oguzhanturkmen09.github.io/applab/) · GitHub Pages serves `main`. To test a pilot branch, run that checkout locally.

The game opens with a two-step setup: name the salon and pick the app’s colour. The AI builds the booking part first and says it is ready. The next tap is the first release decision: release now, or try it first as a customer. Cancellation and the one-chair rule arrive later as updates to the live app.

## The three cases

| Case | What to check |
|---|---|
| A missing appointment | Does a saved booking survive a refresh and appear on the salon’s phone? Repeat both checks after the fix. |
| Duru’s cancellation | Cancel today’s booking and verify tomorrow’s appointment is still there. A correct result can be approved. |
| One chair, two customers | The chair’s day is always on screen. Try a taken slot and a free one. The first fix blocks both, so say which answer was wrong. After the second fix, try both slots again before approving. |

Players can publish immediately and rewind after seeing the consequences. Wrong approvals show what the customer would have experienced. Hints guide the next check without resetting the chapter. The simulated app and the robot run entirely in the browser.

## Run the pilot

Serve this folder with a static server, for example `python3 -m http.server 8000`, then visit [localhost](http://localhost:8000/). The game needs only `index.html`, `app.js` and `styles.css`. No build, account, external libraries or third-party requests. [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) and [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) are embedded in the stylesheet under the SIL Open Font License 1.1.

Use a fictional customer name. After the personal recap, players can retry the last case with a randomly selected, undisclosed fix or choose **Geç**. A separate optional question asks about future cases. Either step can be skipped.

## Read the pilot results

Open **Pilot kaydı** on the last screen for a short summary. In the browser console, `applabTestOzeti()` returns up to 50 sessions for the current origin. Only tapping **Başla** starts a session. Reloading the cover leaves existing records untouched. The game updates `applab-test-ozeti` and the matching entry in `applab-test-ozetleri` in local storage as the session progresses. Starting over creates a new session. Customer input stays out of these records.

| Field | Meaning |
|---|---|
| `ilkKontrolSaniye` | Seconds from **Başla** to the first release decision on the ready screen (**Yayına al** or **Önce kendim deneyeyim**) |
| `ipucuSayisi` | Explicit hint requests only. Incorrect attempts and the rewind do not count. |
| `ilkYayinKarari` | First release decision, preserved across retries |
| `bolumler[].kararlar` | Decisions with version, attempt and hint use |
| `anaOyunSaniye` | Elapsed seconds from tapping **Başla** to the recap, excluding optional replay and feedback |
| `devamTercihi` | Selected replay (`tekrar`) or skipped (`gec`) |
| `devamBasladi`, `devamTamamlandi`, `devamYaridaGecti` | Tried a slot, submitted a verdict, or left the replay early |
| `yeniVakaSorusuGoruldu`, `yeniVakaIlgisi` | Reached the question and answered yes (`evet`), no (`hayir`) or skip (`gec`). An unanswered question remains `null`. |

Use the session version to distinguish pilot records from earlier builds. Results stay on the device. If browser storage is blocked, the game still runs and the summary shows that saving failed.

## Tests

- `node tests/logic.test.js` checks the game rules and measurement fields without a browser.
- `node tests/e2e.js [folder]` plays a careful and a hasty path at 360×640, 375×700 and 390×844. It fails on console errors, external requests, horizontal overflow, touch targets under 44 px, a progress bar that moves back, missing Turkish glyphs or a price on screen. It needs Playwright and Chromium (`CHROMIUM_PATH` can point to a local binary) and saves 390×844 screenshots to `docs/v3-ekranlar/`. The game itself still has no dependencies.

## Embedded font licenses

<details>
<summary>Plus Jakarta Sans and Bricolage Grotesque · SIL OFL 1.1</summary>

Copyright 2020 The Plus Jakarta Sans Project Authors (https://github.com/tokotype/PlusJakartaSans)

Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.

</details>
