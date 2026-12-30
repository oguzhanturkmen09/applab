# AppLab Kapak A (Vitrindeki Dükkan) — Kodlama Notu

Tarih: 30.12.2026  
Dal: `gemini/v7-kapak` (base: `main` `608c4e2`)  
Kapsam: Yalnız kapak (`01`) ekranı Tur 2 Yön A "Vitrindeki Dükkan" tasarımıyla değiştirildi; oyunun geri kalanına (`app.js` ve `02a`–`06-free` ekranları) dokunulmadı.

---

## 1. Yapılan Değişiklikler

- **`index.html`**:
  - `#cover` bölümü Yön A "Vitrindeki Dükkan" yapısıyla değiştirildi: geometrik AppLab simgesi + büyük `#cover-title` (`AppLab`) wordmark, satır içi SVG sahne illüstrasyonu (Defne Kuaför dükkanı, bekleyen iki müşteri silueti, 3 katmanlı büyüyen koyu yeşil kabuklu telefon ve sağ altta açılı kâğıt damga), tek cümlelik vaat ve tek ana düğme (`#start-btn`, `data-action="start"`, `"Bölüm 1’i oyna"` + gömülü `#icon-arrow`).
  - Eski kapaktaki `Bölüm 1 · 3 dk` rozeti, oyun içi kuaför saat ızgarası (`.phone-hero`) ve `Kod yok · Yazı yazmadan · 3 dakika` satırı kaldırıldı.
  - Deslop-ui ölçütleri uygulandı: büyük harfli `"UYGULAMA KURMA OYUNU"` üst etiketi konmadı; tüm süs amaçlı `✦` parıltı/yıldız öğeleri (gökyüzü yıldızı, telefon üstü parıltı patlaması ve telefon içindeki alt katmandaki `✦` simgesi) ile kesik çizgili yörünge yayı kaldırıldı; alt katmandaki yıldız yerine üst iki katmanla uyumlu sarı daire + mürekkep tik kondu.
  - `#cover-title` (`tabindex="-1"`) ve `#start-btn` (`data-action="start"`) kimlik ve davranışları aynen korundu; `app.js` değişmedi.
- **`styles.css`**:
  - Eski kapak kuralları (`.cover-top`, `.cover-badge`, `.cover-lead`, `.cover .phone-hero`, `.cover-slots-wrap`, `.cover-foot-strip`, `.cover-meta`) kaldırıldı ve yeni kapak düzeni, dikey ritmi, tipografisi ve sakin 7,5 sn'lik tek büyüme döngüsü (`cover-grow-v2`, `cover-grow-v3`) eklendi.
  - `@media (prefers-reduced-motion: reduce)` altında kapak animasyonları kapatılıp tüm katmanlar sabit tam karede (`opacity: 1; transform: none`) tutuldu.
  - `360×640` (`max-width: 360px` ve `max-height: 700px`) duyarlı kuralları taşmasız, kaydırmasız tek ekran sığışı için güncellendi.
- **`DESIGN.md`**:
  - Sahne illüstrasyonu yasağı satırına tek satırlık istisna eklendi: *"İstisna: yalnız kapak (01) ekranında satır içi SVG ile sahne illüstrasyonu kullanılabilir; oyun içinde yasak sürer."*
- **`tests/e2e.js`**:
  - Eski kapağa bağlı kontroller (`"Yazı yazmadan"`, `.phone-hero`–düğme boşluğu) yeni kapağa göre güncellendi: `390×844` ve `360×640` dikey blok boşluklarının `<= 48 px` olması, üst etiketin olmaması ve vaat cümlesinin görünmesi denetleniyor.
  - Yeni kapak sözleşme testi (`runCoverContractCheck`) eklendi: kapakta tek etkileşimli/düğme öğesinin `#start-btn` olması, dokunma alanı `>= 44×44`, parıltı/yörünge/sahte düğme yokluğu, damgada `v1/v2/v3` ve `·` yokluğu + kurulumda salon adı değiştirilse de sabit `"Defne"` kalması, `#start-btn` → `02a` geçişi ve `prefers-reduced-motion: reduce` altında sabit tam kare kontrolü.
- **`docs/v7-kapak/`**:
  - Önce/sonra ekran görüntüleri (`390x844` ve `360x640`), azaltılmış hareket (`reduced-motion`) görüntüleri, yan yana karşılaştırma PNG'leri (`karsilastirma-390x844.png`, `karsilastirma-360x640.png`) ve bu kodlama notu eklendi.

---

## 2. Damga İfadesi ve Gerekçesi

- **Seçilen ifade:** `Defne’nin uygulaması hazır`
- **Gerekçe:**
  1. **Sıfır teknik jargon:** Kör testte kullanıcıyı duraksatan `"v3"` sürüm dili tamamen kaldırıldı.
  2. **Ayırıcı `·` yok:** Deslop-ui ölçütüne uyarak orta nokta (`·`) yerine doğal, tek parçalı Türkçe tamlama kullanıldı.
  3. **Sabit salon adı:** Kapak vitrininde salon adı sabit `"Defne"` olarak gömülüdür; oyuncunun kurulum ekranında seçtiği ada bağlanmaz (E2E testiyle doğrulandı).
  4. **Düğmeye benzemeyen sonuç ipucu:** `-2,2°` açılı, kesikli iç çerçeveli küçük kâğıt damga (`196×34` SVG birimi) olarak çizildi; metin sağ/sol iç boşlukları optik olarak dengelendi (`~11–12 px`).

---

## 3. Ölçülen Dikey Boşluklar (Playwright, Gerçek Render)

`.cover` kapsayıcısında `justify-content: space-between` yerine `justify-content: center` ve sıkılaştırılmış SVG `viewBox="10 62 324 282"` kullanılarak mockup'taki `80+ px` boş sarı alanlar kapatıldı.

### `390×844`
| Bloklar arası | DOM kutu boşluğu (px) | Görsel SVG sınırı boşluğu (px) | Hedef |
|---|---:|---:|---|
| Üst kenar → Logo (`.cover-identity`) | 133 | 133 | Dış poster payı |
| **Logo → İllüstrasyon (`.cover-art`)** | **40.0** | **44.3** (Logo → telefon üstü) | `<= 48 px` |
| **İllüstrasyon → Vaat (`.cover-promise`)** | **40.0** | **44.3** (Damga altı → vaat üstü) | `<= 48 px` |
| **Vaat → Ana düğme (`#start-btn`)** | **28.0** | **28.0** | `<= 48 px` |
| Ana düğme → Alt kenar | 133 | 133 | Dış poster payı |

- Yatay / dikey taşma: `0 px` / `0 px`.
- Ardışık ana bloklar arası en büyük boşluk: **40.0 px** (görsel sınırla **44.3 px**) — `48 px` sınırının altında.

### `360×640`
| Bloklar arası | DOM kutu boşluğu (px) | Görsel SVG sınırı boşluğu (px) | Hedef |
|---|---:|---:|---|
| Üst kenar → Logo (`.cover-identity`) | 77 | 77 | Dış poster payı |
| **Logo → İllüstrasyon (`.cover-art`)** | **24.0** | **27.9** (Logo → telefon üstü) | `<= 48 px` |
| **İllüstrasyon → Vaat (`.cover-promise`)** | **24.0** | **27.9** (Damga altı → vaat üstü) | `<= 48 px` |
| **Vaat → Ana düğme (`#start-btn`)** | **18.0** | **18.0** | `<= 48 px` |
| Ana düğme → Alt kenar | 79 | 79 | Dış poster payı |

- Yatay / dikey taşma: `0 px` / `0 px`.
- Ana düğme ilk ekranda tam görünür (`bottom = 560.7 / 640`, boyut `320×52 px`).

---

## 4. Vaat Cümlesi Font Boyutu (Eski vs. Yeni)

Metin: *"Yapay zekâ ilk sürümü kurar; gerçek müşteriyle onu sen tamamlarsın."* (her iki boyutta 2 dengeli satır, yetim kelime yok; `#17191F` üzerinde `#FFDA4A` ile `12,87:1` kontrast).

| Boyut | Canlı v7 (`.cover-lead`) | Tur 2 Yön A Mockup (`.promise`) | Yeni Kapak (`.cover-promise`) |
|---|---|---|---|
| `390×844` | `16px` / ağırlık `500` | `18px` / ağırlık `600` | **`20px` / ağırlık `700`** |
| `360×640` | `14.5px` / ağırlık `500` | `15px` / ağırlık `600` | **`17.5px` / ağırlık `700`** |

---

## 5. Kabul Kriterleri (Brief + Deslop-UI) Öz Değerlendirmesi

| No | Ölçüt | Durum | Kanıt |
|---|---|---|---|
| KK-1 | Yön A görsel eşleşmesi + dikey ritim (`<= 48 px`, vaat büyütüldü) + teknik olmayan sabit `"Defne"` damgası | **GEÇTİ** | `docs/v7-kapak/karsilastirma-390x844.png`, `karsilastirma-360x640.png`; `maxGap = 40px` (`390×844`) ve `24px` (`360×640`); vaat `20px / 700` (`390`) ve `17.5px / 700` (`360`); damga `"Defne’nin uygulaması hazır"`. |
| KK-2 | Düğme gibi görünen tek öğe ana düğme (`"Bölüm 1’i oyna"`), `>= 44×44`, `02a` açıyor (`#start-btn`, `data-action="start"`) | **GEÇTİ** | `e2e.js` `runCoverContractCheck`: tek etkileşimli öğe `#start-btn` (`350×56 px` ve `320×52 px`), tıklamada `data-screen="02a"` açılıyor. |
| KK-3 | Hareket sakin, tek döngü; `prefers-reduced-motion` altında sabit tam kare | **GEÇTİ** | `styles.css` 7,5 sn `cover-grow-v2`/`cover-grow-v3`; `reduced-motion` altında `animationName: none`, `opacity: 1`, `transform: none` (`e2e.js` + `sonra-kapak-reduced-motion.png`). |
| KK-4 | Satır içi SVG/CSS, dış istek/görsel yok, gömülü fontlar | **GEÇTİ** | `logic.test.js` statik kontroller geçti; `e2e.js` `Harici ağ isteği: 0`; yalnız gömülü `Bricolage` + `Jakarta` kullanılıyor. |
| KK-5 | `360×640` ve `390×844`'te taşma yok, kaydırma yok, ana düğme ilk ekranda görünür | **GEÇTİ** | Her iki boyutta `overflowX = 0`, `overflowY = 0`; ana düğme alt sınırı `711.5/844` ve `560.7/640`. |
| KK-6 | `logic.test.js` ve `e2e.js` geçiyor, yeni kapak E2E testi eklendi | **GEÇTİ** | `node tests/logic.test.js`: **17/17 geçti**. `node tests/e2e.js`: **14/14 senaryo geçti**, `0` konsol/sayfa hatası. |
| KK-7 | Önce/sonra görselleri ve yan yana karşılaştırma `docs/v7-kapak/` altında | **GEÇTİ** | `docs/v7-kapak/390x844/{once,sonra,sonra-kapak-reduced-motion}.png`, `docs/v7-kapak/360x640/{once,sonra,sonra-kapak-reduced-motion}.png`, `karsilastirma-390x844.png`, `karsilastirma-360x640.png`. |
| KK-8 | Kör kontrol (ayrı oturum) | **BEKLİYOR (kapsam dışı)** | Brief'e göre bağımsız kör kontrol ayrı oturumda yapılacak. |
| Ek-3 | `"UYGULAMA KURMA OYUNU"` üst etiketi konmadı | **GEÇTİ** | `index.html`'de yok; `e2e.js` ile doğrulanıyor. |
| Ek-4 | `✦` parıltılar ve kesik çizgili yörünge kaldırıldı | **GEÇTİ** | Tüm dış parıltılar, yörünge yayı ve telefon içindeki `✦` yıldızı kaldırıldı (`e2e.js` ile doğrulanıyor). |
| Ek-5 | Damgada `·` ayırıcı yok, sabit `"Defne"` | **GEÇTİ** | `"Defne’nin uygulaması hazır"`, `e2e.js` ile doğrulanıyor. |
| DESIGN.md | Sahne illüstrasyonu yasağı yalnız kapak için tek satır istisna | **GEÇTİ** | `DESIGN.md` 57. satıra tek satırla işlendi. |

---

## 6. Açık Kalan Kusurlar

- Kod ve görsel denetimde bloklayıcı ya da açık kalan teknik kusur bulunmadı.
- Not: `390×844` gibi uzun ekranlarda üst ve alt sarı kenar payları (`133 px` üst / `133 px` alt) dikey ortalama nedeniyle dengeli çerçeve oluşturur; ardışık ana bloklar arası tüm boşluklar `28–40 px` aralığında (`<= 48 px`) tutulmuştur.
- Bağımsız kör test (KK-8) ve PR/merge adımları planlandığı gibi ayrı oturum/kullanıcı tarafında yapılacaktır.
