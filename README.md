# Albor: Clanes del Río

Juego de estrategia en tiempo real para Android, hecho por fans y para fans del género de estrategia histórica de los años 90. Se juega en vista isométrica 2.5D, con personas animadas por esqueleto (caminan, talan, pican, cosechan, construyen, luchan y caen) y terreno en alta resolución. Los edificios cambian de aspecto en cada era (paja y madera, adobe, piedra y teja). Las personas, animales y la vegetación son modelos 3D de dominio público (CC0, de Quaternius) renderizados como sprites isométricos de 8 direcciones con Blender. Es un juego **original**: el código, los nombres, los edificios (dibujados por código) y los sonidos (sintetizados) son propios.

## Cómo jugar

- **Toca** una unidad o edificio tuyo para seleccionarlo. Con unidades seleccionadas, toca el suelo para moverlas, un árbol, arbusto, roca o granja para recolectar, una obra para construir o un enemigo para atacar.
- **Arrastra** con un dedo para mover la cámara y **pellizca** para el zoom. Toca dos veces una unidad para elegir todas las de su tipo. El botón ⬚ selecciona por área.
- Recursos: comida 🍎, madera 🪵 y piedra 🪨. Población máxima 50.
- Cuatro eras: **Aldeas → Clanes → Reinos → Imperio**. Para avanzar necesitas recursos y edificios distintos de la era actual.
- Victoria: destruye todos los edificios enemigos o construye la **Maravilla** (1000 🍎 1000 🪵 1000 🪨) y defiéndela 3 minutos. También puedes rendirte desde la pausa.

| Unidad | Coste | Notas |
|---|---|---|
| Recolector | 50 🍎 | Recolecta y construye |
| Lancero | 60 🍎 20 🪵 | Cuerpo a cuerpo |
| Hondero (Era II) | 30 🍎 35 🪵 | A distancia |
| Jinete (Era III) | 80 🍎 50 🪨 | Rápido y fuerte |
| Catapulta (Era IV) | 180 🪵 90 🪨 | Asedio: gran daño a edificios |

Edificios: Gran Hogar, Choza (+5 población), Granja, Almacén, Cuartel, Mercado (Era II, cambia recursos), Atalaya (Era II), Templo (Era III, cura), Maravilla (Era IV).
Fauna: ovejas salvajes y jabalíes se cazan para obtener comida (el jabalí se defiende); los lobos atacan a quien entra en su territorio.
Mejoras: Herramientas, Arado, Puntas de bronce, Rueda, Escudos reforzados, Albañilería, Medicina, Armas de hierro y Corazas.

La IA (Clan de la Ceniza) recolecta, construye, comercia, avanza de era, investiga mejoras, construye su propia Maravilla y ataca en oleadas. Tiene tres dificultades.

Los íconos de la interfaz son renders 3D propios (retratos de las unidades, recursos y mejoras) y miniaturas de los edificios dibujadas por el propio juego.

## Instalar el APK

Cada cambio en `main` compila el APK con GitHub Actions y lo publica en **Releases**. Descarga el `.apk` en el teléfono y ábrelo (Android pedirá permitir apps de origen desconocido).

## Probar en el navegador

Abre `app/src/main/assets/www/index.html` en cualquier navegador. En computadora: clic izquierdo selecciona, clic derecho da órdenes, flechas/WASD mueven la cámara.

## Sprites 3D

Los scripts de `tools/sprites/` generan los sprites con Blender (`bpy`) a partir de los packs CC0 de Quaternius: `render_human.py` (aldeanos y soldados), `render_animal.py` (animales y jinete), `render_flora.py` (vegetación y rocas), `render_menu.py` (ilustración del menú), `render_siege.py` (catapulta), `render_icons.py` y `mkicons.py` (atlas de íconos); `pack.py`, `pack_static.py` y `mkdata.py` empaquetan los cuadros en atlas (`www/spr/`).

## Compilar localmente

Requiere Android SDK y JDK 17: `./gradlew assembleRelease`.

## Aviso legal

Ver [LEGAL.md](LEGAL.md).
