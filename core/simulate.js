// Basit, kendi içinde çalışan hayat simülasyonu. Günler ilerledikçe her kişinin durumu
// değişir ve geçmişine olaylar eklenir. Aynı tohum (seed) her zaman aynı sonucu üretir.
import { rngFor, pick, clamp } from './rng.js';

const PARA = { 'rahat': 4, 'idare ediyor': 3, 'sıkışık': 2, 'borçlu': 1 };
const PARA_ETIKET = (x) => (x >= 3.6 ? 'rahat' : x >= 2.6 ? 'idare ediyor' : x >= 1.6 ? 'sıkışık' : 'borçlu');
const gunEkle = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ogrenci = (p) => /öğrenci|lise|okul/i.test(p.meslek) && p.yas < 26;
const emekli = (p) => /emekli/i.test(p.meslek);
const calisan = (p) => !ogrenci(p) && !emekli(p) && !/işsiz|ev hanımı|anneanne/i.test(p.meslek);

const HABER = [
  { metin: 'Akaryakıt ve gıdaya yeni zam haberlerini okudu.', etki: { stres: 0.3, fiyat: 0.6 }, sure: 6 },
  { metin: 'Bir deprem haberiyle sarsıldı, ailesini aradı.', etki: { stres: 0.9, duygu: -0.8 }, sure: 3 },
  { metin: 'Milli takımın galibiyetine sevindi.', etki: { duygu: 0.6 }, sure: 2 },
  { metin: 'Kira ve konut fiyatlarıyla ilgili bir habere sinirlendi.', etki: { stres: 0.4, duygu: -0.4 }, sure: 3 },
  { metin: 'Sosyal medyada yayılan bir dolandırıcılık haberini gördü, online alışverişe şüpheyle bakıyor.', etki: { risk: 0.6 }, sure: 7 },
  { metin: 'Yaklaşan indirim günleri reklamlarını sık sık görüyor.', etki: { durtu: 0.4 }, sure: 4 }
];
const AILE = [
  'Ailesinden biri hastalandı, günü onunla ilgilenerek geçti.', 'Akrabaları ziyarete geldi, ev kalabalıktı.',
  'Bir düğün davetiyesi aldı; hediye ve kıyafet masrafını düşünüyor.', 'Evde para konusunda küçük bir tartışma yaşandı.',
  'Yakın bir arkadaşıyla uzun süredir ilk kez buluştu.', 'Ailesinden iyi bir haber aldı.'
];

export function initialState(p) {
  const g = p.guncel_durum;
  return { stres: g.stres, yorgunluk: g.yorgunluk, zaman: g.zaman_baskisi, likidite: PARA[g.ay_sonu_para] ?? 3,
    duygu: 0, fiyat_mod: 0, risk_mod: 0, durtu_mod: 0, gecici: [], is_durumu: calisan(p) ? 'çalışıyor' : ogrenci(p) ? 'öğrenci' : emekli(p) ? 'emekli' : 'evde', ruh_hali: g.ruh_hali };
}

export function stepDay(p, s, tarih, rng) {
  const olaylar = [];
  const taban = p.guncel_durum;
  const k = p.karar_profili;
  const d = +tarih.slice(8, 10);
  const wd = new Date(tarih + 'T12:00:00Z').getUTCDay();
  const haftasonu = wd === 0 || wd === 6;
  const olay = (tur, metin, etki = {}) => olaylar.push({ tarih, tur, metin: `${p.ad}: ${metin}`, etki });

  // ortalamaya dönüş + gürültü
  const gurultu = () => (rng() - 0.5) * 0.8;
  s.stres = clamp(s.stres + 0.3 * (taban.stres - s.stres) + gurultu() - (haftasonu ? 0.3 : 0));
  s.yorgunluk = clamp(s.yorgunluk + 0.3 * (taban.yorgunluk - s.yorgunluk) + gurultu() - (haftasonu ? 0.4 : 0));
  s.zaman = clamp(s.zaman + 0.3 * (taban.zaman_baskisi - s.zaman) + gurultu() - (haftasonu ? 0.5 : 0));
  s.duygu = clamp(s.duygu * 0.7 + gurultu() * 0.5, -2, 2);
  s.likidite = clamp(s.likidite - 0.06);

  if (k.maas_gunu && d === k.maas_gunu && s.is_durumu !== 'işsiz') {
    s.likidite = clamp(s.likidite + 1.8); s.duygu = clamp(s.duygu + 0.4, -2, 2);
    olay('para', ogrenci(p) ? 'Harçlığı / bursu yattı.' : emekli(p) ? 'Emekli maaşı yattı.' : 'Maaşı yattı.', { likidite: +1.8 });
  }
  if (d === 5 && ['D', 'A-O'].includes(p.gelir_bandi)) {
    s.likidite = clamp(s.likidite - 1); olay('para', 'Kira ve faturalar ödendi, hesap bir anda eridi.', { likidite: -1 });
  }
  if (rng() < 0.04) { const h = pick(rng, HABER); s.gecici.push({ ...h.etki, kalan: h.sure }); olay('haber', h.metin, h.etki); }
  if (rng() < 0.015) { const m = pick(rng, AILE); const iyi = /iyi|buluştu/.test(m); s.duygu = clamp(s.duygu + (iyi ? 0.6 : -0.4), -2, 2); s.stres = clamp(s.stres + (iyi ? -0.3 : 0.4)); olay('aile', m); }
  if (rng() < 0.008) { s.yorgunluk = clamp(s.yorgunluk + 1.5); s.gecici.push({ yorgunluk: 0.8, kalan: 3 }); olay('saglik', 'Grip oldu, birkaç gün halsiz.'); }
  if (s.is_durumu === 'çalışıyor') {
    const kayipP = ['D', 'A-O'].includes(p.gelir_bandi) ? 0.0025 : 0.001;
    if (rng() < kayipP) { s.is_durumu = 'işsiz'; s.likidite = clamp(s.likidite - 1.5); s.stres = clamp(s.stres + 1.5); s.fiyat_mod += 0.8; olay('is', 'İşini kaybetti; harcamaları kıstı.', { stres: +1.5 }); }
    else if (rng() < 0.004) { s.likidite = clamp(s.likidite + 0.8); s.duygu = clamp(s.duygu + 1, -2, 2); olay('is', 'Zam ya da terfi haberi aldı.', { likidite: +0.8 }); }
    else if (rng() < 0.01) { s.zaman = clamp(s.zaman + 1); s.yorgunluk = clamp(s.yorgunluk + 0.7); olay('is', 'İşte yoğun bir hafta başladı, mesaiye kaldı.'); }
  } else if (s.is_durumu === 'işsiz' && rng() < 0.03) {
    s.is_durumu = 'çalışıyor'; s.stres = clamp(s.stres - 1); s.fiyat_mod = Math.max(0, s.fiyat_mod - 0.5); olay('is', 'Yeni bir iş buldu.');
  } else if (s.is_durumu === 'öğrenci' && rng() < 0.03) {
    s.gecici.push({ stres: 1.2, zaman: 1.2, kalan: 4 }); olay('okul', 'Sınav haftası başladı.');
  }
  const alisP = clamp(0.03 + 0.025 * (k.durtusellik + s.durtu_mod - 3) + 0.02 * (s.likidite - 3) + 0.02 * Math.max(0, s.yorgunluk - 3.5), 0.005, 0.2);
  if (rng() < alisP) {
    const marka = pick(rng, p.detay.sevdikleri.markalar || ['bir mağaza']);
    s.likidite = clamp(s.likidite - 0.4); s.duygu = clamp(s.duygu + 0.3, -2, 2);
    olay('satin_alma', `${marka} ile ilgili bir alışveriş yaptı${s.yorgunluk >= 4 ? ' (yorgun bir akşam, biraz dürtüsel)' : ''}.`, { likidite: -0.4 });
  }
  // geçici etkiler
  let st = 0, zm = 0, yo = 0, fy = 0, rk = 0, du = 0, dz = 0;
  s.gecici = s.gecici.filter((g) => { st += g.stres || 0; zm += g.zaman || 0; yo += g.yorgunluk || 0; fy += g.fiyat || 0; rk += g.risk || 0; dz += g.durtu || 0; du += g.duygu || 0; return --g.kalan > 0; });
  s.fiyat_mod = clamp(s.fiyat_mod * 0.97, 0, 2);
  const etkin = {
    stres: +clamp(s.stres + st * 0.5).toFixed(1), yorgunluk: +clamp(s.yorgunluk + yo * 0.5).toFixed(1),
    zaman_baskisi: +clamp(s.zaman + zm * 0.5).toFixed(1), likidite: +s.likidite.toFixed(1),
    duygu: +clamp(s.duygu + du * 0.5, -2, 2).toFixed(1), fiyat_mod: +(s.fiyat_mod + fy).toFixed(2), risk_mod: +rk.toFixed(2), durtu_mod: +dz.toFixed(2)
  };
  s.ruh_hali = etkin.duygu >= 1 ? 'keyifli' : etkin.duygu <= -1 ? (etkin.stres >= 4 ? 'gergin ve moralsiz' : 'moralsiz')
    : etkin.stres >= 4 ? 'gergin' : etkin.yorgunluk >= 4 ? 'yorgun' : 'olağan';
  return { olaylar, etkin, ay_sonu_para: PARA_ETIKET(s.likidite), is_durumu: s.is_durumu, ruh_hali: s.ruh_hali };
}

// Bütün paneli N gün ilerletir. Dönüş: { [id]: { gunler: [...], gecmis: [...], son: {...} } }
export function simulate(personas, { gunSayisi = 30, tohum = 42, baslangic = '2026-12-18' } = {}) {
  const cikti = {};
  for (const p of personas) {
    const rng = rngFor('sim', tohum, p.id);
    const s = initialState(p);
    const gecmis = []; const gunler = [];
    for (let i = 0; i < gunSayisi; i++) {
      const tarih = gunEkle(baslangic, i);
      const r = stepDay(p, s, tarih, rng);
      gecmis.push(...r.olaylar);
      gunler.push({ tarih, ...r.etkin, ay_sonu_para: r.ay_sonu_para, ruh_hali: r.ruh_hali, is_durumu: r.is_durumu });
    }
    cikti[p.id] = { gecmis, gunler, son: gunler[gunler.length - 1] };
  }
  return cikti;
}

// Simülasyonun son gününü değerlendirmede kullanılabilecek güncel_durum biçimine çevirir.
export function asGuncelDurum(p, son) {
  return { ...p.guncel_durum, stres: Math.round(son.stres), yorgunluk: Math.round(son.yorgunluk),
    zaman_baskisi: Math.round(son.zaman_baskisi), ay_sonu_para: son.ay_sonu_para, ruh_hali: son.ruh_hali };
}
