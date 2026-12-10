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

---

# Iconos de categoría

Los de `docs/iconos/categorias/`, que son la imagen de cada tarjeta de macro
en las landings. Salen de `referencias/categoria carros/*.pdf` (esa carpeta
guarda también los de moto y los de herramienta; manda el nombre del
archivo).

No se tocan a mano. Dos guiones:

```
python3 scripts/gen-iconos-categoria.py --escribir   # PDF -> SVG
python3 scripts/gen-iconos-mapa.py --escribir        # reparte macro -> SVG
python3 scripts/gen-categorias.py                    # regenera los bloques
```

El primero recorta a la caja del dibujo (los PDF vienen en 160×160 con el
dibujo al 51-80%), pasa todo gris a blanco y le pone `fill` a las rutas que
no lo traen. El segundo escribe la rama `marca` de
`catalogo/iconos-categorias.json`, que es de donde `gen-categorias.py` saca
la imagen de cada tarjeta.

## Qué se reusa entre secciones

`icono_de()` lo avisa: los nombres de macro se repiten entre carros y motos
pero el dibujo no siempre sirve para las dos. El reparto es explícito en
`gen-iconos-mapa.py`:

- `accesorios` (guantes, mando, retrovisor) y `tecnologia-y-seguridad`
  (escudo, candado, chip) son genéricos: van en carros **y** motos.
- `suspension-y-direccion` lleva un **volante**: solo carros.
- `motor-y-transmision` es un bloque de motor de carro: solo carros.
- `llantas-y-rines` es un rin de automóvil; motos tiene el suyo de radios,
  `llantas-y-rines-moto`.

## Dibujos que traían dos cosas

`categorrias carroceria y climatizacion.pdf` era un coche **más** un copo de
nieve y dos rizos de aire encima del capó. Wilbis pidió dejar solo la
carrocería, así que los trazos 2, 3 y 4 se saltan (`SALTAR` en
`gen-iconos-categoria.py`). Se identificaron midiendo sus cajas, no a ojo:
el copo vive en `x 16.8-34.3, y 53.5-73.3` y el coche en `y 62.4-97.4`, en
el hueco que deja el capó al bajar. Comprobación de que salió: el SVG mide
136×35; con el copo mediría 44 de alto.

El coche queda muy apaisado (3,89:1) y en la tarjeta lo limita el ancho, no
el alto, así que se ve más bajo que sus vecinos. Rellenar el lienzo hasta
dejarlo cuadrado NO ayuda: `object-fit: contain` dibujaría el coche igual de
ancho dentro de una caja más alta, o sea más pequeño. Mismo caso que
`vehiculo-carro-linea.svg` (133×41), que en la píldora se ve bien.

## Lo que todavía no tiene icono

Siete macros siguen con el marco punteado `REEMPLAZAR` porque no hay dibujo:
Carros/Eléctrico y electrónico; Motos/Cascos, Ropa, Eléctrico y electrónico,
Motor y transmisión y Suspensión y dirección; Herramientas/Equipos de
taller. Las dos de motos no son por falta de PDF sino por criterio: el de
suspensión lleva volante y el de motor es un bloque de carro.
