# Normas para guiones de TikTok y vídeo

Estas normas se aplican a los guiones y vídeos nuevos o revisados de VoiceStudio. La estructura y el proceso se rigen por la skill del propio repositorio.

## Skill rectora

- Usar `.agents/skills/cartoon-3d-short/SKILL.md` para preparar el guion y como marco para la producción del vídeo.
- Seguir la skill paso a paso, desde la investigación y el guion hasta el render y el QA final. Aplicar su estructura narrativa, ritmo, enfoque visual y criterios de originalidad y verificación factual.
- Una vez preparado el guion con `cartoon-3d-short`, usar la skill `.agents/skills/hooks-video-corto/SKILL.md` para optimizar el hook: comparar cinco ángulos de su biblioteca, montar el ganador como triple hook (imagen, texto en pantalla y voz) y escribir su zona de bloqueo. Limitar esa revisión al hook y a la zona de bloqueo; conservar el resto del guion y respetar su rigor factual, público, CTA y estructura.
- Después, usar `.cache/youtube-agent-skill/skills/yt-seo/SKILL.md` para preparar el título y la descripción de YouTube de esa pieza.
- No usar otras skills para crear o reescribir el guion completo, ni recuperar por defecto reglas o plantillas editoriales locales anteriores. Las instrucciones explícitas del usuario para una pieza concreta prevalecen sobre los valores por defecto de las skills.

## Recursos audiovisuales

Crear los personajes, decorados, imágenes, animaciones, locuciones, música y efectos para cada TikTok nuevo. Los recursos de TikToks anteriores se conservan en `assets viejos/` para archivo. No incorporarlos a futuras producciones desde esa carpeta, otros renders, cachés ni código de escenas de producciones anteriores.

## Público y temas

- Salvo indicación contraria del usuario, elegir el guion de cada TikTok nuevo únicamente de [90-GUIONES-TIKTOK-CONSEJOS-NEGOCIO-BARBERIA.md](90-GUIONES-TIKTOK-CONSEJOS-NEGOCIO-BARBERIA.md). Los bancos de 20 y de 100 guiones solo se usan si el usuario lo pide. Consultar antes el registro de TikToks para evitar temas repetidos y adaptar el guion elegido con `cartoon-3d-short`.
- Dirigir cada vídeo a peluqueros y barberos hombres que atienden a clientes hombres.
- Excluir contenido sobre barbas en el guion y en las escenas, incluidos los servicios, ejemplos y chistes sobre ellas.

## Voz predeterminada para TikToks

- Generar por defecto la locución de todos los TikToks nuevos y revisados con ElevenLabs, voz «Javier Rojas - Cultural» (`voice_id`: `RxPoOxDaJiOdJGnMMaql`), en español peninsular.
- Mantener la voz masculina, clara y calmada, con un ritmo natural para la pieza.
- Usar otra voz únicamente si el usuario lo pide expresamente para un TikTok concreto.
- Antes de generar, estimar el coste y evitar variaciones o reintentos que no hagan falta.

## Registro de TikToks

- Antes de elegir el tema o escribir el guion, consultar los tres TikToks más recientes en [REGISTRO-TIKTOKS.md](REGISTRO-TIKTOKS.md). Comparar la idea central y el enfoque, porque un tema ya tratado puede tener otro título. Si coincide, elegir otro tema.
- Al terminar un TikTok nuevo, añadir arriba una línea con el título y una frase sobre la idea central. Retirar la entrada más antigua para conservar solo los tres más recientes. Si es una revisión de un TikTok ya registrado, actualizar su entrada.

## CTA a Trimfy

- Cerrar cada vídeo con un único CTA oral muy corto que invite a gestionar las citas y la peluquería con Trimfy. Puedes usar «Gestiona tus citas y tu peluquería con Trimfy».
- Pronunciar «trimfai» en la locución. Escribir «Trimfy» en el guion y los subtítulos.
- No añadir otros CTA para seguir, comentar, compartir, comprar o ver otra pieza. No usar como bloque fijo el CTA largo anterior ni su cifra del 80%.

## Miniatura inicial

- Crear una miniatura para cada vídeo nuevo o revisado e insertarla como imagen fija en los primeros 0,1 segundos del MP4 final. Iniciar el hook inmediatamente después.
- Comprobar durante el QA que la miniatura aparece desde el primer fotograma y dura 0,1 segundos (3 fotogramas a 30 fps).

## Subtítulos superpuestos

- Una vez terminada la edición del vídeo, añadir subtítulos en español sincronizados con la locución. Incrustarlos en la imagen del MP4 final para que estén siempre visibles.
- Usar una fuente sans serif muy gruesa, similar a Arial Black o Montserrat ExtraBold, con peso ExtraBold o Black (800–900).
- Usar texto blanco puro (#FFFFFF), contorno negro (#000000) grueso de unos 5–6 px y una sombra negra ligera para reforzar el contraste.
- Tomar como referencia un fotograma vertical de 1080 × 1920 px, con un tamaño de letra de unos 58–62 px. Escalar el tamaño de letra y el grosor del contorno proporcionalmente si cambia la resolución.
- Centrar el bloque de subtítulos en X al 50 % del ancho y en Y aproximadamente al 64 % de la altura, medido desde el borde superior.

## Nitidez de imagen

- Renderizar los vídeos nuevos directamente a 1440 × 2560. Usar texturas de personajes y grafismos con resolución suficiente para los primeros planos y evitar intermediarios con compresión agresiva.
- Mantener nítidos los rostros, el texto y cualquier objeto necesario para seguir la escena. Aplicar la profundidad de campo solo al fondo cuando el plano incluya varios elementos importantes. En Three.js, comprobar que las tarjetas 2D transparentes escriben la profundidad de su silueta si se usa un desenfoque basado en profundidad.
- Revisar el MP4 final a tamaño real, especialmente los primeros planos, los insertos de móvil y el cierre. Comprobar que se leen los detalles de la escena junto con los subtítulos y corregir cualquier pérdida visible de nitidez antes de subirlo.


## Entrega

- Revisar en el MP4 final la sincronía, la legibilidad y la posición de los subtítulos.
- Guardar el título y la descripción de YouTube preparados con `yt-seo` en un archivo UTF-8 `.txt`. Escribir `Título: <título>` en la primera línea, dejar una línea en blanco y poner `Descripción:` en su propia línea antes del texto completo, incluidos párrafos y hashtags. El TXT debe tener un nombre base que coincida exactamente con el del MP4 final (por ejemplo, `titulo.mp4` y `titulo.txt`).
- Tras el QA, subir a la carpeta de entrega definida en `ENTREGA.local.md` (si no existe, copiar `ENTREGA.example.md` a `ENTREGA.local.md` y pedir al usuario el enlace de su carpeta) tanto el MP4 final con los subtítulos incrustados como su `.txt` con título y descripción.
- Verificar que ambos archivos están en esa carpeta y compartir sus enlaces en la entrega.

## Vigencia

Estas normas sustituyen las reglas locales anteriores sobre libros de negocio, cantidad de palabras, duración fija, incógnita visual, inserto de un segundo, estructura de aplicación a barberías y perfil de audio. Solo vuelven a aplicar si el usuario las pide expresamente.
