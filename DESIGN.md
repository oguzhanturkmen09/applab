---
name: AppLab
colors:
  brand-field: "#FFDA4A"
  action: "#FFDA4A"
  ink: "#17191F"
  paper: "#F4F5F7"
  surface: "#FFFFFF"
  muted: "#4B5563"
  line: "#6B7280"
  salon-default: "#1F6F54"
  salon-kiremit: "#B84A39"
  salon-gece: "#1E3A5F"
  salon-murdu: "#6B2D5C"
  salon-komur: "#211D2A"
typography:
  cover-title:
    fontFamily: Bricolage
    fontSize: 40px
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: -0.04em
  lock-clock:
    fontFamily: Bricolage
    fontSize: 52px
    fontWeight: 800
  game-title:
    fontFamily: Jakarta
    fontSize: 28px
    fontWeight: 700
  body:
    fontFamily: Jakarta
    fontSize: 17px
    fontWeight: 500
  label:
    fontFamily: Jakarta
    fontSize: 15px
    fontWeight: 700
rounded:
  phone: 22px
spacing:
  touch: 44px
---

# AppLab

Kapak zemini yalnız `brand-field` sarıdır; üstündeki `#17191F` yazı 12,87:1 okunur. Oyun içi birincil düğme dolgusu `action` sarıdır; yazı, 2 px dış çerçeve ve 4 px alt kenar `#17191F` ile kâğıttan ayrılır. Kapak CTA’sı sarı üstüne sarı olmasın diye mürekkep dolgu ve beyaz yazı kullanır (17,57:1).

Oyun zemini `paper` `#F4F5F7` olur; krem krom kalkar. Ana metin, telefon bezel ve sarı tuş kenarı `ink` `#17191F` (kâğıtta 16,11:1). İkincil metin `muted` `#4B5563` (kâğıtta 6,93:1, beyazda 7,56:1). Kontrol kenarı `line` `#6B7280` (beyazda 4,83:1, kâğıtta 4,43:1).

Salon rengi yalnız telefon şeridi, telefon içi onay ve ofset kenarda durur; AppLab kromuna taşmaz. Varsayılan ton `salon-default`.

Bricolage 800 yalnız kapak başlığı (40 px, 360 px’te 36 px) ve kilit saati (52 px) içindir. Oyun başlığı Jakarta 28 px / 700, gövde 17 px / 500, etiket 15 px. Girişler en az 16 px, dokunma hedefleri en az 44×44 px.

Dışarıda AppLab rehberi kâğıt zeminde durur. İçeride kullanıcının kurduğu telefon tek kaptır: 22 px yarıçap, mürekkep bezel, 5 px salon ofseti, beyaz iç ekran. Telefonun içinde ikinci kart, not kartı veya onay kutusu yoktur.

Yüz, robot, makas veya sahne illüstrasyonu yoktur. İzinli ikonlar yalnız `icon-check`, `icon-clock`, `icon-arrow` (24×24). İstisna: yalnız kapak (01) ekranında satır içi SVG ile sahne illüstrasyonu kullanılabilir; oyun içinde yasak sürer.

Üç imza hareket 180–240 ms, yalnız transform ve opacity: kapaktan B1’e telefon girişi, B1’de ad uygulanınca şerit metni, kilitte bildirim inişi. Azaltılmış harekette 120 ms solma.
