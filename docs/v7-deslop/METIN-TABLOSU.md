# AppLab v7 → v7-deslop Metin Tablosu ve Kelime Ölçümü (KK 9 & KK 10)

Dal: `gemini/v7-deslop` (base: `main` `d6dc9a5`)
Terim kararı (KK 5): **`v1/v2/v3` ve dağınık `ilk sürüm` yerine her yerde yalın Türkçe `Sürüm 1` / `Sürüm 2` / `Sürüm 3`** (çerçevesiz düz metin).
Ölçüm yöntemi: Playwright (390×844) üzerinde her ekranın gerçek `document.body.innerText` görünür kelime sayısı (saat/hizmet etiketleri dahil) önce (`d6dc9a5`) ve sonra (`v7-deslop`) olarak ölçüldü.

---

## 1. Ekran Başına Görünür Kelime Sayısı Ölçümü

| Ekran | Önce (v7) | Sonra (v7-deslop) | Fark | Değişim |
|---|---:|---:|---:|---:|
| `01` Kapak (PR #10 korundu) | 13 | 13 | 0 | %0 |
| `02a` Kurulum (boş) | 73 | 54 | -19 | -%26 |
| `02b` Kurulum (dolu) | 59 | 47 | -12 | -%20 |
| `03a` İlk müşteri | 59 | 44 | -15 | -%25 |
| `03b` İlk randevu alındı | 62 | 36 | -26 | -%42 |
| `04a` Aksaklık 1 (çifte randevu) | 40 | 31 | -9 | -%23 |
| `04b` Çakışma kuralı seç | 59 | 43 | -16 | -%27 |
| `04c` Çakışma kuralı dene (kilitle) | 48 | 35 | -13 | -%27 |
| `04c-hide` Çakışma kuralı dene (gizle) | 49 | 33 | -16 | -%33 |
| `04c2` Çakışma sonucu (kilitle) | 64 | 44 | -20 | -%31 |
| `04c2-hide` Çakışma sonucu (gizle) | 64 | 45 | -19 | -%30 |
| `05a` Aksaklık 2 (iptal talebi) | 37 | 31 | -6 | -%16 |
| `05b` İptal kuralı seç | 63 | 43 | -20 | -%32 |
| `05c` İptali dene | 44 | 32 | -12 | -%27 |
| `05c1` İptali onayla (onaylı yol) | 59 | 35 | -24 | -%41 |
| `05c2` Saat açıldı (tek tık) | 52 | 32 | -20 | -%38 |
| `05c2-confirm` Saat açıldı (onaylı) | 48 | 31 | -17 | -%35 |
| `06` Final özeti | 76 | 52 | -24 | -%32 |
| `06-free` Serbest deneme | 53 | 46 | -7 | -%13 |
| **Oyun içi toplam (`02a`–`06-free`)** | **1009** | **714** | **-295** | **-%29** |

---

## 2. Ekran Ekran Önce / Sonra Metin Tablosu

### `01` — Kapak (PR #10'da güncellendi; tasarım korundu)
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Marka & vaat & düğme | `AppLab` / `DEFNE KUAFÖR` / `Defne’nin uygulaması hazır` / `Yapay zekâ kurar, sen müşteriyle tamamlarsın.` / `Başla` | Değiştirilmedi (`·` = 0, `|` = 0 doğrulandı). |

### `02a` — Kurulum (boş)
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 1/5 · Salonunu tarif et` | `Adım 1/5` \| `Kurulum` (sol/sağ flex, `·` yok) |
| Ana başlık | `AI'a salonunu tarif et.` | `Salonunu tarif et.` |
| AI bandı | `AI hazır: Saç Kesimi ve Fön için randevu uygulaması kuracak. Önce salon adını ekle.` | `AI, Saç Kesimi ve Fön için uygulama kuracak.` |
| Telefon üst başlık etiketi | `v1` (hap rozet) | `Sürüm 1` (düz metin) |
| Telefon saat etiketi | `Yarın için saat` | `Yarın saat` |
| Alan etiketi | `Salon adı veya hızlı seç` | `Salon adı` |
| Pasif düğme nedeni (tek yönerge) | `Devam etmek için bir salon adı yaz ya da Defne / Nehir seç.` | `Salon adı yaz veya Defne, Nehir seç.` |
| Hata metinleri (kısa / uzun) | `Salon adı en az 2 karakter olmalı.` / `Salon adı en fazla 28 karakter olabilir.` | `En az 2 karakter yaz.` / `En fazla 28 karakter yaz.` |
| Ana düğme | `AI ile ilk sürümü kur` | `Sürüm 1'i kur` |

### `02b` — Kurulum (dolu)
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 1/5 · İlk sürüm hazır` | `Adım 1/5` \| `Önizleme` |
| Ana başlık | `AI talimatın hazır.` | `Sürüm 1 kurulmaya hazır.` |
| AI bandı | `Talimat: “Defne için Saç Kesimi ve Fön randevu uygulaması kur.”` | `“Defne için Saç Kesimi ve Fön uygulaması kur.”` |
| AI bandı (renk seçili) | `Talimat: “Defne için Saç Kesimi ve Fön uygulamasını kiremit tonunda kur.”` | `“Defne için Saç Kesimi ve Fön, kiremit tonunda kur.”` |
| Alt onay satırı | `Defne v1 kurulmaya hazır.` | *(Kaldırıldı — başlıkla tekrardı)* |
| Ana düğme | `AI ile ilk sürümü kur` | `Sürüm 1'i kur` |

### `03a` — İlk müşteri
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 2/5 · İlk müşterin` | `Adım 2/5` \| `İlk test` |
| Ana başlık | `Müşteri gibi ilk randevunu al.` | `İlk randevunu al.` |
| Alt başlık | `AI ilk sürümü kurdu. Müşterin linki açınca bunu görür; saat ve müşteri seçip dene.` | `Müşterinin gördüğü ekran bu.` |
| Telefon üst başlık etiketi | `v1` (hap rozet) | `Sürüm 1` (düz metin) |
| Telefon saat etiketi | `Yarın için saat` | `Yarın saat` |
| Telefon içi pasif neden (tek yönerge) | `Onaylamak için bir saat ve müşteri seç.` / `Onaylamak için bir müşteri seç.` / `Onaylamak için bir saat seç.` | `Saat ve müşteri seç.` / `Bir müşteri seç.` / `Bir saat seç.` |
| Telefon ana düğme | `Randevuyu al` | `Randevuyu al` |

### `03b` — İlk randevu alındı (KK 3 & KK 5 odak ekranı)
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 2/5 · İlk randevu alındı` | `Adım 2/5` \| `Sonuç` |
| Ana başlık | `İlk sürüm çalışıyor.` | `Sürüm 1 çalışıyor.` |
| Alt başlık (tek yönerge) | `İlk randevu sorunsuz kaydedildi. Şimdi uygulamayı gerçek müşterilere açalım.` | `Şimdi uygulamayı gerçek müşterilere aç.` |
| Satır açıklaması & rozet | `Saç Kesimi · 45 dk` + `[✓ Kaydedildi]` rozeti | `Saç Kesimi` + sağa hizalı düz `45 dk` *(rozet ve `·` kalktı)* |
| Telefon başarı satırı (tek "kaydedildi") | `İlk randevu kaydedildi. Temel akış çalışıyor.` | `İlk randevu kaydedildi.` |
| Telefon içi alt kutu | `Sıradaki adım` / `Aşağıdan "Müşterilere aç"a dokununca uygulamayı gerçek müşteriler deneyecek.` / `Açık kalan 5 saat: 11:00 · 12:30 · 15:30 · 17:00 · 18:30` | `Açık saatler` / `11:00, 12:30, 15:30, 17:00, 18:30` |
| Alt onay satırı | `Selin için 14:00 randevusu alındı.` | *(Kaldırıldı — satır ve bildirimle tekrardı)* |
| Ana düğme | `Müşterilere aç` | `Müşterilere aç` |

### `04a` — Aksaklık 1: Çifte randevu (kilit ekranı)
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 3/5 · Çifte randevu` | `Adım 3/5` \| `Çifte randevu` |
| Ana başlık | `İlk sürümde eksik bir kural çıktı.` | `Eksik bir kural çıktı.` |
| Alt başlık | `Hata yapmadın; ilk sürüm henüz aynı saate tek kişi kuralını bilmiyor.` | `Hata yapmadın; Sürüm 1 aynı saati kapatmayı bilmiyor.` |
| Kilit üst etiketi | `v1` (hap rozet) | `Sürüm 1` (düz metin) |
| Bildirim gönderen | `Zeynep · Defne` | `Zeynep` |
| Bildirim mesajı | `14:00'e randevu aldım ama az önce Selin de aynı saatte olduğunu yazdı.` | `14:00'e randevu aldım ama Selin de aynı saatteymiş.` |
| Ana düğme | `Uygulamayı incele` | `Uygulamayı incele` |

### `04b` — Çakışma kuralı seç
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 3/5 · Kural seç` | `Adım 3/5` \| `Kural seç` |
| Ana başlık | `14:00'e iki kişi yazılmış.` | `14:00'e iki kişi yazılmış.` |
| Alt başlık | `İlk sürüm dolu saatleri kapatmıyor. AI'a hangi yaklaşımı uygulamasını söylersin?` | `Sürüm 1 dolu saatleri kapatmıyor.` |
| Telefon uyarı şeridi | `Aynı saatte 2 randevu görünüyor.` *(book sekmesi: `14:00 dolu olmasına rağmen listede açık görünüyor.`)* | `Çakışma: 14:00` *(book sekmesi: `14:00 dolu ama hâlâ açık.`)* |
| Seçenek başlığı | `AI'a kural seç:` | `Kural` |
| Kural seçenekleri | `Dolu saatleri "Dolu" diye kilitle` / `Dolu saatleri listeden gizle` | `Dolu saatleri kilitle` / `Dolu saatleri gizle` |
| Pasif düğme nedeni (tek yönerge) | `Devam etmek için yukarıdan bir yaklaşım seç.` | `Bir kural seç.` |
| Seçilince onay satırı | `Yaklaşım seçildi. AI ile v2'ye uygulayabilirsin.` | *(Kaldırıldı)* |
| Ana düğme | `AI ile uygula` | `Sürüm 2'ye uygula` |

### `04c` — Çakışma kuralını dene (kilitle & gizle)
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 3/5 · Kuralı dene` | `Adım 3/5` \| `Doğrulama` |
| Ana başlık | `Kural v2'ye eklendi, farkı dene.` | `Kural Sürüm 2'ye eklendi.` |
| Telefon üst başlık etiketi | `v2` (hap rozet) | `Sürüm 2` (düz metin) |
| Alt başlık (kilitle / gizle) | `14:00 artık kilitli. Telefonda 14:00'e dokunup müşterinin ne gördüğüne bak.` / `14:00 listeden kaldırıldı. Telefonda boş bir saate (ör. 15:30) dokunup müşterinin tepkisini gör.` | `14:00 artık kilitli.` / `14:00 listeden gizlendi.` |
| Pasif düğme nedeni (tek yönerge) | `Devam etmek için 14:00 Dolu kutusuna dokun.` / `Devam etmek için boş bir saate dokun.` | `14:00 Dolu kutusuna dokun.` / `Boş bir saate dokun.` *(yanlış kutu uyarısı aktifken gizlenir)* |
| Yanlış kutu uyarısı | `14:00 Dolu kutusuna dokunup kuralın çakışmayı nasıl engellediğini gör.` | `14:00 Dolu kutusuna dokun.` |
| Ana düğme | `Sonraki müşteri senaryosu` | `Sonraki senaryo` |

### `04c2` — Çakışma sonucu ve kıyas
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 3/5 · Çakışma çözüldü` | `Adım 3/5` \| `Çakışma çözüldü` |
| Ana başlık (kilitle / gizle) | `Çakışma kapandı, saat açıkça dolu.` / `Çakışma kapandı, ama bir soru doğdu.` | `Saat açıkça dolu görünüyor.` / `Liste sade, ama soru doğdu.` |
| Alt başlık (kilitle / gizle) | `Müşteri 14:00'ün dolu olduğunu tek bakışta anladı; liste biraz daha yoğun ama belirsizlik yok.` / `Liste sadeleşti, ancak müşteri 14:00'ün dolu mu yoksa kapalı mı olduğunu anlayamadı.` | `Liste biraz yoğun ama belirsizlik yok.` / `Müşteri 14:00 dolu mu, kapalı mı bilemedi.` |
| Telefon içi müşteri tepkisi (kilitle / gizle) | `Zeynep: “14:00 dolu görünüyordu, ben de 15:30'u seçtim.”` / `Zeynep: “14:00 listede yoktu, o saatte kapalı mısınız? Şimdilik 15:30'u seçtim.”` | `Zeynep: “14:00 dolu görünüyordu, 15:30'u seçtim.”` / `Zeynep: “14:00 yoktu, kapalı mısınız? 15:30'u seçtim.”` |
| Alt onay satırı | Normal: `İki yaklaşım da çakışmayı önler; fark müşteri netliğindedir.` / Kıyas: `Karşılaştırma görünümü: diğer kural böyle çalışırdı. Seçimin değişmedi.` | Normal: *(Kaldırıldı)* / Kıyas: `Önizleme: seçimin değişmedi.` |
| Ana & kıyas düğmeleri | `Sonraki müşteri senaryosu` / `Gizleyince ne olurdu?` | `Sonraki senaryo` / `Gizleyince ne olurdu?` |

### `05a` — Aksaklık 2: İptal talebi (kilit ekranı)
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 4/5 · İptal talebi` | `Adım 4/5` \| `İptal talebi` |
| Ana başlık | `Müşteri iptal etmek istiyor.` | `Müşteri iptal etmek istiyor.` |
| Alt başlık | `Dolu saatleri kilitledin/gizledin ama iptal akışı ve saatin yeniden açılması henüz tanımlı değil.` | `Dolu saatleri kilitledin/gizledin, ama iptal kuralı henüz yok.` |
| Kilit üst etiketi | `v2` (hap rozet) | `Sürüm 2` (düz metin) |
| Bildirim gönderen | `Ayşe · Defne` | `Ayşe` |
| Bildirim mesajı | `15:30 randevumdan vazgeçtim. İptal edemedim, saat de başkasına açılmıyor.` | `15:30 randevumdan vazgeçtim. İptal edemedim, saat de açılmıyor.` |
| Ana düğme | `Uygulamayı incele` | `Uygulamayı incele` |

### `05b` — İptal kuralı seç
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 4/5 · İptal kuralı seç` | `Adım 4/5` \| `İptal kuralı` |
| Ana başlık | `İptal edilince saat yeniden açılmalı.` | `İptal edilince saat açılsın.` |
| Alt başlık | `Randevu listesine iptal ekle ve boşalan saati otomatik aç. AI nasıl uygulasın?` | `Müşteri nasıl iptal etsin?` |
| Seçenek başlığı | `AI'a kural seç:` | `Kural` |
| Kural seçenekleri | `Tek tıkla iptal et, saati hemen aç` / `Onay sor, iptal edince saati aç` | `Tek tıkla iptal et` / `Onay sorarak iptal et` |
| Pasif düğme nedeni (tek yönerge) | `Devam etmek için yukarıdan bir iptal kuralı seç.` | `Bir iptal kuralı seç.` |
| Seçilince onay satırı | `İptal kuralı seçildi. AI ile v3'e uygulayabilirsin.` | *(Kaldırıldı)* |
| Ana düğme | `AI ile uygula` | `Sürüm 3'e uygula` |

### `05c` & `05c1` — İptali dene & onayla
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 4/5 · İptali dene` / `Adım 4/5 · İptali onayla` | `Adım 4/5` \| `Doğrulama` / `Adım 4/5` \| `Onay` |
| Ana başlık | `İptali dene, 15:30'un açıldığını gör.` | `15:30 iptalini dene.` |
| Alt başlık (05c / 05c1) | `Ayşe'nin yanındaki İptal et düğmesine dokun.` / `Onay adımı yanlış iptali önler; Ayşe'nin iptalini tamamlamak için Onayla'ya bas.` | 05c: *(Gizlendi — tek yönerge altta)* / 05c1: `Onay adımı yanlış iptali önler.` |
| Telefon üst başlık etiketi | `v3` (hap rozet) | `Sürüm 3` (düz metin) |
| Telefon içi onay bildirimi (05c1) | `Onay adımı aktif: 15:30 Ayşe randevusu ikinci dokunuşla iptal edilir.` | *(Kaldırıldı — satır vurgusu ve alt yönerge yeterli)* |
| Pasif düğme nedeni (tek yönerge) | `Devam etmek için Ayşe'nin randevusunu iptal et.` / `Devam etmek için Ayşe'nin yanındaki Onayla düğmesine dokun.` | `Ayşe için İptal et'e dokun.` / `Ayşe için Onayla'ya dokun.` *(yanlış satır uyarısı aktifken gizlenir)* |
| Yanlış satır uyarısı | `Şimdi Ayşe'nin iptal talebini deniyoruz; Ayşe satırındaki İptal et düğmesine dokun.` | `Önce Ayşe satırını iptal et.` *(aktifken alt ipucu gizlenir — tek yönerge)* |
| Ana düğme | `Bölüm 1 özetini gör` | `Özeti gör` |

### `05c2` — Saat yeniden açıldı
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 4/5 · Saat yeniden açıldı` | `Adım 4/5` \| `Sonuç` |
| Ana başlık | `15:30 yeniden açıldı.` | `15:30 yeniden açıldı.` |
| Alt başlık (onaylı / tek tık) | `Bir adım uzadı, ama müşterinin yanlışlıkla randevu silmesini engelledi.` / `Tek tık en hızlı yol; ancak dalgın bir dokunuşta yanlış iptal riski taşır.` | `Bir adım uzadı, ama yanlış iptali önledi.` / `En hızlı yol, ama yanlış iptal riski taşır.` |
| Telefon içi onay satırı | `Ayşe iptal edildi — 15:30 artık yeniden açık.` *(book sekmesi: `15:30 yeniden açık; yeni müşteri seçebilir.`)* | `Ayşe iptal edildi.` *(book sekmesi: `15:30 yeni müşteriye açık.`)* |
| Alt onay satırı | `İptal ve boş saat kuralı v3'te birbirine bağlandı.` | *(Kaldırıldı)* |
| Ana düğme | `Bölüm 1 özetini gör` | `Özeti gör` |

### `06` — Final özeti
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Adım 5/5 · Bölüm 1 tamamlandı` | `Adım 5/5` \| `Tamamlandı` |
| Ana başlık | `Defne v3 artık müşteriye hazır.` | `Defne Sürüm 3 hazır.` |
| Alt başlık | `AI ile ilk sürümü kurdun; gerçek müşteri tepkilerinde iki kural seçip tamamladın.` | `İlk ekranı AI kurdu, kuralları sen tamamladın.` |
| Telefon üst başlık etiketi | `Bölüm 1 · v3` (hap rozet) | `Sürüm 3` (düz metin) |
| Bölüm başlıkları | `Hizmetlerin` / `Seçtiğin kurallar` | `Hizmetler` / `Kurallar` |
| Kural özetleri | `Çifte rezervasyon engeli · Dolu saat kilitli/gizli` / `İptal + saat açma · Tek tık/Onaylı` | `Dolu saatler kilitli/gizli` / `Tek tıkla iptal, saat açılır` / `Onaylı iptal, saat açılır` |
| Aklında kalsın | `AI ilk çalışan ekranı dakikalar içinde kurar; onu gerçek bir uygulamaya dönüştüren, müşteriyle çıkan eksik kuralları adım adım tamamlamaktır.` | `AI ilk ekranı hızla kurar; uygulamayı müşteriyle çıkan kurallar tamamlar.` |
| Düğmeler | `Uygulamanı serbest dene` / `Sonucu paylaş` / `Baştan oyna` | `Serbest dene` / `Paylaş` / `Baştan oyna` |

### `06-free` — Serbest deneme
| Öğe | Önce (v7) | Sonra (v7-deslop) |
|---|---|---|
| Adım etiketi | `Serbest deneme · v3` | `Serbest deneme` *(sağ etiket gizli — `Sürüm 3` yalnız telefon başlığında)* |
| Ana başlık | `Defne · Serbest deneme` | `Uygulamanı dene.` |
| Alt başlık | `Aktif kurallar: Dolu saat kilitli · Tek tık iptal.` | `Dolu saatler kilitli, tek tık iptal.` |
| Telefon üst başlık etiketi | `v3` (hap rozet) | `Sürüm 3` (düz metin) |
| Telefon içi bildirimler | `Henüz randevu yok. Randevu al sekmesinden yeni randevu ekleyebilirsin.` / `Tüm saatler dolu. Randevular sekmesinden birini iptal ederek saat açabilirsin.` / `14:00 dolu görünüyor; başka bir saat seçebilirsin.` / `Deniz için 11:00 randevusu kaydedildi.` / `Onay adımı aktif: 11:00 Deniz randevusu ikinci dokunuşla iptal edilir.` / `Deniz iptal edildi — 11:00 yeniden açık.` | `Henüz randevu yok.` / `Tüm saatler dolu. İptal edip saat açabilirsin.` / `14:00 dolu, başka saat seç.` / `Deniz, 11:00 kaydedildi.` / `İptal için tekrar dokun.` / `Deniz iptal edildi, 11:00 açık.` |
| Ana düğme | `Özete dön` | `Özete dön` |

---

## 3. Kanıt Ekran Görüntüleri (KK 9)

- Önce (canlı v7, `d6dc9a5`): `docs/v7-deslop/once/390x844/` ve `docs/v7-deslop/once/360x640/` (19'ar ekran)
- Sonra (`gemini/v7-deslop`): `docs/v7-deslop/sonra/390x844/` ve `docs/v7-deslop/sonra/360x640/` (19'ar ekran)
