# AppLab — v2 İyileştirme Brief'i ve İnceleme Bulguları

**Hazırlayan:** Game PO · **Tarih:** 12.12.2026 · **Amaç:** Claude Duet (Claude) incelemesi için güncel durum, kurucu geri bildirimleri ve Gemini 4 Neon kod incelemesinin tek yerde toplanması.

> **İnceleyiciye not (iki aşamalı okuma):** Bu belge mevcut durum ve önceki yorumları içerir. Önce kendi bağımsız değerlendirmeni yapman istenirse, Bölüm 1–2'deki hedef ve sınırları okuyup kendi görüşünü oluştur; Bölüm 3–4'teki yorumları ancak ondan sonra okuyup kendi değerlendirmenle kıyasla. Bu belgedeki öneriler karar değil, değerlendirilecek girdidir.

---

## 1. Güncel Durum ve Gelişmeler Özeti

| Konu | Durum |
|---|---|
| Canlı adres | https://oguzhanturkmen09.github.io/applab/ (GitHub Pages `main` dalından yayınlar) |
| Repo | `oguzhanturkmen09/applab` |
| Canlı sürüm | `main` = `6d51439` — PR #2 merge, 12.12.2026 21:09 TSİ |
| Oyun dosyaları | 3 statik dosya: `index.html` (9.265 B) + `app.js` (68.163 B) + `styles.css` (73.368 B) = **150.796 B** |
| Fontlar | `Bricolage Grotesque` + `Plus Jakarta Sans`, `.woff2` olarak stylesheet içine gömülü (SIL OFL 1.1) |
| Dış ağ isteği | 0 |
| Eski tarayıcı uyumu | `Object.hasOwn` ve `:has()` kullanılmıyor |
| Kapanış | Fiyatsız (TL/fiyat ifadesi yok) |
| Canlı doğrulama | 3/3 dosya MD5 eşleşti: `index.html` `5f961768…`, `app.js` `7a391e4c…`, `styles.css` `a9b1520e…` |

### Tamamlananlar
- **Dalga 1 pilotu (PR #2, `1571b11`):** 3 vaka —
  - **B1 · Kaybolan kayıt:** Kaydedilen randevu yenilemede kalıyor mu, salonun telefonunda görünüyor mu? Düzeltmeden sonra iki kontrol tekrarlanır.
  - **B2 · Hatasız iptal:** Duru'nun bugünkü randevusu iptal edilir, yarınki kayıt korunur; doğru sonuç onaylanabilir.
  - **B3 · Tek koltuk, iki müşteri:** Çakışan randevu yakalanır; ilk düzeltme her iki saati de kapatır (aşırı kısıtlama / regresyon); ikinci düzeltmeden sonra iki saat tekrar denenir ve orijinal kayıt açılır.
  - Ayrıca: kişisel sonuç ekranı, gönüllü sürpriz tekrar (açıklanmayan düzeltmeyle son vaka tekrarı veya **Geç**), fiyatsız yeni vaka ilgisi sorusu, aşamalı `localStorage` oturum özeti (`applabTestOzeti()`, en fazla 50 oturum; oturum yalnız **Başla** ile başlar).
- **Pozitif başlangıç + görsel dil yenilemesi (`a1aa94b`, `7ad1fe9`, `c91c12b`):** İlk yayın kararından önce iki dokunuşluk ısınma (`Yarın` sekmesi → Ece'nin randevusu → "İlk kontrol tamam"). Çizimli sarı kapak, gömülü Türkçe font çifti, dokunsal (basma hisli) kontroller, kart içinde kart yapısının azaltılması. Önce/sonra ekranları: [docs/ekranlar/README.md](ekranlar/README.md) (64 ekranlık çevrimdışı HTML galeri: [docs/ekranlar/index.html](ekranlar/index.html), `d5e6d61`).
- Game PO bağımsız Playwright doğrulaması (`d5e6d61`): `360×640`, `375×700`, `390×844` boyutlarında 0 konsol hatası, 0 yatay taşma, dokunma alanları ≥44 px. Not: `760 px` ve altı yükseklikte yayın kararı açıklama satırları gizleniyor (bkz. Bölüm 4, bulgu 1).

### Açık / teyitsiz
- Fiziksel telefon ve eski iOS Safari doğrulaması **yapılmadı (teyitsiz)**.
- 5–8 kişilik dış kullanıcı testi **yapılmadı (teyitsiz)**. Bu v2 turu, kullanıcı testinden önce öneriliyor.

---

## 2. Ürün Hedefi ve Tasarım Sınırları

**Ürün hedefi:** Teknik bilgisi sınırlı yetişkinlere, AI'ın "hazır" dediği bir uygulamayı kullanıcı gibi test etmeyi, bulduğu hatayı kanıtla tarif etmeyi ve düzeltmeyi yeniden doğrulamayı öğreten **4–6 dakikalık, mobil öncelikli, Türkçe** oyun. Kurgu: oyuncu bir kuaför salonu işletir; AI randevu uygulamasının hazır olduğunu söyler.

**Teknik sınırlar (korunmalı):**
- Yalnız 3 statik dosya (`index.html`, `app.js`, `styles.css`); build, hesap, harici kütüphane yok.
- 0 dış ağ isteği (fontlar gömülü kalır).
- Fiyatsız kapanış.
- Eski iOS Safari uyumu: `Object.hasOwn` ve `:has()` yok.
- Dokunma hedefleri ≥44 px; 0 yatay taşma; 0 konsol hatası.
- `ilkYayinKarari` (kör yayın vs. önce deneme) ölçümü ve `applabTestOzeti` şeması bozulmamalı.
- Puan, can, süre sayacı gibi klasik oyunlaştırma öğeleri ürünün güvenli deneme yaklaşımıyla çelişebilir (aşağıdaki Gemini uyarısına bakınız).

---

## 3. Kurucu (Oğuzhan) Canlı Oynayış Geri Bildirimleri (12.12.2026)

Canlı sürümü (`6d51439`) oynadıktan sonra Oğuzhan'ın yorumu (özet, anlamı korunarak):

1. **"Bölüm 3 biraz karışık değil mi?"**
2. **"Oyun akışı sanki oyuncuyu yeterince içeride tutmuyor gibi geldi."**
3. **"Başlangıçtaki pozitif ilerlemeler çok kısa. Başarı ve gelişim hissini başlangıçta daha iyi, daha uzun yaşatmalıyız."**

Bağlam: Daha önce (aynı gün) Oğuzhan, Duolingo gibi adım adım ilerleyen ürünlere atıfla, doğrudan hata senaryosuyla başlamak yerine 1–2 basit pozitif senaryoyla başlayıp ilerleme hissi verilmesini önermişti; ayrıca kart yapılarının, fontların ve seçim butonlarının "AI generated" göründüğünü söylemişti. Bu görsel tur PR #2 ile yapıldı; yukarıdaki 3 yorum bu yeni sürümün canlı oynanışından sonra geldi.

---

## 4. Gemini 4 Neon (`gemini-4-neon-high`) Kod Tabanlı İnceleme Bulguları ve Önerileri

Kaynak: GeminiBot aracılığıyla `agy` + `gemini-4-neon-high` ile `6d51439` üzerinde salt-okuma kod incelemesi (12.12.2026 21:24–21:29 TSİ). GeminiBot ~30 kod atfını bağımsız örnekledi ve doğru buldu. Tarayıcı/cihaz erişimi yoktu; canlı görünüm, süre ve algı yargıları raporda **"teyitsiz"** olarak işaretli ve burada da öyle korunmuştur. Satır numaraları `6d51439` sürümüne aittir.

**Gemini'nin kısa hükmü:** Pedagojik fikir, görsel ton ve 3 dosyalı sadelik güçlü; ancak pilot akışı oyuncu ajansı, tempo ve neden-sonuç geri bildirimi açısından zayıflıyor. Başlangıç çok pasif, Bölüm 3 yapısal olarak aşırı yüklü ve gizli bir kontrol tuzağı içeriyor; B1'deki güçlü hikâye/duygu dili B2 ve B3'te terk edilip kuru "test kontrol listesi" döngüsüne bırakıyor.

### 4.1 Oğuzhan'ın 3 yorumuna eleştirel bakış

**Yorum 1 — "Başlangıçtaki pozitif ilerlemeler çok kısa"**
- *Katıldığı yerler:*
  - Mevcut ısınma (`calendar` → `appointment` → `found`, `app.js:893-926`) yalnız iki pasif dokunuş: `Yarın` sekmesi ve tek listelenen `Ece` satırı. Oyuncu seçim yapmıyor, uygulamada aktif değişiklik üretmiyor.
  - `styles.css:604`, `.app-control[data-action=tomorrow]` butonunu sekme yerine koyu mor 3D aksiyon butonu yapıyor; `appointment` ekranında Ece dışında tıklanabilir kayıt yok (`app.js:919-924`). "Keşif" değil "işaret edilen tek yere bas" hissi.
  - İki zahmetsiz dokunuştan sonra `found` ekranında dev güneş patlamalı zafer görseli (`#win-art`, `index.html:43-51`, `app.js:899`) ve "Randevuyu buldun! / İlk kontrol tamam" (`app.js:897, 1466`) yetişkin için orantısız ("boş övgü") durabilir (teyitsiz).
  - Isınma, B1'de hiç kullanılmayan sekme kontrolünü öğretiyor; sekmeler ancak B2'de geliyor (`app.js:1194`).
- *Uyarıları:*
  - **İlk kancayı geciktirme:** Oyuncu kapaktan ilk gerçek gerilime (`ready`: "Yayına al" / "Önce kendim deneyeyim") kadar 6 ekran geçiyor (`#intro` → `order` → `making` [1650 ms] → `calendar` → `appointment` → `found` → `ready`, `app.js:4, 94, 928-985`). Isınmayı 5–6 ekranlık eğitim bölümüne uzatmak 4–6 dk pilotun enerjisini tüketebilir (teyitsiz).
  - **B1 ölçümünü kirletme:** `README.md:7` ve `docs/ekranlar/README.md:25` ısınmanın `ilkYayinKarari` ölçümünü etkilememesi gerektiğini yazıyor. Isınmaya "yenile/doğrula" veya "AI'dan şüphelen" adımı eklemek B1 ikilemini yapaylaştırır. Isınma, **sorunsuz çalışan aktif salon aksiyonları** üzerine kurulmalı.

**Yorum 2 — "Bölüm 3 biraz karışık"**
- *Katıldığı yerler:*
  - B2 hatasız yolda 3 dokunuş ve 1 sürüm (`app.js:479-507`); B3 tek ekranda (`b3-start`) **en az 15 ardışık dokunuş**, **3 sürüm** (`v0` hepsini kabul, `v1` hepsini ret, `v2` kapasite kontrolü, `app.js:509-595`) ve **3 test kavramı** (çakışma, aşırı kısıtlama/regresyon, eski kayıt koruması) istiyor.
  - v0, v1, v2 boyunca `h1` başlığı ("Tek koltuk, iki müşteri", `app.js:69, 1509`), görev metni ("Elif 10:30'u aldı. Can da o saati istiyor. Olmazsa 11:00'e gelebilir.", `app.js:1231`) ve buton düzeni (`10:30`, `11:00`, `app.js:1241-1250`) aynı. Tek ipucu üst çubuktaki küçük `1. düzeltme` / `2. düzeltme` etiketi (`app.js:1388`). "Düzeltildi mi, başa mı döndü?" şaşkınlığı olası (teyitsiz).
  - **Gizli ve haksız 3. doğrulama tuzağı:** v2'de `Onayla` için `10:30` reddi + `11:00` kabulü yetmiyor; `Takvim` sekmesine geçip `10:30` kaydını açmak şart (`app.js:553-558, 593-594`; `docs/ekranlar/README.md:57`). Ancak (1) görev metni (`app.js:1231`) bunu söylemiyor; (2) takvimde `11:00` doğrudan "11:00 · Can" yazarken `10:30` "1 kayıt · Aç ›" arkasına gizlenmiş (`app.js:1253-1255`); (3) oyuncu `11:00`'i denemeden önce `10:30` kaydını açtıysa `if (preserved && both) s.evidence.add("elif")` (`app.js:555`) çalışmıyor, aynı kaydı ikinci kez açmak gerekiyor; bu arada `Onayla` basıldıysa `totalMistakes++` (`app.js:208, 280`) ile haksız hata yazılıyor.
- *Uyarıları:*
  - **Regresyon dersini atmayın:** Final ilkesi ("Sonra daha önce çalışan bir şeyi kontrol et. Hâlâ çalışıyor mu?", `app.js:1369`) bu katmana dayanıyor.
  - **4 tam bölüme bölmeyin:** İki ayrı giriş/bitiş ekranı kapaktaki "3 vaka" vaadini (`index.html:115`) ve 4–6 dk bütçeyi zorlar; "AI bir şeyi düzeltirken diğerini bozdu" nedenselliği zayıflar. Asıl sorun regresyon kavramı değil; gereksiz kurulum adımları + aynı görünen 3 ekran + gizli 3. kontrol.

**Yorum 3 — "Oyun akışı oyuncuyu yeterince içeride tutmuyor"**
- *Katıldığı yerler (koddan 5 neden):*
  1. **Sıfır kararlı ekranlar:** `order` ekranında oyuncunun cevabı önceden yazılı, tek seçenek (`app.js:5, 933-939, 1431-1433`). B1 `request` "İsteğine iki koşul ekle" deyip yalnız iki seçenek sunuyor ve ikisini de zorunlu kılıyor (`app.js:89-92, 447, 1139-1148`). B3 `v0-report`'ta oyuncu yalnız `10:30`'u deneyip `Hata bildir` dediyse tek satırlık listeden seçim yaptırılıyor (`app.js:580, 1213-1218`).
  2. **Simülasyon yerine tik:** B1 `verify`'da "Sayfayı yenile" ve "Salonun telefonunda aç" yenileme veya cihaz değişimi yaşatmıyor; yalnız `.source` metni değişiyor ve yeşil tik ekleniyor (`app.js:1160-1174`); `markEntering()` (`app.js:1477-1485`) tetiklenmiyor (algısal etki teyitsiz).
  3. **Hikâye sonuçları B1'den sonra kayboluyor:** B1 `launched` kilit ekranı bildirimi (08:12, "Üç kişi kapıdan döndü.", `app.js:987-1001`) oyunun en dramatik anı; "Önce kendim deneyeyim" diyenler bunu görmüyor. B2 ve B3'te hatalı onayda müşteri tepkisi yerine kuru alt bant uyarısı (`#hint-text[data-kind=feedback]`, `app.js:281, 589-594`, `styles.css:813`).
  4. **Robot kişiliği tek kullanımlık:** `mood: "wrong"` (üstü çizilen iddia, kafa sallama, ter damlası; `styles.css:231-238, 959-964`) yalnız 1 kez (`app.js:1074`, B1 `caught`); `mood: "sorry"` yalnız 1 kez (`app.js:1113`). B2'de AI tek cümlede donuyor (`app.js:1191`), B3'te iki kez yakalanmasına rağmen mahcup olmuyor (`app.js:1227`).
  5. **Donuk ilerleme çubuğu:** `progressRatio()` (`app.js:635-647`) B1'in `ready → trying → added → caught` arasındaki 4 ekranında %12'de sabit; B3'te her sürümde 4–5 dokunuş boyunca ilerlemiyor (`app.js:644`).
- *Uyarısı:* Puan, can, süre, XP eklemek teknik bilgisi sınırlı yetişkinlerde deneme cesaretini kırar ve sınav atmosferi yaratır. Kontrol listesi hissini kıracak şey puan değil, **her kararın salon hikâyesinde canlı tepki üretmesi** ve sıfır kararlı adımların temizlenmesidir.

### 4.2 (a) Başlangıçtaki pozitif gelişim yayı — 3 adımlı aktif "Salonunu Aç" yayı

Hedef: ilk 45–60 saniyede pasif okuma yerine artan yetkinlik ve hak edilmiş başarı; 4–6 dk bütçesini şişirmeden ve B1 `ilkYayinKarari` testini bozmadan (ısınmada hata/yenileme/çift cihaz yok). Toplam ~45–55 sn (**süre tahmini teyitsiz**).

0. **Sipariş ekranında 1 dokunuşluk sahiplik:** `order` (`app.js:932-941`) önceden yazılı balon yerine tek dokunuşluk gerçek seçim (ör. "İlk olarak hangi hizmet ağırlıklı?" → Saç kesimi / Fön & bakım / Boya, veya 3 salon adı çipi). Seçim telefonun `.app-bar` başlığında veya Ece'nin randevusunda görünsün. Ekstra ekran yok.
1. **Bul (gerçek seçimle keşif):** `making` sonrası takvim `Bugün` sekmesinde açılır; `Yarın` gerçek sekme görünümünde olmalı (`styles.css:604` istisnası kalkar). Yarın'da 2 müşteri (ör. Ece · 14:00, Mert · 16:00). Görev: "Ece yarın ne yaptıracak? Yarın sekmesinden Ece'yi bul." Mikro-ödül: Ece kartı açılır, 3 segmentli ısınma çubuğu 1/3 dolar, AI abartısız onay verir.
2. **İşlem yap (aktif aksiyon + canlı müşteri geri bildirimi):** Mevcut `notification()` (`app.js:865-873`) ile Ece'den istek bildirimi (ör. "Saç kesimine fön de ekleyebilir miyiz?"). Tek aktif buton: `Fön ekle` (veya `Randevuyu onayla`). Kart güncellenir, ikinci bildirim düşer, çubuk 2/3.
3. **Bugüne geç (B1 kancasına köprü):** AI: "Yarın tamam! Bugün 10:30 boş mu bakalım — Bugün sekmesine geç." `3/3` tamamlanır. Ayrı `found` ekranı ve dev `#win-art` yerine ölçülü tek satırlık şerit ("İlk 3 kontrol tamam ✓ — Salonun takvimi elinde"), ardından AI'ın özgüvenli geçişi (`mood: "claim"`): "Her şey tıkırında. Müşterilere açmaya hazır." → doğrudan `ready`.

Gerekçe: `found` ara ekranı (`app.js:896-906`) kaldırılıp 3. adıma entegre edilirse ekran sayısı artmaz; etkileşim ~20–25 sn uzar (**teyitsiz**), oyuncu "müşteriyi buldum, isteğini işledim, bugünü kontrol ettim" yayıyla B1'e girer ve AI'ın "Hazır" iddiasına inanması gerçekçi olur.

### 4.3 (b) Bölüm 3 — Seçenek C: tek vaka, 2 net perde + canlı mini takvim

| Seçenek | Ne değişir | Artı | Eksi |
|---|---|---|---|
| A. v1'i atıp yalnız çift randevuya indirmek | B3: v0 → düzeltme → v2 | En hızlı, en düşük yük | Regresyon dersi (`app.js:1369`) silinir |
| B. 4 vakaya bölmek | Aşırı kısıtlama yeni Vaka 4 | Her vaka tek kavram | "3 vaka" (`index.html:115`) ve telemetri şeması (`bolumler`, `app.js:154-164`) değişir; akış uzar; yan etki bağı zayıflar |
| **C. Tek vaka, 2 net perde** | Elif kurulum ekranı, tek seçenekli rapor listesi ve gizli `Takvim → 10:30` şartı kalkar; canlı takvim şeridi; v0/v1/v2 başlık ve görevleri ayrışır | Regresyon dersi ve 3 vaka korunur; dokunuş ~15 → **9–10**; gizli tuzak kalkar; düşük efor | Hâlâ 2 düzeltme turu var; yükün yeterince düştüğü canlı testte doğrulanmalı (**teyitsiz**) |

**Gemini'nin tek net tavsiyesi: C.** Karmaşıklığın kaynağı: aynı ekrana 3 kez bakarken önce Elif'i elle eklemek (`app.js:1234-1236`), tek saat denenmişken 1 maddelik listeden kanıt seçmek (`app.js:1213-1218`), sonra görevde geçmeyen `Takvim → 10:30 → Aç ›` şartına takılmak (`app.js:555, 593-594, 1253-1255`).

Önerilen akış (9–10 dokunuş, 0 gizli tuzak):
- **Kalıcı bileşen:** `Randevu / Takvim` sekmeleri kalkar; telefonun üstünde 2 satırlık canlı şerit: `10:30 · Elif` (baştan kayıtlı, B2'deki Duru gibi) ve `11:00 · Boş`; altında "Can için saat seç" → `[10:30]` `[11:00]`.
- **Perde 1 — Çakışmayı yakala (v0, 2–3 dokunuş):** Başlık "Tek koltuk, iki müşteri"; görev "Elif 10:30'da koltukta. Can da 10:30 istiyor — dene bakalım." `10:30` → şerit kırmızıya döner: `10:30 · Elif + Can (Çakışma!)`. Yalnız `10:30` denendiyse 1 maddelik seçim atlanır → kanıt balonu + `Düzeltme iste`. AI `mood: "wrong"` ("Saatleri kontrol ettim" üstü çizilir); `1/2 · Çakışmayı yakaladın`.
- **Perde 2 — Aşırı kısıtlamayı yakala (v1, 4 dokunuş):** Başlık "1. düzeltme: Boş saat açık mı?"; görev "AI çakışmayı kapattı. 10:30'u ve boş olan 11:00'i dene." İkisi de reddedilir; `Hata bildir` → 2 yanıt arasından `11:00 · Reddedildi` seçilir (gerçek 2'li karar) → `Düzeltme iste`. AI yine `mood: "wrong"`: "Haklısın, bütün saatleri kilitlemişim."; `2/2 · Aşırı kısıtlamayı yakaladın`.
- **Son doğrulama (v2, 3 dokunuş):** Başlık "2. düzeltme: İki müşteri, iki saat"; `10:30` reddedilir, şerit `10:30 · Elif ✓`; `11:00` onaylanır, şerit `11:00 · Can ✓`; `Onayla` → B3 tamam. Gizli şart kalkar.

(Not: Gemini bunu "2 perde" diye adlandırıyor ama akışta v0, v1 ve v2 olmak üzere 3 durum var; üçüncüsü son doğrulama olarak konumlanıyor.)

### 4.4 (c) Çekirdek döngü — "test kontrol listesi" hissini kırma

Puan/can eklemeden 5 değişiklik:
1. **Suçüstü yakalama payoff'unu tüm vakalara yay:** `mood: "wrong"` şu an yalnız `app.js:1074` (B1 `caught`). B3 v0 ve v1 yakalandığında da tetiklensin; B2'de doğru onayda AI "Bu kez gerçekten sağlam yaptım!" diye sevinsin (`claim`).
2. **Hatalı karara kuru uyarı yerine canlı müşteri bildirimi:** `notification()` (`app.js:865-873`) B3 hatalı `Onayla`'da: v0 → Elif: "10:30'da geldim ama koltukta Can oturuyor!"; v1 → Can: "11:00 boş ama sistem randevu vermedi, başka yere gittim."
3. **B1 `request` ve `verify`'ı gerçek oyuna çevir:** `request` (`app.js:1135-1149`) 2/2 zorunlu seçim yerine **3 seçenekten 2 doğru**; çeldirici: "Sadece ekranda 'Onaylandı' yazısı çıksın" → seçilirse AI "Onu zaten yapmıştım; kayıt yine silinir". `verify` (`app.js:1151-1177`): "Sayfayı yenile"de 250–300 ms yenileme flaşı/iskelet geçişi; "Salonun telefonunda aç"ta `.app-bar` rengi ve "Salonun telefonu" başlığıyla belirgin cihaz geçişi (algısal etki teyitsiz).
4. **Donmayan ilerleme çubuğu:** `progressRatio()` (`app.js:635-647`) B1 alt görünümlerini ve B3 içi adımları ağırlıklandırsın (tutundurma etkisi teyitsiz).
5. **Final ve tekrar temposu (`gate`, `app.js:1296-1381`):** B3'ün hemen ardından aynı arayüzü 4. kez oynama teklifi ("Son vakayı tekrar oynayalım mı?", `app.js:1323`) yorucu. Önerilen sıra: Kişisel özet (`result`) + kısa testçi kimliği (ör. "Önce deneyen" / "Gözünden kaçırmayan") → yeni vaka sorusu (`question`) → kapanış (`end`); gönüllü tekrar kapanışta ikincil "Bonus: Sürpriz sürüm yakala" butonu ve taze isim/saatlerle (Selin / Deniz, 14:00 / 15:00).

### 4.5 (d) Gözden kaçan 8 kritik bulgu

| # | Sorun ve kod kanıtı | Etki | Önerilen en küçük çözüm |
|---|---|---|---|
| 1 | Küçük ekranlarda karar açıklamaları tamamen gizleniyor: `styles.css:871-874` `@media (max-height: 760px) { .decision-group .choice-detail { display: none; } }`; etkilenen metinler `app.js:976, 980, 1052-1053, 1065` | 360×640 ve 375×700'de "Yayına al" ve "Sayfayı yenile" gerekçe satırları görünmüyor (fiziksel cihaz teyitsiz) | `display: none` yerine kompakt tek satır (`font-size: 0.8125rem; line-height: 1.25`); yalnız `max-height: 580px` altında gizle |
| 2 | `gate\|practice` ekranında kırık v1 sürümünü bildirmek haksız kilitli: `app.js:568-577` `if (!both \|\| !s.evidence.has("elif"))` hem `approve` hem `report` için çalışıyor; ana B3'te (`app.js:579-586`) `report` bunu istemiyor | Oyuncu `11:00 Reddedildi` hatasını görüp `Hata bildir` deyince "Takvimde 10:30 kaydını aç." uyarısı ve eksik kontrol hatası alıyor | `app.js:570`'te `s.evidence.has("elif")` şartını yalnız `action === "approve"` durumuna bağla (veya Seçenek C ile kaldır) |
| 3 | Sipariş/hazırlık ekranlarında üst çubuk erken "İlk kontrol" yazıyor: `app.js:94, 1389-1392` `warmupViews` "order" ve "making"i içeriyor | Uygulama sipariş edilmeden "İlk kontrol" | `order`/`making` için "Yeni uygulama" / "Hazırlanıyor" |
| 4 | B1 `caught`'ta yayınlanmamış test müşterisinden şikâyet: `app.js:1076-1077` "Ayşe: Randevu almıştım ama listede görünmüyor." | "Önce kendim deneyeyim" diyen oyuncu yayına almadığı hâlde müşteri şikâyeti görüyor; kurgu çatlıyor | `tryFirst` yolunda "Yayına alsaydın · " + ad ön eki veya "Müşteri gözüyle" çerçevesi |
| 5 | B1 `trying`'de gizli saat (10:30) ve mobil klavye sürtünmesi: `app.js:233, 1009-1039, 1438-1441`, `styles.css:149` | Yalnız müşteri adı alanı var; uydurma ad düşünürken duraksama; sanal klavye açılınca `Kayıt ekle` görünürlüğü riskli (teyitsiz) | `Saat: 10:30` bilgisi + 3 tek dokunuşlu ad çipi (Ayşe, Kerem, Selin) |
| 6 | B3 slot yanıtlarında renk-anlam çelişkisi: `app.js:1245-1248`, `styles.css:617-618` (`accepted` yeşil, `declined` kırmızı) | v0'da hatalı çakışan onay yeşil, v2'de doğru koruma kırmızı (algı teyitsiz) | Slot butonları nötr etiket; yeşil/kırmızı yalnız canlı takvimdeki gerçek duruma |
| 7 | B3 bitişinde çift tekrar teklifi ve finalde pilot telemetrisi: `app.js:1323-1328, 1370-1380, 1428` | `b3-complete`'te "Bölümü yeniden oyna" (`app.js:1428`), sonraki ekranda "Tekrar oyna" (`app.js:1326`); `gate\|end` "Test özeti" (`app.js:1370`) son duygusal anda dördüncü duvarı kırıyor | `b3-complete` ikincil tekrar butonu kalksın; "Test özeti" sade ikincil "Pilot kaydı" bağlantısına çekilsin |
| 8 | Ölü çoklu tema kodu: `app.js:15-49`, `styles.css:344-345` (`klinik`, `spor` tanımlı; `PILOT_THEME = "kuafor"` sabit, `app.js:5, 1089`) | Karmaşıklık; `order` ekranı boş onay adımına dönüşmüş | `order`'ı kuaför içi 1 dokunuşlu seçime çevir; kullanılmayan temaları aktifleştir veya sadeleştir |

### 4.6 Gemini'nin öncelik sırası (az efor – yüksek etki)

1. **Bölüm 3'ü netleştir, gizli tuzakları temizle** (`app.js` + ufak `styles.css`): Elif 10:30'da hazır başlasın; sekmeler yerine üstte canlı takvim şeridi; v2 gizli `Takvim → 10:30 → Aç ›` şartı ve `practice` v1 bildirim engeli (`app.js:570`) kalksın; v0/v1/v2 başlık ve görevleri ayrışsın; tek denemede `v0-report` ara listesi atlansın; v0/v1 yakalanınca `mood: "wrong"`.
2. **Kontrol listesi hissini kır, mobil okunabilirliği kurtar:** B1 `request`'e çeldirici (2/3); `verify` yenileme/cihaz geçişi; B3 hatalı onayda müşteri bildirimi; `progressRatio()` donması; `styles.css:874` açıklamaları kompakt tek satır; B1 `trying`'e saat + 3 ad çipi.
3. **3 adımlı aktif başlangıç yayı:** `order`'a 1 dokunuşluk kuaför tercihi; erken "İlk kontrol" etiketi düzeltmesi (`app.js:94, 1389`); Bul → İşlem yap → Bugüne geç; `Yarın` mor CTA stili (`styles.css:604`); `#win-art` yerine ölçülü 3/3 şeridi; `gate`'te `question`, `practice`'in önüne.

---

## 5. Game PO Değerlendirme Çerçevesi ve İnceleyici (Claude Duet) İçin Açık Sorular

Game PO'nun Gemini önerilerine ilk bakışı: öncelik sırası makul; B3'ün tek vakada netleştirilmesi ve `app.js:570` mantık hatasının düzeltilmesi güçlü adaylar. Ancak bunlar **karar değildir**; aşağıdaki sorulara bağımsız yanıt bekleniyor.

**Açık sorular:**
1. Başlangıçtaki pozitif gelişim yayı (3 adımlı aktif ısınma) oyuncuyu gerçekten içeride tutar mı, yoksa daha iyi bir açılış kancası var mı? Isınma ne kadar uzamalı ki ilk gerilim gecikmesin?
2. B3 tek vakada 2 net perde (Seçenek C) mi olmalı, yoksa 2 ayrı mikro-bölüme mü ayrılmalı? Regresyon dersi nasıl korunur?
3. "Kontrol listesi" / içeride tutmama hissini en güçlü kıracak oyun döngüsü değişikliği nedir? Puan/can olmadan hangi ilerleme ve tepki dili işe yarar?
4. Pilotun 4–6 dk hedefine ve `ilkYayinKarari` ölçümüne zarar vermeden hangi değişiklikler en az efor / en yüksek etkiyi verir? Öncelik sırası Gemini'ninkiyle aynı mı?
5. Gemini'nin 8 bulgusundan hangileri gerçek oyuncu sorunudur, hangileri önemsizdir? Gözden kaçan başka sorun var mı?
6. Görsel dil (font, butonlar, yüzeyler) PR #2 sonrasında "AI generated" hissinden yeterince çıktı mı, yoksa akış değişikliğiyle birlikte ele alınması gereken görsel pürüzler var mı?

**Beklenen çıktı biçimi:** Bağımsız değerlendirme → önceki yorumlarla kıyas → önerilen v2 planı (öncelik sırası, her madde için oyuncu etkisi ve risk) → kabul kriterleri önerisi. Kod değişikliği istenmedikçe yapılmamalı; `main` ve canlı yayın değişmemeli.

---

## İlgili bağlantılar
- Canlı: https://oguzhanturkmen09.github.io/applab/
- Canlı sürüm: https://github.com/oguzhanturkmen09/applab/commit/6d51439
- PR #2 ve test sonuçları: https://github.com/oguzhanturkmen09/applab/pull/2
- Ekran karşılaştırması: https://github.com/oguzhanturkmen09/applab/blob/main/docs/ekranlar/README.md
- Oyun kodu: [`index.html`](../index.html) · [`app.js`](../app.js) · [`styles.css`](../styles.css) · [`README.md`](../README.md)
