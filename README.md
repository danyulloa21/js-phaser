# Cazador de Estrellas

Juego básico desarrollado con **JavaScript y Phaser 3**.

## Ejecutarlo

Abre `index.html` en un navegador. Para evitar restricciones del navegador al cargar recursos, también puedes iniciarlo desde un servidor local:

```bash
npx serve .
```

Después abre la dirección que indique el comando.

## Controles

- Flechas izquierda/derecha o `A`/`D`: mover al jugador.
- `ESPACIO`: pausar y continuar.
- `R`: reiniciar al terminar la partida.
- Móvil: mantén pulsada la mitad izquierda o derecha de la pantalla para mover al jugador.

Cada estrella suma 10 puntos; cada 50 puntos subes de nivel y los objetos caen más rápido. Una bomba quita una vida; la cruz verde concede una vida extra. El mejor puntaje se conserva en el navegador.

## Modo Cometa

Encadena 5 estrellas antes de que se agote la barra de racha: durante 7 segundos recibirás el doble de puntos, las bombas se ralentizarán y el jugador dejará una estela luminosa.
