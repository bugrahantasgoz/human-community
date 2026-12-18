import { isWeekend, istanbulParts, saatDilimi } from './time.js';

export const KATEGORI = {
  uyku: 'uyuyor', hazirlik: 'güne hazırlanıyor', yol: 'yolda', is: 'işte', okul: 'okulda',
  ders_calisma: 'ders çalışıyor', ogle_arasi: 'öğle arasında', yemek: 'yemekte', ev_isi: 'ev işinde',
  cocuk_bakimi: 'çocuklarıyla ilgileniyor', bakim_verme: 'bakım veriyor', alisveris: 'alışverişte',
  spor: 'sporda', sosyal: 'arkadaşlarıyla', aile: 'ailesiyle', ibadet: 'ibadette', ekran: 'ekran başında',
  hobi: 'hobisiyle uğraşıyor', dinlenme: 'dinleniyor', saglik: 'sağlık işiyle uğraşıyor'
};
// Bu etkinlik sırasında telefonda bir reklam görme olasılığı (kaba tahmin, 0-1).
export const REKLAM_GORME = {
  uyku: 0, hazirlik: 0.25, yol: 0.6, is: 0.15, okul: 0.1, ders_calisma: 0.2, ogle_arasi: 0.6, yemek: 0.3,
  ev_isi: 0.2, cocuk_bakimi: 0.15, bakim_verme: 0.2, alisveris: 0.35, spor: 0.1, sosyal: 0.3, aile: 0.25,
  ibadet: 0, ekran: 0.9, hobi: 0.3, dinlenme: 0.7, saglik: 0.3
};
export const YOGUN = new Set(['is', 'okul', 'yol', 'cocuk_bakimi', 'bakim_verme', 'ders_calisma', 'hazirlik']);
export const RAHAT = new Set(['dinlenme', 'ekran', 'hobi', 'sosyal', 'aile']);

// Kişinin verilen andaki etkinliği. Her madde bir sonrakine kadar sürer.
// parts İstanbul saatiyle gelir; kişi yurt dışındaysa aynı an onun yerel saatine çevrilir.
export function activityAt(p, parts) {
  if (parts.tz && parts.tz !== saatDilimi(p) && parts.an) parts = istanbulParts(parts.an, saatDilimi(p));
  const weekend = isWeekend(parts);
  const list = weekend ? p.detay.tipik_gun_hafta_sonu : p.detay.tipik_gun_hafta_ici;
  let idx = -1;
  for (let i = 0; i < list.length; i++) if (list[i].saat <= parts.hm) idx = i;
  if (idx < 0) idx = list.length - 1; // ilk maddeden önce: dünün son etkinliği sürüyor
  const current = list[idx];
  return {
    yerel: parts, weekend, list, idx, current, next: list[idx + 1] || null,
    kategori: current.kategori, etiket: KATEGORI[current.kategori] || current.kategori,
    reklamGorme: REKLAM_GORME[current.kategori] ?? 0.3
  };
}
