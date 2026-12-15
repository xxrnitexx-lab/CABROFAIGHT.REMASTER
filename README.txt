CABROFAIGHT — MULTIJUGADOR ONLINE

Este proyecto contiene el juego (9 luchadores), los recursos originales,
los modos anteriores, el progreso local y el nuevo modo de salas privadas.

1. EJECUTAR EN TU COMPUTADOR
   Instala Python 3.10 o superior si no lo tienes. Descomprime el ZIP.
   Abre una terminal dentro de la carpeta que contiene server.py y ejecuta:

     python -m pip install -r requirements.txt
     python server.py

   Abre http://localhost:8000 en Chrome o Edge. Mantén abierta la terminal.
   En algunos equipos el comando es python3 o py en lugar de python.

2. JUGAR EN UNA SALA
   Ambos jugadores deben abrir la misma dirección del servidor.
   Selecciona 2P ONLINE. Crea una sala y comparte sus 6 caracteres.
   El segundo jugador elige Unirse, escribe el código y ambos seleccionan
   luchador y pulsan Estoy listo. Una sala admite dos personas.
   Ambos utilizan WASD, F/V/B/G/H/J y Q+E/R+T en sus propios teclados.
   La partida termina al ganar dos rondas. Para una revancha, crea otra sala.

3. CONECTARSE DESDE OTRO EQUIPO
   En la misma red privada autorizada, el segundo equipo puede abrir
   http://IP-DEL-SERVIDOR:8000 si la red y el firewall lo permiten.
   Para jugar por Internet, publica el proyecto en un alojamiento que
   ejecute Python/aiohttp y admita conexiones WebSocket persistentes.
   Comando de instalación: pip install -r requirements.txt
   Comando de inicio: python server.py
   El servidor lee PORT y HOST del entorno. Usa HTTPS/WSS en producción.
   Se incluye un Dockerfile opcional. Un alojamiento estático por sí solo
   (por ejemplo GitHub Pages) no puede ejecutar el servidor de salas.
   No se incluye una dirección pública ya desplegada.
   Las normas de cada institución y red siguen siendo aplicables.

4. FUNCIONAMIENTO Y LÍMITES
   El anfitrión ejecuta la simulación; el invitado recibe estados unas 30
   veces por segundo y muestra posiciones interpoladas. No hay cuentas,
   chat ni clasificación remota. Es un prototipo para partidas amistosas,
   no un servidor autoritativo competitivo ni un sistema antitrampas.
   Las salas viven en memoria: se cierran al desconectarse un jugador o
   reiniciarse el servidor. No hay reconexión a la partida anterior.
   Las estadísticas y los ajustes continúan guardándose en el navegador.
   El rendimiento depende de los equipos, la red y el alojamiento.

5. PRUEBAS
   Sintaxis JS: verificada con Node. Servidor: probado mediante dos clientes
   WebSocket reales (crear, unirse, selección, controles, estados y salida).
   No se pudo ejecutar la prueba visual completa entre navegadores: Chromium
   del entorno bloqueó la navegación al servidor local.

6. NUEVA EDICIÓN: CAMPAÑA DE 12 CAPÍTULOS
   Selecciona «Modo historia» y elige uno de los nueve luchadores. Las
   cinemáticas avanzan automáticamente o con Espacio/Enter. Se guarda un
   punto de control al entrar a cada escena, combate u objetivo jugable.
   Puedes regresar con «Continuar historia» en el menú.

   COMBATE: controles idénticos a los otros modos (WASD, F/V/B/G/H/J,
   Q+E y R+T). La E sola no activa ninguna técnica de combate.
   EXPLORACIÓN: A/D, W para saltar, Shift para correr y E para interactuar
   cuando estés cerca del objetivo. En móvil hay botones de movimiento,
   ataque e interacción; también hay un botón CORRER.
   ESC: pausa, reinicia el punto de control o regresa al menú.

   Se incluyen escenarios, actores y efectos 2D programados basados en
   los retratos adjuntos; no se incluyen sprites ni animaciones de Mortal
   Kombat. Los ocho luchadores originales conservan su atlas de sprites;
   Cofy y los antagonistas tienen cuerpos articulados nuevos. El combate
   conserva sus reglas de daño y recuperación, con mayor énfasis visual
   en los impactos, cámara y habilidades definitivas.

   Alcance: campaña individual; el online original continúa siendo 2P
   versus (no campaña cooperativa para 2–8). Los aliados aparecen en las
   cinemáticas y prestan apoyo periódico de energía; no están implementados
   como siete luchadores CPU autónomos simultáneos. Algunas acciones del
   guion se representan mediante animación procedural y efectos, no con
   cinemáticas pre-renderizadas ni doblaje completo. Se comprobó sintaxis
   JavaScript/Python y flujo de inicio, combate, E, avance y selección de
   Cofy en Chromium mediante carga local en memoria. La navegación real
   al servidor local fue bloqueada por la política del navegador de prueba;
   no se verificó la campaña completa a mano ni el online visual completo.

   Comprobación automatizada adicional: se recorrieron los 12 capítulos,
   287 líneas de escena y 31 tramos jugables sin excepciones en la prueba
   de lógica y renderizado con recursos de prueba en memoria. No equivale
   a completar todos los combates manualmente ni a una prueba visual final.

=== ACTUALIZACIÓN CINEMÁTICA 2 ===
- Capítulo 1: actividad privada del luchador elegido; noticias en su pantalla, llamada de Robles desde su ubicación y reunión después de llegar al punto de encuentro. Oya lleva su mini Oya en la cabeza.
- Puesta en escena con dos niveles de profundidad y suelo común, sin amontonar los personajes. Sprites completos, nuevas transiciones de desplazamiento.
- Cofy y Edgar: texturas de cuerpo completo recortadas de las referencias y movimiento articulado 2D de piernas/torso. Cofy: H ráfaga de ecuaciones, J teorema definitivo, Q+E integral de impacto, R+T límite infinito.
- Edgar (jefe, controlado por CPU): especial H del motor = perro robótico que persigue y golpea; técnica A = letras de poder, definitivo = lluvia de letras. El jefe conserva su rol no seleccionable en esta versión.
- Voz sintética española de estilo robótico (eSpeak, no Loquendo propietario): 309 clips MP3 locales, sin internet. Las escenas esperan a la locución; Espacio permite saltar una frase; Esc pausa también la voz.
- La opción HD aumenta la resolución del lienzo a 1440 x 810. AUTO y LIGERO conservan sus modos de rendimiento.
- La campaña sigue siendo individual. Para ver la introducción corregida, inicia una nueva partida en modo historia; el guardado anterior puede continuar después de la introducción.

V3 — AJUSTES FINALES
Profe Cofy: recto (F), jump-recto (W y F durante el salto), patada (V), patada aérea (W y V) y combo (G) con extremidades articuladas y detección de contacto en brazos y piernas. Los golpes normales no generan proyectiles. H, J, Q+E y R+T mantienen las habilidades matemáticas.
Dificultad Fácil: daño de la CPU multiplicado por 0,60, ritmo de decisiones de la CPU reducido al 60% (intervalos 1/0,60), reacción defensiva más lenta y persecución de historia al 60%. Normal, Difícil y enfrentamientos entre jugadores conservan sus valores.
