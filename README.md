# AppLab — kendi salon uygulamanı sözlerinle kur

Mobil öncelikli, Türkçe bir yaratım deneyimi. Teknik bilgisi olmayan bir yetişkin, gündelik cümlelerle kendi salon randevu uygulamasını kurar, ilk çalışan hâlini kendi eliyle dener, müşteri ihtiyaçları geldikçe uygulamayı büyütür.

Bu depo `main` üzerinde GitHub Pages ile yayınlanır. Bu dal v5 çalışmasıdır; birleştirme ve canlı yayın ayrı karardır.

## Yolculuk

1. **Kapak.** “Kendi salon uygulamanı sözlerinle kur.” Vitrin önizlemesi etkileşimsizdir.
2. **1 / 5 · Salonunu kur.** Serbest Türkçe veya örnek cümleyle ad, işlemler ve renk tonu verilir. Canlı salon uygulaması anında şekillenir. Kapsam dışı istekler sahte “eklendi” demez.
3. **2 / 5 · İlk çalışan hâl.** İşlem, yarınki saat ve ad ile ilk randevu alınır. Erken “Müşterilere aç” yoktur.
4. **3 / 5 · İptal.** Ayşe’nin notundan sonra iptal eklenir. Düğme önce randevuyu silmez. Kendi gözünle denemek veya erken açıp ertesi gün notuyla dönmek mümkündür.
5. **4 / 5 · Kuaför seçimi.** Murat / Ece seçimi çalışır. İptal edilen saat o kuaförde hâlâ Dolu kalır; eski işe bakmak gerekir.
6. **5 / 5 · Tek koltuk.** Dolu 10:30 engellenir; aşırı sıkı kural boş 11:00’i de kapatır. İki saat de denenir.
7. **Final.** Karne yoktur. Salon kartı paylaşılır, uygulama serbest kullanılır, üç alışkanlık `01 / 02 / 03` olarak durur.

Kullanıcının seçtiği renk yalnız iç salon uygulamasını (`data-salon-color`) boyar: Adaçayı, Kiremit, Gece Laciverti.

## Çalıştırma

Klasörü statik sun, örneğin `python3 -m http.server 8000`, sonra [localhost](http://localhost:8000/) adresini aç. Yalnız `index.html`, `app.js` ve `styles.css` gerekir. Derleme, hesap, dış kütüphane ve üçüncü taraf isteği yoktur. [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) ve [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) stil dosyasına SIL Open Font License 1.1 ile gömülüdür. `Object.hasOwn` ve CSS `:has()` kullanılmaz. Azaltılmış hareket desteklenir.

Sürüm: `2026-12-19-v5`. Salon adı, renk, müşteri adı ve yazılan cümleler tarayıcı deposuna yazılmaz. Depolama kapalıyken de çalışır.

Paylaşım isteğe bağlıdır ve yalnız final kartındadır. Metin “AppLab’de {salon} için randevu uygulamamı sözlerimle kurdum.” cümlesidir. Sıra: paylaşım sayfası, pano, elle kopyalama.

## Testler

- `node tests/logic.test.js` ayrıştırıcıyı, B1–B5 dallarını ve statik kuralları tarayıcısız denetler.
- `node tests/e2e.js [klasör]` dikkatli ve erken açılış yollarını 360×640, 360×800 ve 390×844 boyutlarında oynar. Konsol hatası, dış istek, yatay taşma, 44 px altı hedef, 16 px altı giriş yazısı, fiyat/TL, yasak teknik terim ve AI slop öğelerinde düşer. Playwright ve Chromium gerekir (`CHROMIUM_PATH`, `PLAYWRIGHT_PATH`).

Müşteri adı olarak kurgusal bir ad kullan.
