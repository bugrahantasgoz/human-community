// Bağımlılıksız küçük statik sunucu: node scripts/serve.js [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const kok = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2]) || 8080;
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
http.createServer((req, res) => {
  const yol = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const dosya = path.join(kok, yol === '/' ? 'index.html' : yol);
  if (!dosya.startsWith(kok)) { res.writeHead(403).end(); return; }
  fs.readFile(dosya, (h, veri) => {
    if (h) { res.writeHead(404).end('Bulunamadı'); return; }
    res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' }).end(veri);
  });
}).listen(port, () => console.log(`Persona paneli: http://localhost:${port}`));
