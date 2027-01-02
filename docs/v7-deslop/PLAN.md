# AppLab Oyun İçi Deslop ve Metin Kısaltma Planı (v7-deslop)

Dal: `gemini/v7-deslop` (base: `main` `d6dc9a5`)
Kaynak: `girdi/brief.md` (11 KK), `girdi/bulgular.md`, `girdi/deslop-ui-SKILL.md`, `DESIGN.md`

---

## 1. 11 Kabul Kriteri Özeti

1. **KK 1 (`·` ve `|` = 0):** Kapak dahil tüm görünür oyun metinlerinde `·` ve `|` ayırıcıları sıfırlanır. Üst adım çubuğunda adım numarası (`Adım 1/5`) ile adım başlığı flex düzeniyle (sol/sağ) ayrılır; `03b` satırında süre sağa hizalanır; `04a/05a` kilit ekranında yalnız müşteri adı gösterilir; `06` kuralları ve `06-free` özeti doğal Türkçe virgül/cümle ile yazılır.
2. **KK 2 (Renkli `border-left` = 0):** `styles.css` içindeki 7 `border-left` / `border-left-color` kuralının tamamı (`.ai-band`, `.ai-band.is-ready`, `.phone-notice`, `.phone-notice.is-success`, `.phone-notice.is-tradeoff`, `.phone-next-step`, `.takeaway-box`) ve `.svc.is-on` üzerindeki sol vurgu gölgesi (`box-shadow: inset 4px 0 0`) kaldırılır. Hiyerarşi yazı boyutu, ağırlık ve düz yüzey tonuyla kurulur.
3. **KK 3 (Her bilgi ekranda tek kez):** Özellikle `03b` ekranındaki üçlü "kaydedildi" ve "alındı" tekrarı tek yere indirilir (telefon içi tek başarı satırı). `02b`, `04b`, `04c2`, `05b`, `05c2` ekranlarındaki tekrar eden alt onay satırları ve `04a/05a` kilit ekranındaki tekrar eden salon adı kaldırılır.
4. **KK 4 (Ekran başına en fazla bir yönerge):** Her ekranda aynı işi anlatan üst alt başlık + telefon içi ipucu + alt satır yığılması temizlenir. Pasif düğme varsa, düğmenin neden pasif olduğu görünür kalır (DoD kapı 3) ve o satır ekranın tek yönergesi olur.
5. **KK 5 (Rozet temizliği ve tek oyuncu terimi):** Varsayılan durum rozetleri (`Kaydedildi`, `Örnek`, telefon üstündeki `v1/v2/v3` hapı) kaldırılır. Yalnız istisnai uyarılar (ör. çakışma uyarısı) vurgulanır. Tüm `v1/v2/v3` ve dağınık `ilk sürüm` ifadeleri tek terimde birleştirilir.
6. **KK 6 (Telefon içinde iç içe kenarlık yok):** Telefon çerçevesi (`.phone`) ve iç ekran (`.phone-screen`) içinde iç içe kenarlık katmanı bırakılmaz: `.head-tag`, `.phone-notice`, `.phone-next-step`, `.phone-banner`, `.takeaway-box`, `.salon-go:disabled` kenarlıkları ve `.slot.is-busy.is-checked` iç gölgesi kaldırılır; etkileşimli kontroller (`.slot`, `.name-chip`, `.btn-cancel`) telefon içinde tek kenarlık katmanı olarak kalır (önizleme CSS'lerine dokunulmaz).
7. **KK 7 (Akış metrikleri korunur):** Akış ve etkileşim davranışı değişmez. En kısa yol = 17 dokunuş (<= 17), tipik yol <= 22, yazma alanı = 1, çıkmaz = 0.
8. **KK 8 (Testler ve KK 1-3 otomatik kontroller):** `tests/logic.test.js`, `tests/cover.e2e.js` ve `tests/e2e.js` yeni metin/terim yapısıyla güncellenir; KK 1 (`·` ve `|` = 0), KK 2 (`styles.css`'te `border-left` = 0) ve KK 3 (`03b`'de tek "kaydedildi") için otomatik testler eklenir. E2E koşusu `/tmp/applab-deslop-e2e` dizinine yapılır; `docs/v7-ekranlar/` kirletilmez.
9. **KK 9 (Önce/sonra kanıt ekranları):** 390×844 ve 360×640 boyutlarında önce ve sonra ekran görüntüleri `docs/v7-deslop/` altına kaydedilir.
10. **KK 10 (Metin kısaltma ve kelime ölçümü):** Her ekrandaki her metin kısaltılıp sadeleştirilir; önce/sonra metinleri ve ölçülen kelime sayıları `docs/v7-deslop/METIN-TABLOSU.md` dosyasına yazılır. Kapak (01) korunur.
11. **KK 11 (Öz denetim hazırlığı):** Tüm 11 KK, çakışma kuralı, kontrast, 44×44 dokunma hedefleri, dış istek = 0 ve taşma = 0 doğrulanır.

---

## 2. Terim Kararı (KK 5)

- **Seçilen terim:** **`Sürüm 1` / `Sürüm 2` / `Sürüm 3`**
- **Neden bu terim?**
  1. `v1/v2/v3` İngilizce kısaltmaya dayalı teknik geliştirici jargonu; teknik bilgisi sınırlı yetişkin oyuncu için soğuk ve yabancı.
  2. `Sürüm` Türkiye'de akıllı telefon kullanan her yetişkinin günlük uygulamalarından ("yeni sürüm") tanıdığı sade Türkçe sözcüktür.
  3. `Aşama` üstteki ilerleme çubuğundaki `Adım 1/5 ... Adım 5/5` ile çakışır ("Adım 3 mü, Aşama 2 mi?" karmaşası yaratır); `Sürüm` uygulamanın kendi olgunluğunu adımlardan net biçimde ayırır.
  4. `Taslak` veya `Deneme` final ekranında (`06`) "müşteriye hazır" hissini zayıflatır; `Sürüm 3 hazır` tamamlanmış ürün hissini doğru verir.
  5. v7 kodunda zaten `"ilk sürüm"` ve `"v1/v2/v3"` karışık kullanılıyordu. Her yerde **`Sürüm 1` / `Sürüm 2` / `Sürüm 3`** kullanılarak kavram başına tek terim sağlanır.
- **Görsel sunum:** Telefon üst şeridindeki (`.head-tag`) ve kilit ekranındaki (`#lock-version`) hap/çerçeve/koyu dolgu kaldırılır; `Sürüm 1`, `Sürüm 2`, `Sürüm 3` yalın, çerçevesiz düz metin olarak sağa hizalanır.

---

## 3. Metin Kısaltma Planı (KK 10)

Her ekranda hedef: toplam görünür kelime sayısını v7'ye göre düşürmek, tekrarı silmek ve en fazla bir yönerge bırakmak.

| Ekran | v7 Ana Sorun | v7-deslop Planı |
|---|---|---|
| `01` Kapak | PR #10'da güncellendi; `·`/`|` = 0 | Tasarım ve metin korunur, yalnız `·`/`|` = 0 doğrulanır. |
| `02a` Kurulum (boş) | 3 ayrı yerde "salon adı yaz/seç" yönergesi, uzun AI bandı | Başlık `Salonunu tarif et.`, AI bandı yalnız ne kurulacağını söyler (`AI, Saç Kesimi ve Fön için uygulama kuracak.`), alan etiketi `Salon adı`, tek yönerge/neden: `Salon adı yaz veya Defne, Nehir seç.`, düğme `Sürüm 1'i kur`. |
| `02b` Kurulum (dolu) | 3 kez "hazır" tekrarı (üst etiket, başlık, onay satırı) | Başlık `Sürüm 1 kurulmaya hazır.`, AI bandı kısa tırnaklı talimat, alt onay satırı kaldırılır, düğme `Sürüm 1'i kur`. |
| `03a` İlk müşteri | Üst alt başlık ve telefon içi ipucu aynı yönergeyi tekrarlıyor | Başlık `İlk randevunu al.`, alt başlık kısa bağlam (`Müşterinin gördüğü ekran bu.`), tek yönerge telefon içi pasif nedeni (`Saat ve müşteri seç.`). |
| `03b` İlk randevu alındı | 3 kez "kaydedildi", 1 "alındı", `Kaydedildi` rozeti, 2 yönerge, 6 adet `·` | Başlık `Sürüm 1 çalışıyor.`, alt başlık tek yönerge (`Şimdi uygulamayı gerçek müşterilere aç.`), rozet kalkar ve `45 dk` sağa alınır, tek başarı satırı (`İlk randevu kaydedildi.`), açık saatler virgülsüz değil virgülle sade liste (`Açık saatler`), alt onay satırı kaldırılır. |
| `04a` Çifte randevu | Kilit ekranında `Zeynep · Defne` salon adı tekrarı + uzun metin | Başlık `Eksik bir kural çıktı.`, alt başlık `Hata yapmadın; Sürüm 1 aynı saati kapatmayı bilmiyor.`, gönderen yalnız `Zeynep`, mesaj kısa ve doğal. |
| `04b` Çakışma kuralı | Başlık + banner tekrarı, kural seçimi 3 ayrı yönerge | Başlık `14:00'e iki kişi yazılmış.`, alt başlık kısa bağlam (`Sürüm 1 dolu saatleri kapatmıyor.`), banner kısa uyarı (`Çakışma: 14:00`), etiket `Kural`, kısa seçenekler (`Dolu saatleri kilitle` / `Dolu saatleri gizle`), tek pasif neden (`Bir kural seç.`), seçilince onay satırı yok, düğme `Sürüm 2'ye uygula`. |
| `04c` Kuralı dene | Alt başlık ve alt neden satırı aynı tıklama yönergesini tekrarlıyor | Başlık `Kural Sürüm 2'ye eklendi.`, alt başlık yalnız durum (`14:00 artık kilitli.` / `14:00 listeden gizlendi.`), tek yönerge alt neden satırında (`Denemek için 14:00 Dolu kutusuna dokun.` / `Denemek için boş bir saate dokun.`), düğme `Sonraki senaryo`. |
| `04c2` Sonuç + kıyas | Uzun alt başlık, uzun müşteri repliği, gereksiz alt onay satırı | Kısa başlık/alt başlık, kısa Zeynep repliği, normal durumda alt onay satırı gizli (yalnız kıyas açıkken `Önizleme: seçimin değişmedi.`), düğme `Sonraki senaryo`. |
| `05a` İptal talebi | `Ayşe · Defne` tekrarı, uzun alt başlık ve mesaj | Gönderen yalnız `Ayşe`, kısa alt başlık (`Dolu saatleri kilitledin/gizledin, ama iptal kuralı henüz yok.`), kısa müşteri mesajı. |
| `05b` İptal kuralı | Kural düğmelerinde tekrar eden "saati aç" ifadesi, gereksiz onay satırı | Başlık `İptal edilince saat açılsın.`, alt başlık `İptal edilen saat otomatik boşa çıksın.`, kısa düğmeler (`Tek tıkla iptal et` / `Onay sorarak iptal et`), tek pasif neden (`Bir iptal kuralı seç.`), düğme `Sürüm 3'e uygula`. |
| `05c` / `05c1` İptali dene | 05c'de 2, 05c1'de 3 katmanlı aynı yönerge | Başlık `15:30 iptalini dene.`, 05c'de alt başlık gizlenir (tek yönerge alt neden satırı), 05c1'de telefon içi tekrar bildirimi kaldırılır (alt başlık kısa gerekçe, tek yönerge alt neden satırı), düğme `Özeti gör`. |
| `05c2` Saat açıldı | Başlık, telefon bildirimi ve alt onay satırı aynı şeyi 3 kez söylüyor | Başlık `15:30 yeniden açıldı.`, kısa bedel alt başlığı, telefon içi kısa onay (`Ayşe iptal edildi.`), alt onay satırı kaldırılır, düğme `Özeti gör`. |
| `06` Final | `Bölüm 1 · v3` hapı, `·` içeren kural özetleri, uzun takeaway | Başlık `<Salon> Sürüm 3 hazır.`, kısa alt başlık, düz `Sürüm 3` başlık metni, `·` olmadan yalın kural özetleri, kısaltılmış takeaway, kısa düğmeler (`Serbest dene`, `Paylaş`, `Baştan oyna`). |
| `06-free` Serbest deneme | `·` içeren başlık/alt başlık/üst etiket, salon adı tekrarı | Başlık `Uygulamanı dene.`, alt başlık virgüllü kısa kural özeti, kısa telefon bildirimleri ve kısa pasif ipucu. |

---

## 4. Çakışma Kuralı Kontrolü (`styles.css`)

Paralel çalışan mobil önizleme hotfix dalıyla çakışmamak için `styles.css` değişiklik sınırları kesin olarak belirlenmiştir.

### Dokunulacak kurallar (yalnız deslop ve tipografi/kenarlık temizliği)
- `.head-tag` (satır 270–281): hap çerçeve/arka planı kaldırılıp yalın metne çevrilecek; `.lock-top .head-tag` kontrastı korunacak.
- `.step-label` (satır 313–320): flex sol/sağ yerleşim (`.step-num`, `.step-name`) eklenecek.
- `.ai-band`, `.ai-band.is-ready` (satır 351–365): `border-left` / `border-left-color` kaldırılacak, simetrik `border-radius: 10px` verilecek.
- `.svc.is-on` (satır 429–433): sol vurgu gölgesi (`box-shadow: inset 4px 0 0`) kaldırılacak.
- `.slot.is-busy.is-checked` (satır 549–552): iç içe çift kenarlık gölgesi (`box-shadow`) kaldırılacak.
- `.salon-go:disabled` (satır 605–609): gereksiz `border-top` kaldırılacak.
- `.phone-notice`, `.phone-notice.is-success`, `.phone-notice.is-tradeoff` (satır 630–655): tüm `border-left` / `border-left-color` kaldırılacak.
- `.phone-next-step` (satır 669–677): `border-left` kaldırılacak, simetrik `border-radius: 10px` verilecek.
- `.phone-banner` (satır 696–705): `border-top` kaldırılacak.
- `.book-saved-badge` (satır 763–775): kaldırılıp sağa hizalı düz `.book-mins` sınıfı ile değiştirilecek.
- `.takeaway-box` (satır 916–924): `border-left` kaldırılacak, simetrik `border-radius: 12px` verilecek.

### KESİNLİKLE dokunulmayacak önizleme CSS'leri
- `.preview-slots-wrap` ve tüm alt seçicileri (satır 456–472, 1344–1346)
- `.preview-svc-list`, `.svc.is-preview-svc` (satır 408–412, 425–428, 1317–1328)
- `.slot-grid.is-preview-grid`, `.slot.is-preview-slot` ve tüm state sınıfları (satır 553–571, 1346–1352)
- `.salon-go-preview`, `.salon-go-preview.is-active` (satır 610–628, 1348)
- `.stage[data-screen="02a"] .salon-body`, `.stage[data-screen="02b"] .salon-body`, `.stage[data-screen="02a"] .salon-head`, `.stage[data-screen="02b"] .salon-head` (satır 1419–1448, 1463–1473)
- Önizleme liste/saat/düğme konumlandırma ve yükseklik kuralları.
