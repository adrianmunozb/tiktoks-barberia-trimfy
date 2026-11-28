# Instrucciones de agentes para VoiceStudio

## Skill obligatoria para vídeos

Todos los vídeos nuevos o revisados de este espacio de trabajo deben usar siempre la skill `cartoon-3d-short`, aunque el usuario no vuelva a nombrarla.

- Antes de planificar o editar cada vídeo, leer `.agents/skills/cartoon-3d-short/SKILL.md`.
- Seguir la skill paso a paso desde el guion hasta el render y el QA final, con sus personajes 2D originales dentro de un mundo 3D colorido y su flujo de escenas, cámara, sincronía, sonido y previsualización.
- No sustituir esta base por otro estilo o skill. Remotion y otras skills pueden complementar la implementación; `cartoon-3d-short` sigue siendo obligatoria.
- Mantener originales las historias, personajes y recursos. Seguir `NORMAS-GUIONES.md` y los requisitos actuales de VoiceStudio para narración en español, CTA de Trimfy, rigor factual, audio, subtítulos y entrega. Si un valor predeterminado de la skill contradice una instrucción explícita del usuario o del proyecto, obedecer esa instrucción y conservar la skill como base de producción.
- Crear recursos audiovisuales nuevos para cada TikTok. La carpeta `assets viejos/` es un archivo histórico y queda excluida de futuras producciones. Tampoco recuperar recursos de TikToks anteriores desde renders, cachés o código de escenas.
- Salvo indicación contraria del usuario, elegir el guion de cada TikTok nuevo de [20-GUIONES-TIKTOK-BARBERIA-ERRORES-VS-ACIERTOS.md](20-GUIONES-TIKTOK-BARBERIA-ERRORES-VS-ACIERTOS.md) o de [100-GUIONES-TIKTOK-BARBEROS-HOMBRES.md](100-GUIONES-TIKTOK-BARBEROS-HOMBRES.md), tras consultar `REGISTRO-TIKTOKS.md`. Adaptarlo con `cartoon-3d-short` según `NORMAS-GUIONES.md`.
- Una vez preparado el guion con `cartoon-3d-short`, leer `.cache/youtube-agent-skill/skills/yt-script/SKILL.md` y usarlo para optimizar solo el hook. Luego leer `.cache/youtube-agent-skill/skills/yt-seo/SKILL.md` y usarlo para preparar el título y la descripción de YouTube. Guardar ambos en un `.txt` con el formato de NORMAS-GUIONES.md y el mismo nombre base que el MP4 final; subir ambos archivos a la carpeta de entrega de `ENTREGA.local.md`, verificar la subida y entregar los dos enlaces. El flujo detallado está en `NORMAS-GUIONES.md`.
- Dirigir cada pieza a peluqueros y barberos hombres que atienden a clientes hombres. Excluir el contenido sobre barbas.
- Usar como voz predeterminada para todos los TikToks nuevos y revisados ElevenLabs «Javier Rojas - Cultural» (`RxPoOxDaJiOdJGnMMaql`), en español peninsular. Solo cambiarla si el usuario lo pide para una pieza concreta; los detalles y la regla de estimación de coste están en `NORMAS-GUIONES.md`.
- Antes de elegir el tema de un TikTok, consultar `REGISTRO-TIKTOKS.md` y descartar las ideas ya tratadas en sus tres entradas, aunque tengan otro título. Al terminar, anotar el título y una frase sobre el tema y conservar solo los tres TikToks más recientes.
- Cerrar con un único CTA oral muy corto para gestionar las citas y la peluquería con Trimfy. Pronunciar la marca «trimfai».
- Crear una miniatura para cada vídeo nuevo o revisado e insertarla en los primeros 0,1 segundos del MP4 final, justo antes del hook. Verificar su duración y posición durante el QA.
- Una vez terminada la edición, añadir al vídeo subtítulos superpuestos según el estilo de NORMAS-GUIONES.md. Incrustarlos en la imagen del MP4 final y revisarlos durante el QA.
- Tras el QA, subir el MP4 final con los subtítulos incrustados y su `.txt` con título y descripción a la carpeta de entrega definida en `ENTREGA.local.md` (si no existe, copiar `ENTREGA.example.md` a `ENTREGA.local.md` y pedir al usuario el enlace de su carpeta), verificar ambos archivos y entregar los dos enlaces.
- Solo una instrucción directa y específica del usuario para omitir o sustituir la skill en una tarea puede anular esta norma permanente.
- Crear cada pieza en `outputs/<slug>/` (con `stage.html`, `stage.js`, `timeline.json` y `mix.wav`) y renderizarla con `node tools/render.mjs outputs/<slug> preview|stills|final`. `docs/ejemplo-pieza/` muestra el formato de archivos; no reutilizar su contenido.
