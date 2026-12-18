// Kullanım: node scripts/evaluate.js data/ornek-fikir.json [--zaman 2026-12-18T20:30:00+03:00] [--simulasyon cikti/simulasyon-...json]
import fs from 'node:fs';
import { evaluatePanel, asGuncelDurum } from '../core/index.js';
import { personalar, argumanlar, yaz } from './_ortak.js';
const a = argumanlar();
if (!a._[0]) { console.error('Bir fikir dosyası verin: node scripts/evaluate.js data/ornek-fikir.json'); process.exit(1); }
const fikir = JSON.parse(fs.readFileSync(a._[0], 'utf8'));
let P = personalar();
if (a.simulasyon) {
  // Simülasyonun son gününü güncel durum olarak kullan: kişiler "yaşadıklarıyla" değerlendirir.
  const s = JSON.parse(fs.readFileSync(a.simulasyon, 'utf8')).kisiler;
  P = P.map((p) => (s[p.id] ? { ...p, guncel_durum: asGuncelDurum(p, s[p.id].son) } : p));
}
const zaman = a.zaman ? new Date(a.zaman) : new Date();
const r = evaluatePanel(P, fikir, zaman);
console.log(`Fikir: ${r.fikir}\nOrtalama: ${r.ortalama}/10 (${r.kisi} kişi)\nDağılım 1-10: ${r.dagilim.join(' ')}`);
console.log(`Niyet: alır ${r.niyet.alır} · belki ${r.niyet.belki} · almaz ${r.niyet.almaz}`);
console.log('Yaş grubuna göre:', Object.entries(r.yas_grubuna_gore).map(([k, v]) => `${k} ${v.ortalama}`).join(' | '));
console.log('En çok sevenler:', r.en_cok_seven_segmentler.map((s) => `${s.segment} (${s.ortalama})`).join(', '));
console.log('En az sevenler:', r.en_az_seven_segmentler.map((s) => `${s.segment} (${s.ortalama})`).join(', '));
console.log('İtirazlar:', r.en_sik_itirazlar.map((x) => `${x.itiraz} (${x.kisi})`).join('; '));
console.log('Öneriler:\n- ' + r.oneriler.join('\n- '));
console.log('\nÖrnek kişiler:');
r.sonuclar.slice(0, 5).forEach((x) => console.log(`  ${x.id} ${x.ad} (${x.yas}) ${x.puan}/10 ${x.niyet}: ${x.gerekce}\n     ${x.durum_etkisi}`));
console.log(`\n${r.not}\nAyrıntı: ${yaz('degerlendirme-son.json', r)}`);
