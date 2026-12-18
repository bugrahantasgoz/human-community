// Tohumlu (deterministik) rastgele sayı üreteci. Aynı tohum her zaman aynı sonucu verir.
export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rngFor = (...parts) => mulberry32(hashStr(parts.join('|')));
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export const clamp = (x, lo = 1, hi = 5) => Math.max(lo, Math.min(hi, x));
