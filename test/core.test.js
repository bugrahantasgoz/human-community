import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { activityAt, istanbulParts, currentState, decisionEffects, evaluatePanel, simulate } from '../core/index.js';

const P = JSON.parse(fs.readFileSync(new URL('../data/personas.json', import.meta.url), 'utf8'));
const fikir = JSON.parse(fs.readFileSync(new URL('../data/ornek-fikir.json', import.meta.url), 'utf8'));

test('360 kişi, benzersiz kimlik ve meslek', () => {
  assert.equal(P.length, 360);
  assert.equal(new Set(P.map((p) => p.id)).size, 360);
  assert.equal(new Set(P.map((p) => p.meslek)).size, 360);
  assert.equal(new Set(P.map((p) => p.ad + ' ' + p.soyad)).size, 360);
});

test('18 yaş altı Meta ile hedeflenemez', () => {
  for (const p of P.filter((x) => x.yas < 18)) assert.equal(p.meta.hedeflenebilir, false);
});

test('her kişinin her saatte bir etkinliği var', () => {
  const t = istanbulParts(new Date('2026-12-19T00:30:00Z')); // Cumartesi 03:30 İstanbul
  assert.equal(t.wd, 6);
  for (const p of P) assert.ok(activityAt(p, t).current.aktivite);
});

test('anlık durum 1-5 aralığında ve etki cümlesi ad içeriyor', () => {
  const now = new Date('2026-12-17T17:00:00Z');
  for (const p of P.slice(0, 50)) {
    const st = currentState(p, now);
    for (const k of ['stres', 'yorgunluk', 'zaman_baskisi', 'likidite']) assert.ok(st[k] >= 1 && st[k] <= 5);
    assert.ok(decisionEffects(p, st).cumle.startsWith(p.ad));
  }
});

test('değerlendirme 1-10 puan ve niyet üretir', () => {
  const r = evaluatePanel(P, fikir, new Date('2026-12-17T07:30:00Z'));
  assert.equal(r.sonuclar.length, 360);
  for (const x of r.sonuclar) { assert.ok(x.puan >= 1 && x.puan <= 10); assert.ok(['alır', 'belki', 'almaz'].includes(x.niyet)); }
  assert.equal(r.dagilim.reduce((a, b) => a + b, 0), 360);
});

test('simülasyon aynı tohumla aynı sonucu verir, farklı tohumla değişir', () => {
  const a = simulate(P.slice(0, 30), { gunSayisi: 20, tohum: 1 });
  const b = simulate(P.slice(0, 30), { gunSayisi: 20, tohum: 1 });
  const c = simulate(P.slice(0, 30), { gunSayisi: 20, tohum: 2 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});
