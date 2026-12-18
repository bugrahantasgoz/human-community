// Kullanım: node scripts/simulate.js --gun 30 --tohum 42 [--baslangic 2026-12-18] [--kisi P063]
import { simulate } from '../core/index.js';
import { personalar, argumanlar, yaz } from './_ortak.js';
const a = argumanlar();
const P = personalar();
const gunSayisi = Number(a.gun || 30), tohum = Number(a.tohum || 42), baslangic = a.baslangic || '2026-12-18';
const secilen = a.kisi ? P.filter((p) => String(a.kisi).split(',').includes(p.id)) : P;
const s = simulate(secilen, { gunSayisi, tohum, baslangic });
const dosya = yaz(`simulasyon-tohum${tohum}-${gunSayisi}gun.json`, { tohum, baslangic, gunSayisi, kisiler: s });
const olaylar = Object.values(s).flatMap((x) => x.gecmis);
const tur = {}; olaylar.forEach((o) => (tur[o.tur] = (tur[o.tur] || 0) + 1));
console.log(`${secilen.length} kişi, ${gunSayisi} gün, tohum ${tohum}: ${olaylar.length} olay`, tur);
for (const p of secilen.slice(0, a.kisi ? secilen.length : 3)) {
  console.log(`\n${p.id} ${p.ad} ${p.soyad} — son durum: ${JSON.stringify(s[p.id].son)}`);
  s[p.id].gecmis.slice(0, 8).forEach((o) => console.log(`  ${o.tarih} [${o.tur}] ${o.metin}`));
}
console.log(`\nAyrıntı: ${dosya}`);
