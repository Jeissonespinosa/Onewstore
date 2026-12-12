#!/usr/bin/env python3
"""Convierte los PDF de iconos de categoria en SVG listos para la tienda.

    python3 scripts/gen-iconos-categoria.py            # ver que haria
    python3 scripts/gen-iconos-categoria.py --escribir # escribirlos

POR QUE UN GUION Y NO A MANO. Los siete primeros se convirtieron uno a uno y
salieron dos fallos que se vieron en la tienda, los dos ya documentados en
docs/iconos/LEEME.md:

  1. EL LIENZO. Los PDF vienen en 160x160 con el dibujo ocupando el 51-80%.
     Puesto a 120 px se veia de 70 y parecia que el icono estaba mal
     exportado. Hay que RECORTAR a la caja del dibujo.
  2. LAS LINEAS. Varias rutas no traen atributo fill, y en SVG eso es NEGRO
     por omision: al recolorear solo #000000 quedaban trozos negros sobre
     un dibujo ya rojo. Hay que pintarlas explicitamente.

Ademas los PDF traen grises casi blancos (0.93-0.99) que a tamaño de
tarjeta se leen como suciedad; pasan a blanco, igual que se hizo con el
#a0a0a2 de moto-si.

SALTARSE TRAZOS. Algunos dibujos traen dos cosas en uno. "Carroceria y
climatizacion" es un coche con un copo de nieve y dos rizos de aire encima
del capo; Wilbis pidio dejar solo la carroceria. Se nombran por indice en
SALTAR porque estan separados en el espacio y se identifican midiendo, no a
ojo: ver docs/iconos/LEEME.md.
"""
import io
import json
import os
import re
import sys

import fitz  # PyMuPDF

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FUENTE = os.path.join(os.path.dirname(os.path.dirname(REPO)), 'referencias')
DESTINO = os.path.join(REPO, 'docs', 'iconos', 'categorias')

ROJO = '#ff371e'
BLANCO = '#ffffff'

# PDF de origen -> nombre del SVG. La carpeta "categoria carros" guarda
# tambien los de moto y los de herramienta; el nombre del archivo manda.
MAPA = {
    'categoria carros/categoria accesorios.pdf': 'accesorios',
    'categoria carros/categoria chasis y carroceria.pdf': 'chasis-y-carroceria',
    'categoria carros/categoria llantas y rines moto.pdf': 'llantas-y-rines-moto',
    'categoria carros/categoria suspencion y direccion.pdf': 'suspension-y-direccion',
    'categoria carros/categoria tecnologia y seguridad.pdf': 'tecnologia-y-seguridad',
    'categoria carros/categorias consumibles de taller.pdf': 'consumibles-de-taller',
    'categoria carros/categorias diagnostico y medicion.pdf': 'diagnostico-y-medicion',
    'categoria carros/categorias equipos de lavado y pulido.pdf': 'equipos-de-lavado-y-pulido',
    'categoria carros/categorias herramientas electricas y meunaticas.pdf':
        'herramientas-electricas-y-neumaticas',
    'categoria carros/categorrias carroceria y climatizacion.pdf': 'carroceria',
    # Segunda tanda (11-dic): cubren las siete macros que quedaban con el
    # marco REEMPLAZAR.
    'categoria carros/categoria accesorios carro.pdf': 'accesorios-carro',
    'categoria carros/categoria electrico y electronico.pdf': 'electrico-y-electronico',
    'categoria carros/categoria equipos de taller.pdf': 'equipos-de-taller',
    'categoria carros/categoria cascos.pdf': 'cascos',
    'categoria carros/categoria ropa.pdf': 'ropa',
    'categoria carros/categoria motor y transmision moto.pdf': 'motor-y-transmision-moto',
    'categoria carros/categoria suspencion y direccion moto.pdf': 'suspension-y-direccion-moto',
}

# Trazos que no entran, por indice de get_drawings(). Ver la cabecera.
SALTAR = {
    'carroceria': (2, 3, 4),  # copo de nieve y los dos rizos de aire
}


def caja(dibujos):
    r = dibujos[0]['rect']
    for d in dibujos[1:]:
        r |= d['rect']
    return r


def convertir(ruta_pdf, saltar=()):
    """SVG recortado al dibujo, en rojo de marca y con todo fill explicito."""
    doc = fitz.open(ruta_pdf)
    pag = doc[0]
    dibujos = pag.get_drawings()

    # Lo que sobra se borra del contenido antes de exportar: tapar con un
    # rectangulo blanco dejaria el hueco dentro de la caja y el recorte
    # saldria mas grande de lo que ocupa el dibujo de verdad.
    if saltar:
        pag.add_redact_annot(fitz.Rect(0, 0, 0, 0))  # fuerza el aparato de edicion
        pag.apply_redactions()
        for i in sorted(saltar, reverse=True):
            pag.add_redact_annot(dibujos[i]['rect'])
        pag.apply_redactions()
        dibujos = [d for i, d in enumerate(pag.get_drawings())]

    quedan = [d for i, d in enumerate(dibujos) if i not in saltar] if not saltar else dibujos
    c = caja(quedan)
    pag.set_cropbox(c)
    svg = pag.get_svg_image()
    doc.close()

    # 1. TODO gris -> blanco. No solo los casi-blancos: los PDF traen
    #    brillos de #bc a #ed que a tamaño de tarjeta se leen como
    #    suciedad, igual que el #a0a0a2 de moto-si (ver LEEME.md). La
    #    primera version solo cogia los #fXfXfX y el test de iconos cazo
    #    cinco que se habian colado.
    def _a_blanco(m):
        r, g, b_ = (int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4))
        # gris = los tres canales casi iguales; el rojo de marca no lo es
        return 'fill="%s"' % BLANCO if max(r, g, b_) - min(r, g, b_) <= 12 and r > 0x30 \
            else m.group(0)
    svg = re.sub(r'fill="#([0-9a-f]{6})"', _a_blanco, svg, flags=re.I)
    # 2. el rojo del PDF -> el rojo de marca exacto
    svg = re.sub(r'fill="#ff3[0-9a-f]{3}"', 'fill="%s"' % ROJO, svg, flags=re.I)
    # 3. ninguna ruta sin color: sin fill, SVG pinta NEGRO
    svg = re.sub(r'<path(?![^>]*\bfill=)', '<path fill="%s"' % ROJO, svg)
    return svg


def main():
    escribir = '--escribir' in sys.argv
    if not os.path.isdir(FUENTE):
        print('no encuentro %s' % FUENTE)
        return 1
    os.makedirs(DESTINO, exist_ok=True)
    print('%-40s %-14s %s' % ('SVG', 'dibujo', 'ocupa'))
    for rel, nombre in sorted(MAPA.items(), key=lambda x: x[1]):
        pdf = os.path.join(FUENTE, rel)
        if not os.path.exists(pdf):
            print('  FALTA %s' % rel)
            continue
        svg = convertir(pdf, SALTAR.get(nombre, ()))
        m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg)
        w, h = (float(m.group(1)), float(m.group(2))) if m else (0, 0)
        sin_fill = len([p for p in re.findall(r'<path[^>]*>', svg) if 'fill=' not in p])
        print('  %-38s %6.1fx%-6.1f  %s' % (
            nombre + '.svg', w, h, 'sin color: %d' % sin_fill if sin_fill else 'ok'))
        if escribir:
            with io.open(os.path.join(DESTINO, nombre + '.svg'), 'w', encoding='utf-8') as fh:
                fh.write(svg)
    if not escribir:
        print('\n(en seco; --escribir para guardarlos)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
