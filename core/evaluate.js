// Kural tabanlı, şeffaf ön değerlendirme. Her kişi bir fikre 1-10 puan, tek cümle gerekçe
// ve satın alma niyeti (alır / belki / almaz) verir. Anlık durum (yorgunluk, para, stres...)
// karar profilini küçük ölçüde değiştirir. Bu bir başlangıç modelidir; PLAN.md'deki
// dil modeli tabanlı değerlendirmenin yerini tutmaz.
import { currentState } from './state.js';
import { decisionEffects } from './effects.js';
import { clamp } from './rng.js';

// Ü bandında birikim ve varlık gelirden büyük olduğu için harcama gücü daha yüksek alınır.
export const GELIR_ORTA = { 'D': 32000, 'A-O': 67000, 'O': 125000, 'O-Ü': 230000, 'Ü': 900000 };
export const YAS_GRUPLARI = [
  { ad: '16-17', min: 16, max: 17 }, { ad: '18-23', min: 18, max: 23 }, { ad: '24-35', min: 24, max: 35 },
  { ad: '36-45', min: 36, max: 45 }, { ad: '46+', min: 46, max: 200 }
];
export const yasGrubu = (yas) => YAS_GRUPLARI.find((g) => yas >= g.min && yas <= g.max)?.ad;

const norm = (s) => String(s || '').toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9\s]/gi, ' ');
const DUR = new Set(['marka', 'rekla', 'ürünl', 'içeri', 'sadec', 'olara', 'kadar', 'değil', 'herke', 'şeyle', 'yerin', 'gelen', 'olan', 'için', 'gibi', 'daha', 'bile', 'ancak', 'çünkü', 'sonra', 'önce', 'kendi', 'insan', 'zaman', 'büyük', 'küçük', 'yerli', 'ücret', 'fiyat']);
const kokler = (s) => new Set(norm(s).split(/\s+/).filter((w) => w.length >= 4).map((w) => w.slice(0, 5)).filter((w) => !DUR.has(w)));
const DUZ = (o) => Object.values(o || {}).flat().join(' ');

function profilKokleri(p) {
  if (p.__kok) return p.__kok;
  const d = p.detay;
  const sev = [p.meta.ilgi_alanlari.join(' '), d.hobiler.join(' '), DUZ(d.sevdikleri), d.hayaller.join(' '),
    p.kisilik_degerler, p.meslek, p.sektor].join(' ');
  const sevme = DUZ(d.sevmedikleri);
  const kok = { sev: kokler(sev), sevme: kokler(sevme) };
  Object.defineProperty(p, '__kok', { value: kok, enumerable: false });
  return kok;
}

const ETIKET = {
  ilgi: 'ilgi alanına uyuyor', ilgisiz: 'ilgi alanının dışında', sevme: 'sevmediği şeylere benziyor',
  fiyat: 'fiyat bütçesine göre ağır', indirim: 'indirim çekici', indirim_eksi: 'indirim dili ona ucuzluk gibi geliyor', sosyal_kanit: 'yorum ve sosyal kanıt güven veriyor',
  aciliyet_arti: 'acele ettiren dil onu harekete geçiriyor', aciliyet_eksi: 'acele ettiren dil şüphe uyandırıyor',
  deneme: 'ücretsiz deneme riski azaltıyor', taksit: 'taksit seçeneği işine yarar', yeni_marka: 'tanımadığı markaya temkinli',
  premium: 'kalite ve prestij hoşuna gidiyor', premium_eksi: 'lüks dili ona uzak', yerli: 'yerli üretim artı puan',
  surdurulebilir: 'çevreci yönü önemli', dikkat: 'uzun metni şu an okumaz', ton: 'anlık ruh hali'
};
export const ONERI = {
  fiyat: 'Giriş paketi, küçük boy ya da taksit seçeneği ekleyin; fiyatı günlük maliyet olarak da gösterin.',
  ilgisiz: 'Mesajı hedef segmentin ilgi alanlarıyla bağlayın ya da hedeflemeyi daraltın.',
  yeni_marka: 'Gerçek müşteri yorumları, iade garantisi ve ücretsiz deneme ile tanınmama riskini azaltın.',
  aciliyet_eksi: 'Abartılı aciliyet dilinden kaçının; şüpheci kitle bunu manipülasyon olarak okuyor.',
  dikkat: 'İlk iki saniyede tek net vaat verin; ayrıntıyı alt metne bırakın.',
  sevme: 'Kitlenin sevmediği çağrışımlardan (marka, ton, görsel dil) uzaklaşın.',
  premium_eksi: 'Prestij yerine fayda ve fiyat/performans anlatan bir versiyon deneyin.',
  indirim_eksi: 'Fiyata duyarsız kitlede indirim yerine kalite ve deneyim anlatın.',
  kanal: 'Hedef segmentin kullandığı platformlara da yayın yapın.'
};

export function evaluatePersona(p, idea, date = new Date()) {
  const st = currentState(p, date);
  const ef = decisionEffects(p, st);
  const k = ef.etkin;
  const kok = profilKokleri(p);
  const fikirKok = kokler([idea.baslik, idea.aciklama, idea.kategori, (idea.anahtar_kelimeler || []).join(' ')].join(' '));
  const f = idea.ozellikler || {};
  const katki = [];
  const ekle = (anahtar, deger) => { if (Math.abs(deger) >= 0.05) katki.push({ anahtar, deger }); };

  let es = 0; for (const w of fikirKok) if (kok.sev.has(w)) es++;
  // Sevmediklerle eşleşmede yalnızca başlık, kategori ve anahtar kelimelere bakılır (açıklamadaki olumsuzlamalar yanıltmasın).
  const cekirdek = kokler([idea.baslik, idea.kategori, (idea.anahtar_kelimeler || []).join(' ')].join(' '));
  let ters = 0; for (const w of cekirdek) if (kok.sevme.has(w)) ters++;
  if (es > 0) ekle('ilgi', Math.min(2.5, 0.8 * es)); else ekle('ilgisiz', -0.6);
  if (ters > 0) ekle('sevme', -Math.min(1.5, 0.6 * ters));

  let pay = null;
  if (idea.fiyat_tl > 0) {
    pay = idea.fiyat_tl / GELIR_ORTA[p.gelir_bandi];
    ekle('fiyat', -clamp(pay * 100 * (k.fiyat_hassasiyeti / 3) * 0.4, 0, 4));
  }
  if (f.indirim) { const v = 0.25 * (k.fiyat_hassasiyeti - 2); ekle(v >= 0 ? 'indirim' : 'indirim_eksi', v); }
  if (f.sosyal_kanit) ekle('sosyal_kanit', 0.25 * (k.sosyal_kanit_etkisi - 2));
  if (f.aciliyet) {
    const v = 0.35 * (k.durtusellik - 3) - (p.karar_profili.bilgi_arama >= 4 ? 0.3 : 0);
    ekle(v >= 0 ? 'aciliyet_arti' : 'aciliyet_eksi', v);
  }
  if (f.ucretsiz_deneme) ekle('deneme', 0.15 * k.kayiptan_kacinma);
  if (f.taksit) ekle('taksit', (st.likidite <= 2 ? 0.5 : 0.1) + (['D', 'A-O'].includes(p.gelir_bandi) ? 0.3 : 0));
  if (f.yeni_marka) ekle('yeni_marka', -0.2 * (k.kayiptan_kacinma - 2) - 0.1 * (k.marka_sadakati - 3));
  if (f.premium) ekle(['O-Ü', 'Ü'].includes(p.gelir_bandi) ? 'premium' : 'premium_eksi', ['O-Ü', 'Ü'].includes(p.gelir_bandi) ? 0.6 : -0.5);
  const deg = norm(p.kisilik_degerler + ' ' + p.ozet);
  if (f.yerli && /yerli|milli|memleket|gelenek/.test(deg)) ekle('yerli', 0.6);
  if (f.surdurulebilir) ekle('surdurulebilir', /çevre|doğa|sürdürül|israf|iklim/.test(deg) ? 0.8 : 0.1);
  if ((idea.aciklama || '').length > 220 && st.dikkat === 'hızlı tarar') ekle('dikkat', -0.4);
  if (ef.genel_ton) ekle('ton', ef.genel_ton);

  const toplam = katki.reduce((a, b) => a + b.deger, 0);
  const puan = Math.round(clamp(5 + toplam, 1, 10));
  const kanal = idea.kanal ? (p.platformlar || []).some((x) => norm(x).includes(norm(idea.kanal).trim())) : true;
  const hedefte = idea.hedef_yas ? p.yas >= idea.hedef_yas[0] && p.yas <= idea.hedef_yas[1] : true;
  const karsilanabilir = pay === null || pay < 0.15 || p.gelir_bandi === 'Ü';
  let niyet = puan >= 8 ? 'alır' : puan >= 5 ? 'belki' : 'almaz';
  if (niyet === 'belki' && puan >= 7 && k.durtusellik >= 4) niyet = 'alır';
  if (!karsilanabilir && niyet === 'alır') niyet = 'belki';
  const sirali = [...katki].sort((a, b) => Math.abs(b.deger) - Math.abs(a.deger));
  const ana = sirali[0];
  let gerekce = ana ? ETIKET[ana.anahtar] : 'kayıtsız kalıyor';
  if (sirali[1] && sirali[1].anahtar !== 'ton') gerekce += `; ${ETIKET[sirali[1].anahtar]}`;
  gerekce = gerekce.charAt(0).toLocaleUpperCase('tr') + gerekce.slice(1) + '.';
  if (puan <= 4) gerekce += ` “${p.tipik_itiraz.replace(/^["“]|["”]$/g, '')}”`;
  return {
    id: p.id, ad: `${p.ad} ${p.soyad}`, yas: p.yas, yas_grubu: yasGrubu(p.yas), cinsiyet: p.cinsiyet,
    gelir_bandi: p.gelir_bandi, bolge: p.bolge, puan, niyet, gerekce,
    olumsuzlar: katki.filter((x) => x.deger < 0).map((x) => x.anahtar),
    kanalda: kanal, hedefte, durum_etkisi: ef.cumle, anlik: { etkinlik: st.etkinlik.etiket, dikkat: st.dikkat, likidite: st.likidite, stres: st.stres, yorgunluk: st.yorgunluk }
  };
}

const ort = (a) => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null);
function grupla(sonuc, anahtar) {
  const g = {};
  for (const r of sonuc) (g[r[anahtar]] ||= []).push(r.puan);
  return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, { kisi: v.length, ortalama: ort(v) }]));
}

export function evaluatePanel(personas, idea, date = new Date()) {
  const sonuc = personas.map((p) => evaluatePersona(p, idea, date));
  const dagilim = Array.from({ length: 10 }, (_, i) => sonuc.filter((r) => r.puan === i + 1).length);
  const niyet = { alır: 0, belki: 0, almaz: 0 };
  sonuc.forEach((r) => niyet[r.niyet]++);
  const itiraz = {};
  sonuc.filter((r) => r.puan <= 5).forEach((r) => r.olumsuzlar.filter((o) => o !== 'ton').forEach((o) => (itiraz[o] = (itiraz[o] || 0) + 1)));
  const kanalDisi = sonuc.filter((r) => !r.kanalda).length;
  const enCokItiraz = Object.entries(itiraz).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => ({ itiraz: ETIKET[k], kisi: v, anahtar: k }));
  const oneriler = enCokItiraz.map((x) => ONERI[x.anahtar]).filter(Boolean);
  if (kanalDisi > personas.length * 0.3) oneriler.push(ONERI.kanal);
  const segmentler = [];
  const SEG = { yas_grubu: 'Yaş grubu', gelir_bandi: 'Gelir bandı', cinsiyet: 'Cinsiyet', bolge: 'Bölge' };
  for (const a of Object.keys(SEG)) for (const [k, v] of Object.entries(grupla(sonuc, a))) if (v.kisi >= 5) segmentler.push({ segment: `${SEG[a]}: ${k}`, ...v });
  segmentler.sort((a, b) => b.ortalama - a.ortalama);
  return {
    fikir: idea.baslik, zaman: date.toISOString(), kisi: sonuc.length,
    ortalama: ort(sonuc.map((r) => r.puan)), dagilim, niyet,
    yas_grubuna_gore: grupla(sonuc, 'yas_grubu'), gelire_gore: grupla(sonuc, 'gelir_bandi'),
    en_cok_seven_segmentler: segmentler.slice(0, 3), en_az_seven_segmentler: segmentler.slice(-3).reverse(),
    en_sik_itirazlar: enCokItiraz, kanalda_olmayan: kanalDisi,
    oneriler: [...new Set(oneriler)].slice(0, 5), sonuclar: sonuc,
    not: 'Kurgusal panelle hızlı bir ön sınamadır; gerçek müşteri araştırmasının yerini tutmaz.'
  };
}
