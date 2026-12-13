# AppLab — set up your salon app, release it and improve it

A short, mobile-first game in Turkish. You own a hair salon. An AI builds your booking app and says it is ready. You decide when customers see it, then add two features that real customers ask for. The game teaches one habit: when the AI says “it works” or “I fixed it”, try the same thing again yourself.

[Play the published version](https://oguzhanturkmen09.github.io/applab/) · GitHub Pages serves `main`. To test a pilot branch, run that checkout locally.

## The journey

1. **Setup (two taps).** Name the salon (Köşe Kuaför, Makas Atölyesi or Saç Durağı) and pick the colour of the inner salon app (Mor, Lacivert or Zümrüt). The name and colour only label the app.
2. **First release.** The AI says the booking app works. The player chooses **Yayına al** or **Önce kendim deneyeyim**. Both choices look the same. A blind release shows the next morning, when two customers cannot find their bookings, and the player rewinds to try first.
3. **Chapter 1 · A missing appointment.** Add a booking, refresh or open it on the salon’s phone, find the lost record behind the scenes, ask for the right fix, then repeat both checks.
4. **Live moment 1.** Duru, the first customer, books for today and tomorrow and asks to cancel only today. One tap asks for the cancellation feature.
5. **Chapter 2 · Duru’s cancellation.** Cancel today and check that tomorrow is still there. A correct result is approved; reporting it as a bug is an unnecessary report.
6. **Live moment 2.** The cancellation is live. Elif holds 10:30 and Can asks for the same time. One tap asks for double-booking protection.
7. **Chapter 3 · One chair, two customers.** Elif holds 10:30 and Can asks for a time. The player tries the taken slot and the free slot. Expected answers come from the calendar as it was before each try, and a slot that was never tried never counts as refused. After the first fix the player marks the wrong answer in a two-row table (“Hangi yanıt hatalı?”) and sends a ready-made request. If the player tries only the free slot and it is refused, the game says so and asks for the taken slot too; this is a guide, not a mistake. After the second fix, both slots are tried again before approval. The flawless path takes at most 11 taps.
8. **Result.** A personal recap of three things the player did, then an optional replay with new names and a random hidden fix, or **Geç**. A separate optional question asks about new chapters. The final card shows the salon as live and can be shared.

Each top row carries one badge for the app on screen, with a short note on its own line: **TASLAK** · Henüz yayında değil, **CANLI** · Müşterilere açık, **GÜNCELLEME** · Deneme kopyası, or **TEKRAR** · Deneme kopyası in the optional replay. Setup and the closing question carry no badge. Wrong approvals in chapter 3 show what the customer would have experienced. Hints only appear on request.

## Sharing

Sharing is optional and only on the final card. The only text the game can share is “AppLab’de {salon} için randevu uygulamamı kurup yayına aldım!”. The game uses the browser’s share sheet where it exists, otherwise the clipboard. If both fail, it shows the text in a field to copy by hand. Nothing about the share is stored, and the player chooses the destination.

## Run the pilot

Serve this folder with a static server, for example `python3 -m http.server 8000`, then visit [localhost](http://localhost:8000/). The game needs only `index.html`, `app.js` and `styles.css`. No build, account, external libraries or third-party requests. [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) and [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) are embedded in the stylesheet under the SIL Open Font License 1.1. It works without `Object.hasOwn` or CSS `:has()`, so older iOS Safari versions can run it, and it respects reduced motion.

Use a fictional customer name.

## Read the pilot results

Open **Pilot kaydı** on the last screen for a short summary. In the browser console, `applabTestOzeti()` returns up to 50 sessions for the current origin and `applabKapiSayac()` returns the answer counts. Only tapping **Başla** starts a session. Reloading the cover or returning home leaves existing records untouched. The game updates `applab-test-ozeti` and the matching entry in `applab-test-ozetleri` in local storage as the session progresses.

The version is `2026-12-13-v4.1`. The record keeps the same 24 fields as v4 and adds none. Chapter 3 decisions changed in v4.1, so compare chapter 3 results only within one version. The salon name, colour, customer name, any typed text and anything about sharing never enter these records. The preparation wait dropped from 2.2 to 1.2 seconds, so compare first-decision times only within one version.

| Field | Meaning |
|---|---|
| `ilkKontrolSaniye` | Seconds from **Başla** to the first release decision (**Yayına al** or **Önce kendim deneyeyim**). Written once. |
| `ilkYayinKarari` | `hiç denemedi` (released from the ready screen), `denedi ama doğrulamadı` (added a booking, then released) or `doğruladı` (first real refresh or salon-phone check). Choosing to try first leaves it `null` until one of these happens. Never changes after that. |
| `testEtmedenYayin` | `true` for the first two classes, `false` for `doğruladı`, `null` while undecided |
| `ipucuSayisi` | Explicit hint requests only. Wrong attempts, automatic notes and the rewind do not count. |
| `bolumler[].kararlar` | Decisions with version, attempt and hint use. Release buttons, feature requests and live moments write no decision. |
| `anaOyunSaniye` | Seconds from **Başla** to the recap, including both live moments and any rewinds; excluding the optional replay, the question and sharing |
| `sonAdim` | Last screen reached, for example `b1-live.live` or `gate.end` |
| `devamTercihi` | Selected replay (`tekrar`) or skipped (`gec`) |
| `devamBasladi`, `devamTamamlandi`, `devamYaridaGecti` | Tried a slot, submitted a verdict, or left the replay early |
| `yeniVakaSorusuGoruldu`, `yeniVakaIlgisi` | Reached the question and answered yes (`evet`), no (`hayir`) or skip (`gec`). An unanswered question remains `null`. These answers do not measure willingness to pay. |

Results stay on the device. If browser storage is blocked, the game still runs and the summary shows that saving failed.

## Tests

- `node tests/logic.test.js` checks the game rules, the decision table and the measurement fields without a browser.
- `node tests/e2e.js [folder]` plays a careful, a hasty and a “add a booking, then release” path at 360×640, 375×700 and 390×844 with reduced motion, the careful path again with normal motion, and one run with storage blocked. Before every tap it checks that the control is fully inside the screen and its scroll area. It also counts taps on the careful path with normal motion and a ready-made name: at most 17 to the first live screen, 22 to the second, 35 to the recap and 11 inside chapter 3. It fails on console errors, any request outside the three files, horizontal overflow, touch targets under 44 px, a progress bar that moves back, missing Turkish glyphs, record leaks or a price on screen. Sharing runs against fake browser functions; nothing is sent. It needs Playwright and Chromium (`CHROMIUM_PATH` can point to a local binary). Screenshots go to `docs/v4-ekranlar/`, one folder per size (every step of all three paths at 390×844, the key screens at 360×640 and 375×700), with the fit measurements in `olcumler.json`. The committed PNGs were reduced to 256 colours afterwards to keep the repository small; the test writes full-colour files. The game itself still has no dependencies.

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
