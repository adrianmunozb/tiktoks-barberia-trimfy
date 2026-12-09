// Puente para subir un MP4 grande a Drive desde Chrome (cuenta con sesión) sin pasar el archivo por el conector.
// Uso: node tools/drive-puente.mjs <archivo.mp4> <url-carpeta-drive> [puerto]. Pasos en docs/subir-a-drive.md.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [file, folderUrl, port = '47811'] = process.argv.slice(2);
const name = path.basename(file);
const page = `<!doctype html><meta charset="utf-8"><title>Puente de subida</title><body style="font:16px sans-serif">
<p id="s">Cargando archivo…</p><script>
(async () => {
  const b = await (await fetch('/file')).blob();
  window.__file = new File([b], ${JSON.stringify(name)}, {type: 'video/mp4'});
  document.getElementById('s').textContent = 'Archivo listo (' + b.size + ' bytes).';
  const btn = document.createElement('button'); btn.textContent = 'ABRIR DRIVE'; btn.style.cssText = 'font-size:40px;padding:30px';
  btn.onclick = () => { window.__drive = window.open(${JSON.stringify(folderUrl)}, 'drive'); }; document.body.prepend(btn);
  window.__acked = false;
  addEventListener('message', e => { if (e.data === 'got-file') { window.__acked = true; document.getElementById('s').textContent = 'Drive recibió el archivo.'; } });
  setInterval(() => { if (!window.__acked && window.opener) window.opener.postMessage({kind: 'upload-file', file: window.__file}, '*'); }, 1500);
  setInterval(() => { if (!window.__acked && window.__drive) window.__drive.postMessage({kind: 'upload-file', file: window.__file}, '*'); }, 1500);
})();
</script>`;
http.createServer((req, res) => {
  if (req.url === '/') { res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}).end(page); return; }
  if (req.url === '/file') { res.writeHead(200, {'Content-Type': 'video/mp4', 'Content-Length': fs.statSync(file).size}); fs.createReadStream(file).pipe(res); return; }
  res.writeHead(404).end();
}).listen(Number(port), '127.0.0.1', () => console.log('ready ' + port));
