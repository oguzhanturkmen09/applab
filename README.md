# AppLab — kendi salon uygulamanı kur

Mobil öncelikli, Türkçe bir yaratım deneyimi. Teknik bilgisi olmayan bir yetişkin salonunun adını, işlemlerini ve tonunu tarif eder; kurduğu telefonu kendi eliyle dener, müşteri ihtiyaçları geldikçe uygulamayı büyütür.

Bu depo `main` üzerinde GitHub Pages ile yayınlanır. Bu dal v5 çalışmasıdır; birleştirme ve canlı yayın ayrı karardır. Tasarım omurgası `DESIGN.md` dosyasındadır.

## Yolculuk

1. **Kapak.** Sarı zeminde boş telefon. “Kendi salon uygulamanı kur.”
2. **Kur.** Ad, işlem ve renk yazılır veya kısa çipe dokunulur. Telefon şekillenir.
3. **Dene.** İlk randevu telefonun içinde alınır.
4. **İptal, kuaför, tek koltuk.** İhtiyaç bir dokunuşla eklenir, özellik telefonda denenir, kırık davranış görülünce düzeltilir. Erken açılış koyu kilit ekranıyla döner.
5. **Final.** Salon renginde kart, kullanma ve paylaşma. Karne yoktur.

Salon rengi yalnız telefon şeridi, telefon içi onay ve ofset kenardadır: Adaçayı, Kiremit, Gece Laciverti, Mürdüm, Kömür.

## Çalıştırma

Klasörü statik sun, örneğin `python3 -m http.server 8000`, sonra localhost adresini aç. Yalnız `index.html`, `app.js` ve `styles.css` gerekir. Derleme, hesap, dış kütüphane ve üçüncü taraf isteği yoktur. Plus Jakarta Sans ve Bricolage Grotesque stil dosyasına SIL Open Font License 1.1 ile gömülüdür. `Object.hasOwn` ve CSS `:has()` kullanılmaz. Azaltılmış hareket desteklenir.

Sürüm: `2026-12-19-v5`. Salon adı, renk, müşteri adı ve yazılan cümleler tarayıcı deposuna yazılmaz. Depolama kapalıyken de çalışır.

Paylaşım isteğe bağlıdır ve yalnız final kartındadır. Metin “AppLab’de {salon} için randevu uygulamamı kurup test ettim.” cümlesidir. Sıra: paylaşım sayfası, pano, elle kopyalama.

## Testler

- `node tests/logic.test.js` ayrıştırıcıyı, B1–B5 dallarını ve statik kuralları tarayıcısız denetler.
- `node tests/e2e.js [klasör]` dikkatli ve erken açılış yollarını 360×640, 360×800 ve 390×844 boyutlarında oynar. Konsol hatası, dış istek, yatay taşma, 44 px altı hedef, 16 px altı giriş yazısı, fiyat/TL, yasak teknik terim, slop ve kontrastta düşer. Playwright ve Chromium gerekir (`CHROMIUM_PATH`, `PLAYWRIGHT_PATH`).

Müşteri adı olarak kurgusal bir ad kullan.
