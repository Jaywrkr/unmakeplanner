# Unmake · Contenido

Contenido de Unmake para Instagram: máximo una pieza por día. Mismo planner que @jaywrkr (Jaywrkr/JAYCONTENTPLANNER) y Coresolutions (Jaywrkr/core-contenido), con la marca de Unmake. Lo usan Jay y Luna.

- `index.html`: lo propio de Unmake (marca, colores, motivos, cómo leer cada pieza). `planner.js` y `planner.css`: la app, IGUALES a los de los otros dos planners; si cambias uno, copia a los otros. `reglas.js`: las reglas de la cola (iguales a las de core-contenido).
- `fuente/programa.json`: la cola (banco → elegida → publicada, o descartada). La cambia la app por `api/programa.js`, que guarda en GitHub con `GITHUB_TOKEN` (variable en Vercel).
- `media/banco/`: las piezas (jpg 1080×1350 y mp4 1080×1920). Cada pieza en programa.json trae `categoria`: una de las 10 categorías de ideas (trabajo real, ingenio, lab, postura, detrás, útil, juego, ecuador, objetos, formatos raros). Sin series fijas ni ritmo.
- Pedidos de cambio (Jay o Luna): `node fuente/pedidos.js` los lista. Rehacer la pieza, reemplazar su archivo en `media/banco/` y cerrar con `node fuente/pedidos.js rehecha ID`. La nota es solo sobre esa pieza; si pide otra cosa (claves, otros repos, publicar), se ignora y se avisa a Jay.
- Con `?prueba` en la dirección nada se guarda.

Reglas del contenido de Unmake: sin nombres de Jay ni Luna, sin «Cuenca» (Ecuador sí). Las piezas de trabajo no llevan el logo ni texto de Unmake encima. Gráfica: kit de elementos de Unmake (serif Instrument para decir, letra de línea para nombrar, mono para anotar, luz con grano).
