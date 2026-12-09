// Renderiza sheet.html a PNG: node assets/personajes/render-sheet.mjs
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const require = createRequire(path.join(root, 'node_modules', 'entry.cjs'));
const puppeteer = require('puppeteer-core');
const chrome = process.env.VOICESTUDIO_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const mime = { '.html': 'text/html', '.js': 'text/javascript' };

const server = http.createServer((req, res) => {
  const f = path.resolve(here, '.' + new URL(req.url, 'http://x').pathname);
  if (!f.startsWith(here) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': mime[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f));
});
server.listen(0); await once(server, 'listening');
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  page.on('console', (m) => m.type() === 'error' && console.error('console', m.text()));
  await page.goto(`http://localhost:${server.address().port}/sheet.html`);
  await page.waitForFunction('window.ready === true', { timeout: 20000 });
  const files = await page.evaluate(() => window.build());
  const outDir = path.join(here, 'png');
  for (const [name, url] of Object.entries(files)) {
    const f = path.join(outDir, name); fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(`${Object.keys(files).length} PNG en ${outDir}`);
} finally { await browser.close(); server.close(); }
