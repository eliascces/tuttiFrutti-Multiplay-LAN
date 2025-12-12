# Tutifruti

La versión inicial permite practicar en el navegador. El modo LAN se construye en las siguientes etapas.
Todas las recomendaciones son muy bienvenidas, Trate de documentar y comentar cada linea para dar un mejor entendimiento.

Un juego de palabras multijugador estilo "Stop" o "Scattergories" que funciona en tu red local. Perfecto para fiestas, reuniones familiares o clases.


##  Características

###  Modos de Juego
- **Individual**: Practica contra el tiempo
- **Multijugador LAN**: Hasta 8 jugadores en la misma red
- **Sistema de salas**: Crea/únete con códigos de 6 letras

###  Sistema de Puntuación
-  **10 puntos** por respuesta única
-  **5 puntos** por respuesta duplicada
-  **0 puntos** por respuesta inválida
-  **Podio de ganadores** al finalizar

###  Interfaz
- Diseño responsive (funciona en móviles y desktop)
- Validación visual en tiempo real
- Temporizador con alertas
- Selección personalizable de categorías

##  Instalación Rápida

### Prerrequisitos
- Node.js 18 o superior
- Navegador moderno (Chrome, Firefox, Edge)
- Dispositivos en la misma red WiFi

## Pasos para su instalacion
- Instalar dependencias, usa: npm install
- Iniciar el servidor con: npm start o node server.js
- Abrir haciendo ctr + click a traves de la url que te da en el terminal

##  Jugar en Multijugador (LAN)
- Para el host (quien crea la sala):
- Ejecuta node server.js en tu computadora
- Anota la IP que aparece (ej: 192.168.1.20)
- Abre http://localhost:3000 en tu navegador
- Crea una sala y comparte el código

Para otros jugadores:
- Conéctate a la misma red WiFi
- Abre http://[IP-DEL-HOST]:3000 en tu navegador
- Ejemplo: http://192.168.1.20:3000
- Únete con el código de sala

##  Acceso desde Móviles
- Método 1: Usando la IP local (recomendado)
- Asegúrate que el móvil esté en la misma WiFi
- Abre el navegador en tu móvil
- Ingresa: http://[IP-DE-TU-COMPUTADORA]:3000
- Método 2: Usando ngrok (si hay problemas con firewall)
- Descarga ngrok desde https://ngrok.com
- Ejecuta: ngrok http 3000
- Comparte la URL que aparece (ej: https://abc123.ngrok.io)


##  Solución de Problemas
- "No puedo acceder desde otro dispositivo"
- Verifica la IP: Ejecuta ipconfig (Windows) o ifconfig (Mac/Linux)
- Firewall: Asegúrate que el puerto 3000 esté abierto
- Misma red: Ambos dispositivos deben estar en la misma WiFi
 "El servidor no inicia"
- bash

# Verifica que Node.js esté instalado
- node --version

# Verifica que no haya otro proceso usando el puerto 3000
- netstat -ano | findstr :3000
- "Error de módulos en el navegador"
- Usa el servidor incluido (node server.js) en lugar de abrir el HTML directamente.
- "WebSocket no se conecta"
- Asegúrate que el servidor esté corriendo
- Verifica la consola del navegador (F12 → Console)
- Recarga la página
