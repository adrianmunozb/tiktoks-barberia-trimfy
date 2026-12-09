# Pieza de ejemplo: «La llave del lunes»

Código y textos de un TikTok ya publicado, sin vídeo, audio ni imágenes. Sirve **solo como referencia del contrato técnico** entre una pieza y `tools/render.mjs`:

| Archivo | Función |
| --- | --- |
| `SCRIPT.md` | Guion adaptado, plan visual, notas de voz, hook y QA |
| `voice.txt` | Texto exacto que se envía a ElevenLabs |
| `hooks.txt` | Candidatos de hook puntuados con `yt-script` |
| `la-llave-del-lunes.txt` | Título y descripción de YouTube (`yt-seo`), mismo nombre base que el MP4 |
| `timeline.json` | Fotogramas totales, planos (`shots`) y subtítulos (`captions`) sincronizados con `words.json` |
| `stage.html` + `stage.js` | Escena Three.js + Canvas 2D que expone `window.timeline` y `window.renderFrame(frame)` |
| `mix.py` | Música y efectos sintetizados localmente, mezclados bajo la voz → `mix.wav` |
| `verify.py`, `frame_audit.py`, `contact.py` | QA del MP4 final y hojas de contactos |

Los personajes salen del reparto fijo de `assets/personajes/` (adaptables al guion). Las normas prohíben reutilizar decorados, escenas o sonidos de piezas anteriores. Cada TikTok nuevo se crea desde cero en `outputs/<slug>/` siguiendo la skill `cartoon-3d-short`.
