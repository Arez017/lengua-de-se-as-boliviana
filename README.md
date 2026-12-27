# Aprendiendo con las Manos

Página para aprender **Lengua de Señas Boliviana (LSB)** y **braille**. Gratis y de uso libre.

**Ver:** https://arez017.github.io/lengua-de-se-as-boliviana/

- 110 señas animadas en 3D: se giran, se pausan y se ven en cámara lenta.
- Deletreador: escribe tu nombre y la mano lo hace, con el braille debajo.
- Braille: celda interactiva, alfabeto, traductor y teclado tipo Perkins.
- 7 juegos, evaluación y una lámina para imprimir.
- HTML, CSS y JavaScript puros. Sin librerías que instalar ni servidor.

## Probar en tu compu

Doble clic en `index.html` y listo. Para el juego con cámara hace falta un servidor local:

```powershell
php -S localhost:8000
```

## Pruebas

```powershell
node pruebas/pruebas.js
```

## Qué hay en cada archivo

| Archivo | Para qué sirve |
|---|---|
| `js/senas-data.js` | **Las señas.** Aquí se corrigen o se agregan |
| `js/poses.js` | Las formas de la mano (A, B, V, garra…) |
| `js/motor.js` | Dibuja el personaje en 3D (WebGL) |
| `js/reproductor.js` | Convierte los pasos en movimiento |
| `js/braille.js` | Tabla de braille español y traductor |
| `js/braille-pagina.js` | Lo interactivo de `braille.html` |
| `js/main.js` | Menú, portada, catálogo y ventana de cada seña |
| `js/juegos.js`, `js/evaluacion.js` | Juegos y evaluación |
| `css/styles.css` | Estilos |

## Corregir o agregar una seña

Es como dar indicaciones a un muñeco: qué forma tiene la mano, dónde toca y hacia dónde mira. Ejemplo, en `js/senas-data.js`:

```js
s('Rojo', 'El índice toca los labios y baja doblándose.', [
  //  ms    FORMA LUGAR  CONTACTO DEDOS        PALMA  ajuste
  [420, '1 boca   indice arr+.15cen atr 0,0,.06',   '-', {}],
  [280, 'X menton indice arr+.15cen atr 0,-.1,.18', '',  { pausa: 80 }]
])
```

- Direcciones: `arr` arriba, `aba` abajo, `ade` adelante, `atr` atrás, `cen` al centro, `fue` afuera.
- Mano izquierda: `'='` copia en espejo, `'-'` en reposo, `''` se queda igual.
- Lugares (`boca`, `sien`, `pecho`…): están en `LUGARES`, en `js/reproductor.js`.

La explicación completa está al inicio de `js/senas-data.js`.

## Importante

Las animaciones son una guía y **todavía no las validó una persona sorda**. Las que llevan `rev: true` son las más dudosas. Las correcciones son bienvenidas en *Issues*.

## Licencias

Código: [MIT](LICENSE). Textos, personaje y animaciones: [CC BY 4.0](LICENSE-CONTENIDO.md). Las lecciones en video son de la Universidad Católica Boliviana y solo se enlazan o incrustan.
