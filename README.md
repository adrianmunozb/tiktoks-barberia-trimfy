# TikToks cartoon 3D para barberos (Trimfy)

Kit para que un agente de IA (Claude Code, Codex u otro que lea `AGENTS.md`) produzca TikToks verticales de ~60 s para **peluqueros y barberos que atienden a clientes hombres**: personajes 2D originales en un mundo 3D colorido, locución en español peninsular, subtítulos incrustados, miniatura inicial y un CTA final a Trimfy.

Basta con abrir el repositorio con tu agente y pedirle: **«Haz un TikTok»**. Las reglas de `AGENTS.md` le indican el resto.

## Qué hace el agente cuando le pides un TikTok

1. **Tema.** Consulta [`REGISTRO-TIKTOKS.md`](REGISTRO-TIKTOKS.md) para no repetir y elige un guion de [`90-GUIONES-TIKTOK-CONSEJOS-NEGOCIO-BARBERIA.md`](90-GUIONES-TIKTOK-CONSEJOS-NEGOCIO-BARBERIA.md) (consejos para ganar más, reservas, cancelaciones, fidelización y marketing), el único banco que se usa salvo que pidas otro. Nada de barbas.
2. **Guion.** Lo adapta con la skill [`cartoon-3d-short`](.agents/skills/cartoon-3d-short/SKILL.md) siguiendo [`NORMAS-GUIONES.md`](NORMAS-GUIONES.md).
3. **Hook.** Optimiza solo el gancho con `hooks-video-corto` (`.agents/skills/hooks-video-corto`).
4. **Título y descripción.** Los prepara con `yt-seo` y los guarda en `<slug>.txt`.
5. **Voz.** ElevenLabs, voz «Javier Rojas - Cultural» (`RxPoOxDaJiOdJGnMMaql`), y alineación por palabra con Scribe (skills `text-to-speech` y `speech-to-text`).
6. **Escena.** Escribe `outputs/<slug>/stage.js` (Three.js + Canvas 2D) con personajes, decorados y subtítulos nuevos, y `timeline.json` con planos y subtítulos.
7. **Sonido.** Sintetiza música y efectos en local (`mix.py` → `mix.wav`).
8. **Render.** `node tools/render.mjs outputs/<slug> preview|stills|final` genera el MP4 a 1440 × 2560 y 30 fps, con la miniatura en los 3 primeros fotogramas.
9. **QA y entrega.** Revisa sincronía, subtítulos, nitidez y miniatura; sube MP4 + TXT a la carpeta de `ENTREGA.local.md` y actualiza el registro.

En [`docs/ejemplo-pieza/`](docs/ejemplo-pieza/) tienes el código y los textos de una pieza real como referencia del formato de archivos.

## Requisitos

- Un agente de código que lea `AGENTS.md` (Claude Code lo carga a través de `CLAUDE.md`).
- [Node.js](https://nodejs.org/) 20 o superior y Google Chrome o Chromium (el render usa WebGL y `VideoEncoder`).
- [FFmpeg](https://ffmpeg.org/) en el `PATH` (o en `VOICESTUDIO_FFMPEG`).
- Python 3.11 o superior.
- Una cuenta de [ElevenLabs](https://elevenlabs.io/) con clave de API.
- Opcional: acceso a Google Drive (conector del agente) para la entrega.

## Instalación

```bash
git clone --recurse-submodules https://github.com/adrianmunozb/tiktoks-barberia-trimfy.git
cd tiktoks-barberia-trimfy
npm install
python -m pip install -r requirements.txt
cp .env.example .env              # pon tu ELEVENLABS_API_KEY
cp ENTREGA.example.md ENTREGA.local.md   # pon el enlace de tu carpeta de entrega
```

Si ya lo clonaste sin submódulos: `git submodule update --init`.

Variables opcionales: `VOICESTUDIO_CHROME` (ruta de Chrome), `VOICESTUDIO_FFMPEG` (ruta de ffmpeg) y `VOICESTUDIO_RENDER_DEPS` (carpeta `node_modules` alternativa con `three` y `puppeteer-core`).

## Estructura

```
AGENTS.md                 Reglas permanentes para el agente (obligatorias)
CLAUDE.md                 Importa AGENTS.md en Claude Code
NORMAS-GUIONES.md         Voz, CTA, subtítulos, miniatura, nitidez y entrega
REGISTRO-TIKTOKS.md       Los tres últimos TikToks, para no repetir temas
20-GUIONES-…md            Guiones «error vs. acierto» de barbería
100-GUIONES-…md           100 guiones para barberos de clientes hombres
90-GUIONES-…md            90 guiones de consejos de negocio (banco en uso)
ENTREGA.example.md        Plantilla de la carpeta de entrega
tools/render.mjs          Render headless de una pieza a MP4
docs/ejemplo-pieza/       Pieza de referencia (solo código y texto)
outputs/                  Aquí se crea cada TikTok (no se versiona)
.agents/skills/
  cartoon-3d-short/       Skill de producción (submódulo)
  hooks-video-corto/      Skill de hooks (triple hook y biblioteca de 78 plantillas)
  text-to-speech/         ElevenLabs TTS
  speech-to-text/         ElevenLabs Scribe (tiempos por palabra)
  setup-api-key/          Configuración de la clave de ElevenLabs
.cache/youtube-agent-skill/  Skills yt-script y yt-seo (submódulo)
```

## Normas de contenido

- Historias, personajes y recursos siempre originales y nuevos en cada pieza.
- Narración en español peninsular, con rigor factual.
- Un único CTA oral muy corto: «Gestiona tus citas y tu peluquería con Trimfy» (se pronuncia «trimfai»).
- Subtítulos blancos con contorno negro, fuente sans serif muy gruesa, centrados al 64 % de la altura.

## Créditos y licencias de terceros

- `cartoon-3d-short`: [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts), MIT. Su carpeta `references/` contiene material de estudio de estilo; la propia skill indica que no se publica ni se copia en los vídeos.
- `yt-script` y `yt-seo`: [Jakeschincariol/youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill), MIT.
- `text-to-speech`, `speech-to-text` y `setup-api-key`: [elevenlabs/skills](https://github.com/elevenlabs/skills), MIT.

Trimfy es la marca de la herramienta de gestión de citas que cierra cada vídeo.
