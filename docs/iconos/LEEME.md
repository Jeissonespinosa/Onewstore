# Iconos del selector de vehículo

Extraídos como VECTOR de `referencias/iconos/*.pdf` (los originales que pasó
Wilbis), no rasterizados: a 24 px un PNG se ve sucio y estos se usan a ese
tamaño en el header.

## Los de círculo — SOLO CELULAR

| Archivo | Cuándo |
|---|---|
| `vehiculo-carro-sin.svg` | Carros, sin vehículo guardado |
| `vehiculo-carro-si.svg` | Carros, con vehículo guardado |
| `vehiculo-moto-sin.svg` | Motos, sin vehículo guardado |
| `vehiculo-moto-si.svg` | Motos, con vehículo guardado |

En celular el espacio no da para una píldora con texto, así que el estado
—hay vehículo o no— lo tiene que cargar el ícono solo: contorno con `+`
cuando no hay, círculo lleno cuando sí.

## Los de línea — COMPUTADOR

| Archivo | Dónde |
|---|---|
| `vehiculo-carro-linea.svg` | Píldora «Agrega tu carro» y pestaña Carros |
| `vehiculo-moto-linea.svg` | Píldora «Agrega tu moto» y pestaña Motos |

Es el mismo dibujo de adentro del círculo, extraído sin el círculo ni la
insignia `+`, y recortado al dibujo. En computador el estado lo dice el
TEXTO de la píldora («Agrega tu carro» / «Chevrolet Aveo»), así que el ícono
no tiene que cargarlo, y una línea suelta combina con el resto de íconos del
header (la llave de Herramientas, la lupa, el carrito).

Cómo se separó del círculo: el círculo grande es el único trazo de ~90×90 y
la insignia vive arriba a la derecha (`x0 > 94` y `y1 < 63`); el vehículo
nunca sube tan alto por ese lado. Lo demás se vuelve a dibujar en un lienzo
recortado a su caja.

**El blanco de estos dos es el INTERIOR del trazo, no un calado.** Quitarlo
deja el carro como una mancha maciza y rellena las llantas —comprobado—, así
que se conserva, pero como `var(--rx-ico-fondo, #fff)`: donde el fondo no
sea blanco (tema oscuro, píldora roja) se cambia esa variable.

**Qué se cambió respecto al PDF**

1. El contorno del estado "sin guardar" pasó de negro al rojo de marca
   `#FF371E`, que fue lo que pidió Wilbis. Ojo: en el PDF varias rutas no
   traían atributo `fill`, y en SVG eso es NEGRO por omisión — por eso al
   recolorear solo `#000000` la moto y los signos `+` se quedaban negros
   mientras el círculo ya era rojo. Hay que pintarlas explícitamente.
2. En `moto-si` había un gris suelto `#a0a0a2` (un brillo del dibujo) que a
   24 px se lee como suciedad: pasó a blanco.
3. El estado "guardado" ya venía en `#FF371E` en el PDF original, así que el
   rojo de marca está confirmado contra el archivo de diseño.

El `<clipPath>` que trae cada SVG es la caja completa (`M0 160H160V0H0Z`):
no recorta nada. Si se incrustan varios en la misma página hay que quitarlo
o renombrar el id, porque los cuatro lo llaman `clip_1` y chocan.
