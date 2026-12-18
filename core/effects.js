// Anlık durumun karar verme üzerindeki etkileri. Etkiler eğilimdir ve bilerek küçük tutulur
// (1-5 ölçeğinde en fazla ±1). Kaynaklar ve kanıtın tartışmalı olduğu yerler PLAN.md'de.
import { clamp } from './rng.js';

export function decisionEffects(p, st) {
  const k = p.karar_profili;
  const e = { fiyat: 0, durtusellik: 0, sosyal_kanit: 0, aliskanlik: 0, risk_kacinma: 0, genel_ton: 0, notlar: [] };
  if (st.etkinlik.kategori === 'uyku') {
    e.notlar.push({ etki: 'Şu an uyuyor; reklamı ancak sonra görür.', kaynak: null });
  }
  if (st.likidite <= 2) {
    e.fiyat += 0.75;
    e.notlar.push({ etki: 'Para sıkışık: fiyata ve taksite daha çok bakar, gereksiz harcamayı erteler.', kaynak: 'kıtlık zihniyeti (Mullainathan ve Shafir 2013; kanıt karışık)' });
  } else if (st.likidite >= 4 && st.maastan_gun !== null && st.maastan_gun <= 4) {
    e.fiyat -= 0.5; e.durtusellik += 0.5;
    e.notlar.push({ etki: 'Para yeni yattı: harcamaya biraz daha açık.', kaynak: 'maaş günü harcama artışı (Stephens 2003; Gelman ve ark. 2014)' });
  }
  if (st.zaman_baskisi >= 4 || st.yorgunluk >= 4) {
    e.sosyal_kanit += 0.5; e.aliskanlik += 0.5;
    e.notlar.push({ etki: 'Yorgun ve aceleci: ayrıntı okumaz, tanıdık markaya, yıldız ve yorum sayısına güvenir.', kaynak: 'zaman baskısında basit kurallar (Payne, Bettman ve Johnson 1993); düşük ilgide çevresel ipuçları (Petty ve Cacioppo 1986)' });
  }
  if (st.yorgunluk >= 4.5) {
    e.durtusellik += 0.25;
    e.notlar.push({ etki: 'Çok yorgun: akşam dürtüsel alışverişe hafif yatkın.', kaynak: 'öz-denetim tükenmesi (Baumeister ve ark. 1998); büyük tekrar çalışmalarında etki çok küçük (Hagger ve ark. 2016; Vohs ve ark. 2021)' });
  }
  if (st.stres >= 4) {
    e.risk_kacinma += 0.5; e.aliskanlik += 0.25;
    e.notlar.push({ etki: 'Stresli: yeni ve denenmemiş şeye temkinli, bildiğini seçer.', kaynak: 'stres altında alışkanlığa yönelme (Schwabe ve Wolf 2009; Starcke ve Brand 2012)' });
  }
  if (st.duygu >= 1) {
    e.genel_ton += 0.3;
    e.notlar.push({ etki: 'Keyfi yerinde: mesajı biraz daha olumlu yorumlar.', kaynak: 'ruh haline uygun yargı (Schwarz ve Clore 1983; Forgas 1995; tekrarlarda etki zayıf)' });
  } else if (st.duygu <= -1) {
    e.genel_ton -= 0.3;
    e.notlar.push({ etki: 'Morali bozuk: vaatlere daha eleştirel bakar.', kaynak: 'ruh haline uygun yargı (Forgas 1995)' });
  }
  const etkin = {
    fiyat_hassasiyeti: clamp(k.fiyat_hassasiyeti + e.fiyat),
    durtusellik: clamp(k.durtusellik + e.durtusellik),
    sosyal_kanit_etkisi: clamp(k.sosyal_kanit_etkisi + e.sosyal_kanit),
    marka_sadakati: clamp(k.marka_sadakati + e.aliskanlik),
    kayiptan_kacinma: clamp(k.kayiptan_kacinma + e.risk_kacinma),
    bilgi_arama: clamp(k.bilgi_arama - (st.dikkat === 'hızlı tarar' ? 1 : st.dikkat === 'göz gezdirir' ? 0.5 : 0))
  };
  return { ...e, etkin, cumle: durumCumlesi(p, st, e) };
}

export function durumCumlesi(p, st, e) {
  const ad = p.ad;
  const ne = st.etkinlik.current.aktivite.replace(/\.$/, '');
  if (st.etkinlik.kategori === 'uyku') return `${ad} şu an uyuyor${/^uyuyor$/i.test(ne) ? '' : ` (${ne})`}. Reklamı ancak uyandığında görür.`;
  const parcalar = [];
  if (st.dikkat === 'hızlı tarar') parcalar.push('metni hızlı tarar');
  else if (st.dikkat === 'göz gezdirir') parcalar.push('metne göz gezdirir');
  else parcalar.push('vakti varsa dikkatle okur');
  if (e.fiyat > 0) parcalar.push('fiyata her zamankinden duyarlı');
  if (e.fiyat < 0) parcalar.push('harcamaya biraz daha açık');
  if (e.sosyal_kanit > 0) parcalar.push('yorum ve tanıdık markaya daha çok güvenir');
  if (e.risk_kacinma > 0) parcalar.push('yeni bir şeyi denemeye isteksiz');
  if (e.genel_ton > 0) parcalar.push('keyfi yerinde olduğu için daha olumlu bakar');
  if (e.genel_ton < 0) parcalar.push('morali bozuk, vaatlere eleştirel');
  return `${ad} şu an: ${ne}. Ruh hali ${st.ruh_hali}; bu yüzden ${parcalar.join(', ')}.`;
}
