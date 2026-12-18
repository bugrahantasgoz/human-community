# Persona paneli

360 kurgusal kişiden oluşan bir hedef kitle paneli. Kişilere göz atar, her birinin ayrıntılı hayatını ve **şu an ne yaptığını** görürsünüz; bir fikir ya da reklam yazıp paneli oylatırsınız; seçtiğiniz kişilerden Meta kitle önerisi çıkarırsınız.

Panel iki şekilde açılır: Windows'ta kendi penceresinde çalışan masaüstü uygulaması olarak ya da tarayıcıda. Tarayıcı sürümü için hiçbir paket kurmanız gerekmez.

## Masaüstü uygulaması (Windows)

### Kurulum dosyasıyla

`PersonaPaneli-Kurulum-1.0.0.exe` tek dosyalık kurulumdur. Çift tıklayın, kurulum klasörünü onaylayın; uygulama bilgisayara kurulur, masaüstüne ve Başlat menüsüne **Persona Paneli** kısayolu eklenir. Yönetici izni gerekmez. Kaldırmak için Windows'un **Uygulamalar** ayarından Persona Paneli'ni kaldırın.

Kurulum dosyası deponun **Releases** bölümündeki 1.0.0 sürümünde durur (derlenmiş dosyalar kaynak kodla birlikte tutulmaz). Kendiniz üretmek için aşağıdaki `npm run paketle` komutunu kullanın.

Dosya imzalı olmadığı için Windows ilk açılışta "Windows bilgisayarınızı korudu" uyarısı gösterebilir. **Ek bilgi** ve ardından **Yine de çalıştır** seçeneğiyle açılır.

Uygulama internet olmadan da çalışır; internet yoksa yalnızca yazı tipi sistem yazı tipine döner.

### Kaynak koddan

Node 18 ya da üstü gerekir. Depo klasöründe:

```
npm install          # Electron ve paketleyiciyi kurar (bir kez)
npm run masaustu     # uygulamayı pencerede açar
npm run paketle      # dist/ klasörüne PersonaPaneli-Kurulum-1.0.0.exe kurulum dosyasını üretir
```

Kurulum dosyası en kolay Windows'ta üretilir; macOS ya da Linux'ta electron-builder bunun için Wine ister.

Masaüstü kodu `masaustu/main.cjs` dosyasındadır. Sayfayı yerel sunucu açmadan, uygulamanın kendi dosyalarından `panel://` adresiyle yükler; dış bağlantılar varsayılan tarayıcıda açılır.

## Tarayıcıda çalıştırma

Node 18 ya da üstü gerekir.

```
npm start
```

Tarayıcıda http://localhost:8080 adresini açın. (Sayfa `data/personas.json` dosyasını okuduğu için dosyayı çift tıklayarak değil, bu sunucu üzerinden açın.)

## Komutlar

```
npm test                                   # 6 test: veri bütünlüğü, saat, durum, değerlendirme, simülasyon
npm run degerlendir                        # data/ornek-fikir.json fikrini paneldeki 360 kişiye oylatır
node scripts/evaluate.js fikir.json --zaman 2026-12-18T20:30:00+03:00
node scripts/simulate.js --gun 30 --tohum 42 --kisi P063
node scripts/evaluate.js fikir.json --simulasyon cikti/simulasyon-tohum42-30gun.json
node scripts/meta-export.js --yas 24-35 --gelir O,O-Ü
```

Çıktılar `cikti/` klasörüne yazılır.

## Fikir dosyası

`data/ornek-fikir.json` örneğine bakın: başlık, açıklama, kategori, anahtar kelimeler, fiyat (TL), kanal, hedef yaş ve teklif özellikleri (indirim, sosyal kanıt, aciliyet, ücretsiz deneme, taksit, yeni marka, premium, yerli, çevreci).

## Klasörler

```
index.html, app.js, style.css   Göz atma, hayat profili ve fikir sınama sayfası
masaustu/                       Windows masaüstü uygulaması (Electron)
core/                           Ortak çekirdek (tarayıcı ve Node): saat, program, anlık durum, karar etkileri, değerlendirme, simülasyon
data/personas.json              360 kişi (her satır bir kişi)
data/schema.json                Kişi kaydının JSON şeması
data/ornek-fikir.json           Örnek fikir
scripts/                        Sunucu, değerlendirme, simülasyon, Meta dışa aktarımı
test/                           Testler
PLAN.md                         Uygulama planı, karar etkilerinin bilimsel dayanakları ve yol haritası
```

## Bilmeniz gerekenler

- Kişiler kurgusaldır; panel gerçek müşteri araştırmasının yerini tutmaz.
- Değerlendirme şu an kural tabanlı bir ön modeldir; dil modeliyle değerlendirme PLAN.md'de anlatıldı.
- Meta ilgi alanı ve davranış adlarını Reklam Yöneticisi'nde doğrulayın; 18 Aralık 2026 karşılaştırması `META-KONTROL.md` dosyasında. 18 yaş altı yalnızca yaş, cinsiyet ve konumla hedeflenebilir.
