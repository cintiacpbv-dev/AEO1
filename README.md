# Albor: Clanes del Río

Juego de estrategia en tiempo real para Android, hecho por fans y para fans del género de estrategia histórica de los años 90. Se juega en vista isométrica 2.5D, con personas animadas por esqueleto (caminan, talan, pican, cosechan, construyen, luchan y caen) y terreno en alta resolución. Los edificios cambian de aspecto en cada era (paja y madera, adobe, piedra y teja). Es un juego **original**: el código, los nombres, el arte (dibujado por código) y los sonidos (sintetizados) son propios.

## Cómo jugar

- **Toca** una unidad o edificio tuyo para seleccionarlo. Con unidades seleccionadas, toca el suelo para moverlas, un árbol, arbusto, roca o granja para recolectar, una obra para construir o un enemigo para atacar.
- **Arrastra** con un dedo para mover la cámara y **pellizca** para el zoom. Toca dos veces una unidad para elegir todas las de su tipo. El botón ⬚ selecciona por área.
- Recursos: comida 🍎, madera 🪵 y piedra 🪨. Población máxima 50.
- Tres eras: **Aldeas → Clanes → Reinos**. Para avanzar necesitas comida (y piedra en la última) y edificios distintos de la era actual.

| Unidad | Coste | Notas |
|---|---|---|
| Recolector | 50 🍎 | Recolecta y construye |
| Lancero | 60 🍎 20 🪵 | Cuerpo a cuerpo |
| Hondero (Era II) | 30 🍎 35 🪵 | A distancia |
| Jinete (Era III) | 80 🍎 50 🪨 | Rápido y fuerte |

Edificios: Gran Hogar, Choza (+5 población), Granja, Almacén, Cuartel, Atalaya (Era II).
Mejoras: Herramientas, Arado, Puntas de bronce, Escudos reforzados.

La IA (Clan de la Ceniza) recolecta, construye, avanza de era, investiga mejoras y ataca en oleadas. Tiene tres dificultades.

## Instalar el APK

Cada cambio en `main` compila el APK con GitHub Actions y lo publica en **Releases**. Descarga el `.apk` en el teléfono y ábrelo (Android pedirá permitir apps de origen desconocido).

## Probar en el navegador

Abre `app/src/main/assets/www/index.html` en cualquier navegador. En computadora: clic izquierdo selecciona, clic derecho da órdenes, flechas/WASD mueven la cámara.

## Compilar localmente

Requiere Android SDK y JDK 17: `./gradlew assembleRelease`.

## Aviso legal

Ver [LEGAL.md](LEGAL.md).
