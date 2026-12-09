# Subir el MP4 final a Drive

El conector de Google Drive solo acepta el contenido dentro de la llamada (sirve para el `.txt`, no para un MP4 de 70–90 MB). El MP4 se sube con la web de Drive en el Chrome del usuario (Claude in Chrome), donde hay sesión iniciada con la cuenta de la carpeta de entrega.

1. `node tools/drive-puente.mjs outputs/<slug>/<slug>.mp4 "https://drive.google.com/drive/u/<n>/folders/<id>"` en segundo plano (puerto 47811). `<n>` es el índice de la cuenta de la carpeta en Chrome.
2. En Chrome, abrir la carpeta de Drive. Con `javascript_tool`, añadir un listener `message` que guarde `e.data.file` cuando `e.data.kind === 'upload-file'` y responda `'got-file'` a `e.source`, y un botón fijo cuyo `onclick` haga `window.open('http://127.0.0.1:47811/', 'bridge')`. Pulsar el botón con un clic real (Drive impone COOP: la ventana debe abrirla Drive, no al revés).
3. La página del puente carga el archivo y lo envía a `window.opener` con `postMessage`. Comprobar que la pestaña de Drive tiene el `File` con el tamaño correcto.
4. Sustituir temporalmente `HTMLInputElement.prototype.click` para que, en el primer `input[type=file]`, asigne el archivo con `DataTransfer` y lance `change` en lugar de abrir el selector. Pulsar Nuevo → Subir archivo.
5. Esperar «subida completada», comprobar con el conector de Drive el nombre y el tamaño en bytes, cerrar el servidor y las pestañas.
