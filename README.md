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
