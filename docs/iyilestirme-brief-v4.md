# AppLab — v4 İyileştirme Brief'i (Pozitif Ürün Yolculuğu, Düşük Odak/DEHB Personası ve 3 Araçlık Akış)

**Hazırlayan:** Game PO · **Tarih:** 13.12.2026 · **Kapsam:** Pilot öncesi son büyük kalite turu (v4) için ortak girdi belgesi.
**Okuyacak araçlar (sırayla):** 1) Gemini 4 Neon (yüksek düşünme) → 2) GPT-6.3 Astra (yüksek düşünme) → 3) Claude Duet.

> **Araçlara not (iki aşamalı okuma):** Önce **Bölüm 2** (hedef kullanıcı), **Bölüm 4** (ürün amacı ve 4 gözlü çerçeve) ve **Bölüm 7** (değişmeyecek sınırlar) üzerinden kendi bağımsız değerlendirmeni kur. Mevcut koda ve **Bölüm 3**'teki gözlemlere ancak ondan sonra bak; kendi değerlendirmenle kıyasla ve ilk bakışını mevcut ürüne nezaketen eğip bükme. Bu belgedeki yön önerileri karar değil, değerlendirilecek girdidir; daha iyi bir yol görürsen gerekçesiyle öner.

---

## 1. Belge Amacı ve Mevcut Durum (v3 — `d67f756`)

| Konu | Durum |
|---|---|
| Repo | https://github.com/oguzhanturkmen09/applab — `main` dalı, son commit `d67f756` (PR #4 merge, 13.12.2026 13:31 TSİ) |
| Canlı demo | https://oguzhanturkmen09.github.io/applab/ (GitHub Pages `main` dalından yayınlar) |
| Güncel ekran görüntüleri | [`docs/v3-ekranlar/`](v3-ekranlar/) — 37 ekran, `390×844` (dosya adları bölümleri "b1/b2/b3" diye anar) |
| Oyun dosyaları | 3 statik dosya: `index.html` (7.830 B) + `app.js` (73.940 B) + `styles.css` (77.432 B) = **159.202 B** |
| Sürüm etiketi | `APP_VERSION = "2026-12-13-v3"` (`app.js:3`) |
| Önceki brief | [`docs/iyilestirme-brief-v2.md`](iyilestirme-brief-v2.md) (v2 turunun girdileri; bağlam için) |

**AppLab nedir:** Kısa, mobil öncelikli (360–390 px), tek parmakla oynanan, Türkçe bir web oyunu. Oyuncu bir kuaför salonu işletir; yapay zekâ (robot) randevu uygulamasının "hazır" olduğunu söyler. Oyuncu uygulamayı dener, kayıtları kontrol eder ve yayına alıp almayacağına karar verir. Temel öğrenme hedefi: yapay zekâ "hazır, test ettim" dese bile yayına almadan önce kendi gözünle denemek, hatayı yakalamak ve net tarif etmek gerekir.

### v3'te ne çözüldü
- **Isınma kaldırıldı:** Başlangıçtaki Ece/Mert ısınma bölümü (yayınlanmamış uygulamada müşteri görünmesi çelişkisi) kalktı. Akış: kapak → 2 adımlı kurulum (**salon adı** + **iç uygulama rengi**) → kısa "Hazırlanıyor" → **ilk yayın kararı** ("Yayına al" / "Önce kendim deneyeyim"). Yayına gelene kadar dokunuş 7'den 3'e indi.
- **Ortam etiketleri:** Her telefonun üstünde bağlam yazısı var: `Taslak · Müşteriler henüz görmüyor`, `Müşteri ekranı · Taslak`, `Salonun telefonu`, `Güncelleme · Müşteriler henüz görmüyor`.
- **Robotun kapsamı net:** Hazırlık ekranında robot "Önce randevu alma kısmını yapıyorum. İptal ve tek koltuk kuralı sonraki güncellemelerde." diyor.
- **Ek bulgular E1–E6 kapandı:** kör yayından sonra geri saran oyuncuya müşteri mesajı "Yayında olsaydı gelecek mesaj" kartında gösteriliyor; geri dönüşlerde ilerleme çubuğu düşmüyor vb.
- **Küçük düzeltmeler:** klavye kendiliğinden açılmıyor, çoklu seçimde kare kutu, bölüm tekrarında salon adı/rengi korunuyor, pilot kaydına süre ve yanlış sayısı eklendi.
- **B1 sonu tuşu:** `Uygulamayı yayına al` (bu dokunuş ölçüme yazılmaz).
- **Testler:** mantık testleri **14/14**, tarayıcı (e2e) testleri **6/6** (`360×640`, `375×700`, `390×844` × dikkatli/aceleci yol).
- **Açık doğrulama:** gerçek iPhone / iOS Safari testi ve 5–8 kişilik dış kullanıcı pilotu **yapılmadı (teyitsiz)**.

### Neden v4'e gidiyoruz
v3 teknik olarak temiz ve mantık boşluklarının çoğunu kapattı. Ancak kurucunun canlı iPhone oynayışında ortaya çıkan sorun şu: **oyun hâlâ arka arkaya dizilmiş 3 test vakası gibi hissettiriyor.** "Kendi salon uygulamamı kurdum, canlıya aldım, ilk müşterimi kazandım, salon büyüdükçe yeni özellik ekledim" yolculuğu yaşanmıyor.

v4, **pilot öncesi son büyük kalite sıçramasıdır**: oyun, "yaşanan, pozitif bir ürün kurma deneyimi"ne taşınacak. v4 canlıya çıktıktan sonra **kod dondurulacak** ve 5–8 kişilik gerçek kullanıcı pilotuna çıkılacak. Bu yüzden v4 kapsamı sıkı tutulur (bkz. Bölüm 4.4).

---

## 2. Hedef Kullanıcı Personası (Birincil Odak)

Tüm tasarım kararları şu kullanıcı gözüyle verilmelidir:

- **Ürünü hiç tanımıyor**, AppLab'i ilk kez açıyor; önceden anlatılmış bir bağlamı yok.
- **Yazılım projelerinde veya süreçlerinde hiç çalışmamış**, teknoloji sektörü dışından.
- **Yapay zekâyla ürün geliştirme süreçlerini öğrenmek ve kendi ürününü yapmak istiyor.**
- **Odak süresi düşük (DEHB / ADHD profili dahil):**
  - Ekranı satır satır okumaz, **tarar**.
  - Metin duvarında ve aynı ekrandaki çoklu metin katmanında **kopar**.
  - Hızlı dokunuş, **net görsel işaret** (renk, rozet, ikon) ve **sık mikro-ödül** (ilerleme ve başarı hissi) bekler.
  - Otomatik geçen ekrandaki metni okuyamaz.
  - Teknik/kurs dili ("vaka", "testçi", "doğrulandı") ona sınav hissi verir ve yabancılaştırır.

**Başarı ölçütü (persona gözüyle):** İlk kez açan biri ilk 10 saniyede oyunun amacını ve neden dokunacağını anlamalı; her ekranda "şu an neredeyim, bu uygulama taslak mı canlı mı, sırada ne var" sorusunu düşünmeden yanıtlayabilmeli; bitirdiğinde "uygulamamı kurdum ve yayına aldım" hissiyle çıkmalı.

---

## 3. Gerçek iPhone Testi Gözlemleri ve Yakalanan Kopukluklar (v3 Canlı Test)

Aşağıdaki gözlemler kurucunun v3 canlı sürümünü gerçek iPhone'da oynarken yazdığı notlardan ve Game PO'nun `docs/v3-ekranlar/` ekranlarını incelemesinden gelir. Kod satırları `d67f756` sürümüne aittir.

### 3.1 Pozitif amaç yerine hata avı hissi
- Oyun, "sıradaki hatayı bul" diyen bir **test sınavı / negatif senaryo öğretme** oyunu gibi hissettiriyor.
- Kurucunun isteği: ana amaç **pozitif** olmalı — *kendi uygulamanı kur → yayına al → ilk müşterin gelsin → salon büyüdükçe yeni özellik ekle*. Yolda çıkan hatalar (kayıp kayıt, gereksiz hata bildirimi, çakışma, aşırı kısıtlama) bu yolculuğun **doğal aksilikleri** olarak yedirilmeli; amaç olmamalı.
- Üst bar hâlâ `Vaka 1/3` – `Vaka 3/3` diyor (`app.js:1481`); bu dil sınav/kurs çağrışımı yapıyor.

### 3.2 Yayın anı ve canlı müşteri geçişi yok
- B1 sonunda `Uygulamayı yayına al` tuşuna basınca oyun **doğrudan B2'nin güncelleme ekranına** geçiyor (`16-b2-iddia`: robot "Uygulaman yayında. İptal özelliğini ekledim…").
- **Yaşanmayan adımlar:** "Uygulaman yayınlanıyor" → "Uygulaman yayında!" → "İlk müşteri randevusu geldi". İlk kez canlıya çıkmanın kutlama/ödül anı yok.
- Kurucunun isteği: bu gelişmeler **adım adım gösterilmeli**; hata senaryoları da "yaşanmış bir deneyim" hissi vermeli.
- **Küçük mantık hatası:** B1 sonu ekranında, tuşa basılmadan önce metin "… Artık müşteriler randevu alabilir." diyor (`app.js:37`, `15-b1-tamam`).

### 3.3 Müşteri gelişi ve ekran geçişlerinde kopukluk
- **Duru (B2)**, **Elif ve Can (B3)** ne zaman ve nasıl randevu aldı belli değil; oyuncu bu müşterilerin gelişini görmüyor, fark etmiyor.
- İç ekranlar arası geçişlerde oyuncu kaybolabiliyor; geçişler daha anlaşılır ve takip edilebilir olmalı. (Bu, yalnız Elif/Can için değil **tüm akış** için geçerli.)
- B2 sonunda buton hâlâ mekanik `Sonraki bölüme geç` diyor (`app.js:1518`, `20-b2-tamam`); güncellemenin canlıya çıktığı görünmüyor.
- Yeni özellikler (iptal, tek koltuk kuralı) gerçek bir müşteri ihtiyacından doğmuyor; robot bir anda "ekledim" diye giriyor.

### 3.4 Bilişsel yük ve düşük odak sürtünmeleri
- Aynı ekranda 4–5 metin katmanı üst üste: üst bar, başlık, robot balonu, ara açıklama, gri durum yazısı, telefon içi içerik (ör. `16-b2-iddia`, `21-b3-v0`). Düşük odaklı biri ortadaki küçük metinleri atlayıp doğrudan parlak butona basar.
- **Durum yazısı küçük ve gri:** `Taslak · Müşteriler henüz görmüyor` / `Güncelleme · Müşteriler henüz görmüyor` gibi bağlam bilgisi tarayan göz tarafından kolayca kaçıyor.
- **"Hazırlanıyor" ekranı:** `ORDER_DELAY_MS = 2200` (`app.js:4`) ile 2,2 sn sonra kendiliğinden geçiyor; bu sürede oyuncunun sipariş balonu + robotun 2 cümlelik kapsam açıklaması + 3 yapım adımı gösteriliyor (`04-hazirlaniyor`). Otomatik geçen ekranda bu metin okunamıyor.
- **Teknik/kurs dili:** `Vaka 1/3` (`app.js:1481`), `sürüm` ifadeleri, bölüm sonlarındaki `DOĞRULANDI` damgası (`app.js:1347`), sonuç ekranındaki `Önce deneyen testçi` / `Geri sarıp kontrol eden testçi` etiketi (`app.js:1398`).

### 3.5 Final özet ve kapanış ekranı
- **Sonuç ekranı (`32-sonuc`):** "Neleri fark ettin?" başlığı + testçi etiketi + 3 not + tekrar teklifi; kişisel ama ürün başarısı hissi zayıf, test karnesi çağrışımı var.
- **Son ekran (`37-son`):** "Sıra senin uygulamanda" + tek vurgulu cümle + ikinci cümle + "Pilot kaydı" + `Ana ekrana dön`; altta büyük boşlukla soğuk bitiyor.
- Kurulan salonun (adı ve rengiyle) başarısını gösteren görsel bir **özet / mezuniyet kartı** yok.
- **"Bu anıyı / gelişmeyi paylaş"** seçeneği yok. Paylaşım yalnız **oyun sonunda**, akışı bölmeden, telefonun yerel paylaşım menüsü + kopyalama yedeğiyle ve **sıfır dış istekle** olmalı. (B1 ortasına konursa oyuncuyu oyundan çıkarıp tamamlama oranını düşürme riski var.)

### 3.6 Küçük P2 notu
- Kör yayın sabahında metin "Ertesi sabah üç müşteri kapıdan döndü." diyor (`app.js:1052`), ama ekranda 2 bildirim kartı (Zeynep, Hakan) gösteriliyor.

---

## 4. 4 Gözlü Değerlendirme Çerçevesi

### 4.1 Tutarlılık (anlatı ve durum)
- Her sürümde şu döngü **gözle görülür** olmalı: **Taslak/Test → Canlı (müşteri geldi) → Yeni İhtiyaç → Güncelleme Taslağı**.
- Oyuncu hiçbir ekranda "test ortamında mıyım, canlıda mıyım?" diye tereddüt etmemeli.
- Metin, tuş ve durum göstergesi aynı anda aynı şeyi söylemeli (ör. yayına almadan önce "müşteriler randevu alabilir" denmemeli).

### 4.2 Yazılım Yaşam Döngüsü (SDLC)
Oyun, teknik olmayan birine gerçek bir ürün çıkarma döngüsünü **tek bir teknik terim kullanmadan** yaşatmalı:

| Aşama (teknik karşılığı) | Oyundaki karşılığı |
|---|---|
| Kurulum | Salon adı + renk seçimi, robot ilk sürümü hazırlar |
| Smoke / kalıcılık testi | B1: kayıt yenilemede ve ikinci cihazda kalıyor mu |
| Release v1 + canlı geri bildirim | İlk yayın, ilk gerçek müşteri, iptal ihtiyacının doğması |
| Regresyon testi | B2: iptalden sonra değişmemesi gereken (yarınki) kayıt yerinde mi |
| Release v2 + yoğunluk | İptal canlıda, salon dolmaya başlar, çakışma ihtiyacı doğar |
| Sınır / edge-case testi | B3: dolu saat ve boş saat denenir; ilk düzeltme her şeyi kapatır |
| Release v3 | Son sürüm canlıda; final özeti |

Şu an yalnız *test* halkaları görünüyor; **yayına çıkış (release)** ve **canlı geri bildirim / yeni ihtiyaç** halkaları eksik.

### 4.3 Eğitim Uygulaması Deneyimi
- **Korunacak güçlü yanlar:** aktif deneme, güvenli hata alanı (kör yayından sonra "Geri sar"), çeldirici koşul, ipucu sistemi.
- **Eksik 1 — Pozitif pekiştirme:** oyuncu "hata yakaladım" değil, "kendi uygulamamı ayağa kaldırdım ve ilk müşterimi kazandım" ödülünü yaşamalı.
- **Eksik 2 — Kapanışta transfer:** finalde oyuncunun kazandığı **3 kalıcı alışkanlık** görsel olarak toplanmalı:
  1. Başarı mesajından sonra kaydı yeniden aç (yenile ve başka cihazda bak).
  2. Değişmemesi gereken kayda da bak.
  3. Dolu saati de boş saati de dene.
- Düşük odaklı kullanıcı için ödüller **tek bakışlık** olmalı; uzun anlatım ekranı eklenmemeli.

### 4.4 Ürün Yönetimi ve Kapsam Sınırı
- v1 → v2 → v3 yapıldı ama henüz dışarıdan **tek bir gerçek kullanıcı oynamadı**. İçeride sonsuz cilalamaya düşülmemeli.
- Süre/adım sayısı, kısa ve yüksek ödüllü köprü anları için **~3,5–4 dakikaya** kadar esneyebilir (hedef tahmin; gerçek ölçüm teyitsiz).
- **Eklenmeyecekler:** yeni vaka, yeni mekanik, puan/can/süre sayacı/XP, yeni ölçüm sorusu, gereksiz ekran veya metin.
- **Yön önerisi (karar değil):** `1/3` ilerleme dili + 2 kısa canlı yayın/ihtiyaç köprüsü (B1→B2 ve B2→B3) + final özet/paylaşım kartı.
- v4 sonrası kod dondurulur ve 5–8 kişilik pilota çıkılır.

---

## 5. Gelişim Yönü ve Araştırma Başlıkları (Araçlara Öneriler)

Araçlar bu başlıklarda kendi bilgisiyle ve mümkünse kaynaklı araştırmayla öneri geliştirebilir. Kaynak gösterilemeyen iddialar "teyitsiz" olarak işaretlenmeli.

1. **Pozitif ürün yolculuğu ve mikro-ödül tasarımı**
   - Duolingo, Brilliant ve benzeri mobil mikro-öğrenme ürünlerinde düşük odaklı (DEHB) kullanıcıyı akışta tutan görsel hiyerarşi ve ilerleme dili.
   - Tek bakışlık ekranlar: her ekranda en fazla **tek kısa ana cümle** ve tek belirgin ana aksiyon.
   - Renkli, gözün hızla yakaladığı mini **durum rozetleri** (`Taslak` / `Canlı` / `Güncelleme`) — mevcut gri durum yazısının yerine veya güçlendirilmesi olarak.
   - Hafif CSS kutlama efektleri (parıltı, küçük konfeti vb.); mevcut `prefers-reduced-motion` kurallarıyla uyumlu (`styles.css` içinde `reduce` ve `no-preference` sorguları var).
   - Uyarı: puan, can, süre sayacı gibi klasik oyunlaştırma öğeleri güvenli deneme yaklaşımıyla çelişebilir; ödül, salon hikâyesindeki gerçek gelişmeden gelmeli.
2. **Yayın ve müşteri geçişi**
   - "Uygulaman yayınlanıyor → Uygulaman yayında! + ilk müşteri bildirimi + canlı takvimde ilk kayıt" köprüsünün oyuncu yükünü artırmadan, **en fazla 1 dokunuşla** ve doğal akışla nasıl kurulacağı.
   - B2→B3 köprüsü: güncelleme canlıya çıkar, salon yoğunlaşır, Elif ve Can'ın gelişi bağlama oturur.
   - Köprülerde gösterilen müşteri olaylarının zaman sırası oyuncuya açık olmalı.
3. **Teknik dışı dil**
   - `Vaka 1/3`, `testçi`, `DOĞRULANDI`, `Sonraki bölüme geç` gibi ifadelerin teknoloji dışından kullanıcıya sıcak gelen gündelik ürün diline çevrilmesi (ör. gündelik ilerleme dili; kesin metinler araçların önerisine açık).
   - Robotun dili sıcak ve kısa kalmalı; teknik terim eklenmemeli.
4. **Final özet ve paylaşım kartı**
   - Salon adı ve rengini taşıyan, 3 alışkanlığı tek bakışta özetleyen görsel bitiş kartı; alt boşluğun giderilmesi.
   - Paylaşım: Web Share API + desteklenmiyorsa pano kopyalama yedeği; yalnız oyun sonunda; dış istek yok; paylaşılan metne salon adı dışında kişisel/pilot verisi girmemeli.
   - Gönüllü tekrar ve yeni vaka ilgisi sorusunun sırası ve pilot ölçümü bozulmamalı.

---

## 6. 3 Araçlık Çalışma Akışı ve Her Araçtan Beklentiler

### Adım 1 — Gemini (4 Neon, yüksek düşünme): araştırma destekli tasarım ve deneyim önerisi
- **İki aşamalı körleme:**
  1. Önce mevcut koda ve ekranlara bakmadan; hedef persona (Bölüm 2), pozitif ürün yolculuğu, düşük odak/DEHB pedagojisi ve SDLC gözüyle **ideal akış ve tasarım ilkelerini** çıkar.
  2. Sonra bu belgeyi ve GitHub `main` (`d67f756`: `index.html`, `app.js`, `styles.css`, `README.md`, `docs/v3-ekranlar/`) kodunu/ekranlarını incele; ilk bakışını mevcutla kıyasla.
- **Beklenen çıktı:** Araştırma destekli, **ekran ekran** tasarım ve deneyim öneri raporu: ideal akış, mevcut kopukluklar, önerilen yeni akış (her ekranın amacı, görünen metin/rozet, dokunuş sayısı, geçiş mantığı), neyin değişeceği / neye dokunulmayacağı, kapsam dışı öneriler.

### Adım 2 — GPT-6.3 Astra (yüksek düşünme): uygulanabilir v4 spesifikasyonu
- Gemini çıktısını + bu belgeyi + gerçek `app.js` / `styles.css` / `index.html` kodunu **eleştirel süzgeçten** geçir.
- Aşırı karmaşıklığı, kapsam taşmasını ve persona/ölçüm açısından riskli önerileri ayıkla; hangi öneriyi neden aldığını veya elediğini kısa yaz.
- **Beklenen çıktı:** Kesin ekran akışı, kesin Türkçe metinler, durum geçişleri (Taslak/Canlı/Güncelleme), köprü anları, final kartı ve paylaşım davranışı, ölçüm etkisi (hangi alan etkilenir/etkilenmez), değişecek dosyalar ve **kabul kriterleri (KK)** içeren v4 spesifikasyonu. Önce plan/tasarım; kod yazma bu adımda istenmiyor.

### Adım 3 — Claude Duet: uygulama, test ve PR
- GPT-6.3 Astra'nın kesin spesifikasyonunu **proaktif** uygula: yeni branch `iyilestirme/v4-...` aç, planı adım adım kontrol ederek uygula.
- Tüm mantık testlerini (`node tests/logic.test.js`) ve tarayıcı testlerini (`node tests/e2e.js`; `360×640`, `375×700`, `390×844`) geçir; gerekiyorsa testleri yeni akışa göre güncelle ama kuralları gevşetme.
- Güncel ekran görüntülerini repoya ekle (ör. `docs/v4-ekranlar/`), çıktıyı ve teslim notunu kendin GitHub'a koy.
- **PR (#5)** aç ve Game PO bağımsız doğrulamasına sun; **`main`'e merge etme.**

### Tüm araçlar için çalışma kuralı
- Gereksiz sorularla kullanıcıyı darlama; çözebildiğin tasarım kararlarını kendi yargınla ver ve gerekçesini kısa yaz.
- Yalnız gerçekten kullanıcıya ait kararlarda (merge, canlı yayın, ödeme, dışa gönderim) dur.
- Gereksiz karmaşıklık katma; en az eforla en yüksek oyuncu etkisini hedefle.
- Bilmediğin veya doğrulayamadığın şeyi "bilinmiyor" / "teyitsiz" diye işaretle.

---

## 7. Değişmeyecek Sınırlar ve Pilot Ölçüm Kuralları

### Teknik sınırlar
- Yalnız 3 statik oyun dosyası: `index.html`, `app.js`, `styles.css`; build, hesap, harici kütüphane yok.
- **0 dış ağ isteği**; Plus Jakarta Sans ve Bricolage Grotesque fontları stylesheet içine gömülü kalır.
- Eski iOS Safari uyumu: `Object.hasOwn` ve `:has()` kullanılmaz.
- Fiyat/TL ifadesi yok.
- Tüm dokunma hedefleri **≥44 px**; **0 yatay taşma**; **0 konsol hatası**.
- Animasyonlar `prefers-reduced-motion` ile uyumlu olmalı.
- Pilot verisi cihazda kalır (`localStorage`); müşteri girdisi kayda girmez.

### Çekirdek 3 öğrenme mekaniği (korunur)
| Bölüm | Mekanik |
|---|---|
| B1 · Kayıp kayıt | Kaydedilen randevu **yenilemede** kalıyor mu ve **salonun telefonunda** görünüyor mu; düzeltmeden sonra iki kontrol tekrarlanır. Düzeltme isteğinde çeldirici koşul vardır. |
| B2 · Duru'nun iptali | Bugünkü randevu iptal edilir, **değişmemesi gereken** yarınki kayıt kontrol edilir; doğru sonuç onaylanabilir. |
| B3 · Tek koltuk, iki müşteri | **Dolu saat ve boş saat** denenir; ilk düzeltme her iki saati de kapatır; ikinci düzeltmeden sonra iki saat tekrar denenir ve mevcut kayıt korunur. |

Kör yayın + "Geri sar" seçeneği, ipucu sistemi, gönüllü tekrar ve yeni vaka ilgisi sorusu korunur.

### Pilot ölçüm bütünlüğü
- `ilkYayinKarari` ilk yayın kararını korur ve **yönlendirilmez** (kör yayın vs. önce deneme ayrımı etkilenmemeli).
- `ilkKontrolSaniye`: **Başla → ilk yayın kararı** ("Yayına al" / "Önce kendim deneyeyim") süresi; anlamı korunmalı.
- `ipucuSayisi` yalnız açık ipucu isteğiyle artar; yanlış denemeler ve geri sarma sayılmaz.
- Oturum yalnız **Başla** ile başlar; kapak yenilemesi boş oturum açmaz.
- `anaOyunSaniye`, `toplamYanlis`, `bolumler[]` alanları ve `applabTestOzeti()` şeması bozulmamalı. Köprü ekranları eklenirse `anaOyunSaniye` süresine etkileri spesifikasyonda belirtilmeli.
- **Salon adı, salon rengi ve müşteri adı kayda girmez.**
- `APP_VERSION` v4'te `v4` olarak güncellenir (ör. `2026-12-…-v4`), böylece pilot kayıtları sürümle ayrılır.

---

## İlgili bağlantılar
- Canlı: https://oguzhanturkmen09.github.io/applab/
- v3 merge commit: https://github.com/oguzhanturkmen09/applab/commit/d67f756
- PR #4 (v3): https://github.com/oguzhanturkmen09/applab/pull/4
- Güncel ekranlar: https://github.com/oguzhanturkmen09/applab/tree/main/docs/v3-ekranlar
- Oyun kodu: [`index.html`](../index.html) · [`app.js`](../app.js) · [`styles.css`](../styles.css) · [`README.md`](../README.md)
