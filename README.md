# AppLab — İlk uygulamanı kur, müşteriyle sına

Mobil öncelikli, Türkçe bir eğitim oyunu. Teknik bilgisi sınırlı yetişkinler AI ile bir salon randevu uygulamasının ilk sürümünü kurar, gerçek müşteri tepkilerinde ortaya çıkan eksik iş kurallarını görür ve adım adım tamamlar.

Bu depo `main` üzerinde GitHub Pages ile yayınlanır. Bu dal **v7 Bölüm 1** çalışmasıdır; birleştirme ve canlı yayın ayrı karardır. Tasarım omurgası `DESIGN.md`, mimari kararlar `docs/v7/PLAN.md` dosyasındadır.

## Bölüm 1 Yolculuğu (5 Adım · v1 → v2 → v3)

1. **Kapak.** Sarı zeminde dolu örnek salon uygulaması (`Örnek · v1`), "İlk uygulamanı kur, müşteriyle sına." ve tek dokunuşla başlangıç.
2. **Adım 1/5 · Kurulum (`v1`).** Salon adını yaz ya da `Defne` / `Nehir` çipine dokun; isteğe bağlı `+ Boya` / `+ Bakım` ekle ve 5 salon renginden birini seç. Canlı AI talimat bandı ve telefon önizlemesi anında güncellenir.
3. **Adım 2/5 · İlk müşteri (`v1`).** Müşteri gözüyle saat ve müşteri çipi (`Selin`, `Kerem`, `Deniz`) seçip ilk randevuyu al.
4. **Adım 3/5 · Çifte rezervasyon (`v1 → v2`).** `08:12` bildiriminde Zeynep'in aynı saate yazıldığını gör. "Dolu diye kilitle" veya "Listeden gizle" kuralını seç, sonucu dene ve diğer kuralla anlık kıyasla.
5. **Adım 4/5 · İptal (`v2 → v3`).** Ayşe'nin iptal talebi sonrası "Tek tıkla iptal" veya "Onaylı iptal" kuralını seç, iptali dene ve saatin yeniden açıldığını gör.
6. **Adım 5/5 · Final ve serbest deneme (`v3`).** Seçilen hizmetler, iki kural özeti ve "Aklında kalsın" notu; ardından seçilen kurallarla çalışan serbest deneme, dürüst paylaşım veya baştan oynama.

Salon rengi yalnız telefon şeridi, telefon içi onay ve ofset kenardadır: Adaçayı, Kiremit, Gece Laciverti, Mürdüm, Kömür.

## Çalıştırma

Klasörü statik sun (ör. `python3 -m http.server 8000`) ve yerel adresi aç. Yalnız `index.html`, `styles.css` ve `app.js` gerekir. Derleme, hesap, analitik, `localStorage` ilerleme kaydı, harici kütüphane ve dış ağ isteği yoktur. Plus Jakarta Sans ve Bricolage Grotesque stil dosyasına SIL Open Font License 1.1 ile gömülüdür. `Object.hasOwn` ve CSS `:has()` kullanılmaz. Hareket azaltma (`prefers-reduced-motion: reduce`, 120 ms solma) ve klavye açık mobil görünüm desteklenir.

Sürüm: `2026-12-30-v7`.

## Paylaşım

Paylaşım isteğe bağlıdır ve yalnız final ekranındadır. Sıra: sistem paylaşım sayfası (`navigator.share`), pano (`navigator.clipboard`), salt okunur elle kopyalama alanı.
