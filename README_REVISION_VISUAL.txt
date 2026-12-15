CABROFAIGHT — REVISIÓN VISUAL V5 (ANIMACIÓN + MENÚ FUTURISTA)

BASE
- Se mantiene Historia V3 como base jugable.
- Los remasters PRINCIPALES reemplazan a los clásicos.
- Los archivos *.ALTERNATECOSTUME se respetan como trajes alternativos seleccionables.

CAMBIOS APLICADOS EN ESTA REVISIÓN
1) COMBATE MÁS FLUIDO
- Se desactiva el render estático de poses en combate para priorizar la animación corporal.
- En batalla, el juego intenta dibujar a cada luchador con animación articulada (caminar, golpear, patear, saltar, técnicas, especial y ulti).
- Si un personaje no tiene atlas completo, usa rig corporal derivado de su arte frontal remasterizado.
- Se añadieron alias de rig para los personajes nuevos: Alexis, Arce, Chamo, Diego, Jaque, Edgar y Profe Cofy.

2) DISEÑOS Y TRAJES
- El diseño principal remasterizado es el diseño base de cada luchador.
- El traje alternativo sigue disponible desde la selección.
- El traje escogido también se sincroniza con el arte usado en combate.

3) MENÚ PRINCIPAL NUEVO
- Menú con estética de ciudad futurista, colorida y gamer.
- Fondo neon/cyberpunk usando la referencia visual entregada.
- Paneles con look de hub futurista.

4) MÚSICA
- Se mantiene la música chiptune original.
- Se integran CABROFAIGHT M1 y CABROFAIGHT M2.
- Nuevo selector de soundtrack persistente en la cabecera.
- Por defecto queda seleccionada M1.

5) FICHAS DE PERSONAJES NUEVOS
- Se actualizaron nombre de especial y ulti para Alexis, Arce, Chamo, Diego, Jaque y Edgar.
- Se añadieron técnicas A/B jugables inspiradas en sus TXT.

LIMITACIONES ACTUALES
- No todas las habilidades nuevas tienen todavía cinemáticas únicas cuadro por cuadro; varias usan efectos y patrones del motor actual adaptados al concepto del TXT.
- Para una V6, se puede seguir con kits 100% bespoke por personaje y más cinemáticas de ulti.

EJECUCIÓN
1. Instala dependencias: python -m pip install -r requirements.txt
2. Ejecuta: python server.py
3. Abre: http://localhost:8000
