# AppLab v7 · Bölüm 1 Uygulama ve Mimari Planı

- **Tarih:** 30.12.2026
- **Dal / Taban:** `gemini/v7-bolum1` (taban: `main` `8b3d52e`, v6)
- **Bağlayıcı Öncelik Sırası:** `applab-v7-plan.md` > `mockup-tur3/` > `rapor-tur3.md` > `DESIGN.md` & `ai-workspace-design/*`
- **Hedef:** Canlı v6 akışını "sil, sonra ekle" yaklaşımıyla v7 Bölüm 1 akışına dönüştürmek; yalnızca 3 statik dosya (`index.html`, `styles.css`, `app.js`), sıfır dış istek, sıfır analitik (GPO-152), sıfır çıkmaz.

---

## 1. Mevcut v6 İncelemesi — "Sil, Sonra Ekle" Envanteri

Mevcut depo (`8b3d52e`) üç statik dosyadan oluşur: `index.html` (131 satır), `styles.css` (804 satır), `app.js` (1663 satır). v6 kodu doğal dil ayrıştırıcısı ve B1–B5 hata-düzelt sınav döngüsü üzerine kuruludur. v7'de bu omurganın üzerine yama yapmak yerine ilgili tüm v6 katmanları tamamen silinecek, yalnız temiz çekirdek kalıplar korunacaktır.

### 1.1 Silinecekler (Tamamen Kaldırılacak)

**`app.js` içinden silinecekler (~1.050+ satır):**
- **Türkçe serbest metin ayrıştırıcısı (NLP parser):** `KNOWN_SERVICES`, `GENERIC_SALON_NAMES`, `CHIP_SETUP`, `OUT_OF_SCOPE`, `UNRECOGNIZED_SETUP`, `NAME_UNREADABLE`, `WHISPER`; `parseDuration`, `knownService`, `isGenericSalonLabel`, `formatSalonCandidate`, `trimTrailingServiceClause`, `parseSalonName`, `extractSalonName`, `extractColor`, `pushRemoval`, `extractRemovals`, `stripRemovalPhrases`, `isOutOfScope`, `isOutOfScopeChunk`, `extractServices`, `parseSetup`, `applySetup`, `setupMessage`, `wantsCancel`, `wantsStylist`, `wantsChair`, `wantsFix`.
- **Eski B1–B5 durum makinesi ve sahte bozuk düğme tuzakları:** `b1..b5` bölüm yapısı, `TIMES_B5`, `BUSY_B5`, `FREE_B5`, `STYLISTS` (`Murat`, `Ece` — Bölüm 1 kapsamı dışıdır), `COPY`, `NOTES`, `FEEDBACK`, `EXAMPLES`.
- **Hata/tuzak bayrakları ve zamanlayıcı sabitleri:** `features.cancelWorks`, `features.stylists`, `features.cancelFreesSlot`, `features.chair` (`"off" | "broken" | "fixed"`), `ghosts[]`, `brokenTaps`, `needsFix`, `triedBusy`, `triedFree`, `checkedSlot`, `cancelledOnce`, `whisper`, `hint`, `noteFolded`, `HINT_DELAY_MS`, `UPDATE_MS`.
- **Eski geçiş fonksiyonları:** `applyInstruction`, `applyFeature`, `featureMismatchMessage`, `goTry`, `nextFeature`, `openToCustomers` (erken açılış kilit ekranı tuzağı), `enterChapter`, `resume`, `openChange`, `markBroken`, `hasGhost`, `anyOccupied`.
- **`draw()` içindeki bağlam gizleme hatası (V7-07):** `byId("guide-sub").hidden = true;` ve `byId("need-line").hidden = true;` satırları her ekranda alt bağlam metinlerini zorla gizliyordu; tamamen kaldırılacak.
- **Serbest metin çekmecesi ve müşteri metin girişi bağları:** `direct-tools`, `ready-tools`, `need-tools`, `try-tools`, `changeOpen`, `needOpen`, `syncApply`, `clearInputs`, `featureLine`, `keydown` Enter yönlendirmesi; `renderBook` içindeki `<input class="salon-input" data-customer="true">` ve buna bağlı `input` dinleyicisi (V7-03: müşteri adı için serbest metin kutusu = 0).
- **Eski yer tutucu ve final kartı kodları:** `"Salonun"`, `"Salon adın burada görünecek."`, `renderShareCard` içindeki `Kuaförler` ve eski `Eklediklerin` bloğu, `b2`'deki `again-btn` ("Yeni randevu"), eski sabit kurallı `useApp()`.

**`index.html` içinden silinecekler:**
- Boş kapak telefonu (`Salonun`, `Salon adın burada görünecek.`) ve eski kapak metinleri (`Kendi salon uygulamanı kur.`, `Başla`).
- `#need-line`, `#whisper`.
- Dört eski serbest metin çekmecesi (`#direct-tools`, `#ready-tools`, `#need-tools`, `#try-tools`) ve tüm `<input placeholder="...">` öznitelikleri.
- Ad-hoc alt düğmeler (`#again-btn`, eski `#card-btn`, `#restart-btn`, `#share-button` yığını).

**`styles.css` içinden silinecekler:**
- Sabit kapak telefonu yüksekliği ve ölü sarı boşluk yaratan kurallar (`.cover .phone-hero { height: 320px; margin-top: auto; }` ve 360px / 700px altındaki `280px` / `240px` kuralları).
- Yer tutucu stilleri (`.salon-name.is-placeholder`, `.phone-empty`).
- Eski serbest metin çekmecesi ve kuaför stilleri (`.ask-row`, `.examples`, `.example`, `.ready-tools`, `.need-tools`, `.try-tools`, `.direct-tools`, `.change-box`, `.salon-input`, `.need-line`, `.need-from`, `.need-text`, `.whisper`, `.stylist-grid`, `.stylist`, `.final-stylists`, `.book-stylist`, `.share-bar`, `.final-features`).
- `@font-face` lisans yorumlarındaki `https://github.com/...` URL'leri (SIL OFL 1.1 telif metni kalır, URL metni silinir; böylece statik `http` taraması 0 eşleşme verir).

**Bilgi Bankası (KB) ve Depo İçi Belgeler:**
- `README.md` hâlâ `2026-12-19-v5` ve eski `iptal, kuaför, tek koltuk` akışını anlatıyor; Commit 2'de v7 Bölüm 1 akışına göre güncellenecek.
- V7-07'deki *"Bilgi bankasındaki Kampanya 1 bölüm listesi v7/v8/v9 yapısıyla eşlenir"* maddesinin hedefi olan Bilgi Bankası (KB) dosyası bu git deposunun içinde değildir (dış çalışma alanında tutulmaktadır). Kodlama oturumu depo dışına dokunmayacak; teslim raporunda KB için güncel eşleme tablosu (Bölüm 1: İş kuralları [v7], Bölüm 2: Kaybolan kayıtlar [v8], Bölüm 3: Yetki ve sınır [v9]) hazır olarak paylaşılacaktır. Ürün arayüzünde Bölüm 2/3 veya `"Yakında"` metni kesinlikle yer almayacaktır.

### 1.2 Korunacaklar (ve Temiz Biçimde Uyarlanacaklar)

- **3 statik dosya mimarisi:** `index.html`, `styles.css`, `app.js` — derleme yok, harici kütüphane yok, paket yöneticisi yok.
- **Tek dosya `app.js` içi ayrım:** `"use strict";`, saf durum makinesi (`createGame(options)`), DOM bağlayıcı (`mountApp(doc)`) ve tarayıcısız birim test için `if (typeof module !== "undefined" && module.exports)` dışa aktarımı korunur.
- **Uyumluluk yardımcıları:** `hasOwn(obj, key)` (`Object.prototype.hasOwnProperty.call` — `Object.hasOwn` yasağına uyum), `fold(text)` (`toLocaleLowerCase("tr-TR")`), `normalizeSpaces`, `NAME_LIMIT = 28`, `COLORS` (5 salon rengi), `TIMES_DEFAULT` (6 saat), `SAMPLE_NAMES` (`Selin`, `Kerem`, `Deniz`).
- **Hızlı çift dokunma koruması:** `SETTLE_MS = 300`, `app.dataset.settling`, `accepts(event)` ve `mousedown` çoklu tıklama koruması korunur; yalnız ekran geçişleri ve onaylı iptal ara adımında tetiklenir, aynı ekran içi ardışık seçimlere (renk, işlem, saat → müşteri) engel olmaz.
- **Paylaşım yedekleme zinciri (`bindShare`):** `navigator.share` → `navigator.clipboard.writeText` → salt okunur `<textarea>` elle kopyalama sırası ve `AbortError` koruması korunur; metin v7 dürüst paylaşım cümlesiyle değiştirilir.
- **Gömülü fontlar ve sıfır dış istek:** `styles.css` içindeki 4 adet base64 WOFF2 `@font-face` bloğu (Plus Jakarta Sans + Bricolage Grotesque Türkçe alt kümeleri) aynen korunur. Google Fonts veya CDN isteği 0'dır.
- **Görsel kimlik omurgası (`DESIGN.md`):** `:root` renk değişkenleri (`#FFDA4A`, `#17191F`, `#F4F5F7`, `#FFFFFF`, `#4B5563`, `#6B7280`, `#E2E5EA`), 5 salon teması, `.phone` çerçevesi (`22px` yarıçap, mürekkep bezel, `5px` salon ofseti), `.btn-action` (`2px` kenar + `4px` alt kenar), yalnızca izinli 3 SVG sembolü (`#icon-check`, `#icon-clock`, `#icon-arrow`).
- **`styles.css` içindeki eksik keyframe hatasının onarımı:** v6 `styles.css` satır 789–793'te `prefers-reduced-motion: reduce` bloğu `animation: fade-in 120ms ease both;` çağırıyor ancak `@keyframes fade-in` dosyada hiç tanımlanmamıştı. v7'de `@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }` eklenecek.

---

## 2. Backlog (`applab-v7-plan.md`) ile `mockup-tur3/` Arasındaki Çelişkiler, Eksikler ve Kararlar

Çelişkilerde `applab-v7-plan.md` geçerlidir. Aşağıdaki 11 noktada kesin karar alınmıştır:

### 2.1 Kapaktaki `"Yazma yükü yok"` İfadesi (V7-01)
- **Çelişki:** `mockup-tur3/01-kapak.html` alt satırda `Kod yok · Yazma yükü yok · 3 dakika` yazar. `applab-v7-plan.md` (V7-01) `"Yazma yükü yok"` ifadesinin doğal bir Türkçe ifadeyle değiştirilmesini ister.
- **Karar:** Alt satır **`Kod yok · Yazı yazmadan · 3 dakika`** olacak.
- **Gerekçe:** "Yazma yükü" UX jargonu çevirisidir. "Yazı yazmadan" günlük Türkçeye uygundur, yer tutucu hissi vermez, `360px` genişlikte tek satıra sığar ve çiplerle sıfır yazmayla tamamlanabilen akışı doğru anlatır.

### 2.2 İlerleme Göstergesi — 5 Adımlı Yapı ve Her Geçişte Görünür Değişim (V7-08)
- **Çelişki:** `mockup-tur3` tüm akışı 4 adıma böler; `Adım 3/4` yaklaşık 9 ekran (`04a`–`05c2`) boyunca değişmeden kalır ve `02a → 02b` geçişinde ne yüzde (`%25`) ne etiket değişir. `applab-v7-plan.md` (V7-08) iki aksaklığın ayrı adım sayılmasını ve **her ekran geçişinde** ilerleme çubuğunun veya adım etiketinin görünür biçimde değişmesini zorunlu kılar.
- **Karar:** **5 adımlı (`Adım 1/5` .. `Adım 5/5`)** ilerleme modeli uygulanır. Her ileri ekran geçişinde hem `#progress-fill` genişliği (`aria-valuenow`, en az +%3 artış) hem `#step-label` metni birlikte güncellenir:
  - **Adım 1/5 (Kurulum):** `02a` `%12` (`Adım 1/5 · Salonunu tarif et`) → `02b` `%20` (`Adım 1/5 · İlk sürüm hazır`)
  - **Adım 2/5 (İlk müşteri):** `03a` `%32` (`Adım 2/5 · İlk müşterin`) → `03b` `%40` (`Adım 2/5 · İlk randevu alındı`)
  - **Adım 3/5 (Çifte rezervasyon):** `04a` `%48` (`Adım 3/5 · Çifte randevu`) → `04b` `%56` (`Adım 3/5 · Kural seç`) → `04c` `%62` (`Adım 3/5 · Kuralı dene`) → `04c2` `%68` (`Adım 3/5 · Çakışma çözüldü`)
  - **Adım 4/5 (İptal):** `05a` `%76` (`Adım 4/5 · İptal talebi`) → `05b` `%82` (`Adım 4/5 · İptal kuralı seç`) → `05c` `%88` (`Adım 4/5 · İptali dene`) → `[yalnız onaylı yolda 05c1]` `%91` (`Adım 4/5 · İptali onayla`) → `05c2` `%94` (`Adım 4/5 · Saat yeniden açıldı`)
  - **Adım 5/5 (Final):** `06` `%100` (`Adım 5/5 · Bölüm 1 tamamlandı`), `06-free` `%100` (`Serbest deneme · v3`).
- **Gerekçe:** İki müşteri aksaklığı net biçimde ayrı adımlara ayrılır; hem kilitli/gizli hem tek tık/onaylı (4 kombinasyonun tamamında) her ileri ekran geçişinde çubuk ve etiket görünür biçimde ilerler; ayrıca `"testi"` gibi teknik tonlu sözcükler de adım etiketinden çıkarılmış olur.

### 2.3 `03b` Ekranında Telefonun İçinin Dolu Kalması (V7-03)
- **Çelişki:** `mockup-tur3/03b-ilk-musteri-alindi.html` içinde telefon yalnızca tek randevu satırı gösterir ve alt ~%70 alan beyaz boşluk kalır. V7-03 telefonun içinde hem alınan randevunun hem sonraki adımın görünmesini şart koşar.
- **Karar:** `03b` ekranında telefonun `.salon-body` alanı, kart içinde kart yaratmadan üç düz bloktan oluşur:
  1. **Alınan randevu satırı (`Yarın` altında):** Oyuncunun seçtiği saat, müşteri, işlem ve süre (`ör. 14:00 · Selin · Saç Kesimi · 45 dk`), sağda küçük `#icon-check` + `Kaydedildi` etiketi.
  2. **Başarı şeridi (`.phone-notice.is-success`):** `#icon-check` + `"İlk randevu kaydedildi. Temel akış çalışıyor."`
  3. **Sonraki adım bilgi şeridi (`.phone-next-step`, düz `#F4F5F7` zemin, sol `4px` `#17191F` şerit, tıklanabilir değil):**
     - Etiket: `Sıradaki adım`
     - Açıklama: `Aşağıdan "Müşterilere aç"a dokununca uygulamayı gerçek müşteriler deneyecek.`
     - Dinamik açık saatler özeti: `Açık kalan 5 saat: 11:00 · 12:30 · 15:30 · 17:00 · 18:30` *(oyuncunun seçtiği saat çıkarılır)*.
- **Gerekçe:** Telefonun alt yarısındaki ölü boşluk tamamen kapanır, oyuncu kalan açık saatleri görür, çekmecedeki tek birincil eylemle (`Müşterilere aç`) yarışan ikinci bir düğme çıkmaz ve `360×640`'ta taşma olmaz.

### 2.4 Dinamik Oyuncu Verisi, Saat Çakışması Koruması ve `05a` Metin Uyumu
- **Eksik/Çelişki:** Mockup'larda `Defne`, `14:00`, `Selin`, `Saç Kesimi` sabit yazılmış; ayrıca `05a` alt metni kuraldan bağımsız `"Saatleri kilitledin ama..."` diyor. Oysa oyuncu `03a`'da `15:30` ve `Kerem` seçebilir; `04b`'de `"Listeden gizle"` seçebilir.
- **Karar:**
  1. `03b`, `04a`, `04b`, `04c`, `04c2` ekranlarında oyuncunun `03a`'da gerçekten seçtiği `firstTime`, `firstCustomer` ve `firstService` dinamik olarak kullanılır.
  2. **Ayşe'nin iptal saati (`cancelTime`):** Varsayılan `"15:30"`. Eğer oyuncu ilk randevusunu `"15:30"` olarak aldıysa Ayşe'nin randevusu otomatik **`"17:00"`** olur; böylece v2 çakışma kuralı ikinci aksaklıkta kendiyle çelişmez. `05a`–`05c2` metinlerinin tamamı dinamik `cancelTime` kullanır.
  3. **`05a` alt metni seçilen çakışma kuralına göre değişir:**
     - `lock`: `"Dolu saatleri kilitledin ama iptal akışı ve saatin yeniden açılması henüz tanımlı değil."`
     - `hide`: `"Dolu saatleri gizledin ama iptal akışı ve saatin yeniden açılması henüz tanımlı değil."`
  4. **Türkçe saat ekleri ve `ç/ş/ğ` ile biten salon adları:**
     - 6 sabit saat için yönelme/belirtme/tamlayan ek haritası tanımlanır (`11:00'e/'i/'in`, `12:30'a/'u/'un`, `14:00'e/'ü/'ün`, `15:30'a/'u/'un`, `17:00'ye/'yi/'nin`, `18:30'a/'u/'un`).
     - Tüm ekran metinlerinde salon adı yalnızca yalın halde kullanılır (`Defne için`, `Zeynep · Defne`, `Defne v1 kurulmaya hazır.`, `Defne v3 artık müşteriye hazır.`). Böylece `"Bağ"`, `"Taç"`, `"Güneş"` gibi `ç/ş/ğ` ile biten adlarda ek hatası oluşmaz.

### 2.5 `04c2` Çalışan Kıyas Mekanizması ve Farklı Müşteri Tepkileri (V7-04)
- **Eksik:** Mockup'ta `"Gizleyince ne olurdu?"` / `"Kilitleyince ne olurdu?"` düğmesi statiktir; geri dönüş etiketi ve seçimin korunma kuralı tanımlanmamıştır.
- **Karar:**
  - Oyuncunun `04b`'de seçtiği kalıcı kural `rules.conflict` (`"lock" | "hide"`) içinde saklanır; kıyas görünümü ayrı bir `verify.comparePreview` (`false | true`) bayrağıyla yönetilir.
  - Ekranda çizilen kural `displayRule = comparePreview ? opposite(rules.conflict) : rules.conflict` olur.
  - **İki kuralın ayrışan çıktıları:**
    - `lock`: Telefon 6 saat gösterir (`{firstTime} Dolu` vurgulu); başlık `Çakışma kapandı, saat açıkça dolu.`; alt metin `Müşteri {firstTime}'ün dolu olduğunu tek bakışta anladı; liste biraz daha yoğun ama belirsizlik yok.`; Zeynep tepkisi (`.phone-notice.is-success`): `Zeynep: “{firstTime} dolu görünüyordu, ben de {altTime}'u seçtim.”`
    - `hide`: Telefon 5 saat gösterir (`{firstTime}` listede yok, seçilen boş saat `is-on`); başlık `Çakışma kapandı, ama bir soru doğdu.`; alt metin `Liste sadeleşti, ancak müşteri {firstTime}'ün dolu mu yoksa kapalı mı olduğunu anlayamadı.`; Zeynep tepkisi (`.phone-notice.is-tradeoff`): `Zeynep: “{firstTime} listede yoktu, o saatte kapalı mısınız? Şimdilik {pickedOrAltTime}'u seçtim.”`
  - **Kıyas düğmesi etiketi ve geri dönüş:**
    - Normal görünüm (`comparePreview: false`): `lock` ise **`Gizleyince ne olurdu?`**, `hide` ise **`Kilitleyince ne olurdu?`** (`aria-pressed="false"`).
    - Kıyas görünümü (`comparePreview: true`): `lock` ise **`Seçimine dön (Kilitle)`**, `hide` ise **`Seçimine dön (Gizle)`** (`aria-pressed="true"`). Onay satırı kıyas sırasında `"Karşılaştırma görünümü: diğer kural böyle çalışırdı. Seçimin değişmedi."` gösterir.
    - Tekrar basılınca seçilen kurala dönülür; kıyas açıkken `"Sonraki müşteri senaryosu"` basılsa bile `comparePreview` sıfırlanır ve oyuncunun asıl `rules.conflict` seçimi korunur.

### 2.6 `05c` / `05c1` İptal Doğrulama Kenar Durumları (V7-05)
- **Eksik:** `05c`'de hem ilk müşterinin (`Selin`) hem `Ayşe`'nin satırında `İptal et` düğmesi vardır; oyuncu yanlışlıkla ilk müşteriye dokunursa ne olacağı ve onaylı yolda hızlı çift tıkta `Onayla`'nın yanlışlıkla tetiklenmemesi tanımlanmamıştır.
- **Karar:**
  - `05c`/`05c1`'de ilk müşterinin (`Selin`/`Kerem`/`Deniz`) yanındaki `İptal et`'e dokunulursa o randevu silinmez; telefon içinde nazik bilgi şeridi görünür: `"Şimdi Ayşe'nin iptal talebini deniyoruz; Ayşe satırındaki İptal et düğmesine dokun."` (çıkmaz yok).
  - Onaylı yolda (`confirm`) `Ayşe`'nin `İptal et` düğmesine ilk dokunuş `05c1` durumuna geçirir, `Ayşe` satırında düğme `Onayla` (`#icon-check` + salon rengi) olur ve `settle()` (`300 ms`) devreye girer; böylece dalgın hızlı çift tık onay adımını atlayamaz.
  - `05c2` sonuç ekranında `"İptal et düğmesine dokun"` yönergesi tamamen kalkar; başlık `"{cancelTime} yeniden açıldı."` olur, alt metin seçilen kurala göre trade-off gösterir (`Tek tık`: hız vs. yanlış dokunuş; `Onaylı`: ek adım vs. yanlış silmeyi önleme). Oyuncu isterse `Randevu al` sekmesine geçip `{cancelTime}` saatinin gerçekten açıldığını görebilir.

### 2.7 `v1 → v2 → v3` Rozetleri ve Canlı AI Talimat Bandı (V7-02)
- **Rozet yolculuğu (`.head-tag`):** `01` (`Örnek · v1`) → `02a`/`02b`/`03a`/`03b`/`04a`/`04b` (`v1`) → `04c`/`04c2`/`05a`/`05b` (`v2`) → `05c`/`05c1`/`05c2`/`06-free` (`v3`) → `06` (`Bölüm 1 · v3`).
- **Canlı AI talimat bandı (`02a`/`02b`):**
  - `02a` (ad boş/geçersiz): `AI hazır: {hizmetler} için randevu uygulaması kuracak. Önce salon adını ekle.`
  - `02b` (geçerli ad, `2..28` karakter): Varsayılan renkte `Talimat: “{ad} için {hizmetler} randevu uygulaması kur.”`; başka renk seçildiyse `Talimat: “{ad} için {hizmetler} uygulamasını {renk} tonunda kur.”`
  - **Odak/klavye koruması:** `#salon-name-input` her karakter girişinde yeniden oluşturulmaz; `draw()` yalnız değişen metin/rozet/düğme durumlarını günceller, böylece mobilde yazarken klavye kapanmaz ve güncelleme `< 16 ms` (`≤ 240 ms` hedefi) içinde tamamlanır.
  - **Ad doğrulama:** Trim sonrası `2..28` karakter arası her ad (tek kelime ve `ç/ş/ğ` dahil) kabul edilir. Boş veya 1 karakter veya `>28` karakterse ana düğme pasiftir ve pasif nedeni açıkça yazar.

### 2.8 V7-07 Teknik Borçları ve Ortam Kısıtları
1. **360px `"14:00 Dolu"` tek satır & taşma = 0:** `.stage` ve `.drawer` üzerinde `grid-template-columns: minmax(0, 1fr)`, esnek çocuklarda `min-width: 0`, `.text-input { width: 0; flex: 1 1 0; }`, `@media (max-width: 360px)` altında `.slot-grid { gap: 8px; padding: 4px 12px; }` ve `.slot.is-busy { font-size: 13px; letter-spacing: -0.02em; white-space: nowrap; }`.
2. **Klavye açık viewport (`~400px` / `%55` yükseklik) erişilebilirliği (DoD #5):**
   - `@media (max-height: 520px)` ve `window.visualViewport` dinleyicisi (`data-keyboard="open"`) ile klavye açıldığında `.shell` sabit kilitten çıkar (`min-height: 100dvh; overflow-y: auto;`), `02a`/`02b`'de telefonun üst şeridi (`.salon-head`: `Randevu Uygulaması | v1` / `{ad} | v1`) sabit görünür kalır, alt önizleme gövdesi daralır/gizlenir; salon adı girişi, `Defne`/`Nehir` çipleri ve `"AI ile ilk sürümü kur"` düğmesi `400px` yükseklikte kaybolmadan erişilebilir kalır.
3. **Dokunma alanları `≥ 44×44 px`:** `02a`/`02b` çekmecesi 3 satır (`328px` net genişlik): Satır 1 (input `~176×44`, `16px` font + `Defne` `68×44` + `Nehir` `68×44`), Satır 2 (`İşlem` + `+ Boya` `84×44` + `+ Bakım` `92×44`), Satır 3 (`Renk` + 5 adet `44×44` renk düğmesi, iç daire `28px`). Tıklanabilir olmayan kapak/kurulum önizleme saat kutuları `<button>` değil `<div>` olarak çizilir.
4. **Yalnız 3 izinli ikon:** `#icon-check`, `#icon-clock`, `#icon-arrow` (`24×24`). Onay satırlarında metin `✓` yerine `#icon-check` kullanılır.
5. **Hareket azaltma (`120 ms` solma):** `@keyframes fade-in` tanımlanır; `prefers-reduced-motion: reduce` açıkken üç imza hareket `fade-in 120ms ease both` olarak çalışır, `:active` kaymaları ve konum geçişleri devre dışı bırakılır.
6. **Sıfır dış istek, `Object.hasOwn` ve `:has()` yasağı, 3 statik dosya:** Gömülü WOFF2 fontlar kullanılır; Google Fonts/CDN/fetch/XHR/beacon = 0; `Object.hasOwn` ve CSS `:has()` = 0.
7. **Analitik ve depolama çelişkisinin netleştirilmesi:** `applab-v7-plan.md` roadmap özetindeki *"yerel oturum izi"* ifadesi yerine bağlayıcı GPO-152 kararı uygulanır: **analitik = YOK**, **`localStorage` / `sessionStorage` ilerleme kaydı = YOK** (v8 kapsamı). Oyun tümüyle bellek içi çalışır; depolama engelliyken bile hata vermez.

### 2.9 Final (`06`), 4 Hizmette `360×640` Sığması ve Serbest Deneme (`06-free`) (V7-06)
- **Final özeti (`06`):** Yalnız oyuncunun seçtiği hizmetler (`2..4` hizmet), seçtiği iki kural (`Çifte rezervasyon engeli · Dolu saat kilitli|gizli` ve `İptal + saat açma · Tek tık|Onaylı`) ve `"Aklında kalsın"` şeridi gösterilir.
- **4 hizmette `360×640` taşma koruması:** Mockup yalnız 2 hizmetle çizilmiştir. Oyuncu hem `+ Boya` hem `+ Bakım` seçerse (4 hizmet), `<=700px` yükseklikte `.share-services` kompakt satır (`min-height: 22px`, 3+ hizmette 2 sütunlu ızgara) ve `.share-body` iç dikey akışıyla dış sayfada taşma = 0 garantilenir.
- **Alt çekmece (en fazla 2 satır, `"Yakında"` = 0):** Satır 1 tek sarı birincil düğme `Uygulamanı serbest dene`; Satır 2 `1fr 1fr` iki ikincil düğme `Sonucu paylaş` ve `Baştan oyna`.
- **Serbest deneme (`06-free`):** Oyuncunun seçtiği hizmetler, renk ve **gerçekten seçtiği iki kural** (`lock` ↔ `hide`, `instant` ↔ `confirm`) eksiksiz çalışır; müşteri seçimi yine serbest metinsiz `Selin`/`Kerem`/`Deniz` çipleriyle yapılır. Çekmecede yalnız `Özete dön` düğmesi bulunur.
- **Dürüst paylaşım metni:** `"AppLab Bölüm 1'de {salonName} için örnek randevu uygulaması kurdum, çakışma ve iptal kurallarını gerçek müşteri senaryolarıyla denedim."` (Gerçek randevu yazılımı vaadi yok, yasak teknik terim yok.)

### 2.10 Testlerdeki Yasak Sözcük Listesi Uyumu
- v6 `tests/e2e.js` yasak listesinde `"sürüm"` ve `"test"` kelimeleri vardı. v7'de `"ilk sürüm"` (V7-02, V7-03, V7-04, V7-06) çekirdek ürün dilidir.
- **Karar:** v7 testlerinde yasak geliştirici jargonu listesi `bug|QA|regresyon|deploy|veritabanı|prompt|log|vaka|API|backend|localStorage` olarak güncellenir; arayüzde `"test"` kelimesi de adım etiketlerinden ve paylaşım metninden çıkarılır.

---

## 3. Tam Ekran ve Durum Makinesi Haritası

### 3.1 Bellek İçi Durum Şeması

```text
state = {
  screen: "01" | "02a" | "02b" | "03a" | "03b"
        | "04a" | "04b" | "04c" | "04c2"
        | "05a" | "05b" | "05c" | "05c1" | "05c2"
        | "06" | "06-free",
  salon: { name, nameError, color, extras: { boya, bakim } },
  firstBooking: { service, time, customer },
  rules: { conflict: "" | "lock" | "hide", cancel: "" | "instant" | "confirm" },
  verify: { conflictPickedTime, comparePreview, cancelPendingId, helperNotice },
  cancelTime: "15:30" | "17:00",
  bookings: [{ id, time, customer, service, minutes }],
  salonTab: "book" | "mine",
  freePick: { service, time, customer },
  freeNotice: "",
  nameFresh: false
}
```

### 3.2 Ekranlar, Geçişler, İlerleme ve Pasif Düğme Kuralları

| Ekran ID | İlerleme | Adım Etiketi | Rozet | Geçiş Eylemi → Hedef Ekran | Pasif Düğme Koşulu ve Görünür Neden Metni |
| --- | --- | --- | --- | --- | --- |
| `01` | — | — | `Örnek · v1` | `Bölüm 1'e Başla` → `02a` | Yok |
| `02a` | `12%` | `Adım 1/5 · Salonunu tarif et` | `v1` | Geçerli ad (`2..28` kar.) yaz veya `Defne`/`Nehir` seç → `02b` | `AI ile ilk sürümü kur` **PASİF**. Boşsa: `"Devam etmek için bir salon adı yaz ya da Defne / Nehir seç."` · 1 kar.: `"Salon adı en az 2 karakter olmalı."` · >28 kar.: `"Salon adı en fazla 28 karakter olabilir."` |
| `02b` | `20%` | `Adım 1/5 · İlk sürüm hazır` | `v1` | `AI ile ilk sürümü kur` → `03a` *(ad geçersizleşirse → `02a`)* | Yok (onay satırı: `"{ad} v1 kurulmaya hazır."`) |
| `03a` | `32%` | `Adım 2/5 · İlk müşterin` | `v1` | Saat + müşteri çipi + `Randevuyu al` → `03b` | `Randevuyu al` **PASİF** (saat veya müşteri eksikse). Eksik olana göre: `"Onaylamak için bir saat ve müşteri seç."` / `"Onaylamak için bir müşteri seç."` / `"Onaylamak için bir saat seç."` |
| `03b` | `40%` | `Adım 2/5 · İlk randevu alındı` | `v1` | `Müşterilere aç` → `04a` | Yok |
| `04a` | `48%` | `Adım 3/5 · Çifte randevu` | `v1` | `Uygulamayı incele` → `04b` | Yok *(koyu kilit ekranı `08:12`)* |
| `04b` | `56%` | `Adım 3/5 · Kural seç` | `v1` | Kural seç (`Kilitle`/`Gizle`) + `AI ile uygula` → `04c` | `AI ile uygula` **PASİF** (kural seçilmeden). Neden: `"Devam etmek için yukarıdan bir yaklaşım seç."` |
| `04c` | `62%` | `Adım 3/5 · Kuralı dene` | `v2` | `lock`: `{firstTime} Dolu` kutusuna dokun → `04c2` · `hide`: boş bir saate dokun → `04c2` | `Sonraki müşteri senaryosu` **PASİF**. `lock`: `"Devam etmek için {firstTime} Dolu kutusuna dokun."` · `hide`: `"Devam etmek için boş bir saate dokun."` |
| `04c2` | `68%` | `Adım 3/5 · Çakışma çözüldü` | `v2` | `Sonraki müşteri senaryosu` → `05a` *(isteğe bağlı kıyas toggle aynı ekranda)* | Yok |
| `05a` | `76%` | `Adım 4/5 · İptal talebi` | `v2` | `Uygulamayı incele` → `05b` | Yok *(koyu kilit ekranı `08:12`)* |
| `05b` | `82%` | `Adım 4/5 · İptal kuralı seç` | `v2` | Kural seç (`Tek tık`/`Onaylı`) + `AI ile uygula` → `05c` | `AI ile uygula` **PASİF** (kural seçilmeden). Neden: `"Devam etmek için yukarıdan bir iptal kuralı seç."` |
| `05c` | `88%` | `Adım 4/5 · İptali dene` | `v3` | Ayşe `İptal et`: `instant` → `05c2` · `confirm` → `05c1` | `Bölüm 1 özetini gör` **PASİF**. Neden: `"Devam etmek için Ayşe'nin randevusunu iptal et."` |
| `05c1` | `91%` | `Adım 4/5 · İptali onayla` | `v3` | Ayşe `Onayla` → `05c2` *(yalnız `confirm` yolu)* | `Bölüm 1 özetini gör` **PASİF**. Neden: `"Devam etmek için Ayşe'nin yanındaki Onayla düğmesine dokun."` |
| `05c2` | `94%` | `Adım 4/5 · Saat yeniden açıldı` | `v3` | `Bölüm 1 özetini gör` → `06` | Yok |
| `06` | `100%` | `Adım 5/5 · Bölüm 1 tamamlandı` | `Bölüm 1 · v3` | `Uygulamanı serbest dene` → `06-free` · `Sonucu paylaş` (aynı ekran) · `Baştan oyna` → `01` | Yok |
| `06-free` | `100%` | `Serbest deneme · v3` | `v3` | Randevu al / iptal et (seçilen kurallarla) · `Özete dön` → `06` | Telefon içi `Randevuyu al` **PASİF** (saat veya müşteri eksikse; `03a` ile aynı neden metni) |

### 3.3 Dokunuş Sayımı Hedefi Doğrulaması

- **En kısa yol (`lock` veya `hide` + `instant`, hızlı ad çipi):**
  `01` Başla (1) → `02a` Defne (2) → `02b` Kur (3) → `03a` saat (4) + müşteri (5) + Randevuyu al (6) → `03b` Müşterilere aç (7) → `04a` İncele (8) → `04b` kural (9) + Uygula (10) → `04c` doğrula (11) → `04c2` Sonraki (12) → `05a` İncele (13) → `05b` Tek tık (14) + Uygula (15) → `05c` İptal et (16) → `05c2` Özeti gör (17) = **17 dokunuş** *(hedef: ≤ 18)*.
- **Tipik yol:** Ek işlem/renk (+1–2) + `04c2` kıyas (+1) + onaylı iptalde `Onayla` (+1) = **18–21 dokunuş** *(hedef: ≤ 22)*.
- **Yazma alanı (`<input>`):** **1** (hızlı çiple **0**). **Yapısal çıkmaz:** **0**.

---

## 4. Commit Planı (`gemini/v7-bolum1`)

Çalışma tek PR altında, üç temiz ve birbirini izleyen commit olarak yürütülür (merge yapılmaz):

1. **Commit 1 — `refactor: v6 eski akış ve serbest metin katmanını temizle`**
   - `app.js` içindeki Türkçe NLP parser'ı, B1–B5 hata-düzelt sınav makinesini, `needsFix`/`triedBusy`/`ghosts`/kuaför durumlarını, `draw()` bağlam gizleme hatasını ve müşteri metin girişini kaldırır.
   - `index.html` içindeki boş kapak telefonunu ve 4 eski serbest metin çekmecesini temizler.
   - `styles.css` içindeki kullanılmayan v6 kurallarını ve font yorumlarındaki `https://` URL'lerini temizler; gömülü WOFF2 fontları, tasarım token'larını, 3 izinli SVG sembolünü ve `createGame`/`mountApp` iskeletini korur.
2. **Commit 2 — `feat: AppLab v7 Bölüm 1 akışı ve teknik borç düzeltmeleri`**
   - V7-01..V7-08'in tamamını 3 statik dosyada (`index.html`, `styles.css`, `app.js`) uygular: yeni kapak (`Yazı yazmadan`), 5 adımlı ve her geçişte değişen ilerleme göstergesi, canlı AI talimat bandı, `v1 → v2 → v3` rozetleri, dolu `03b` telefonu, dinamik saat/müşteri verili iki kural yolu, çalışan `04c2` kıyas mekanizması, tek tık ve iki adımlı onaylı iptal, odaklı final + seçilen kurallarla çalışan serbest deneme + dürüst paylaşım.
   - V7-07 teknik borçlarını kapatır: 360px tek satır `"14:00 Dolu"`, `≥ 44×44 px` hedefler, klavye açık `~400px` viewport uyumu, `@keyframes fade-in` reduced-motion (`120 ms`), sıfır dış istek, sıfır `Object.hasOwn` / `:has()`, sıfır analitik / `localStorage`.
   - `README.md` dosyasını v7 Bölüm 1'e göre günceller.
3. **Commit 3 — `test: v7 bağımsız zor testler, ekran görüntüleri ve karşılaştırmalar`** *(kodu yazmayan ayrı oturum)*
   - `tests/logic.test.js` ve `tests/e2e.js` dosyalarını v7 için yeniden yazar/günceller: boş ad, >28 karakter çok uzun ad, `ç/ş/ğ` ile biten ad, hızlı çift dokunma, 4 kural yolu kombinasyonu (`lock|hide × instant|confirm`), `04c2` kıyas aç/kapat ve seçimin korunması, her ekran geçişinde ilerleme değişimi, final → serbest deneme → baştan oyna, `360×640` ve `390×844` taşma/dokunma/kontrast kontrolleri, `~%55` klavye açık viewport, `reduced-motion`, dış istek = 0 ve akış metriklerinin otomatik ölçümü.
   - `docs/v7-ekranlar/{360x640,390x844}/` ekran PNG'lerini ve `docs/v7-karsilastirma/` yan yana mockup karşılaştırmalarını üretir.

*(Teslim öncesi ayrı bir taze denetim oturumu, kodu görmeden ilk kez açan kullanıcı turunu + 5 saniye ve tek cümle testini tamamlar, ardından kodu denetleyip 0 BLOCKER / 0 MAJOR ve 12 zorunlu DoD kapısı tablosuyla PR raporunu hazırlar.)*
