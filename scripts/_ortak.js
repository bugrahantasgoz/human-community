import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const personalar = () => JSON.parse(fs.readFileSync(path.join(KOK, 'data/personas.json'), 'utf8'));
export function argumanlar(argv = process.argv.slice(2)) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { const k = argv[i].slice(2); const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; o[k] = v; }
    else o._.push(argv[i]);
  }
  return o;
}
export function yaz(ad, veri) {
  const dosya = path.join(KOK, 'cikti', ad);
  fs.mkdirSync(path.dirname(dosya), { recursive: true });
  fs.writeFileSync(dosya, typeof veri === 'string' ? veri : JSON.stringify(veri, null, 2));
  return dosya;
}
