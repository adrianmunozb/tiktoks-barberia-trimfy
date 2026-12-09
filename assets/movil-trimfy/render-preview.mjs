// Fotogramas de prueba del móvil Trimfy: node assets/movil-trimfy/render-preview.mjs
// Escribe png/t_<segundos>.png y, si hay ffmpeg, preview.mp4 (3,5 s a 30 fps).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..'), deps = path.join(root, 'node_modules');
const require = createRequire(path.join(deps, 'entry.cjs'));
const puppeteer = require('puppeteer-core');
const chrome = process.env.VOICESTUDIO_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ffmpeg = process.env.VOICESTUDIO_FFMPEG ?? [path.join(os.homedir(), '.cache', 'trimfy-video-tools', 'ffmpeg-9.0.2-essentials_build', 'bin', 'ffmpeg.exe')].find(fs.existsSync) ?? 'ffmpeg';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x').pathname, base = u.startsWith('/deps/') ? deps : here;
  const f = path.resolve(base, '.' + u.replace(/^\/deps(?=\/)/, ''));
  if (!f.startsWith(base) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': mime[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f));
});
server.listen(0); await once(server, 'listening');
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const out = path.join(here, 'png'), frames = path.join(out, 'frames');
fs.mkdirSync(frames, { recursive: true });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  await page.goto(`http://localhost:${server.address().port}/preview.html`);
  await page.waitForFunction('window.ready === true', { timeout: 20000 });
  const save = (f, url) => fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
  for (const t of [0.2, 0.6, 1.0, 1.5, 2.2, 3.2]) save(path.join(out, `t_${t.toFixed(1)}.png`), await page.evaluate((t) => window.frame(t), t));
  for (let i = 0; i < 105; i++) save(path.join(frames, `f_${String(i).padStart(3, '0')}.png`), await page.evaluate((t) => window.frame(t), i / 30));
} finally { await browser.close(); server.close(); }
const r = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(frames, 'f_%03d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(here, 'png', 'preview.mp4')]);
if (r.status === 0) { fs.rmSync(frames, { recursive: true }); console.log('preview.mp4 listo'); } else console.log('sin ffmpeg: fotogramas en', frames);
