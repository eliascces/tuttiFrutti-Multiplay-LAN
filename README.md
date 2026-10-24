# Tutifruti LAN

Juego de palabras en español para practicar por tu cuenta o jugar entre dos y ocho personas en la misma red local.

## Prueba local

Instala Node.js 20 o posterior. En la carpeta del proyecto ejecuta:

    npm ci
    npm start

Abre http://127.0.0.1:3000 y elige **Practicar**. Abre una segunda ventana de navegador para probar una sala en el mismo equipo. Si el puerto está ocupado, inicia con la variable de entorno PORT ajustada a otro puerto.

## Jugar desde otros dispositivos

1. Conecta todos los equipos a la misma red doméstica o de aula.
2. El anfitrión inicia el servidor con **npm run lan**. La terminal imprime las direcciones de la red local.
3. Crea una sala, comparte el enlace o la dirección LAN con el código y deja abierto el servidor.
4. Los invitados abren esa dirección, escriben su nombre y se unen. El anfitrión inicia cuando todos están listos.

Si un dispositivo no puede entrar, verifica la dirección LAN indicada en la terminal y que ambos equipos estén en la misma red. Las redes de invitados pueden aislar dispositivos entre sí.

La conexión de sala usa WebSocket en la misma dirección que la página. La ilustración y las fuentes se cargan desde el propio servidor.


## Reglas

- La práctica dura dos minutos por letra y otorga 10 puntos por cada respuesta válida.
- En sala, una respuesta válida única vale 10. Si dos o más personas escriben la misma palabra en una categoría, cada una gana 5. Una respuesta vacía o inválida vale 0.
- La comprobación inicial compara letra y longitud. Ignora tildes al comparar y distingue la ñ de la n. Durante la revisión se puede impugnar una palabra y el anfitrión resuelve antes de avanzar.
- Stop cierra la ronda para todos cuando quien pulsa ha escrito al menos una respuesta que pasa la comprobación inicial. Las respuestas de los demás se abren después del cierre.
- El juego intenta recuperar la sesión tras un corte. El reloj sigue corriendo y se recuperan los cambios que el servidor confirmó. Si el anfitrión se desconecta, otro participante conectado toma su lugar.
- Las salas viven en la memoria del servidor. Una sesión desconectada se puede recuperar durante 90 segundos y una mesa vacía caduca tras diez minutos. Al detener el servidor termina la sesión.

## Verificación

- **npm test** comprueba reglas, tiempo, salas, puntuación y reconexión.
- **node scripts/check-start.mjs** comprueba el arranque y la entrega de recursos.
- **npx playwright install chromium** prepara el navegador para **npm run test:browser**. Si ya tienes Chromium, puedes pasar la ruta al ejecutable mediante TUTTI_CHROME.


Para cotejar el historial con el cronograma, ejecuta **node scripts/check-schedule.mjs ../cronograma-tutifruti-lan.json**.
