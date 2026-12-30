# İlk Kullanıcı Simülasyonu (v7)

> **Rol:** Bu uygulamayı hayatında ilk kez açan, yazılım/kodlama bilgisi sınırlı bir yetişkin kullanıcı.  
> **Kapsam:** Yalnızca `docs/v7-ekranlar/390x844/` ve `docs/v7-ekranlar/360x640/` ekran görüntüleri sırayla incelendi; kod, tasarım notu veya plan görülmedi.

---

## 1. Kapak Ekranı — 5 Saniye Testi (`01-kapak.png`)

Sadece ilk ekrana 5 saniye bakıp durduğumda aklımdan geçenler:

- **Burası ne?**  
  Yapay zeka (AI) kullanarak basit bir randevu uygulaması kurmayı öğreten, kısa ve bölümlere ayrılmış bir eğitim/atölye uygulaması gibi duruyor. Sol üstteki "AppLab" ve sağ üstteki "Bölüm 1 · 3 dk" etiketi bana bunun oyunlaştırılmış bir mini ders olduğunu hemen hissettirdi.

- **Ben burada ne yapacağım?**  
  Kod yazmadan — hatta hiç yazı bile yazmadan — bir kuaför (ya da benzeri bir yer) için randevu ekranı kuracağım; sonra müşteriler bunu kullanırken bir şeyler ters gidecek, ben de eksik kuralları bulup tamamlayacağım. Yalnız *"eksik kuralları yakala ve tamamla"* cümlesi ilk 5 saniyede biraz soyut kalıyor; tam olarak neye basıp ne yapacağımı henüz kafamda canlandıramıyorum ama merak uyandırıyor.

- **Sonunda elimde ne olacak?**  
  Ortadaki "Defne Kuaför" örneğine bakınca sonunda elimde saat seçilebilen buna benzer küçük, çalışan bir randevu ekranı olacak diye anlıyorum. Ama kafamda ufak bir soru işareti kalıyor: *"Bu gerçekten kendi dükkanıma link atıp kullanabileceğim gerçek bir uygulama mı olacak, yoksa 3 dakikalık dersin sonunda elimde kalacak bir deneme/örnek mi?"* ("Örnek · v1" ve "Bölüm 1" ifadeleri bana bunun bir simülasyon olduğunu düşündürüyor ama "gerçek müşteri tepkilerinde" lafı hafiften gerçek bir yayına çıkacakmışım hissi de veriyor.)

- **Devam etmek için ikna edici mi, duraksatan bir şey var mı?**  
  **İkna edici.** Sarı arka plan canlı, tasarım sade ve göz yormuyor. Özellikle düğmenin altındaki **"Kod yok · Yazı yazmadan · 3 dakika"** satırı teknik bilgisi az biri için bütün göz korkutuculuğu kırıyor; *"3 dakikaysa, yazı bile yazmayacaksam bir deneyeyim"* dedirtiyor.  
  **Ufak duraksatıcılar:**
  - *"AI ile randevu uygulaması kur"* deyip altta *"Yazı yazmadan"* demesi bir an kafamı karıştırıyor: benim bildiğim yapay zekaya yazı yazarak iş yaptırılır, yazı yazmadan AI ile nasıl kuracağım?
  - *"Gerçek müşteri tepkilerinde"* ifadesi bir anlığına *"gerçek insanlar mı bağlanacak?"* diye düşündürtüyor.
  - *"Örnek · v1"* içindeki `v1` biraz yazılımcı dili; çok büyük sorun değil ama teknik olmayan biri için soğuk bir kısaltma.
  - Çok küçük görsel detay: telefon çerçevesinin alt köşelerinden dışarı doğru ince koyu yeşil bir kenar taşıyor gibi duruyor.

---

## 2. Ekran Ekran İlk Kullanıcı Deneyimi (390×844)

### `02a-kurulum-bos.png` — Adım 1/5 · Salonunu tarif et
- **İlk bakışta ne anladım?**  
  Benden salonuma bir ad vermemi (ister yazarak ister `Defne` / `Nehir` butonlarından hızlı seçerek), istersem ekstra işlem (`+ Boya`, `+ Bakım`) ve renk seçmemi istiyor; sonra alttaki düğmeyle uygulamayı kuracağım.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - Kapakta *"Yazı yazmadan"* demişti; burada önce boş bir metin kutusu görünce bir saniye duraksadım, hemen yanındaki `Defne` / `Nehir` butonlarını görünce rahatladım.
  - Asıl kafa karıştıran his: Başlık *"AI'a salonunu tarif et"*, alttaki düğme *"AI ile ilk sürümü kur"* diyor ama **ortadaki telefonda uygulama zaten kurulmuş halde karşımda duruyor** (Saç Kesimi, Fön & Şekillendirme, 6 tane saat, Randevuyu al düğmesi). Zaten hazır duran bir şablonun adını ve rengini değiştirirken kendimi "AI'a tarif eden biri" gibi değil, hazır form dolduran biri gibi hissettim.

### `02b-kurulum-dolu.png` — Adım 1/5 · İlk sürüm hazır
- **İlk bakışta ne anladım?**  
  `Defne`'yi seçtim, üstteki kutuda seçimim bir talimat cümlesine dönüştü, alttaki sarı düğme aktif oldu; ona basıp ilerleyeceğim.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - **Önemli görsel tuzak:** Sadece salon adını seçtim diye ortadaki telefon önizlemesinin içindeki **"Randevuyu al"** düğmesi griden koyu yeşile dönüp tıklanabilir gibi parladı! Bir an *"önce yukarıdaki yeşil 'Randevuyu al'a mı basacağım, yoksa en alttaki sarı 'AI ile ilk sürümü kur'a mı?"* diye gözüm iki düğme arasında kaldı.
  - Üstte *"İlk sürüm hazır"*, altta *"Defne v1 kurulmaya hazır"*, düğmede *"AI ile ilk sürümü kur"* yazıyor — ilk sürüm zaten hazır mı, şimdi mi kurulacak, hafif bir dil çelişkisi var.
  - `Talimat: "Defne için Saç Kesimi ve Fön randevu uygulaması kur."` satırı biraz yapay geldi; ben sadece `Defne` düğmesine bastım, sanki AI'a uzun bir komut yazmışım gibi gösteriliyor.

### `03a-ilk-musteri.png` — Adım 2/5 · İlk müşterin
- **İlk bakışta ne anladım?**  
  Uygulama kuruldu, şimdi ben bir müşteri gibi bir saat ve müşteri adı seçip `Randevuyu al` düğmesine basacağım. Çok net, hemen ne yapacağımı anladım.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - *"Müşterin linki açınca bunu görür"* diyor ama gerçek bir müşteri linki açtığında karşısında neden `Selin`, `Kerem`, `Deniz` diye üç hazır isim düğmesi ve herkesin randevularının göründüğü `Randevular` sekmesi olsun? Bunun yazı yazmamak için yapılmış bir deneme olduğunu anlıyorum, yine de "müşterin linki açınca bunu görür" cümlesiyle yan yana gelince hafif yapay kalıyor.

### `03b-ilk-musteri-alindi.png` — Adım 2/5 · İlk randevu alındı
- **İlk bakışta ne anladım?**  
  Selin'in 14:00 randevusu kaydedildi, şimdi alttaki sarı **"Müşterilere aç →"** düğmesine basıp devam edeceğim.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - **Sınır karışıklığı:** Şimdiye kadar siyah telefon çerçevesinin içi *benim uygulamam*, dışı ise *AppLab'in rehberi* idi. Burada *"Sıradaki adım: Aşağıdan 'Müşterilere aç'a dokununca..."* diyen ders yönlendirmesi **doğrudan Defne uygulamasının içine** girmiş! Bir an *"bu mesaj benim müşterime mi görünecek?"* diye garipsedim.
  - Aynı başarı mesajı ekranda 3 kez tekrar ediyor: üstte *"İlk randevu sorunsuz kaydedildi"*, telefonun içinde *"İlk randevu kaydedildi. Temel akış çalışıyor"*, en altta *"Selin için 14:00 randevusu alındı"*.
  - *"Uygulamayı gerçek müşterilere açalım"* cümlesi teknik olmayan birinde bir anlık tedirginlik yaratabilir (*"dur daha yeni kurdum, gerçek insanlara mı açılıyor?"*); simülasyon müşterileri olduğu daha doğal hissettirilebilir.

### `04a-aksaklik-cakisma.png` — Adım 3/5 · Çifte randevu
- **İlk bakışta ne anladım?**  
  Ekran karardı, telefon kilit ekranına `08:12`'de Zeynep'ten mesaj düştü: *"14:00'e randevu aldım ama az önce Selin de aynı saatte olduğunu yazdı."* Hemen neyin patladığını anladım! `Uygulamayı incele`'ye basacağım.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - Çok etkili bir ekran! Özellikle üstteki **"Hata yapmadın; ilk sürüm henüz aynı saate tek kişi kuralını bilmiyor."** cümlesi çok rahatlatıcı, kullanıcıyı suçlamıyor.
  - Çok küçük pürüzler: Kilit ekranının tepesinde hâlâ `Defne` ve `v1` yazması normal bir telefon kilit ekranı hissini azıcık bozuyor; bir de bildirim kartının altında kocaman boş siyah bir alan var.

### `04b-kural-cakisma.png` — Adım 3/5 · Kural seç
- **İlk bakışta ne anladım?**  
  Randevular listesinde 14:00'te hem Selin hem Zeynep kırmızı uyarı simgesiyle görünüyor. Alttan iki çözümden birini seçeceğim: dolu saati **"Dolu" diye kilitlemek** ya da **listeden gizlemek**.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - Çok anlaşılır, duraksatan bir ifade yok.
  - Yalnız burada ilk kez şu his belirginleşti: *"AI'a hangi yaklaşımı uygulamasını söylersin?"* diyor ama aslında önümde 2 şıklı bir test sorusu var; şıkkı seçip *"AI ile uygula"*ya basıyorum.

### `04c-dogrula-cakisma.png` (Kilitle) & `04c-dogrula-cakisma-gizle.png` (Gizle) — Adım 3/5 · Kuralı dene
- **İlk bakışta ne anladım?**  
  Uygulama `v2` olmuş!
  - **Kilitle yolunda:** `14:00 Dolu` diye kesik çizgili bir kutu olmuş; benden `14:00 Dolu` kutusuna dokunmamı istiyor.
  - **Gizle yolunda:** `14:00` listeden tamamen silinmiş, 5 saat kalmış; benden boş bir saate (ör. `15:30`) dokunmamı istiyor.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - **Kilitle yolunda:** Kesik çizgili, gri, açıkça *"basılmaz/kilitli"* görünen `14:00 Dolu` kutusuna *"Devam etmek için 14:00 Dolu kutusuna dokun"* diye zorlanmak biraz ters geliyor. Normalde kilitli düğmeye basılmaz; yönergeyi okumasam basmayı denemezdim.
  - **İki yolda da ortak tuhaflık:** Önceki `Randevu al` ekranında olan `Fön & Şekillendirme`, müşteri isim düğmeleri (`Selin / Kerem / Deniz`) ve `Randevuyu al` düğmesi burada bir anda yok olmuş; telefonun alt yarısı bomboş beyaz ekran kalmış. Kendi uygulamamı değil, kırpılmış bir test parçasını görüyormuşum hissi verdi.

### `04c2-dogrula-cakisma-sonuc.png` (Kilitle) & `04c2-dogrula-cakisma-sonuc-gizle.png` (Gizle) — Adım 3/5 · Çakışma çözüldü
- **İlk bakışta ne anladım?**  
  Seçtiğim kuralın müşteride nasıl bir tepki doğurduğunu görüyorum. En alttaki **"Gizleyince ne olurdu?"** / **"Kilitleyince ne olurdu?"** bağlantısı harika — diğer seçeneği merak etmeden görebilme imkanı vermiş!
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - **Gizle yolunda** müşteri tepkisi çok gerçekçi ve çarpıcı: sarı kutuda *"Zeynep: '14:00 listede yoktu, o saatte kapalı mısınız? Şimdilik 15:30'u seçtim.'"* yazıyor. Saati gizlemenin bedelini anında anladım!
  - **Kilitle yolunda** ise ortada bir bedel hissetmedim: yeşil kutuda *"Zeynep: '14:00 dolu görünüyordu, ben de 15:30'u seçtim.'"* diyor. Üstteki açıklama *"liste biraz daha yoğun"* diyor ama sadece 6 saat olduğu için liste hiç yoğun görünmüyor. Bu yüzden "Kilitle" sanki doğru cevap, "Gizle" sanki hatalı cevapmış gibi dengesiz duruyor.
  - **Ufak tutarsızlık (Kilitle):** Zeynep *"ben de 15:30'u seçtim"* diyor ama telefonda `15:30` seçili değil (oysa Gizle ekranında `✓ 15:30` yeşil seçili görünüyor).
  - Ayrıca Zeynep'in yorum balonu yine Defne uygulamasının kendi ekranının içine yerleşmiş.

### `05a-aksaklik-iptal.png` — Adım 4/5 · İptal talebi
- **İlk bakışta ne anladım?**  
  Yine karanlık kilit ekranı! Bu kez Ayşe'den mesaj gelmiş: 15:30 randevusundan vazgeçmiş ama iptal edememiş.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - **Karakter kopukluğu:** Az önce 15:30'u **Zeynep** seçmişti; burada bir anda 15:30 randevusu **Ayşe**'nin olmuş, Zeynep ortadan kaybolmuş! İlk bakışta *"Ayşe nereden çıktı, 15:30 Zeynep'in değil miydi?"* dedim.
  - **Saat yine `08:12`:** Bir önceki kilit ekranıyla birebir aynı saat (`08:12`), biraz kopyala-yapıştır hissi veriyor.
  - **Yapay müşteri cümlesi:** Ayşe *"İptal edemedim, saat de başkasına açılmıyor."* diyor. Kendi randevusunu iptal etmeye çalışan bir müşteri saatin başkasına açılıp açılmadığını nereden bilsin, niye dert etsin? Müşterinin ağzından uygulamanın tasarımcısı konuşuyormuş gibi duruyor.

### `05b-kural-iptal.png` — Adım 4/5 · İptal kuralı seç
- **İlk bakışta ne anladım?**  
  Randevu listesinde 14:00 Selin ve 15:30 Ayşe var. İki iptal kuralından birini seçeceğim: **"Tek tıkla iptal et, saati hemen aç"** ya da **"Onay sor, iptal edince saati aç"**.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - Yine birebir aynı 2 şıklı kalıp.
  - **Gerçek hayat mantığı sorusu:** Başta bu ekran *"müşterin linki açınca bunu görür"* diye tanıtılmıştı ve az önce Ayşe kendi randevusunu iptal etmek istiyordu. Ama `Randevular` listesinde hem Selin hem Ayşe alt alta duruyor (sonraki ekranda ikisinin yanında da `İptal et` düğmesi var). *"E Ayşe isterse Selin'in randevusunu da mı iptal edebiliyor, yoksa burası artık kuaförün kendi ekranı mı?"* diye içimden geçirdim.

### `05c-dogrula-iptal.png` — Adım 4/5 · İptali dene
- **İlk bakışta ne anladım?**  
  Uygulama `v3` olmuş, randevuların yanına `İptal et` düğmeleri gelmiş. Ayşe'nin yanındaki `İptal et`'e basacağım.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - Gayet net, ne yapacağımı hemen anladım. Yine telefonun alt yarısında geniş boş beyaz alan var ama engel değil.

### `05c1-dogrula-iptal-onay.png` — Adım 4/5 · İptali onayla (Onaylı yolu)
- **İlk bakışta ne anladım?**  
  Ayşe'nin yanındaki `İptal et` düğmesi `✓ Onayla`ya dönmüş; ikinci kez ona basınca iptal tamamlanacak.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - **Ters düşen cümle:** Üstteki alt başlıkta **"Yanlış iptali önlemek için Onayla'ya bas."** yazıyor! Cümleyi okuyunca duraksadım — `Onayla`'ya basmak yanlış iptali önlemiyor, iptali *gerçekleştiriyor*! (Muhtemelen *"Yanlış iptali önlemek için onay adımı eklendi; iptali tamamlamak için Onayla'ya bas"* denmek istenmiş.)
  - **Eksik vazgeçme seçeneği ve renk uyuşmazlığı:** Bir randevuyu silerken çıkan `✓ Onayla` düğmesi onaylayıcı/pozitif koyu yeşil renkte ve yanında **"Vazgeç"** düğmesi yok. Müşteri yanlışlıkla bastıysa nasıl geri dönecek?
  - Sarı kutudaki *"Onay adımı aktif: 15:30 Ayşe randevusu ikinci dokunuşla iptal edilir."* cümlesi bir müşteri mesajından çok teknik sistem notu gibi duruyor (*"15:30 randevusunu iptal etmek istediğinize emin misiniz?"* gibi daha doğal olabilirdi).

### `05c2-dogrula-iptal-sonuc.png` (Tek tık) & `05c2-dogrula-iptal-sonuc-onayli.png` (Onaylı) — Adım 4/5 · Saat yeniden açıldı
- **İlk bakışta ne anladım?**  
  Ayşe listeden silindi, yeşil kutuda `15:30 artık yeniden açık` yazıyor, alttaki sarı düğmeyle Bölüm 1 özetine geçeceğim.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - **Söz verilip gösterilmeyen şey:** Bir önceki ekran *"İptali dene, 15:30'un açıldığını gör"* diyordu ama sonuç ekranında hâlâ `Randevular` sekmesindeyiz; `15:30`'un saatler listesinde gerçekten açıldığını **görmüyoruz**, sadece yazıyla *"açık"* diye okuyoruz.
  - **Önceki adıma göre eksiklik:** `04c2`'de hem müşterinin gerçek tepkisi (Zeynep'in cümlesi) hem de en altta *"Gizleyince / Kilitleyince ne olurdu?"* karşılaştırma linki vardı. Burada **ne müşteri tepkisi var ne de diğer seçeneği kıyaslama linki**! İki ekranın telefon içi birebir aynı; fark sadece üstteki tek satırlık teorik açıklama cümlesinde kalmış.

### `06-final.png` — Adım 5/5 · Bölüm 1 tamamlandı
- **İlk bakışta ne anladım?**  
  Bölümü bitirdim! Defne `v3` özet kartında seçtiğim hizmetler, eklediğim iki kural ve altta **"Aklında kalsın"** ders özeti var. Şimdi uygulamamı serbestçe deneyebilir, sonucu paylaşabilir veya baştan oynayabilirim.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - Çok temiz ve tatmin edici bir kapanış; *"Aklında kalsın"* kutusu gerçekten tüm deneyimin özünü tek seferde kafaya oturtuyor.
  - Başlıktaki **"Defne v3 artık müşteriye hazır."** ifadesi bir an *"bunu gerçekten müşterilerime gönderebileceğim bir link mi veriyor?"* diye düşündürdü; altta `Sonucu paylaş` ve `Baştan oyna` düğmelerini görünce bunun bir eğitim/deneme özeti olduğunu netleştirdim.
  - "Bölüm 1 tamamlandı" yazıyor ama "Bölüm 2"ye dair hiçbir ipucu yok; insan ister istemez *"devamı var mı?"* diye bakınıyor.

### `06b-serbest-deneme.png` — Defne · Serbest deneme
- **İlk bakışta ne anladım?**  
  Kurduğum `v3` uygulamasının tamamı karşımda! `14:00 Dolu` kilitli görünüyor, `15:30` tekrar açılmış; artık istediğim gibi yeni randevu alıp `Randevular` sekmesinden iptal ederek kendi kurallarımı serbestçe kurcalayabiliyorum.
- **Duraksadığım / "neden böyle?" dediğim yerler:**
  - Açıkçası en keyifli ekranlardan biri bu! Önceki adımlarda sürekli "şuna bas, buna bas" diye yönlendirildikten sonra burada gerçekten kendi yaptığım şeye dokunup test edebilmek güzel hissettirdi.
  - Sadece minik bir istek: hazır buraya gelmişken seçtiğim kuralları (kilitle/gizle, tek tık/onaylı) açıp kapatıp anında farkı görmek de çok güzel olurdu.

---

## 3. Küçük Ekran (`360×640`) İncelemesi

`docs/v7-ekranlar/360x640/` altındaki ekranları (`01`, `02a`, `02b`, `03a`, `03b`, `04b`, `04c2` kilitle/gizle, `05b`, `05c1`, `06`, `06b`) tek tek kontrol ettim:

- **En büyük artı:** Şaşırtıcı derecede iyi sığdırılmış! İncelediğim hiçbir ekranda ana düğme ekran dışına taşmamış, yazı kesilmemiş, kaydırma (scroll) gerekmeden tüm içerik tek ekrana oturmuş.
- **Gözüme çarpan sıkışma / pürüzler:**
  - **`01-kapak.png`:** Hiçbir sıkışma yok; çok dengeli, rahat okunuyor, tüm öğeler nefes alıyor.
  - **`02a-kurulum-bos.png` & `02b-kurulum-dolu.png`:** Kayıp/kesilme yok ama **ekran belirgin biçimde sıkışmış**. Telefon önizlemesinin içindeki saat kutucukları (`11:00`, `12:30`...) 390×844'e kıyasla dikeyde iyice yassılaşmış; alt bölümdeki *"Devam etmek için bir salon adı yaz ya da Defne / Nehir seç."* yazısı neredeyse sağ-sol kenarlara sıfırlanmış. Yine de okunabilir ve dokunulabilir durumda.
  - **`04c2-dogrula-cakisma-sonuc.png` (ve `-gizle.png`):** **Net bir görsel sıkışma var!** Saat kutucuklarının üst sırası (`11:00`, `12:30`, `14:00 Dolu`) ile alt sırası (`15:30`, `17:00`, `18:30`) dikeyde birbirine **sıfıra sıfır değiyor** (aradaki boşluk kaybolmuş). Ayrıca `14:00 Dolu` yazısı kesik çizgili kutunun sağ ve sol kenarına oldukça yaklaşmış. Yine de alttaki *"Sonraki müşteri senaryosu"* ve *"Gizleyince ne olurdu?"* kesilmeden sığmış.
  - **`06-final.png`:** Tüm kart ve alttaki 3 düğme (`Uygulamanı serbest dene`, `Sonucu paylaş`, `Baştan oyna`) tek ekrana sığmış — çok başarılı. Sadece en alttaki iki düğme ekranın alt kenarına çok yakın duruyor ve kartın içinde *"Aklında kalsın"* kutusunun üstündeki boşluk daralmış; okunmazlık yok.
  - **`03a` / `06b`:** Telefon çerçevesi ile alt kenar (veya `Özete dön` düğmesi) arasındaki boşluklar dar, `14:00 Dolu` kutusu hafif sıkı ama hepsi rahatça okunuyor ve basılabilir görünüyor.

---

## 4. Deneyim Sonu — 3 Kritik Soru

### 1) Tek cümle testi
> **Bir arkadaşıma buradan ne öğrendiğimi tek cümleyle şöyle anlatırdım:**  
> *"Yapay zekayla birkaç dakikada çalışan bir randevu ekranı çıkabiliyor ama gerçek müşteriler kullanmaya başlayınca 'aynı saate iki kişi yazılması' ya da 'iptal edilince saatin geri açılmaması' gibi eksik kuralları tek tek yakalayıp tamamlamadan o ekran gerçek bir uygulama olmuyor."*

*(Dürüst ek not: "Yapay zekaya nasıl komut yazılır / AI araçları gerçekte nasıl kullanılır?" sorusunun cevabını öğrenmedim; öğrendiğim şey pratik bir araç kullanımı değil, **"AI ilk taslağı kurar, kuralları müşteriyle sınayıp sen tamamlarsın"** zihniyeti oldu — ve bu fikir gerçekten net biçimde geçti.)*

### 2) Kural bedeli farkındalığı
**Kısmen ve dengesiz hissettim.** İki kural kararından yalnızca birinin tek bir şıkkında gerçek bir müşteri bedeli *yaşadım*; diğerlerinde bedel sadece üstteki metinde ders gibi anlatıldı:

- **Çakışma kuralında (`Kilitle` vs `Gizle`):**  
  - **`Gizle`** seçtiğimde bedeli **somut olarak hissettim**: Zeynep'in *"14:00 listede yoktu, o saatte kapalı mısınız? Şimdilik 15:30'u seçtim"* tepkisi *"aa, saati gizleyince müşteri dükkanın kapalı olduğunu sandı!"* dedirtti. Alttaki *"Kilitleyince ne olurdu?"* linki de bu farkı karşılaştırmak için çok etkiliydi.
  - **`Kilitle`** seçtiğimde ise **bedel neredeyse hissedilmedi**: Üstte *"liste biraz daha yoğun"* yazıyordu ama 6 saatten yalnızca 1'i dolu olduğu için ekran hiç kalabalık görünmedi; Zeynep de yeşil kutuda tamamen memnundu. Dolayısıyla ortada iki eşit tercih değil, "iyi şık (Kilitle)" ile "biraz kusurlu şık (Gizle)" varmış gibi hissettim.

- **İptal kuralında (`Tek tık` vs `Onay sor`):**  
  - Burada bedel **yaşanmadı, sadece yazıyla söylendi**. `Tek tık` seçtiğimde hiçbir müşteri yanlışlıkla randevusunu silmedi; sadece üstte *"dalgın bir dokunuşta yanlış iptal riski taşır"* diye teorik bir cümle okudum. `Onay sor` seçtiğimde ikinci kez `Onayla`'ya basarken bir adım uzadığını hafifçe hissettim ama bu bir "bedel"den çok mantıklı bir koruma gibi durdu. Üstelik bu adımda ne müşteri tepkisi vardı ne de *"Tek tık / Onaylı olsaydı ne olurdu?"* kıyaslaması.

### 3) Hissiyat testi
**Kendimi "AI'ı yönlendirip uygulama kuran biri"nden çok, "2 şıklı yönlendirmeli bir sihirbaza / interaktif hikayeye tıklayan biri" gibi hissettim.**

Nedenleri:
1. **AI sahnede gerçekten hissedilmiyor:** Adım 1'de ben sadece `Defne`ye bastım, ekran zaten hazırdı; benim yerime *"Talimat: Defne için..."* diye bir cümle yazıldı. Adım 3 ve 4'te *"AI ile uygula"* düğmesinin üstünden "AI" kelimesini silip sadece *"Uygula"* yazsanız deneyimde hiçbir şey eksilmezdi. AI'ın bir şeyi anladığı, yorumladığı ya da bana özel bir şey ürettiği hissi oluşmadı.
2. **Kararlar 2 hazır şıkla sınırlı ve raylar çok sıkı:** Ne yapacağım her ekranda tek tek tarif ediliyor (*"14:00 Dolu kutusuna dokun"*, *"Ayşe'nin randevusunu iptal et"*). Kendi cümlemi kurma, başka bir kural düşünme ya da özgürce deneme alanı sadece en sondaki `Serbest deneme` ekranında açılıyor.
3. **Yine de kuru bir anket gibi değil:** Kilit ekranına düşen müşteri şikayetleri, telefon çerçevesinde kuralın anında değiştiğini görmek ve en sonda `v3` uygulamasını gerçekten kurcalayabilmek bunu sıradan bir anketten ayırıyor. Özetle kendimi **"AI yöneten uygulama kurucusu"** gibi değil, **"bir uygulamanın müşteri tepkileriyle nasıl olgunlaştığını örnek üzerinden izleyen bir öğrenci"** gibi hissettim.
