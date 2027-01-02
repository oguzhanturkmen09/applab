# AppLab Kapak A (Vitrindeki Dükkan) — Bağımsız Test ve Denetim Raporu

**Tarih:** 30.12.2026  
**İncelenen dal / commit:** `gemini/v7-kapak` (`2b119fc`) — Base: `main` (`608c4e2`)  
**Rol:** Bağımsız test ve denetim mühendisi (uygulama koduna dokunulmadı; yalnızca ek E2E testi `tests/cover.e2e.js` ve bu rapor eklendi)  
**Genel Sonuç:** **GEÇTİ** (Bloklayıcı / yüksek kusur: `0`, düşük öncelikli bulgu ve gözlem: `4`)

---

## 1. Test Koşuları Özeti

| Test Paketi | Komut | Geçen | Kalan | Durum |
|---|---|---:|---:|---|
| Mevcut mantık ve statik kapı testleri | `node tests/logic.test.js` | **17** | **0** | **GEÇTİ** |
| Mevcut uçtan uca (E2E) test paketi | `node tests/e2e.js <gecici-dizin>` | **14** | **0** | **GEÇTİ** |
| Yeni eklenen bağımsız kapak E2E testleri | `node tests/cover.e2e.js` | **5** | **0** | **GEÇTİ** |
| **Toplam** | | **36** | **0** | **GEÇTİ** |

- **Ortam:** `PLAYWRIGHT_PATH=/usr/local/lib/pnpm/5/.pnpm/node_modules/playwright`, tarayıcı `/usr/bin/google-chrome`.
- **Not:** `tests/e2e.js` varsayılan çıktı dizini `docs/v7-ekranlar/` olduğu için mevcut kanıt klasörüne dokunmamak adına geçici bir çıktı dizini verilerek çalıştırıldı.
- **E2E akış kapıları:** En kısa dokunuş `17` (hedef `<= 18`), tipik dokunuş `20–22` (hedef `<= 22`), maks. görünür yazma alanı `1` (müşteri metin kutusu `0`), çıkmaz `0`, harici ağ isteği `0`, konsol/sayfa hatası `0`.

---

## 2. Kodlayıcının Test Değişikliklerinin Denetimi (`git diff 608c4e2 -- tests`)

- `tests/logic.test.js`: **Değişmemiş** (0 satır fark). Tüm 17 mantık ve statik kontrol olduğu gibi çalışıyor.
- `tests/e2e.js`: Eski kapağa bağlı kontroller yeni kapağa uyarlanmış ve yeni bir kapak sözleşme senaryosu (`runCoverContractCheck`) eklenmiş. **Hiçbir oyun içi test silinmemiş veya gevşetilmemiş.**
  - Eski `.phone-hero` / `.cover-meta` ve `32 px` telefon-düğme boşluğu kontrolü, brief'e uygun olarak yeni kapak blokları (`.cover-identity`, `.cover-art`, `.cover-promise`, `#start-btn`) ve `390×844` + `360×640` için `<= 48 px` boşluk kontrolüne güncellenmiş.
  - Eski `"Yazı yazmadan"` kapak alt satırı kontrolü, yeni vaat cümlesi (`"Yapay zekâ ilk sürümü kurar"`) ve kaldırılan `"UYGULAMA KURMA OYUNU"` üst etiketinin yokluğu kontrolüyle değiştirilmiş.
  - Yeni `runCoverContractCheck` senaryosu eklendi: tek etkileşimli öğe `#start-btn` (`>= 44×44`), `02a` geçişi, kurulumda başka salon adı seçilse bile damganın sabit `"Defne"` kalması, `v1/v2/v3` ve `·` yokluğu, `prefers-reduced-motion: reduce` altında `.layer-v2`/`.layer-v3` sabit kare kontrolü.
- **Tespit edilen test eksikleri (zayıf noktalar):**
  1. `coverFit` yalnızca DOM kutusu boşluklarını ölçüyor; görsel SVG içeriği ve `#cover-stamp` altından vaat cümlesine olan gerçek görsel mesafeyi ölçmüyor.
  2. `coverFit` içinde `promiseFontSize` okunuyor ancak herhangi bir eşik kontrolü (assertion) yapılmıyor.
  3. `prefers-reduced-motion: reduce` kontrolü yalnızca `.layer-v2` ve `.layer-v3`'e bakıyor; `document.getAnimations()` ile kapakta toplam `0` çalışan animasyon olduğunu ve `.layer-v1` / dükkan / damganın görünürlüğünü kontrol etmiyor.
  4. Parıltı kontrolü yalnız `.sparkle-v3` sınıf adına bakıyor; `✦` karakterini veya başka parıltı/yıldız sınıflarını yakalamıyor.
  5. Düğme dışı `cursor: pointer` / `onclick` öğeleri ve tarayıcıda `Bricolage` + `Jakarta` fontlarının gerçekten yüklendiği (`document.fonts`) test edilmiyor.

---

## 3. Eklenen Bağımsız Kapak E2E Testleri (`tests/cover.e2e.js`)

Yukarıdaki eksikleri kapatmak ve mevcut `docs/v7-ekranlar/` klasörünü etkilemeden bağımsız kapak doğrulaması çalıştırabilmek için `tests/cover.e2e.js` eklendi ve çalıştırıldı (**5/5 geçti**):

1. `file://` protokolünde açılışta harici istek (`file:` ve `data:` dışı) = `0`, konsol/sayfa hatası = `0`, gömülü `Bricolage` ve `Jakarta` fontlarının ikisi de `status === "loaded"`.
2. `390×844` normal hareket modunda: yatay/dikey taşma `0`, tek dokunulabilir öğe `#start-btn` (`>= 44×44` ve ilk ekranda görünür), düğme dışı `cursor: pointer` / `onclick` = `0`, görsel SVG üstü ve `#cover-stamp` altı → vaat üstü boşlukları `<= 48 px`, vaat font boyutu `> 18 px`, tüm deslop-ui ölçütleri (`UYGULAMA KURMA OYUNU`, `✦`, `[class*="sparkle"|"star"]`, `path[stroke-dasharray]`, damgada `·` ve `v\d` yokluğu, sabit `"Defne"`), `#start-btn` → `02a` geçişi.
3. `390×844` `prefers-reduced-motion: reduce` altında: `document.getAnimations()` ile kapakta çalışan animasyon = `0`, `animationName !== "none"` öğe = `0`, `.layer-v1/.layer-v2/.layer-v3` tamamı `opacity: 1` ve `transform: none`, dükkan ve damga görünür.
4. `360×640` normal hareket modunda: 2. maddedeki tüm kontroller (`vaat font boyutu > 15 px`).
5. `360×640` `prefers-reduced-motion: reduce` altında: 3. maddedeki tüm kontroller.

---

## 4. Bağımsız Playwright Ölçümleri ve Kabul Kriterleri Tablosu

| Kontrol | 390×844 Ölçüm | 360×640 Ölçüm | Sonuç |
|---|---|---|---|
| Dış istek sayısı (`file:` ve `data:` dışı) | `0` (`file://` ve `http://`) | `0` (`file://` ve `http://`) | **GEÇTİ** |
| Konsol / sayfa hatası | `0` | `0` | **GEÇTİ** |
| Kapaktaki düğme / etkileşimli öğe sayısı | `1` — yalnız `#start-btn` (`"Bölüm 1’i oyna"`) | `1` — yalnız `#start-btn` (`"Bölüm 1’i oyna"`) | **GEÇTİ** |
| Ana düğme dokunma alanı (`>= 44×44`) | `350 × 56 px` | `320 × 52 px` | **GEÇTİ** |
| Düğme dışı `cursor: pointer` / `onclick` öğe | `0` | `0` | **GEÇTİ** |
| Yatay taşma (`scrollWidth === innerWidth`) | `390 / 390` (`0 px`) | `360 / 360` (`0 px`) | **GEÇTİ** |
| Dikey taşma / kaydırma (`scrollHeight === innerHeight`) | `844 / 844` (`0 px`) | `640 / 640` (`0 px`) | **GEÇTİ** |
| Ana düğme ilk ekranda görünür mü | Evet (`top: 655.5`, `bottom: 711.5 / 844`) | Evet (`top: 508.7`, `bottom: 560.7 / 640`) | **GEÇTİ** |
| `prefers-reduced-motion: reduce` çalışan animasyon | `0` (`document.getAnimations()` boş) | `0` (`document.getAnimations()` boş) | **GEÇTİ** |
| `prefers-reduced-motion: reduce` sabit kare | 3 katman da `opacity: 1, transform: none`; dükkan + damga tam görünür | 3 katman da `opacity: 1, transform: none`; dükkan + damga tam görünür | **GEÇTİ** |
| Normal mod hareket döngüsü | Tek sakin döngü (`7.5s` `cover-grow-v2` + `cover-grow-v3`, yalnız `opacity`/`transform`) | Aynı | **GEÇTİ** |
| Gömülü `@font-face` (`608c4e2:styles.css` karşılaştırması) | 4/4 `@font-face` bloğu bayt düzeyinde birebir aynı | 4/4 birebir aynı | **GEÇTİ** |
| Tarayıcıda `Bricolage` ve `Jakarta` yükleniyor mu | Evet (ikisi de `loaded`*) | Evet (ikisi de `loaded`*) | **GEÇTİ** |
| Vaat cümlesi font boyutu (mockup: `18px` / `15px`) | **`20 px`** (ağırlık `700`, satır yüksekliği `26.4 px`, 2 dengeli satır) | **`17.5 px`** (ağırlık `700`, satır yüksekliği `23.1 px`, 2 dengeli satır) | **GEÇTİ** |
| Damga metni (teknik değil, sürüm dili yok, sabit Defne) | `"Defne’nin uygulaması hazır"` (kurulumda `"Nehir"` seçilse de değişmiyor) | `"Defne’nin uygulaması hazır"` | **GEÇTİ** |
| Ana düğme → `02a` ekranı açılıyor mu | Evet (`data-screen="02a"`, `#cover` gizli, başlık `"AI'a salonunu tarif et."`) | Evet (`data-screen="02a"`, `#cover` gizli) | **GEÇTİ** |
| Kapak dışı ekranlar ve oyun mantığı (`608c4e2` farkı) | `app.js`: 0 satır fark; `index.html`: `#cover` dışı birebir aynı; `styles.css`: yalnızca kapak kuralları değişti; `DESIGN.md`: tek satır istisna | Aynı | **GEÇTİ** |

*\*Not (`Bricolage` alt kümesi): `styles.css` içinde her iki font için varsayılan + Türkçe ek karakter (`Ğ, ğ, İ, Ş, ş`) olmak üzere ikişer `@font-face` tanımı var. Kapakta `Bricolage` yalnız `"AppLab"` ve `"DEFNE"` metinlerinde kullanıldığı için tarayıcı varsayılan `Bricolage` alt kümesini yüklüyor (`loaded`), Türkçe ek alt kümesini ise ihtiyaç duyulan oyun içi ekrana kadar bekletiyor (`unloaded`). `Jakarta` için her iki alt küme de kapakta `loaded` durumunda.*

### 4.1. Dikey Ritim Ölçümleri (Playwright, px)

| Aralık | 390×844 (px) | 360×640 (px) | Hedef (`390×844`) | Durum |
|---|---:|---:|---|---|
| **Logo → İllüstrasyon (DOM `.cover-art`)** | `40.0` | `24.0` | `<= 48 px` | **GEÇTİ** |
| **Logo → İllüstrasyonun görünen üst sınırı (telefon üstü)** | **`44.3`** | **`27.9`** | `<= 48 px` | **GEÇTİ** |
| **İllüstrasyon (DOM `.cover-art`) → Vaat cümlesi** | `40.0` | `24.0` | `<= 48 px` | **GEÇTİ** |
| **Damga altı (`#cover-stamp`) → Vaat cümlesi üstü** | **`44.3`** | **`27.9`** | `<= 48 px` | **GEÇTİ** |
| **Vaat cümlesi → Ana düğme (`#start-btn`)** | **`28.0`** | **`18.0`** | `<= 48 px` | **GEÇTİ** |
| *Dış pay (bilgi):* Ekran üstü → Logo üstü | `132.5` | `77.3` | *(bkz. Bulgu #1)* | Gözlem |
| *Dış pay (bilgi):* Ana düğme altı → Ekran altı (`5px` gölge hariç / dahil) | `132.5` / `127.5` | `79.3` / `74.3` | *(bkz. Bulgu #1)* | Gözlem |

- Kapaktaki tüm ardışık ana bloklar arası mesafeler hem DOM kutusu (`28.0–40.0 px`) hem de gerçek görsel SVG/damga sınırlarına (`28.0–44.3 px`) göre `48 px` sınırının altındadır.
- Dükkan taban çizgisi (`y = 476.4`) ve zemin gölgesi ile eğik damga (`top = 485.5`, `-2.2°` eğim) görsel olarak çakışmadan temiz biçimde ayrılmaktadır.

---

## 5. Ek Ölçütler (Game PO, `deslop-ui` — `girdi/deslop-bulgular.md`)

| Ölçüt | Doğrulama | Sonuç |
|---|---|---|
| Büyük harfli üst etiket `"UYGULAMA KURMA OYUNU"` yok | DOM metni ve `.eyebrow`/`.cover-badge` sorgusu: `0` eşleşme | **GEÇTİ** |
| İllüstrasyonda `✦` parıltı/yıldız süsü yok | Metin/HTML içinde `✦` (`\u2726`) yok, `[class*="sparkle"|"star"]` = `0`; gökyüzü yıldızları, yüzen noktalar ve telefon alt kartındaki `✦` kaldırılmış (yerine sarı daire içinde tik konmuş) | **GEÇTİ** |
| Kesik çizgili yörünge yok | `.cover-art-svg path[stroke-dasharray]` = `0` (mevcut `stroke-dasharray` yalnızca telefon içindeki boş kart kılavuz çerçeveleri ve damganın iç kâğıt dikiş çizgisinde) | **GEÇTİ** |
| Damgada `"·"` ayırıcı yok ve teknik olmayan ifade | Damga metni `"Defne’nin uygulaması hazır"`; ne damgada ne kapak genelinde `"·"` karakteri yok; `"v3"` vb. sürüm dili yok | **GEÇTİ** |

---

## 6. Mockup (`yon-a-390x844.png`, `yon-a-360x640.png`) ile Görsel Karşılaştırma

Yeni kapak her iki boyutta (`390×844` ve `360×640`, normal ve `reduced-motion`) yakalanıp onaylanan Yön A mockup PNG'leriyle gözle karşılaştırıldı:

- **Korunan kimlik ve sahne:** Sarı zemin (`#FFDA4A`), geometrik AppLab simgesi + `AppLab` Bricolage başlığı, yeşil-beyaz tenteli `DEFNE` kuaför dükkanı, sıcak sarı vitrin + lamba/ayna, kemerli yeşil kapı, soldaki saksı, iki müşteri silueti, sağdaki yeşil gölgeli 3 katmanlı telefon, sağ alttaki eğik kâğıt damga, 2 satırlık vaat ve alt gölgeli koyu `"Bölüm 1’i oyna →"` düğmesi mockup ile yüksek tutarlılıkla eşleşiyor.
- **Brief ve deslop-ui kaynaklı beklenen farklar:**
  1. `"UYGULAMA KURMA OYUNU"` üst etiketi kaldırılmış.
  2. Gökyüzündeki kesik çizgili yörünge, iki dış `✦` yıldızı, küçük süs daireleri ve telefon alt kartındaki `✦` parıltısı kaldırılmış; alt karttaki `✦` yerine üst iki kartla uyumlu tik ikonu konmuş.
  3. Damga metni `"Defne · v3 hazır"` yerine `"Defne’nin uygulaması hazır"` olmuş; metnin rahat sığması için damga kutusu biraz genişletilmiş (görsel olarak temiz, taşma/sıkışma yok).
  4. Vaat cümlesi büyütülmüş ve kalınlaştırılmış (`18px/600` → `20px/700` @390, `15px/600` → `17.5px/700` @360); iki boyutta da tam 2 dengeli satırda duruyor.
  5. İllüstrasyon ile vaat arasındaki geniş sarı boşluk kapatılmış (`~120 px` → `44.3 px` @390).
- **Görsel yan etkiler / ikincil farklar:**
  1. **Üst/alt dış sarı çerçeve payı (`390×844`):** Mockup'ta logo ekranın üstüne, ana düğme de ekranın altına daha yakındı. Yeni uygulamada tüm kapak dikeyde ortalandığı için `390×844`'te üstte `132.5 px` ve altta `132.5 px` boş sarı alan oluşuyor; ana düğme alt kenardan daha yukarıda konumlanıyor.
  2. **Arka plan güneş kemeri:** Mockup'ta telefonun sağ üstünde küçük açık krem bir daire vardı; yeni SVG'de bunun yerine dükkan+telefonun arkasında çok hafif koyu sarı bir yarım kemer (`#F2C92E`) kullanılmış (gözü yormuyor, sahneyi zemine oturtuyor).
  3. **Normal ve `reduced-motion` kare tutarlılığı:** Her iki boyutta ilk kare ile `reduced-motion` sabit karesi görsel olarak birebir aynı ve eksiksiz (3 katman da görünür).

---

## 7. Bulunan Kusurlar ve Gözlemler

Bloklayıcı (`Kritik` veya `Yüksek`) kusur bulunmadı.

| # | Önem | Alan | Açıklama |
|---|---|---|---|
| 1 | **Düşük (Tasarım gözlemi)** | Görsel düzen (`styles.css`) | `390×844`'te `.cover` dikeyde ortalandığı için ardışık blok araları `48 px` altında (`28–44.3 px`) kalıyor, ancak üst kenar → logo (`132.5 px`) ve ana düğme → alt kenar (`132.5 px`) arasında iki geniş sarı boşluk oluşuyor. Ana düğmenin alt başparmak bölgesinden ~132 px yukarıda kalması Game PO'nun tercihine göre değerlendirilmelidir. |
| 2 | **Düşük** | Mevcut test kapsamı (`tests/e2e.js`) | Kodlayıcının kapak testinde `promiseFontSize` ölçülüp doğrulanmıyor, görsel SVG/damga→vaat boşluğu ölçülmüyor, `reduced-motion`'da `document.getAnimations()` = `0` kontrolü yok ve parıltı denetimi yalnızca `.sparkle-v3` sınıfına bağlıydı. Bu boşluklar bağımsız `tests/cover.e2e.js` eklenerek doğrulandı. |
| 3 | **Düşük (Çalışma ağacı hijyeni)** | Test aracı yan etkisi (`tests/e2e.js`) | `tests/e2e.js` parametresiz çalıştırıldığında varsayılan olarak `docs/v7-ekranlar/` altındaki eski v7 kanıt görsellerinin üzerine yazıyor. Denetim başında `docs/v7-ekranlar/{360x640,390x844}/01-kapak.png` dosyaları git çalışma ağacında unstaged değişiklik olarak duruyordu (PR öncesi bu iki dosyanın `608c4e2` durumuna geri alınması önerilir). |
| 4 | **Düşük (Bilgi)** | CSS (`styles.css`) | `@media (max-width: 360px)` içindeki `.cover-promise { font-size: 18px; }` kuralı, hemen ardından gelen `@media (max-height: 700px)` bloğundaki `17.5px` kuralı tarafından `360×640`'ta eziliyor. Sonuç (`17.5px`) yine mockup'ın (`15px`) üstünde olduğu için görsel sorun yaratmıyor. |
