// Seçilen kişilerden Meta (Facebook/Instagram) kitle önerisi çıkarır.
// Kullanım: node scripts/meta-export.js [--yas 24-35] [--gelir O,O-Ü] [--cinsiyet Kadın] [--bolge Ege] [--kisi P063,P131]
import { yasGrubu } from '../core/index.js';
import { personalar, argumanlar, yaz } from './_ortak.js';
const a = argumanlar();
let P = personalar();
const liste = (x) => String(x).split(',').map((s) => s.trim());
if (a.yas) P = P.filter((p) => liste(a.yas).includes(yasGrubu(p.yas)));
if (a.gelir) P = P.filter((p) => liste(a.gelir).includes(p.gelir_bandi));
if (a.cinsiyet) P = P.filter((p) => p.cinsiyet === a.cinsiyet);
if (a.bolge) P = P.filter((p) => liste(a.bolge).includes(p.bolge));
if (a.kisi) P = P.filter((p) => liste(a.kisi).includes(p.id));
const hedef = P.filter((p) => p.meta.hedeflenebilir);
const say = (arr) => Object.entries(arr.reduce((o, x) => ((o[x] = (o[x] || 0) + 1), o), {})).sort((x, y) => y[1] - x[1]);
const oneri = {
  kisi_sayisi: P.length, hedeflenebilir: hedef.length, hedeflenemez_18_alti: P.length - hedef.length,
  yas: P.length ? [Math.max(18, Math.min(...P.map((p) => p.yas))), Math.min(65, Math.max(...P.map((p) => p.yas)))] : null,
  yas_notu: "Meta'da yaş üst sınırı 65+ olarak seçilir; 18 yaş altı yalnızca yaş, cinsiyet ve konumla hedeflenebilir.",
  cinsiyet: say(P.map((p) => p.meta.cinsiyet)),
  konumlar: say(hedef.map((p) => p.meta.konum)).slice(0, 15),
  diller: say(hedef.flatMap((p) => liste(p.meta.dil))).slice(0, 6),
  ilgi_alanlari: say(hedef.flatMap((p) => p.meta.ilgi_alanlari)).slice(0, 25),
  davranislar: say(hedef.flatMap((p) => p.meta.davranislar)).slice(0, 12),
  iliski_durumu: say(hedef.map((p) => p.meta.iliski_durumu)),
  egitim: say(hedef.map((p) => p.meta.egitim)),
  kitle_notlari: hedef.slice(0, 20).map((p) => `${p.id}: ${p.meta.kitle_notu}`),
  uyari: "İlgi alanı ve davranış adları Meta'da değişebilir; Reklam Yöneticisi'nde aratıp doğrulayın. Din, sağlık, cinsel yönelim, siyasi görüş ve etnik köken hedeflenemez."
};
const csv = ['\uFEFFid;ad;yaş;cinsiyet;konum;dil;ilişki;eğitim;iş/sektör;ilgi alanları;davranışlar;hedeflenebilir',
  ...P.map((p) => [p.id, `${p.ad} ${p.soyad}`, p.meta.yas, p.meta.cinsiyet, p.meta.konum, p.meta.dil, p.meta.iliski_durumu, p.meta.egitim, p.meta.is_unvani_sektor, p.meta.ilgi_alanlari.join(' | '), p.meta.davranislar.join(' | '), p.meta.hedeflenebilir ? 'evet' : 'hayır']
    .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'))].join('\n');
console.log(JSON.stringify({ ...oneri, kitle_notlari: oneri.kitle_notlari.slice(0, 5) }, null, 1));
console.log('\nYazıldı:', yaz('meta-kitle-onerisi.json', oneri), yaz('meta-kitle.csv', csv));
