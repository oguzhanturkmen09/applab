# AppLab Kapak (01) — Yayın Öncesi Düzeltme Notu

Tarih: 31.12.2026  
Dal: `gemini/v7-kapak` (Önce: `c6c4e82`, PR #10)  
Kapsam: Yalnız kapak (`01`) ekranındaki iki Game PO düzeltmesi uygulandı; `app.js` ve oyunun geri kalanına (`02a`–`06-free`) dokunulmadı.

---

## 1. Yapılan Değişiklikler

- **`index.html` (`#cover` / `.cover-art`)**:
  - **Dükkan tabelası (`DEFNE KUAFÖR`)**: Tabela yazısı `"DEFNE"` yerine tam `"DEFNE KUAFÖR"` olarak güncellendi (`font-family: Bricolage`, `font-weight: 800`, `font-size: 16.5`, `letter-spacing: 0.8`). Yazı, tabelanın telefonun solunda kalan görünür bölümüne tam ortalandı (`left` ve `rightBeforePhone` payları eşit); telefon gövdesinin arkasında kalmıyor.
  - **Dikey kompozisyonun doğal büyütülmesi**: `viewBox` orantısız esnetme veya kesme yapılmadan `10 62 324 282` yerine `6 10 328 458` olarak dikeyde doğal biçimde yeniden düzenlendi. Tek katlı dükkan cephesi, iki kemerli üst kat pencereli iki katlı butik kuaför cephesine dönüştürüldü; sağdaki büyüyen telefon modern akıllı telefon oranına (`136×296`, `~1:2,18`) getirildi ve arkadaki güneş kemeri (`#F2C92E`) sahneyi dikeyde çerçeveleyecek şekilde uzatıldı.
  - **Korunan sabit öğeler**: Damga metni (`"Defne’nin uygulaması hazır"`), vaat cümlesi (`"Yapay zekâ ilk sürümü kurar; gerçek müşteriyle onu sen tamamlarsın."`), ana düğme (`"Bölüm 1’i oyna"`), sakin 7,5 sn büyüme döngüsü ve `prefers-reduced-motion` sabit karesi korundu.
- **`styles.css` (`.cover*` kuralları)**:
  - `justify-content: center` dikey ortalama kaldırılarak üstten hizalı esnek düzen (`justify-content: flex-start`) ve `.cover-art { flex: 1 1 0; min-height: 0; }` ile illüstrasyonun logo ile alt blok arasındaki alanı doldurması sağlandı.
  - `390×844` için `.cover` üst iç boşluğu `calc(48px + env(safe-area-inset-top))`, alt iç boşluğu `calc(30px + env(safe-area-inset-bottom))` (5 px alt gölgeyle görsel 25 px, başparmak bölgesinde 24–32 px aralığında) yapıldı; `gap: 24px`, `.cover-bottom` `gap: 26px`.
  - `360×640` (`@media (max-height: 700px)`) için üst boşluk `calc(24px + env(safe-area-inset-top))`, alt boşluk `calc(24px + env(safe-area-inset-bottom))`, `gap: 16px` olarak ayarlandı; kaydırma ve taşma yok.
  - Vaat cümlesi puntoları değiştirilmedi (`390×844`: `20px`, `360×640`: `17.5px`).
- **`tests/e2e.js`**:
  - Yalnız kapak sözleşme testindeki eski sabit tabela kontrolü (`"DEFNE"`) yeni tabela metnine (`"DEFNE KUAFÖR"`) uyarlandı. `48 px` boşluk sınırları ve diğer tüm kontroller aynen korundu.
  - `tests/cover.e2e.js` değiştirilmeden 5/5 geçti.

---

## 2. Her İki Boyutta Kullanılan Tabela Yazısı

| Ekran | Kullanılan tabela | Yedek (makas + DEFNE) kullanıldı mı? | Sol / Telefon öncesi sağ pay | Durum |
|---|---|---|---|---|
| `390×844` | **`DEFNE KUAFÖR`** (tam yazı) | Hayır | `25.8 px` / `25.7 px` | Tam ortalı, okunaklı, telefonun arkasında kalmıyor |
| `360×640` | **`DEFNE KUAFÖR`** (tam yazı) | Hayır | `20.7 px` / `20.6 px` | Tam ortalı, okunaklı, telefonun arkasında kalmıyor |

Her iki boyutta da tam **`DEFNE KUAFÖR`** yazısı tabela içine rahatça sığdığı ve yüksek kontrastla okunaklı olduğu için makas simgeli yedek seçeneğe gerek kalmadı.

---

## 3. Ölçümler (Önce `c6c4e82` vs. Sonra, Playwright Gerçek Render)

### Üst Boşluk, Alt Boşluk ve İllüstrasyon Boyutu

| Ölçüm | `390×844` Önce (`c6c4e82`) | `390×844` Sonra | `360×640` Önce (`c6c4e82`) | `360×640` Sonra |
|---|---:|---:|---:|---:|
| **Üst boşluk (ekran üstü → logo)** | `132.5 px` | **`48.0 px`** | `77.3 px` | **`24.0 px`** |
| **Alt boşluk (düğme → ekran altı)** | `132.5 px` | **`30.0 px`** (gölgeyle `25.0 px`) | `79.3 px` | **`24.0 px`** (gölgeyle `19.0 px`) |
| **İllüstrasyon kutusu (`.cover-art`, G×Y)** | `350.0 × 304.6 px` | **`358.0 × 525.6 px`** | `316.0 × 275.0 px` | **`328.0 × 401.7 px`** |
| **İllüstrasyon görsel sınırı (SVG içi, G×Y)** | `339.2 × 296.0 px` | **`355.8 × 495.5 px`** (+67% yükseklik) | `306.2 × 267.2 px` | **`285.9 × 398.1 px`** (+49% yükseklik) |
| **Vaat cümlesi puntosu** | `20px` | **`20px`** (değişmedi) | `17.5px` | **`17.5px`** (değişmedi) |
| **Ana düğme boyutu** | `350 × 56 px` | **`350 × 56 px`** | `320 × 52 px` | **`320 × 52 px`** |
| **Taşma / Kaydırma (X / Y)** | `0 / 0 px` | **`0 / 0 px`** | `0 / 0 px` | **`0 / 0 px`** |

### Bloklar Arası Boşluklar (Sonra)

| Bloklar arası | `390×844` DOM kutu | `390×844` Görsel sınır | `360×640` DOM kutu | `360×640` Görsel sınır | Hedef |
|---|---:|---:|---:|---:|---|
| Logo → İllüstrasyon | `24.0 px` | **`39.0 px`** | `16.0 px` | **`17.7 px`** | `<= 48 px` |
| İllüstrasyon / Damga → Vaat | `24.0 px` | **`39.1 px`** | `16.0 px` | **`17.8 px`** | `<= 48 px` |
| Vaat → Ana düğme | `26.0 px` | **`26.0 px`** | `16.0 px` | **`16.0 px`** | `<= 48 px` |

---

## 4. Test Sonuçları

- `node tests/logic.test.js`: **17/17 geçti**
- `node tests/cover.e2e.js`: **5/5 geçti** (`file://` dış istek `0`, gömülü `Bricolage` + `Jakarta`, iki boyutta taşma/kaydırma yok, tüm görsel boşluklar `<= 48 px`, `prefers-reduced-motion` altında `0` çalışan animasyon ve sabit tam kare, `#start-btn` → `02a`)
- `node tests/e2e.js /tmp/applab-e2e-out`: **14/14 senaryo geçti** (`docs/v7-ekranlar/` değiştirilmedi; harici ağ isteği `0`, konsol/sayfa hatası `0`)

---

## 5. Kendi KK (Kalite Kontrol) Değerlendirmem

| Ölçüt | Sonuç | Not |
|---|---|---|
| 1. Tabela `"DEFNE KUAFÖR"`, okunaklı, telefonun arkasında kalmıyor | **GEÇTİ** | Her iki boyutta (`390×844` ve `360×640`) tam `"DEFNE KUAFÖR"` kullanıldı; görünür tabela içinde yatay/dikey merkezli (`~25.8 px` / `~20.7 px` yan paylar). |
| 2. Dikey yerleşim (`390×844`: üst ~48 px, alt 24–32 px, illüstrasyon arası dolu; `360×640`: kaydırma yok) | **GEÇTİ** | `390×844`: üst `48.0 px`, alt `30.0 px` (gölgeyle `25.0 px`), illüstrasyon görsel yüksekliği `296 px` → `495.5 px`. `360×640`: üst `24.0 px`, alt `24.0 px`, kaydırma `0 px`. |
| 3. İllüstrasyon orantısız esnetilmedi / kesilmedi | **GEÇTİ** | Tek katlı dükkanı germek yerine 2 katlı butik cephe + modern telefon oranıyla dikey kompozisyon doğal biçimde yeniden kuruldu. |
| 4. Damga ve vaat metni + vaat puntosu değişmedi | **GEÇTİ** | `"Defne’nin uygulaması hazır"` ve `"Yapay zekâ ilk sürümü kurar; gerçek müşteriyle onu sen tamamlarsın."` (`20px` / `17.5px`) korundu. |
| 5. Önceki brief ölçütleri (tek düğme >=44×44 → 02a, boşluk ≤ 48 px, sakin tek döngü + reduced-motion sabit kare, satır içi SVG/CSS, dış istek 0, üst etiket/✦/yörünge/damgada `·` yok) | **GEÇTİ** | Ekran görüntüleri, `cover.e2e.js` ve `e2e.js` ile doğrulandı. |
| 6. Kapsam izolasyonu (yalnız kapak 01; mevcut `docs/v7-kapak/` ve `docs/v7-ekranlar/` korunmuş) | **GEÇTİ** | `app.js` ve `02a`–`06-free` değişmedi; mevcut kanıt dosyaları silinmedi. |

---

## 6. Açık Kusurlar

- Bloklayıcı veya görsel/işlevsel açık kusur bulunmadı.
- Not: `360×640` kısa ekranda alt boşluk DOM olarak `24.0 px` olup ana düğmenin `5 px`'lik koyu yeşil alt gölgesiyle birlikte görsel alt boşluk `19.0 px`'tir; kaydırmasız sığış ve illüstrasyon büyüklüğü dengesi açısından temiz ve dokunmaya elverişli görünmektedir.

---

## 7. Kanıt Dosyaları

- `docs/v7-kapak/duzeltme/390x844/once-kapak.png`
- `docs/v7-kapak/duzeltme/390x844/sonra-kapak.png`
- `docs/v7-kapak/duzeltme/390x844/sonra-kapak-reduced-motion.png`
- `docs/v7-kapak/duzeltme/360x640/once-kapak.png`
- `docs/v7-kapak/duzeltme/360x640/sonra-kapak.png`
- `docs/v7-kapak/duzeltme/360x640/sonra-kapak-reduced-motion.png`
- `docs/v7-kapak/duzeltme/karsilastirma-390x844.png`
- `docs/v7-kapak/duzeltme/karsilastirma-360x640.png`
