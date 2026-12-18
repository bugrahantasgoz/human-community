// İstanbul saatine göre "şu an" bilgisi (Europe/Istanbul).
// Yurt dışında yaşayanlar için kendi yerel saatleri kullanılır.
export const SAAT_DILIMI = {
  'Türkiye': 'Europe/Istanbul', 'Kuzey Kıbrıs': 'Europe/Istanbul', 'Almanya': 'Europe/Berlin', 'Hollanda': 'Europe/Amsterdam',
  'Birleşik Krallık': 'Europe/London', 'Portekiz': 'Europe/Lisbon', 'Endonezya': 'Asia/Makassar'
};
export const saatDilimi = (p) => SAAT_DILIMI[p?.ulke] || 'Europe/Istanbul';
const fmtler = {};
const fmtFor = (tz) => (fmtler[tz] ||= new Intl.DateTimeFormat('en-GB', {
  timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23'
}));
const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
export const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export function istanbulParts(date = new Date(), tz = 'Europe/Istanbul') {
  const o = {};
  for (const { type, value } of fmtFor(tz).formatToParts(date)) o[type] = value;
  const hh = o.hour === '24' ? '00' : o.hour;
  return {
    y: +o.year, m: +o.month, d: +o.day, hh: +hh, mm: +o.minute,
    wd: WD[o.weekday], hm: `${hh}:${o.minute}`,
    dateKey: `${o.year}-${o.month}-${o.day}`, tz, an: date
  };
}
export const isWeekend = (parts) => parts.wd === 0 || parts.wd === 6;

// Kişinin kendi yerel saatine göre zaman parçaları. Panel İstanbul saatiyle gösterilir;
// yurt dışındaki kişi o an kendi saatinde ne yapıyorsa o görünür.
export const localParts = (p, date = new Date()) => istanbulParts(date, saatDilimi(p));
