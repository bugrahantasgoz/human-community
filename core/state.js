// Kişinin anlık psikolojik ve maddi durumu: güncel_durum taban alınır,
// saat, hafta içi/sonu, maaş günü ve günlük küçük dalgalanma ile güncellenir.
import { localParts } from './time.js';
import { activityAt, YOGUN, RAHAT } from './schedule.js';
import { rngFor, clamp } from './rng.js';

const PARA = { 'rahat': 4, 'idare ediyor': 3, 'sıkışık': 2, 'borçlu': 1 };
const OLUMLU = ['mutlu', 'keyif', 'heyecan', 'umut', 'rahat', 'huzur', 'neşe', 'gurur', 'sevinç', 'iyi', 'coşku', 'enerjik', 'motive', 'şükür', 'memnun', 'hevesli', 'sakin'];
const OLUMSUZ = ['gergin', 'yorgun', 'kaygı', 'üzgün', 'sinir', 'bıkkın', 'endişe', 'öfke', 'kırgın', 'yalnız', 'stres', 'mutsuz', 'huzursuz', 'tedirgin', 'bitkin', 'kızgın', 'hüzün', 'buruk', 'gergin', 'korku', 'çaresiz', 'sıkıntı', 'bunal', 'tükenmiş', 'perişan', 'yas', 'kederli', 'telaş'];

export function moodValence(text = '') {
  const t = text.toLocaleLowerCase('tr');
  let v = 0;
  for (const w of OLUMLU) if (t.includes(w)) v += 1;
  for (const w of OLUMSUZ) if (t.includes(w)) v -= 1;
  return clamp(v, -2, 2);
}

export function daysSincePayday(p, parts) {
  const g = p.karar_profili?.maas_gunu;
  if (!g || typeof g !== 'number') return null;
  return ((parts.d - g) % 30 + 30) % 30;
}

export function currentState(p, date = new Date(), override = null) {
  const parts = localParts(p, date);
  const act = activityAt(p, parts);
  const g = override || p.guncel_durum;
  const rng = rngFor(p.id, parts.dateKey);
  const gunluk = rng() - 0.5; // -0.5..+0.5 günlük dalgalanma
  const h = parts.hh;
  const saatYorgunluk = h < 6 ? 1 : h < 10 ? -0.5 : h < 17 ? 0 : h < 21 ? 0.5 : 1;

  const stres = clamp(g.stres + gunluk * 0.8 + (YOGUN.has(act.kategori) ? 0.4 : 0) - (act.weekend ? 0.4 : 0));
  const yorgunluk = clamp(g.yorgunluk + saatYorgunluk + gunluk * 0.4);
  const zaman = clamp(g.zaman_baskisi + (YOGUN.has(act.kategori) ? 1 : RAHAT.has(act.kategori) ? -1 : 0) - (act.weekend ? 0.5 : 0));
  const gunSonra = daysSincePayday(p, parts);
  let likidite = PARA[g.ay_sonu_para] ?? 3;
  let paraNotu = null;
  if (gunSonra !== null && gunSonra <= 4) { likidite += 1; paraNotu = 'para yeni yattı'; }
  else if (gunSonra !== null && gunSonra >= 23) { likidite -= 1; paraNotu = 'ay sonu yaklaşıyor'; }
  likidite = clamp(likidite);
  let duygu = moodValence(g.ruh_hali);
  if (stres >= 4) duygu -= 0.5;
  if (yorgunluk >= 4.5) duygu -= 0.5;
  if (act.weekend && RAHAT.has(act.kategori)) duygu += 0.5;
  duygu = clamp(duygu, -2, 2);
  const kapasite = clamp(5 - (yorgunluk - 1) * 0.5 - (zaman - 1) * 0.5);
  const dikkat = act.kategori === 'uyku' ? 'uyuyor, reklamı görmez'
    : kapasite >= 3.5 ? 'dikkatle okuyabilir' : kapasite >= 2.5 ? 'göz gezdirir' : 'hızlı tarar';
  return {
    zaman_damgasi: parts, etkinlik: act, ruh_hali: g.ruh_hali,
    stres: +stres.toFixed(1), yorgunluk: +yorgunluk.toFixed(1), zaman_baskisi: +zaman.toFixed(1),
    likidite: +likidite.toFixed(1), duygu: +duygu.toFixed(1), dikkat_kapasitesi: +kapasite.toFixed(1),
    dikkat, para_notu: paraNotu, maastan_gun: gunSonra, son_yasadiklari: g.son_yasadiklari
  };
}
