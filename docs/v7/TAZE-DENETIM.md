# AppLab v7 · Bölüm 1 — Bağımsız Taze Kod ve Tasarım Denetimi

- **Denetim Tarihi:** 30.12.2026
- **Denetlenen Dal / Commit:** `gemini/v7-bolum1` (`3e49359`, taban: `main` `8b3d52e`)
- **Denetçi Rolü:** Bağımsız salt okunur kod ve tasarım denetçisi (uygulama koduna dokunulmamıştır)
- **Bağlayıcı Referanslar:** `../ref/applab-v7-plan.md` (V7-01..V7-08, 12 DoD kapısı) > `../ref/brief-v7-kodlama.md` > `../ref/ai-workspace-design/{rules.md, anti-patterns.md, review-checklist.md}` > `DESIGN.md` > `docs/v7/PLAN.md` > `docs/v7/ILK-KULLANICI-SIMULASYONU.md`
- **Doğrulanan Test Koşuları (Denetim Sırasında Yeniden Çalıştırıldı):**
  - `node tests/logic.test.js` → **17/17 geçti** (`en kısa: 17`, `tipik: 19–21`, `yazma alanı: 1 / çiple 0`, `çıkmaz: 0`)
  - `node tests/e2e.js` → **13/13 geçti** (`390×844` ve `360×640` 4 kural yolu, zor durumlar, klavye açık `390×464` & `390×400`, `prefers-reduced-motion: reduce`, `0` dış istek, `0` konsol hatası)
  - Bağımsız canlı Chromium ölçümleri: tüm palet çiftleri için kesin WCAG 2.2 kontrast hesabı, `360×640` 4 hizmet + 28 karakter + manuel paylaşım yedeği, `360×352` (%55 klavye açık) ve `04c2` kutu aralık ölçümleri.

---

## 1. Bulgular (BLOCKER / MAJOR / MINOR)

### BLOCKER (0 adet)

Akışı bozan, çökme/çıkmaza sokan, yatay taşma veya dış ağ isteği/analitik/yanlış çekirdek iş mantığı üreten **BLOCKER bulunmamıştır.**

---

### MAJOR (5 adet)

#### [MAJOR-1] WCAG 2.2 1.4.3 Metin Kontrastı İhlali — `.head-tag` Sürüm Rozeti (`4,30:1` ve `3,89:1` < `4,5:1`)
- **Kanıt:** `styles.css:251-263` (`.head-tag`), `styles.css:15` (`--salon: #1F6F54`), `styles.css:227` (`kiremit: #B84A39`), `index.html:32`, `app.js:835`; tüm ekran görüntüleri `docs/v7-ekranlar/390x844/01-kapak.png` .. `06b-serbest-deneme.png` ve `docs/v7-ekranlar/360x640/01-kapak.png` .. `06b-serbest-deneme.png`.
- **Sorun:** `.head-tag` rozeti (`Örnek · v1`, `v1`, `v2`, `v3`, `Bölüm 1 · v3`) `12px / 700` boyutunda `#FFFFFF` metni `background: rgba(255, 255, 255, 0.16)` üzerine yazar (`12px` kalın yazı büyük metin eşiği olan `18,5px` kalın ölçüsünün altındadır, bu nedenle **4,5:1** zorunludur):
  - Varsayılan **Adaçayı (`#1F6F54`)** üzerinde birleşik zemin `#43866F` olur → kontrast **4,30:1** (**KALIR**). Bu rozet kapaktan finale her ekranda görünür.
  - **Kiremit (`#B84A39`)** üzerinde birleşik zemin `#C36759` olur → kontrast **3,89:1** (**KALIR**).
  - Ek olarak rozet kenarlığı (`rgba(255, 255, 255, 0.34)`) Adaçayı'nda **2,04:1**, Kiremit'te **1,84:1** kontrasttadır.
- **İhlal Edilen Kural:** `rules.md` (*"gövde metni en az 4,5:1... Eşikler yuvarlanmaz: 4,49:1 geçmez"*), `review-checklist.md`. (`tests/e2e.js:272` yalnızca ana başlık kontrastını ölçtüğü için bu hatayı kaçırmıştır.)
- **Önerilen Düzeltme:** `.head-tag` zeminini açık saydam yerine koyu saydam (`rgba(23, 25, 31, 0.24)`) veya şeffaf zemin + yüksek kontrastlı kenarlık (`rgba(255, 255, 255, 0.75)`) yapmak; böylece beyaz metin kontrastı Adaçayı'nda `≥ 6,07:1`, Kiremit'te `≥ 5,15:1` olur.

#### [MAJOR-2] WCAG 2.2 1.4.3 Metin Kontrastı İhlali — Kiremit Temasında `--salon` / `--salon-soft` Etiketleri (`4,46:1` < `4,5:1`)
- **Kanıt:** `styles.css:227` (`.phone[data-salon-color="kiremit"] { --salon: #B84A39; --salon-soft: #F8ECEA; }`), `styles.css:766-779` (`.book-saved-badge`, `12px / 700`), `styles.css:928-933` (`.takeaway-label`, `12px / 700`).
- **Sorun:** Kullanıcı 5 izinli renkten **Kiremit**'i seçtiğinde, `03b` ekranındaki `Kaydedildi` rozeti (`.book-saved-badge`) ve `06` final ekranındaki `Aklında kalsın` etiketi (`.takeaway-label`) `#B84A39` metni `#F8ECEA` zemin üzerinde `12px` olarak çizer. Kesin WCAG 2.2 kontrast oranı **4,46:1**'dir.
- **İhlal Edilen Kural:** `rules.md` (*"Eşikler yuvarlanmaz: 4,49:1 geçmez"*), `review-checklist.md`.
- **Önerilen Düzeltme:** Kiremit için `--salon-soft` değerini açmak (`#FDF6F5` → `4,82:1`) veya `.book-saved-badge` / `.takeaway-label` için koyulaştırılmış metin tonu / `var(--ink)` kullanmak.

#### [MAJOR-3] `width` Özelliği Üzerinden Animasyon Anti-Pattern İhlali (`.progress span`)
- **Kanıt:** `styles.css:311` (`transition: width 200ms ease;`) ve `app.js:1430` (`byId("progress-fill").style.width = prog.pct + "%";`).
- **Sorun:** İlerleme çubuğu her ekran geçişinde GPU-dostu `transform: scaleX(...)` yerine layout/reflow tetikleyen `width` özelliğiyle canlandırılmaktadır.
- **İhlal Edilen Kural:** `anti-patterns.md` (*"Width, height, margin canlandırmak | Takılır | Yalnız transform ve opacity | **MAJOR**"*), `rules.md` (*"Yalnız `transform` ve `opacity` canlandırılır; width, height, margin, blur ve gölge canlandırılmaz"*), `review-checklist.md` (*"Hareket yalnız transform ve opacity ile, 100-400 ms"*).
- **Önerilen Düzeltme:** `.progress span` için `width: 100%; transform-origin: left center; transition: transform 200ms ease-out;` kullanıp `app.js:1430`'da `style.transform = "scaleX(" + (prog.pct / 100) + ")"` uygulamak.

#### [MAJOR-4] `05c1` Onay Ekranında Anlamca Ters Düşen Kullanıcı Yönergesi
- **Kanıt:** `app.js:1617-1620` (`"Yanlış iptali önlemek için Onayla'ya bas."`); ekran görüntüleri `docs/v7-ekranlar/390x844/05c1-dogrula-iptal-onay.png`, `docs/v7-ekranlar/360x640/05c1-dogrula-iptal-onay.png`, `docs/v7-karsilastirma/05c1-dogrula-iptal-onay.png`.
- **Sorun:** İlk kullanıcı simülasyonunda da duraksamaya yol açtığı doğrudan doğrulanmıştır: *"Yanlış iptali önlemek için Onayla'ya bas."* cümlesi mantıksal olarak tersine kurulmuştur — `Onayla`'ya basmak yanlış iptali önlemez, iptali **gerçekleştirir**. Yanlış iptali önleyen mekanizma ikinci onay adımının varlığıdır. (Mockup kaynaklı olsa da gerçek bir metin/durum tutarsızlığıdır.)
- **İhlal Edilen Kural:** Tutarsız metin/yönerge hatası (`DoD #2`, `rules.md` Metin ilkesi).
- **Önerilen Düzeltme:** Örn. `"Onay adımı yanlış iptali önler; Ayşe'nin iptalini tamamlamak için Onayla'ya bas."`

#### [MAJOR-5] `04c2` Ekranında Ölü Tıklanabilir `<button>` Öğeleri ve `360×640`'ta Gereksiz `4px` Kutu Sıkışması
- **Kanıt:**
  - `app.js:1084-1102` (`renderConflictVerifyPhone`) ve `app.js:448` (`if (state.screen !== "04c") return false;`).
  - `styles.css:1291-1292` (`.slot-grid.is-result-grid { gap: 4px; padding: 4px 12px 4px; }`).
  - Ekran görüntüleri: `docs/v7-ekranlar/360x640/04c2-dogrula-cakisma-sonuc.png`, `docs/v7-ekranlar/360x640/04c2-dogrula-cakisma-sonuc-gizle.png` (canlı Chromium ölçümü: `rowGap: 4px`, `colGap: 4px`, `sbOverflowY: 0`).
- **Sorun:**
  1. `04c2` sonuç ekranında (`isResult === true`) 5–6 saat kutusunun tamamı hâlâ etkin `<button type="button" data-verify-slot="...">` olarak çizilir (`disabled` değildir, `cursor: pointer` gösterir ve klavye ile odaklanır), ancak dokunulduğunda `tapConflictVerifySlot` sessizce `false` döner — kullanıcıya ve ekran okuyuculara çalışan düğme gibi sunulan **ölü etkileşim öğeleridir**.
  2. `360×640`'ta `styles.css:1292` bu ızgaranın boşluğunu `8px`'ten **`4px`'e** sıkıştırır. İlk kullanıcı simülasyonunda bu daralma *"üst ve alt sıra sıfıra sıfır değiyor"* algısı yaratmıştır. Oysa `360×640/04c2-dogrula-cakisma-sonuc.png`'de Zeynep'in alıntısının altında ~60 px kullanılmayan beyaz alan vardır; `4px`'e düşürmek gereksizdir ve `rules.md`'nin çerçeveli öğeler arası boşluk ilkesiyle çelişir.
- **Önerilen Düzeltme:** `04c2` (`isResult`) durumunda saat kutularını `03b`/`04b`'deki gibi tıklanabilir olmayan `<div>` (`is-preview-slot`) olarak çizmek (veya `disabled` yapmak) ve `styles.css:1292`'deki `.slot-grid.is-result-grid` kuralında `gap: 8px` değerini korumak.

---

### MINOR (11 adet)

1. **[MINOR-1] Kapak/telefon çerçevesi alt köşesinde "koyu yeşil kenar taşması" algısı (Doğrulandı — CSS hatası değil):** `docs/v7/ILK-KULLANICI-SIMULASYONU.md`'de gözlenen ince koyu yeşil kenar (`docs/v7-ekranlar/390x844/01-kapak.png`), bir CSS taşması değil `styles.css:214` (`box-shadow: 0 5px 0 var(--salon);`) ve `DESIGN.md:53` (*"5 px salon ofseti"*) tasarım kararının birebir uygulamasıdır (`docs/v7-karsilastirma/01-kapak.png` ile teyit edildi). Ancak ilk kullanıcıda görsel taşma yanılsaması doğurduğu için v8'de köşe yumuşatması/gölge oranı gözden geçirilebilir.
2. **[MINOR-2] `02b` önizleme telefonunda tıklanamayan yeşil "Randevuyu al" şeridi (`app.js:889`, `styles.css:628-631`, `02b-kurulum-dolu.png`):** Salon adı girilince `<div class="salon-go-preview is-active">` koyu yeşil + beyaz metne dönerek alttaki sarı ana CTA ile yarışan tıklanabilir düğme izlenimi veriyor (mockup `docs/v7-karsilastirma/02b-kurulum-dolu.png` ile uyumlu olduğu için MINOR; v8'de önizleme tonunda bırakılması önerilir).
3. **[MINOR-3] `.phone-notice` `border-radius: 12px` sol şerit eğriliği ve `03b` mesaj tekrarı (`styles.css:636`, `app.js:972-1015`, `03b-ilk-musteri-alindi.png`):** `.phone-notice` dört köşede `12px` yarıçap kullandığı için `4px` sol şeridi yay `(` biçiminde eğiliyor; hemen altındaki `.phone-next-step` (`border-radius: 0 10px 10px 0`) ise düz sol şerit çiziyor. Ayrıca `03b`'de "İlk randevu kaydedildi" bilgisi 3 kez tekrar ediyor ve AppLab yönlendirme metni salon ekranının içine giriyor (V7-03 doldurma kararının yan etkisi; v8'de `border-radius: 0 12px 12px 0` ve daha doğal salon içi özet önerilir).
4. **[MINOR-4] `04c2` Kilitle yolunda Zeynep'in seçtiği `15:30` vurgulu değil ve `Randevular` sekmesinde yok (`app.js:1086`, `1058-1069`, `04c2-dogrula-cakisma-sonuc.png`):** Gizle yolunda `✓ 15:30` yeşil vurgulanırken Kilitle yolunda Zeynep *"ben de 15:30'u seçtim"* dese de `15:30` vurgusuz kalıyor; `Randevular` sekmesine geçilince de yalnızca Selin listeleniyor (mockup ile aynı; v8 cilası).
5. **[MINOR-5] `05a` karakter sürekliliği (Zeynep → Ayşe 15:30), sabit `08:12` saati ve yapay müşteri cümlesi (`index.html:92`, `app.js:1607`, `05a-aksaklik-iptal.png`):** `04a` ve `05a` aynı `08:12` saatini gösteriyor; `04c2`'de Zeynep'in seçtiği `15:30` bir sonraki adımda Ayşe'ye geçiyor ve Ayşe *"saat de başkasına açılmıyor"* gibi geliştirici perspektifli bir cümle kuruyor (mockup/v7 tasarım kapsamı; v8'de güncellenebilir).
6. **[MINOR-6] `05c1` ve `06-free` onaylı iptalde "Vazgeç" düğmesi yok ve `Onayla` yıkıcı eylemi pozitif salon yeşilinde (`app.js:1168-1174`, `1228-1236`, `styles.css:794-798`):** Yanlışlıkla `İptal et`'e basan kullanıcı `06-free`'de aynı satırda vazgeçmek için sekme değiştirmek zorunda kalıyor (v7 tasarım kapsamı; v8 iyileştirmesi).
7. **[MINOR-7] `05c2` varsayılan sekmede `15:30`'un yeniden açıldığını görsel olarak göstermiyor ve iptal kıyası yok (`app.js:1119-1197`, `05c2-dogrula-iptal-sonuc.png`):** `Randevu al` sekmesine geçilince `15:30` yeşil `✓` ile gerçekten açık görünüyor, ancak varsayılan `Randevular` sekmesinde yalnız metinle söyleniyor; iptal adımında müşteri tepkisi/kıyas bulunmuyor (V7-05 kapsamı; v8 iyileştirmesi).
8. **[MINOR-8] Açık Risk (v7 tasarım kararı) — "AI yönlendirme" yerine "2 şıklı sihirbaz" hissi (`docs/v7/ILK-KULLANICI-SIMULASYONU.md` Bölüm 4):** `applab-v7-plan.md` Risk #1'de öngörülen bu algı ilk kullanıcı simülasyonunda doğrulandı; v7'de 0 yazma yükü kararı gereği kabul edilmiş bir kısıttır, v8 için izlenmelidir.
9. **[MINOR-9] Ölü CSS sınıfı `.is-dense-preview` ve `--font` fallback'inde `Roboto` (`app.js:870`, `styles.css:20`):** `app.js:870` 3+ hizmette `.salon-body`'ye `is-dense-preview` ekliyor ancak `styles.css`'de karşılığı yok. `styles.css:20` `--font` fallback listesinde `Roboto` geçiyor (gömülü `Jakarta` nedeniyle kullanılmasa da `rules.md` temizliği için kaldırılabilir).
10. **[MINOR-10] `360×640` `06-free` ekranında 4 hizmet seçiliyken `10px` iç dikey kaydırma (`styles.css:1265-1290`, canlı ölçüm: `sbOverflowY: 10`):** Normal 2 hizmette taşma `0`; ancak 4 hizmette `.salon-body` içinde `10px` kaydırma oluşuyor (`overflow-y: auto` olduğundan düğme erişilebilir, dış sayfada taşma `0`).
11. **[MINOR-11] `DESIGN.md` krom rengi sınırı ve E2E kontrast testi kapsamı (`styles.css:333, 1027, 1051, 1072, 1091`, `tests/e2e.js:272`):** Dış AppLab kromundaki `.ai-band.is-ready`, seçili çipler, `.confirm-line` ve `.share-status` sabit `var(--salon)` (`#1F6F54`) kullanıyor (`mockup-tur3` ile uyumlu ama `DESIGN.md`'deki *"AppLab kromuna taşmaz"* cümlesiyle çelişiyor; ayrıca Kiremit/Gece seçilince telefon içi ile dış onay satırı farklı renk oluyor). `tests/e2e.js:272` yalnızca ana başlıkları kontrol ettiği için `MAJOR-1` ve `MAJOR-2`'yi yakalayamamıştır; tüm görünür metin düğümleri kontrast taramasına eklenmelidir.

---

## 2. Backlog Uyumu Özeti (V7-01 .. V7-08)

| Madde | Durum | Kanıt ve Not |
| --- | --- | --- |
| **V7-01 · Kapak** | **Kısmen** *(MAJOR-1)* | `390×844` (boşluk `16px ≤ 32px`) ve `360×640` tek ekrana sığıyor; `"Yazı yazmadan"` doğal ifade eklendi; yer tutucu `= 0`. Ancak `.head-tag` (`Örnek · v1`) kontrastı `4,30:1` (**MAJOR-1**). |
| **V7-02 · Kurulum & Canlı AI Bandı** | **Kısmen** *(MAJOR-1)* | Yer tutucu yok, boşta `"Randevu Uygulaması · v1"`, pasif neden görünür, `2–28` kar. ve `ç/ş/ğ` kabul, `<16 ms` güncelleme, `≥44×44 px`, klavye açık `390×464`/`390×400`/`360×352` tam erişilebilir. `.head-tag` kontrastı (**MAJOR-1**). |
| **V7-03 · İlk Müşteri** | **Kısmen** *(MAJOR-1, 2)* | Serbest müşteri metin kutusu `= 0` (yalnız `Selin/Kerem/Deniz`), pasif neden var, `03b` telefonu dolu (randevu + başarı + sonraki adım + kalan 5 saat). Kiremit'te `.book-saved-badge` `4,46:1` (**MAJOR-2**), `.head-tag` (**MAJOR-1**). |
| **V7-04 · Çakışma & Kıyas** | **Kısmen** *(MAJOR-1, 5)* | Dinamik saat/müşteri, suçlamayan `"Hata yapmadın"`, `lock`/`hide` farklı tepkiler, çalışan kıyas aç/kapat ve seçimin korunması tam. Ancak `04c2`'de ölü `<button>`lar ve `360×640` `4px` sıkışma (**MAJOR-5**), `.head-tag` (**MAJOR-1**). |
| **V7-05 · İptal** | **Kısmen** *(MAJOR-1, 4)* | `cancelTime` çakışma koruması (`15:30` → `17:00`), tek tık ve 2 adımlı onaylı iptal, `05c2`'de eski yönerge yok, `Randevu al` sekmesinde saat gerçekten açılıyor. Ancak `05c1`'de ters yönerge metni (**MAJOR-4**), `.head-tag` (**MAJOR-1**). |
| **V7-06 · Final, Serbest Deneme & Paylaşım** | **Kısmen** *(MAJOR-1, 2)* | Yalnız seçili hizmetler, 2 kural ve `"Aklında kalsın"`; alt bölüm 2 satır, `"Yakında" = 0`; serbest denemede 4 kural kombinasyonu gerçekten çalışıyor; dürüst paylaşım metni + 3 kademeli yedekleme tam. Kiremit `.takeaway-label` `4,46:1` (**MAJOR-2**), `.head-tag` (**MAJOR-1**). |
| **V7-07 · Teknik Borç** | **Kısmen** *(MAJOR-3)* | `draw()` bağlam gizleme hatası silinmiş; taşma `= 0`; `360px` `"14:00 Dolu"` tek satır (`91px`); dış istek `= 0`; `Object.hasOwn` / `:has()` / `localStorage` / analitik `= 0`. Ancak `.progress span` `width` animasyonu (**MAJOR-3**). Not: Bilgi Bankası (KB) kampanya eşlemesi depo dışı dosyada olduğu için Game PO/KB senkronizasyonu olarak açık kalır (`docs/v7/PLAN.md:32`). |
| **V7-08 · İlerleme Göstergesi** | **Tam** | 5 adımlı yapı (`04*` Adım 3/5, `05*` Adım 4/5, `06` Adım 5/5); her ileri ekran geçişinde hem yüzde (`12% → 100%`) hem adım etiketi değişiyor (4 kural yolunda doğrulandı). |

---

## 3. 12 Zorunlu DoD Kapısı Denetim Tablosu

| # | Zorunlu Kapı | Geçti mi? | Kanıt / Gerekçe |
| --- | --- | --- | --- |
| 1 | **Akış metrikleri** (en kısa ≤18, yazma ≤1, çıkmaz=0, süre ≤4 dk) | **EVET** | En kısa `17` dokunuş, tipik `19–22`, yazma alanı `1` (çiple `0`), çıkmaz `0` (`tests/logic.test.js`, `tests/e2e.js`). |
| 2 | **Yer tutucu ve metin uyumu** | **HAYIR** | Yer tutucu ve tamamlanmış adım yönergesi `= 0`, ancak `05c1`'de anlamca ters yönerge var (`app.js:1619`, **MAJOR-4**). |
| 3 | **Pasif düğme neden metni** | **EVET** | Pasif olan tüm ekranlarda (`02a`, `03a`, `04b`, `04c`, `05b`, `05c`, `05c1`, `06-free`) görünür neden metni doğrulandı. |
| 4 | **Düzen** (`360×640` & `390×844` taşma=0, ≥44×44, 3 ikon + erişilebilirlik) | **HAYIR** | Yatay taşma `= 0`, tüm dokunma alanları `≥44×44 px`, yalnız 3 izinli SVG ikonu; ancak WCAG kontrast ihlalleri (**MAJOR-1**, **MAJOR-2**) ve `04c2` ölü `<button>`/`4px` sıkışma (**MAJOR-5**) mevcut. |
| 5 | **Klavye açık viewport** (`02a` giriş + telefon başlığı görünür) | **EVET** | `390×464` (~%55), `390×400` ve `360×352` (~%55) testlerinde telefon başlığı, giriş kutusu ve ana düğme görünür ve işlevsel. |
| 6 | **Hareket azaltma** (`prefers-reduced-motion` → `120 ms` solma) | **EVET*** | `prefers-reduced-motion: reduce` altında 3 imza animasyon `fade-in 120ms`, `.progress span` `transition: none` (`styles.css:1440-1452`, `tests/e2e.js`). *(Normal modda `width` animasyonu **MAJOR-3** olarak kapatılmalı.)* |
| 7 | **Sıfır dış istek** (ve sıfır analitik / GPO-152) | **EVET** | Kapaktan finale dış istek `= 0`, analitik `= 0`, `localStorage`/`sessionStorage = 0`, gömülü WOFF2 fontlar (`tests/logic.test.js`, `tests/e2e.js`). |
| 8 | **Bağımsız zor testler %100** | **EVET** | `tests/logic.test.js` `17/17` ve `tests/e2e.js` `13/13` bu denetimde yeniden çalıştırılıp geçti *(bkz. MINOR-11: kontrast taraması genişletilmeli)*. |
| 9 | **Taze denetim (BLOCKER=0, MAJOR=0)** | **HAYIR** | `0 BLOCKER`, **`5 MAJOR`**, `11 MINOR` tespit edildi. |
| 10 | **İlk kez açan simülasyonu** (5 sn + tek cümle testi) | **EVET** | `docs/v7/ILK-KULLANICI-SIMULASYONU.md` kodu görmeden tamamlanmış; 5 saniye ve tek cümle testi geçiyor. |
| 11 | **Game PO turu** | **BEKLİYOR** | Game PO'nun son sürümü kapaktan finale kendi oynaması ve onayı teslim sonrası kapıdır. |
| 12 | **Yayın sonrası dosya eşliği** | **YAYIN SONRASI** | Yalnız canlı yayın sonrası kontrol edilir. |

---

## 4. Özet Tablo ve Teslim Hükmü

| Kategori | Adet | Kısa Özet |
| --- | :---: | --- |
| **BLOCKER** | **0** | Çökme, çıkmaz, yatay taşma, dış istek, analitik veya çekirdek mantık hatası yok. |
| **MAJOR** | **5** | (1) `.head-tag` kontrastı `4,30:1` / `3,89:1` (`styles.css:251`), (2) Kiremit `--salon`/`--salon-soft` kontrastı `4,46:1` (`styles.css:227, 766, 928`), (3) `.progress span` `width` animasyonu (`styles.css:311`), (4) `05c1` ters yönerge metni (`app.js:1619`), (5) `04c2` ölü `<button>` + `360×640` gereksiz `4px` sıkışma (`app.js:1084`, `styles.css:1292`). |
| **MINOR** | **11** | Tasarım/metin cilası, v8 iyileştirmeleri, ölü sınıf temizliği ve E2E kontrast kapsamı. |
| **Teslim Hükmü** | **RED** | `DoD #9` (`MAJOR = 0`) sağlanmadığı için mevcut haliyle **RED**. Yukarıdaki **5 küçük ve cerrahi MAJOR** düzeltilip E2E + PNG'ler yenilendiğinde teslim **KABUL** eşiğine ulaşır. |
