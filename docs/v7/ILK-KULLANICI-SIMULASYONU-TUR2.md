# İlk Kullanıcı Simülasyonu — Tur 2

**Kullanıcı profili:** Uygulamayı hayatında ilk kez açan, teknik bilgisi sınırlı yetişkin. Kod, plan, tasarım notu veya önceki denetimlerin hiçbiri görülmeden yalnızca ekran görüntüleri üzerinden sırayla incelendi.

---

## 1. Yalnızca Kapak Ekranı (`01-kapak.png`) — 5 Saniye Bakış

- **Burası ne?**
  "AppLab" diye bir yer; yapay zekâyla (AI) küçük bir işletme için randevu uygulaması kurmayı öğreten ya da deneten kısa bir eğitim/alıştırma gibi görünüyor. Ortada "Defne Kuaför" örneği olunca "kuaför randevu ekranı yapma denemesi" fikri hemen oturuyor.

- **Ben burada ne yapacağım?**
  "Bölüm 1 · 3 dk" yazdığına göre yaklaşık 3 dakikalık bir ilk bölümde, kod yazmadan ve hatta yazı bile yazmadan bir randevu uygulaması kuracağım; sonra müşteri tepkilerine göre eksik kalan kuralları tamamlayacağım.

- **Sonunda elimde ne olacak?**
  Burası biraz bulanık. "İlk uygulamanı kur" deyince sanki sonunda telefonumda gerçekten kullanabileceğim bir randevu ekranı çıkacakmış gibi geliyor; ama üstte "Bölüm 1" ve telefonun içinde "Örnek · v1" yazdığı için "yok, bu sadece bir ders/simülasyon galiba" diye de düşünüyorum. Çıkışta elimde gerçek bir uygulama mı kalacak yoksa sadece öğrenmiş mi olacağım, 5 saniyede netleşmiyor.

- **Devam etmek için ikna edici mi, duraksatan bir şey var mı?**
  - **İkna edici yanı:** Ekran çok temiz, ferah ve korkutucu değil. Alttaki **"Kod yok · Yazı yazmadan · 3 dakika"** satırı ve tek büyük **"Bölüm 1'e Başla"** düğmesi başlama eşiğini çok düşürüyor; "3 dakikaysa bir bakayım" dedirtiyor.
  - **Duraksatan şeyler:**
    1. **"Gerçek müşteri tepkilerinde"** ifadesi ilk anda hafif kafa karıştırıyor: Gerçekten dışarıdan gerçek insanlar mı girecek, yoksa oyun içi kurgu müşteri mi? "Gerçek müşteriye açıp rezil mi olacağım?" gibi ufak bir tereddüt doğurabiliyor.
    2. **"AI ile"** ve **"Yazı yazmadan"** yan yana gelince bir an şaşırıyorum: Normalde yapay zekâya bir şeyler yazılır diye biliyorum, yazı yazmadan nasıl kuracağım?
    3. **"Örnek · v1"** içindeki `v1` ifadesi teknik bilgisi sınırlı biri için anlamsız; neyse ki akışı bozmuyor.

---

## 2. Ekran Ekran İlk İzlenimler (`390x844`)

### `02a-kurulum-bos.png` — Adım 1/5 · Salonunu tarif et
- **İlk bakışta anladığım:** Bir kuaför salonu kuruyorum. Aşağıdan salon adı yazacağım ya da "Defne / Nehir" hazır seçeneklerinden birine basacağım; istersem Boya/Bakım ekleyip rengi değiştirebileceğim, sonra "AI ile ilk sürümü kur"a basacağım.
- **Duraksadığım yer:**
  - Ortadaki telefon ekranı **daha ben hiçbir şeye basmadan zaten kurulmuş gibi duruyor** (Saç Kesimi, Fön, saatler, "Randevuyu al" düğmesi hep orada). "E bu zaten hazır, AI neyi kuracak?" diye bir an duraksadım.
  - Kapakta "Yazı yazmadan" denmişti, burada boş bir yazı kutusu var; neyse ki yanında "Defne" ve "Nehir" hızlı seç düğmeleri olduğu için yazı yazmak zorunda olmadığımı hemen fark ettim.

### `02b-kurulum-dolu.png` — Adım 1/5 · İlk sürüm hazır
- **İlk bakışta anladığım:** "Defne"yi seçince yukarıda AI'a gidecek tek cümlelik talimat oluştu (`Talimat: “Defne için Saç Kesimi ve Fön randevu uygulaması kur.”`), aşağıdaki sarı "AI ile ilk sürümü kur" düğmesi de aktif oldu.
- **Duraksadığım yer:**
  - **Önemli karışıklık:** Telefonun içindeki **"Randevuyu al"** düğmesi de bir anda koyu yeşil ve tıklanabilir gibi canlandı! Ekranda aynı anda iki parlak/aktif düğme görünüyor (biri telefonun içinde yeşil "Randevuyu al", diğeri altta sarı "AI ile ilk sürümü kur"). İlk kez bakan biri önce telefonun içindeki "Randevuyu al"a basmayı deneyebilir.
  - Ben sadece "Defne"ye bastım ama üstte "AI talimatın hazır" diyor; bunu gerçekten ben yazmışım gibi değil de sistem benim yerime şablonu doldurmuş gibi hissettirdi.

### `03a-ilk-musteri.png` — Adım 2/5 · İlk müşterin
- **İlk bakışta anladığım:** Uygulamanın ilk hali kurulmuş. Şimdi müşteri gözüyle deneme yapıp bir saat ve bir müşteri adı seçeceğim, sonra "Randevuyu al"a basacağım. Çok net, ne yapacağımı hemen anladım.
- **Duraksadığım yer:**
  - Üstte **"Müşterin linki açınca bunu görür"** yazıyor ama aşağıda "Selin / Kerem / Deniz" diye hazır müşteri düğmeleri var. "Gerçek müşterim linki açınca neden listeden Selin, Kerem, Deniz seçsin ki, kendi adını yazması gerekmez mi?" diye 2 saniyelik bir gerçekçilik kırılması yaşadım. Test kolaylığı olduğunu anlıyorum ama cümleyle hafif çelişiyor.

### `03b-ilk-musteri-alindi.png` — Adım 2/5 · İlk randevu alındı
- **İlk bakışta anladığım:** Selin'in 14:00 randevusu "Randevular" sekmesine kaydedilmiş. Artık alttaki sarı "Müşterilere aç →" düğmesine basıp devam edeceğim.
- **Duraksadığım yer:**
  - **"Sıradaki adım: Aşağıdan 'Müşterilere aç'a dokununca..."** kutusu **Defne uygulamasının kendi ekranının içine** konmuş. Uygulamanın kendi içeriğiyle eğitimin bana verdiği yönlendirme iç içe girmiş.
  - Burada da "uygulamayı gerçek müşteriler deneyecek" ifadesi tekrar ediliyor; teknik bilgisi az biri hâlâ "gerçekten internete mi açılıyor bu?" diye hafif tedirgin olabilir ("müşteri senaryoları" gibi daha net bir ifade rahatlatırdı — zaten bir sonraki adımda düğmenin adı "Sonraki müşteri senaryosu" oluyor).

### `04a-aksaklik-cakisma.png` — Adım 3/5 · Çifte randevu
- **İlk bakışta anladığım:** Ekranın siyaha dönmesiyle bir sorun çıktığını hemen anladım. Sabah 08:12'de telefonuma bildirim düşmüş: Zeynep 14:00'e randevu almış ama Selin de aynı saatteymiş. Üstte "Hata yapmadın; ilk sürüm henüz aynı saate tek kişi kuralını bilmiyor" demesi çok iyi; kendimi suçlu hissetmedim.
- **Duraksadığım yer:**
  - Neredeyse hiç yok, hikâye çok doğal ve anlaşılır. Sadece ufak bir detay: Zeynep'in "az önce Selin de aynı saatte olduğunu yazdı" demesi ancak ikisi tanıdıksa mantıklı, yine de takılmadan geçtim.

### `04b-kural-cakisma.png` — Adım 3/5 · Kural seç
- **İlk bakışta anladığım:** Randevular listesinde 14:00'te hem Selin hem Zeynep kırmızı/turuncu görünüyor, altta da "Aynı saatte 2 randevu görünüyor" uyarısı var. Aşağıdaki iki kuraldan birini seçip "AI ile uygula"ya basacağım: ya dolu saatleri "Dolu" diye kilitleyeceğim ya da listeden gizleyeceğim.
- **Duraksadığım yer:**
  - Dil çok sade, iki seçenek de şeffaf. Tek hissettiğim şey şu oldu: "AI'a hangi yaklaşımı uygulamasını söylersin?" diyor ama aslında önüme iki hazır şık koymuş, birini işaretliyorum.

### `04c-dogrula-cakisma.png` (Kilitle) ve `04c-dogrula-cakisma-gizle.png` (Gizle) — Adım 3/5 · Kuralı dene
- **İlk bakışta anladığım:**
  - **Kilitle yolunda:** 14:00 kutusu gri ve kesik çizgili olup **"14:00 Dolu"** yazmış. Üstte ve altta "14:00 Dolu kutusuna dokun" diyor.
  - **Gizle yolunda:** 14:00 listeden tamamen gitmiş, geriye 5 saat kalmış. Boş bir saate (ör. 15:30) dokunup müşterinin tepkisini görmemi istiyor.
- **Duraksadığım yer:**
  - **Kilitle yolunda:** "14:00 Dolu" görsel olarak pasif/tıklanamaz görünüyor. Normalde telefonda kilitli bir şeye basılmaz; ama devam etmek için kilitli kutuya dokunmam gerekiyor. Neyse ki alttaki yazı açıkça söylediği için takılmadım, sadece biraz yapay geldi.
  - **Gizle yolunda:** Boş bir saate (15:30) dokununca neden 14:00 hakkında müşteri tepkisi çıkacağını ilk anda kuramadım, ama "dene" dediği için basarım.
  - Her iki ekranda da **"Kural v2'ye eklendi"** yazıyor. Köşedeki `v1`'in `v2` olduğunu fark edince "2. sürüm" olduğunu çıkardım ama `v2` ifadesi teknik olmayan biri için biraz soğuk kalıyor.

### `04c2-dogrula-cakisma-sonuc.png` (Kilitle) ve `04c2-dogrula-cakisma-sonuc-gizle.png` (Gizle) — Adım 3/5 · Çakışma çözüldü
- **İlk bakışta anladığım:**
  - **Kilitle sonucu:** Zeynep'in tepkisi ekrana gelmiş: *"14:00 dolu görünüyordu, ben de 15:30'u seçtim."* Sorun temiz kapanmış. Altta **"Gizleyince ne olurdu?"** diye merak gideren bir link var — bu harika bir detay!
  - **Gizle sonucu:** 15:30 seçilmiş, sarı kutuda Zeynep *"14:00 listede yoktu, o saatte kapalı mısınız? Şimdilik 15:30'u seçtim."* diyor. Yani çakışma çözüldü ama müşterinin aklında soru işareti kaldı. Altta **"Kilitleyince ne olurdu?"** linki var.
- **Duraksadığım yer:**
  - **Kilitle yolundaki "bedel" ikna edici değil:** Üstte *"liste biraz daha yoğun ama belirsizlik yok"* yazıyor ama ekranda topu topu 6 saat var, liste hiç de yoğun görünmüyor; Zeynep de tamamen memnun. Bu yüzden "Kilitle" seçen biri "doğru şıkkı bildim, hiçbir sakıncası yok" diye düşünüyor.
  - **Gizle yolunda** ise Zeynep'in sorusu gerçekçi ve anında kafa açıcı; "haa, gizleyince müşteri kapalı sanabilirmiş" dedirtti.
  - Ayrıca Zeynep'in konuşma balonu doğrudan salon uygulamasının içine konmuş; bir müşteri yorumunun randevu formunun içinde çıkması hafif suni dursa da okuması kolay.

### `05a-aksaklik-iptal.png` — Adım 4/5 · İptal talebi
- **İlk bakışta anladığım:** Yine siyah ekran ve telefon bildirimi: Ayşe 15:30 randevusundan vazgeçmiş ama iptal edememiş, saat de başkasına açılmıyormuş. Şimdi bunu çözeceğim.
- **Duraksadığım yer:**
  - Saat yine birebir **08:12** — önceki ekrandan kopyalanmış gibi duruyor.
  - Bir önceki adımda 15:30'u Zeynep seçmişti, burada birden 15:30'da **Ayşe** çıktı. Çok büyük sorun değil ama dikkat eden "Zeynep'e ne oldu?" diye sorabilir.
  - Ayşe'nin *"İptal edemedim, saat de başkasına açılmıyor"* demesi hafif tuhaf: İptal edemediği bir saatin başkasına açılmadığını müşteri nereden bilsin?
  - Üstteki **"iptal akışı"** ifadesi biraz teknik/yazılımcı dili ("iptal seçeneği" daha doğal olurdu).

### `05b-kural-iptal.png` — Adım 4/5 · İptal kuralı seç
- **İlk bakışta anladığım:** Randevular listesinde Selin (14:00) ve Ayşe (15:30) var, yanlarında iptal düğmesi yok. İki seçenekten birini seçeceğim: **"Tek tıkla iptal et, saati hemen aç"** ya da **"Onay sor, iptal edince saati aç"**.
- **Duraksadığım yer:**
  - Hiçbir belirsizlik yok, iki seçenek de çok açık. Sadece yine aynı his: Kendi kuralımı tarif etmek yerine 2 hazır şıktan birini seçiyorum.

### `05c-dogrula-iptal.png` — Adım 4/5 · İptali dene
- **İlk bakışta anladığım:** Uygulama `v3` olmuş; artık hem Selin'in hem Ayşe'nin yanında **"İptal et"** düğmesi var. Ayşe'nin yanındakine dokunmamı istiyor.
- **Duraksadığım yer:**
  - Ufak bir mantık sorusu takıldı aklıma: Bu ekran müşteri ekranıysa Ayşe nasıl oluyor da Selin'in randevusunu da görüp yanında "İptal et" düğmesiyle silebiliyor? Salon sahibinin ekranıysa bu sefer sonraki ekranda neden "müşterinin yanlışlıkla randevu silmesini engelledi" diyor? Bu ayrım biraz karışmış.

### `05c1-dogrula-iptal-onay.png` — Adım 4/5 · İptali onayla (Onaylı yol)
- **İlk bakışta anladığım:** "İptal et"e basınca hemen silinmedi; Ayşe'nin satırı renklendi, düğme **"✓ Onayla"** oldu ve altta sarı kutu *"ikinci dokunuşla iptal edilir"* diye açıkladı. İkinci kez basıp iptali tamamlayacağım.
- **Duraksadığım yer:**
  - **Düğmenin rengi ve etiketi:** İptal (silme) işlemini onaylamak için **yeşil tikli "✓ Onayla"** düğmesi biraz ters düşüyor. İlk yarım saniyede "Randevuyu mu onaylıyorum, iptali mi?" diye duraksadım. "İptali onayla" ya da kırmızı/koyu bir vurgu daha net olurdu.

### `05c2-dogrula-iptal-sonuc.png` (Tek tık) ve `05c2-dogrula-iptal-sonuc-onayli.png` (Onaylı) — Adım 4/5 · Saat yeniden açıldı
- **İlk bakışta anladığım:** Ayşe listeden silinmiş, yeşil kutuda *"Ayşe iptal edildi — 15:30 artık yeniden açık."* yazıyor. Artık "Bölüm 1 özetini gör →" düğmesine basıp bitireceğim.
- **Duraksadığım yer:**
  - İki ekranın telefon içi görünümü **birebir aynı**, sadece en üstteki tek cümlelik açıklama değişiyor.
  - Başlık **"15:30 yeniden açıldı"** diyor ama ekranda hâlâ "Randevular" sekmesindeyiz; 15:30'un saatler arasında gerçekten açıldığını gözümle görmüyorum, sadece yazıyla söylüyor.
  - Önceki adımda **"Gizleyince / Kilitleyince ne olurdu?"** linki vardı, burada diğer seçeneği ("Onay sorsaydım / Tek tık seçseydim ne olurdu?") deneme linki yok.
  - Burada hiç müşteri tepkisi/sözü yok (Zeynep'teki gibi). Özellikle tek tık yolunda "yanlış iptal riski taşır" sözü sadece havada bir uyarı olarak kalıyor.

### `06-final.png` — Adım 5/5 · Bölüm 1 tamamlandı
- **İlk bakışta anladığım:** Bölümü bitirdim. Kurduğum "Defne v3" uygulamasının hizmetleri ve seçtiğim 2 kural özetlenmiş. Altta yeşil kutuda ana ders (**"Aklında kalsın"**) yazıyor. Aşağıdan uygulamayı serbest deneyebilir, sonucu paylaşabilir ya da baştan oynayabilirim.
- **Duraksadığım yer:**
  - **"Defne v3 artık müşteriye hazır."** başlığı biraz iddialı; gerçek bir işletme sahibi olsam "e ben bunu müşterilerime nasıl göndereceğim, linki nerede?" diye ararım. Alttaki **"Baştan oyna"** düğmesini görünce bunun gerçek bir uygulama aracı değil, bir oyun/eğitim simülasyonu olduğu nihayet %100 netleşiyor.
  - "Bölüm 1 tamamlandı" diyor ama "Bölüm 2 var mı, yakında mı?" hakkında hiçbir bilgi yok.

### `06b-serbest-deneme.png` — Serbest deneme · v3
- **İlk bakışta anladığım:** Az önce kurduğum uygulamayı kendi başıma kurcalayabiliyorum. 14:00 kilitli ("14:00 Dolu"), 15:30 ise iptal ettiğim için tekrar açık görünüyor. İstediğim gibi randevu alıp "Randevular"dan iptal edebilirim, sonra "Özete dön" ile çıkabilirim.
- **Duraksadığım yer:**
  - Oldukça tatmin edici! Özellikle 14:00'ün kilitli ve 15:30'un açık olduğunu kendi gözümle görmek, az önceki adımların gerçekten işe yaradığını kanıtlıyor. Tek eksiklik: Burada kuralları değiştirip ("gizle"ye ya da "onaylı iptal"e çevirip) canlı denemek mümkün değil, bunun için baştan oynamak gerekiyor.

---

## 3. Küçük Ekran Kontrolü (`360x640`)

`01`, `02a`, `02b`, `03a`, `03b`, `04b`, `04c2` (kilitle ve gizle), `05c1`, `06` ve `06b` ekranlarının tamamına baktım:

- **Genel durum:** Şaşırtıcı derecede derli toplu. Hiçbir ekranda metin kesilmesi, üst üste binme, kaybolan düğme veya okunmazlık **yok**. Tüm ana düğmeler ve açıklamalar tek ekrana sığıyor.
- **Sıkışan / ucu ucuna duran detaylar:**
  1. **`04c2-dogrula-cakisma-sonuc.png` ve `06b-serbest-deneme.png`:** 3 sütunlu saat kutularında **`14:00 Dolu`** yazısı kutunun sağ ve sol kenarına oldukça yaklaşmış (diğer saatlere göre iç boşluğu dar). Taşma veya alt satıra kırılma yok ama ucu ucuna sığıyor.
  2. **`02a` ve `02b` (kurulum ekranları):** Dikey alan çok dolu olduğu için saat kutuları biraz basıklaşmış, en alttaki ipucu yazısı ile sarı/gri ana düğme ekranın alt kenarına neredeyse yapışmış. Yine de rahat okunuyor ve dokunulabilir.
  3. **`06-final.png`:** `Çifte rezervasyon engeli · Dolu saat kilitli` satırı sağ kenara epey yaklaşmış ama tek satırda temiz kalmış; en alttaki "Sonucu paylaş" ve "Baştan oyna" düğmeleri de sıkışmadan sığmış.
  4. **`01-kapak.png`:** Büyük ekrandaki o ferah sarı boşluklar doğal olarak daralmış ama başlık, örnek telefon, ana düğme ve alt notun tamamı dengeli ve rahat okunur durumda.

---

## 4. Deneyim Sonu Değerlendirmesi

### Tek cümle testi
> *"Yapay zekâ bir uygulamanın ilk ekranını şıp diye çıkarıyor ama onu gerçekten kullanılabilir yapan şey, müşteri kullandıkça ortaya çıkan çifte randevu ya da iptal gibi eksik kuralları tek tek fark edip tamamlamakmış."*

Açık söyleyeyim, bu fikir deneyimin sonunda kafamda gerçekten net kaldı. Özellikle finaldeki "Aklında kalsın" kutusu bunu iyi toparlıyor, ama zaten baştan sona yaşanan 2 aksaklık da bu mesajı doğal olarak hissettiriyor.

### Kural bedeli farkındalığı
**Kısmen hissettim — ama her seçenekte eşit değil:**

- **Bedeli gerçekten hissettiğim yerler:**
  1. **Çakışmada "Dolu saatleri listeden gizle" seçimi (`04c2-gizle`):** Zeynep'in *"14:00 listede yoktu, o saatte kapalı mısınız? Şimdilik 15:30'u seçtim"* tepkisi çok somuttu. Sadelik uğruna müşteride belirsizlik doğduğunu anında anladım.
  2. **İptalde "Onay sor" seçimi (`05c1`):** Ayşe'yi iptal ederken gerçekten ikinci kez **"Onayla"** düğmesine basmam gerekti. Fazladan 1 adımın getirdiği küçük sürtünmeyi kendi elimle hissettim.

- **Bedeli HİSSETMEDİĞİM (havada kalan) yerler:**
  1. **Çakışmada "Dolu saatleri kilitle" seçimi (`04c2-kilitle`):** Üstte *"liste biraz daha yoğun"* diyor ama 6 saatlik ekranda hiçbir yoğunluk yok. Zeynep de tamamen memnun (*"14:00 dolu görünüyordu, ben de 15:30'u seçtim"*). Yani bu şıkkı seçen biri bir bedel ödemiş gibi değil, "doğru cevabı bulmuş" gibi hissediyor.
  2. **İptalde "Tek tıkla iptal" seçimi (`05c2-tek-tik`):** Üst metin *"dalgın bir dokunuşta yanlış iptal riski taşır"* diye teorik bir uyarı veriyor ama ekranda kimse yanlışlıkla randevusunu silmiyor, hiçbir müşteri tepkisi çıkmıyor. Üstelik burada "Diğer kuralı seçseydim ne olurdu?" linki de olmadığı için iki yolun farkı 3. adımdaki kadar akılda kalmıyor.

### Hissiyat testi
**Kendimi daha çok "interaktif bir eğitim sihirbazına / 2 şıklı senaryoya tıklayan biri" gibi hissettim — tam olarak "AI'ı yönlendirip uygulama kuran biri" gibi değil.**

Nedenleri:
1. **İlk kurulumda "ben kurdum" hissi zayıf:** `02a` ekranını açtığımda randevu ekranı zaten hazır karşımda duruyordu. Sadece "Defne"ye tıkladım, sistem kendi kendine tek cümlelik bir talimat metni gösterdi. Bir yapay zekâyı yönlendirdiğimi değil, hazır bir şablonun başlığını değiştirdiğimi hissettim.
2. **Kuralları ben üretmiyorum, 2 şıktan seçiyorum:** Hem çakışmada hem iptalde AI'a kendi derdimi anlatmıyorum; önüme konan 2 hazır karttan birine tıklıyorum ve alttaki *"Devam etmek için şuna dokun"* yönlendirmesiyle raylı bir yoldan ilerliyorum.
3. **Yine de düz bir anket gibi de değil:** Seçtiğim kuralın telefon ekranında anında canlanması (`v1 -> v2 -> v3`, 14:00'ün kilitlenmesi ya da kaybolması, İptal et düğmesinin gelmesi, en sonda `06b` serbest denemede kendi kurallarımla randevu alıp iptal edebilmek) deneyimi kuru bir test olmaktan kurtarıyor. Kısacası hissiyatım **"AI yöneten geliştirici"** değil, **"seçimlerinin sonucunu anında görebildiği, eli tutulan bir uygulama kurma simülasyonu oyuncusu"**.

---

## 5. İlk Kullanıcının Gözünden En Net 5 Pürüz (Özet)

1. **`02b` ekranında çift aktif düğme tuzağı:** Telefon içindeki "Randevuyu al" düğmesinin yeşil yanması, alttaki sarı "AI ile ilk sürümü kur" düğmesiyle yarışıyor.
2. **"Gerçek müşteri" ve "müşteriye hazır" dili:** Kapaktan finale kadar bunun bir simülasyon/oyun mu yoksa gerçek müşteriye açılan bir araç mı olduğu yer yer bulanıklaşıyor; son ekranda "Baştan oyna" görünce kesinleşiyor.
3. **Kural bedelinin dengesizliği:** "Kilitle" ve "Tek tıkla iptal" seçeneklerinde bedel sadece üstteki küçük yazıda kalıyor; müşteri tepkisiyle hissedilmiyor. Ayrıca iptal adımında "Diğer seçenek ne olurdu?" linki eksik.
4. **`05c1`'de yeşil "✓ Onayla" düğmesi:** İptal/silme işlemini onaylatırken yeşil tikli "Onayla" ifadesi ilk anda "randevuyu onaylamak" gibi algılanabiliyor.
5. **Müşteri ekranı / işletme ekranı sınırının karışması:** "Müşterin linki açınca bunu görür" denen ekranda hem hazır müşteri isimleri (Selin/Kerem/Deniz) var hem de "Randevular" sekmesinde herkesin randevusunun yanında "İptal et" düğmesi görünüyor; ayrıca eğitimin "Sıradaki adım" ve müşteri tepki balonları doğrudan uygulamanın içine yerleşiyor.
