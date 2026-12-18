# Persona paneli: uygulama planı

Bu belge, 360 kişilik kurgusal persona panelini bir uygulamaya dönüştürmek için zemini anlatır. Kod bu klasörde çalışır durumda; GitHub'a henüz konmadı.

## Uygulama ne yapacak

1. Bir fikir, ürün ya da reklam metni girilir.
2. Paneldeki her kişi fikri kendi hayatına, parasına, değerlerine ve **o anki ruh haline** göre değerlendirir: 1-10 puan, tek cümle gerekçe, satın alma niyeti (alır / belki / almaz).
3. Sonuçlar yaş grubuna, gelire, cinsiyete, bölgeye ve anlık duruma göre özetlenir: ortalama, dağılım, en çok ve en az sevenler, en sık itirazlar, 3-5 iyileştirme önerisi.
4. Fikri en çok sevenlerden Meta (Facebook/Instagram) kitle önerisi çıkarılır.
5. Kişiler "yaşar": her birinin hafta içi ve hafta sonu saat saat programı var, sayfa her kişinin şu an ne yaptığını gösterir; simülasyon günleri ilerletip hayatlarına olay ekler.

## Bugün çalışan sürüm (v0.1)

| Parça | Dosya | Durum |
|---|---|---|
| 360 kişinin verisi | `data/personas.json`, şema `data/schema.json` | Hazır, şemaya göre doğrulandı |
| Göz atma ve hayat profili sayfası | `index.html`, `app.js`, `style.css` | Hazır |
| Anlık durum ("şu an ne yapıyor") | `core/schedule.js`, `core/state.js` | Hazır, dakikada bir yenilenir |
| Anlık durumun karara etkisi | `core/effects.js` | Hazır, etkiler küçük ve kaynaklı |
| Fikir değerlendirme (kural tabanlı ön model) | `core/evaluate.js`, `scripts/evaluate.js` | Hazır |
| Hayat simülasyonu (tohumlu) | `core/simulate.js`, `scripts/simulate.js` | Hazır |
| Meta kitle önerisi dışa aktarımı | `scripts/meta-export.js` | Hazır (CSV ve JSON) |
| Testler | `test/core.test.js` | 6 test geçiyor |

## Teknoloji seçimi ve nedeni

- **Bağımlılıksız JavaScript (ES modülleri) + Node 18 ve üstü.** Hiçbir paket kurmadan çalışır; `npm start` ile açılır.
- **Aynı çekirdek hem tarayıcıda hem Node'da çalışır** (`core/`). Sayfadaki "şu an", komut satırındaki değerlendirme ve simülasyon aynı kodu kullanır, sonuçlar tutarlı olur.
- **Statik sayfa** GitHub Pages'te olduğu gibi yayınlanabilir; sunucu gerekmez.
- **Sonraki adım için hazır:** dil modeliyle değerlendirme bir API anahtarı gerektirdiği için tarayıcıda değil, küçük bir sunucu fonksiyonunda (Node) çalışacak. Arayüz büyüdüğünde Vite + React'e taşımak kolay, çünkü iş mantığı arayüzden ayrı.
- Veri tek bir JSON dosyası; kişi sayısı binlere çıkarsa SQLite'a geçilir.

## Veri modeli

Her kişi `data/schema.json`'daki nesnedir. Ana bölümler:

- **Kimlik ve demografi:** ad, soyad, yaş, cinsiyet, ülke, şehir, ilçe, bölge, yerleşim, meslek (panelde benzersiz), eğitim, medeni durum, hane, gelir bandı ve açıklaması.
- **Kısa profil:** özet, kişilik ve değerler, teknoloji puanı ve platformlar, satın alma alışkanlığı, tipik itiraz.
- **`detay` (hayat profili):** hayat hikâyesi, kişilik özellikleri, iş hayatı, aile ve ilişkiler, para durumu, sevdikleri ve sevmedikleri (yemek, markalar, müzik, mekânlar, dizi ve medya, diğer), hobiler, hayaller, korkular, hayal kırıklıkları, medya alışkanlıkları, satın alma kararını nasıl verdiği, hafta içi ve hafta sonu saat saat günü.
- **`karar_profili` (kalıcı eğilimler, 1-5):** fiyat hassasiyeti, dürtüsellik, sosyal kanıt etkisi, marka sadakati, risk toleransı, kayıptan kaçınma, bilgi arama, stres tabanı, maaş günü.
- **`guncel_durum` (bu hafta):** ruh hali, stres, yorgunluk, zaman baskısı, ay sonu para durumu, son yaşadıkları, bunun karara etkisi.
- **`meta`:** Meta'da hedeflenebilir alanlar ve kitle notu. 18 yaş altında `hedeflenebilir: false`.

## Canlı hayat: kişi şu an ne yapıyor

- Her kişinin `tipik_gun_hafta_ici` ve `tipik_gun_hafta_sonu` listesi var. Her madde bir sonrakine kadar sürer ve bir **kategori** taşır (uyku, iş, yol, ekran, aile...).
- Sayfa İstanbul saatini kullanır; yurt dışında yaşayan 14 kişi için kendi yerel saati (Berlin, Londra, Bali...) hesaplanır.
- Anlık durum (`core/state.js`) şunları birleştirir: kişinin bu haftaki taban durumu, günün saati (gece yorgunluk artar), yaptığı iş (işte ya da yoldayken zaman baskısı artar, dinlenirken azalır), hafta sonu rahatlaması, maaş gününe uzaklık ve kişiye ve güne özel küçük bir dalgalanma (tohumlu, yani aynı gün aynı sonuç).
- Her kategorinin bir "reklam görme ihtimali" var: uyuyan kişi reklamı görmez, ekran başındaki büyük ihtimalle görür.

## Hayat simülasyonu

`core/simulate.js`, paneli istenen gün sayısı kadar ilerletir. **Aynı tohum (seed) her seferinde aynı sonucu verir**, böylece iki fikri aynı "dünyada" karşılaştırabilirsiniz.

Her gün her kişi için:

- Stres, yorgunluk ve zaman baskısı kişinin kendi tabanına doğru geri çekilir, üstüne küçük rastgele dalgalanma eklenir; hafta sonu rahatlatır.
- **Para:** maaş günü para rahatlığı artar, sonra her gün biraz azalır; düşük gelirlilerde ayın 5'inde kira ve faturalar düşer.
- **Olaylar** (olasılıklar günlük, kişiye göre değişir):
  - Haberlere tepki (yaklaşık %4): zam haberi fiyat hassasiyetini birkaç gün artırır, deprem haberi kaygıyı, dolandırıcılık haberi online alışverişe güvensizliği.
  - Aile olayları (%1,5): hastalık, misafir, düğün daveti, tartışma, iyi haber.
  - Sağlık (%0,8): grip, birkaç gün halsizlik.
  - İş: çalışanlarda iş kaybı (düşük gelirde daha olası), zam ya da terfi, yoğun mesai haftası; işsiz kalan iş bulabilir; öğrencide sınav haftası.
  - Satın alma: olasılığı dürtüsellik, para rahatlığı ve yorgunlukla artar; sevdiği markalardan biriyle kayda geçer.
- Her olay kişinin geçmişine tarihli olarak yazılır. Ruh hali günün sonunda yeniden etiketlenir.

`node scripts/evaluate.js fikir.json --simulasyon cikti/simulasyon-tohum42-30gun.json` ile kişiler fikri simülasyonun son günündeki durumlarıyla değerlendirir.

## Anlık durumun satın almaya etkisi

Kural: **etkiler eğilim olarak modellenir ve küçük tutulur.** 1-5 ölçeğindeki bir eğilim en fazla 1 puan oynar; genel ton etkisi ±0,3 puandır. Kişinin kalıcı karakteri her zaman anlık durumdan ağır basar. Kanıtın karışık olduğu yerler aşağıda açıkça belirtildi.

| Durum | Modeldeki etki | Dayanak | Kanıtın gücü |
|---|---|---|---|
| Para sıkışık (ay sonu, borç) | Fiyat hassasiyeti +0,75; taksit daha çekici | Kıtlık zihniyeti: Mullainathan ve Shafir 2013; Mani ve ark. 2013; Shah, Mullainathan ve Shafir 2012 | **Karışık.** Carvalho, Meier ve Wang 2016 maaş öncesi ve sonrası bilişsel performansta belirgin fark bulamadı; bu yüzden etki bilişe değil yalnızca fiyata duyarlılığa bağlandı. |
| Para yeni yattı | Fiyat hassasiyeti −0,5, dürtüsellik +0,5 | Maaş ve ödeme gününde harcamanın artması: Stephens 2003; Gelman ve ark. 2014 | Orta-güçlü (harcama verisi), etkinin büyüklüğü kişiye göre değişir. |
| Zaman baskısı veya yorgunluk yüksek | Sosyal kanıta ve tanıdık markaya güven +0,5; bilgi arama azalır; uzun metin okunmaz | Zaman baskısında basit karar kuralları: Payne, Bettman ve Johnson 1993; Dhar ve Nowlis 1999. Düşük ilgide çevresel ipuçları: Petty ve Cacioppo 1986; Petty, Cacioppo ve Schumann 1983 | Orta-güçlü, laboratuvar ağırlıklı. |
| Çok yorgun | Dürtüsellik +0,25 | Öz-denetim tükenmesi: Baumeister ve ark. 1998 | **Zayıf ve tartışmalı.** Hagger ve ark. 2016 çok laboratuvarlı tekrarı etkiyi sıfıra yakın buldu (d = 0,04, güven aralığı sıfırı içeriyor); Vohs ve ark. 2021 ön kayıtlı testte anlamlı bir etki bulamadı (d = 0,06). Bu yüzden en küçük katsayı burada. Uykusuzluğun riskli kararları bozduğuna dair ayrı bulgular var: Killgore, Balkin ve Wesensten 2006. |
| Stresli | Yeni ve denenmemişe temkin +0,5; alışkanlığa yönelme +0,25 | Stres altında alışkanlık davranışı: Schwabe ve Wolf 2009; derleme: Starcke ve Brand 2012; Porcelli ve Delgado 2009 stresin risk tutumunu kazanç ve kayıp durumuna göre farklı etkilediğini gösterdi | Orta; yönü bağlama bağlı. |
| Keyifli ya da moralsiz | Genel değerlendirme ±0,3 | Ruh haline uygun yargı: Schwarz ve Clore 1983; Forgas 1995 (Duygu Sızma Modeli) | **Karışık.** Yap ve ark. 2017 dokuz tekrar çalışmasının çoğunda ruh halinin yaşam doyumu yargısına etkisini anlamsız, anlamlı olanlarda da öncekilerden çok daha küçük buldu; Lucas ve Lawless 2013 bir milyonu aşkın kişide hava durumunun bu yargıyı güvenilir biçimde etkilemediğini gösterdi. |
| Kayıptan kaçınma (kalıcı eğilim) | Ücretsiz deneme ve iade garantisi artı puan, yeni marka eksi puan | Kahneman ve Tversky 1979; Tversky ve Kahneman 1991 | Güçlü ama büyüklüğü tartışmalı: Gal ve Rucker 2018 eleştirisi; Brown ve ark. 2024 meta-analizi ortalama kayıptan kaçınma katsayısını yaklaşık 1,96 buldu (%95 aralık 1,82-2,10). |
| Sosyal kanıt (kalıcı eğilim) | Yorum ve puan, sosyal kanıta duyarlı kişide artı | Cialdini 2001; Goldstein, Cialdini ve Griskevicius 2008 | Orta; bazı tekrarlar daha zayıf etki buldu. |
| Aciliyet dili | Dürtüsel kişide artı, araştıran ve şüpheci kişide eksi | Kıtlık ilkesi: Cialdini 2001 | Orta; şüpheci kitlede ters tepebilir (modelde bu yüzden çift yönlü). |
| Seçenek sayısı (ileride) | Henüz modelde yok | Iyengar ve Lepper 2000; meta-analizler: Scheibehenne, Greifeneder ve Todd 2010 (ortalama etki sıfıra yakın), Chernev, Böckenholt ve Goodman 2015 (koşullara bağlı) | Karışık; eklenirse koşullu olmalı. |
| Ödeme şekli (ileride) | Henüz modelde yok | Kredi kartında ödeme isteği: Prelec ve Simester 2001; zihinsel hesap: Thaler 1985 | Orijinal etkiler büyük, sonraki çalışmalarda daha küçük. |

Gerçekçilik notu: Reklamların satışa etkisi sahada genellikle küçüktür ve ölçmesi zordur (Lewis ve Rao 2015; Facebook üzerindeki büyük saha deneyleri için Gordon ve ark. 2019). Panelin verdiği puan "bu kitle bu mesaja nasıl bakar" sorusuna hızlı bir cevaptır, satış tahmini değildir.

## Değerlendirme modeli

- **v0 (şu an):** `core/evaluate.js` şeffaf, kural tabanlı bir modeldir. İlgi alanı eşleşmesi, sevmedikleriyle çakışma, fiyatın hane gelirine oranı, teklif özellikleri (indirim, sosyal kanıt, aciliyet, ücretsiz deneme, taksit, yeni marka, premium, yerli, çevreci) ve anlık durum etkileri toplanır. Kaba bir taban çizgisidir: anahtar kelime eşleşmesi olumsuzlamayı ve bağlamı anlamaz.
- **v1 (sonraki adım):** her kişi için bir dil modeline (Claude) kişinin tam profili, anlık durumu ve fikir verilir; JSON olarak puan, gerekçe, niyet ve "bu reklamda beni ikna eden / itiren şey" döner. Kural tabanlı model burada **tutarlılık kontrolü** olarak kalır: iki model çok farklı derse sonuç işaretlenir. Bu yaklaşımın hem umut verici hem riskli olduğuna dair çalışmalar: Argyle ve ark. 2023 (dil modelleriyle insan örneklemi simülasyonu), Brand, Israeli ve Ngwe 2023 (pazar araştırmasında dil modeli), Bisbee ve ark. 2024 (sentetik yanıtların varyansı düşük ve kırılgan).
- **Kalibrasyon:** gerçek kampanya sonuçları (tıklama, dönüşüm, A/B testleri) geldikçe panel tahmini ile gerçek sonuç karşılaştırılır, katsayılar buna göre ayarlanır.

## Meta kitle dışa aktarımı

- Şimdi: `node scripts/meta-export.js --yas 24-35 --gelir O,O-Ü` seçilen kişilerden yaş aralığı, cinsiyet, konum, dil, ilgi alanları ve davranışların sıklık listesini ve kişi bazında CSV'yi `cikti/` klasörüne yazar. Kitle Reklam Yöneticisi'nde elle kurulur.
- Sonra: fikir değerlendirmesinde en yüksek puan verenlerden otomatik kitle önerisi; isteğe bağlı olarak Meta Marketing API ile taslak kitle oluşturma (kullanıcının reklam hesabı izniyle, her seferinde onaylı).
- Kurallar: 18 yaş altı yalnızca yaş, cinsiyet ve konumla hedeflenir. Din, sağlık, cinsel yönelim, siyasi görüş ve etnik köken Meta'da hedeflenemez; bu bilgiler yalnızca kişinin hikâyesinde durur. İlgi ve davranış adları Meta'da değişebildiği için her seferinde Reklam Yöneticisi'nde doğrulanmalı.

## Yol haritası

1. **Depoya taşıma:** bu klasör yeni GitHub deposunun köküne kopyalanır; `npm test` ve `npm start` çalıştırılır; GitHub Pages ile sayfa açılır.
2. **Kayıt ve geçmiş:** değerlendirilen fikirler ve sonuçlar `cikti/` yerine kalıcı bir yerde saklanır; iki fikir yan yana karşılaştırılır.
3. **Dil modeliyle değerlendirme (v1):** küçük bir sunucu fonksiyonu; 360 kişi paralel değerlendirilir; sonuçlar kural tabanlı modelle karşılaştırılır.
4. **Simülasyonu sayfaya bağlama:** "30 gün sonra" düğmesi; kişinin profil sayfasında geçmiş olaylar zaman çizelgesi.
5. **Meta entegrasyonu:** kitle önerisi, sonra kullanıcı onaylı API ile taslak kitle.
6. **Kalibrasyon:** gerçek kampanya verisiyle katsayıları ayarlama.

## Sınırlar

- Kişiler kurgusaldır; gerçek bir pazar araştırmasının yerini tutmaz. Fikri hızlıca farklı açılardan sınamak içindir.
- Sentetik paneller klişeye kayabilir; yeni kişi eklerken çeşitlilik kuralları (gelir, bölge, inanç, etnik köken, engellilik, LGBTİ+, göç, kişilik) korunmalı.
- Anlık durum etkileri ortalama eğilimlerdir; tek bir gerçek insanın davranışını tahmin etmez.

## Varsayımlar

- Yığın: bağımlılıksız JavaScript + Node 18+; GitHub Pages ile yayınlanabilir statik sayfa.
- Sayfa saati Europe/Istanbul; yurt dışındakiler için kendi saat dilimleri (Almanya, Hollanda, Birleşik Krallık, Portekiz, Endonezya/Bali). Resmî tatiller ve bayramlar programa yansıtılmadı; Cumartesi ve Pazar hafta sonu sayıldı.
- Maaş günü olmayan kişilerde (düzensiz gelir) maaş günü etkisi uygulanmaz.
- Simülasyon varsayılanları: başlangıç 18 Aralık 2026, 30 gün, tohum 42. Olay olasılıkları kaba tahmindir ve PLAN'da listelendi.
- Değerlendirmede Ü bandının harcama gücü, birikim ve varlık dikkate alınarak hane gelirinin üstünde (900.000 TL) kabul edildi.
- Kural tabanlı model fikrin başlık, kategori ve anahtar kelimelerinden Türkçe kelime kökleri çıkarır (ilk 5 harf); bu kaba bir yaklaşımdır.

## Kaynaklar

- Argyle, L. P., Busby, E. C., Fulda, N., Gubler, J. R., Rytting, C., & Wingate, D. (2023). Out of one, many: Using language models to simulate human samples. *Political Analysis*.
- Baumeister, R. F., Bratslavsky, E., Muraven, M., & Tice, D. M. (1998). Ego depletion: Is the active self a limited resource? *Journal of Personality and Social Psychology*.
- Bisbee, J., Clinton, J. D., Dorff, C., Kenkel, B., & Larson, J. M. (2024). Synthetic replacements for human survey data? The perils of large language models. *Political Analysis*.
- Brand, J., Israeli, A., & Ngwe, D. (2023). Using GPT for market research. Harvard Business School çalışma makalesi.
- Brown, A. L., Imai, T., Vieider, F. M., & Camerer, C. F. (2024). Meta-analysis of empirical estimates of loss aversion. *Journal of Economic Literature*.
- Carvalho, L. S., Meier, S., & Wang, S. W. (2016). Poverty and economic decision-making: Evidence from changes in financial resources at payday. *American Economic Review*.
- Chernev, A., Böckenholt, U., & Goodman, J. (2015). Choice overload: A conceptual review and meta-analysis. *Journal of Consumer Psychology*.
- Cialdini, R. B. (2001). *Influence: Science and Practice*.
- Dhar, R., & Nowlis, S. M. (1999). The effect of time pressure on consumer choice deferral. *Journal of Consumer Research*.
- Forgas, J. P. (1995). Mood and judgment: The affect infusion model (AIM). *Psychological Bulletin*.
- Gal, D., & Rucker, D. D. (2018). The loss of loss aversion: Will it loom larger than its gain? *Journal of Consumer Psychology*.
- Gelman, M., Kariv, S., Shapiro, M. D., Silverman, D., & Tadelis, S. (2014). Harnessing naturally occurring data to measure the response of spending to income. *Science*.
- Goldstein, N. J., Cialdini, R. B., & Griskevicius, V. (2008). A room with a viewpoint: Using social norms to motivate environmental conservation in hotels. *Journal of Consumer Research*.
- Gordon, B. R., Zettelmeyer, F., Bhargava, N., & Chapsky, D. (2019). A comparison of approaches to advertising measurement: Evidence from big field experiments at Facebook. *Marketing Science*.
- Hagger, M. S., Chatzisarantis, N. L. D., ve ark. (2016). A multilab preregistered replication of the ego-depletion effect. *Perspectives on Psychological Science*.
- Iyengar, S. S., & Lepper, M. R. (2000). When choice is demotivating. *Journal of Personality and Social Psychology*.
- Kahneman, D., & Tversky, A. (1979). Prospect theory: An analysis of decision under risk. *Econometrica*.
- Killgore, W. D. S., Balkin, T. J., & Wesensten, N. J. (2006). Impaired decision making following 49 h of sleep deprivation. *Journal of Sleep Research*.
- Lewis, R. A., & Rao, J. M. (2015). The unfavorable economics of measuring the returns to advertising. *Quarterly Journal of Economics*.
- Lucas, R. E., & Lawless, N. M. (2013). Does life seem better on a sunny day? Examining the association between daily weather conditions and life satisfaction judgments. *Journal of Personality and Social Psychology*, 104(5), 872-884.
- Mani, A., Mullainathan, S., Shafir, E., & Zhao, J. (2013). Poverty impedes cognitive function. *Science*.
- Mullainathan, S., & Shafir, E. (2013). *Scarcity: Why Having Too Little Means So Much*.
- Payne, J. W., Bettman, J. R., & Johnson, E. J. (1993). *The Adaptive Decision Maker*. Cambridge University Press.
- Petty, R. E., & Cacioppo, J. T. (1986). *Communication and Persuasion: Central and Peripheral Routes to Attitude Change*.
- Petty, R. E., Cacioppo, J. T., & Schumann, D. (1983). Central and peripheral routes to advertising effectiveness. *Journal of Consumer Research*.
- Porcelli, A. J., & Delgado, M. R. (2009). Acute stress modulates risk taking in financial decision making. *Psychological Science*.
- Prelec, D., & Simester, D. (2001). Always leave home without it: A further investigation of the credit-card effect on willingness to pay. *Marketing Letters*.
- Scheibehenne, B., Greifeneder, R., & Todd, P. M. (2010). Can there ever be too many options? A meta-analytic review of choice overload. *Journal of Consumer Research*.
- Schwabe, L., & Wolf, O. T. (2009). Stress prompts habit behavior in humans. *Journal of Neuroscience*.
- Schwarz, N., & Clore, G. L. (1983). Mood, misattribution, and judgments of well-being. *Journal of Personality and Social Psychology*.
- Shah, A. K., Mullainathan, S., & Shafir, E. (2012). Some consequences of having too little. *Science*.
- Starcke, K., & Brand, M. (2012). Decision making under stress: A selective review. *Neuroscience & Biobehavioral Reviews*.
- Stephens, M. (2003). "3rd of tha month": Do Social Security recipients smooth consumption between checks? *American Economic Review*.
- Thaler, R. (1985). Mental accounting and consumer choice. *Marketing Science*.
- Tversky, A., & Kahneman, D. (1991). Loss aversion in riskless choice: A reference-dependent model. *Quarterly Journal of Economics*.
- Vohs, K. D., Schmeichel, B. J., ve ark. (2021). A multisite preregistered paradigmatic test of the ego-depletion effect. *Psychological Science*.
- Yap, S. C. Y., Wortman, J., Anusic, I., Baker, S. G., Scherer, L. D., Donnellan, M. B., & Lucas, R. E. (2017). The effect of mood on judgments of subjective well-being: Nine tests of the judgment model. *Journal of Personality and Social Psychology*.

Künyeler 18 Aralık 2026'da web üzerinden kontrol edildi: listedeki 35 kaynağın hepsi yazar, yıl ve yayın yeriyle bulundu. Eksik olan Payne, Bettman ve Johnson 1993 listeye eklendi; tablodaki ego tükenmesi, kayıptan kaçınma ve ruh hali satırları kaynakların özetlerine göre düzeltildi; hava durumu bulgusu için Lucas ve Lawless 2013 eklendi. Makaleye atıf yapmadan önce sayfa ve cilt bilgilerini yine de kontrol edin.
