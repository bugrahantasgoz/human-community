# Persona paneli

360 kurgusal kişiden oluşan bir hedef kitle paneli. Kişilere göz atar, her birinin ayrıntılı hayatını ve **şu an ne yaptığını** görürsünüz; bir fikir ya da reklam yazıp paneli oylatırsınız; seçtiğiniz kişilerden Meta kitle önerisi çıkarırsınız.

Bu klasör yeni bir GitHub deposunun köküne olduğu gibi kopyalanmak üzere hazırlandı. Hiçbir paket kurmanız gerekmez.

## Çalıştırma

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
