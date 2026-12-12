#!/usr/bin/env python3
"""Reparte los SVG de docs/iconos/categorias/ entre las macros del arbol.

    python3 scripts/gen-iconos-mapa.py            # ver que haria
    python3 scripts/gen-iconos-mapa.py --escribir # actualizar el JSON

Escribe la rama "marca" de catalogo/iconos-categorias.json, que es de donde
gen-categorias.py saca la imagen de cada tarjeta de macro.

QUE SE REUSA ENTRE SECCIONES Y QUE NO. gen-categorias.icono_de() ya lo
avisa: los nombres de macro se repiten entre carros y motos, pero el DIBUJO
no siempre sirve para las dos. Una bateria de carro o un rin de automovil
puestos en motos son un error de catalogo dibujado. Asi que aqui el reparto
es explicito, macro por macro, y solo se reusa lo que de verdad aplica:

  - accesorios (guantes, mando, retrovisor) y tecnologia-y-seguridad
    (escudo, candado, chip) son genericos: van en carros Y motos.
  - suspension-y-direccion lleva un VOLANTE: se queda solo en carros.
  - motor-y-transmision es un bloque de motor de carro: solo carros.
  - llantas-y-rines es un rin de automovil; motos tiene el suyo, de radios
    (llantas-y-rines-moto).

Lo que queda sin icono sigue con el marco punteado "REEMPLAZAR" hasta que
llegue el dibujo: media cuadricula con icono y media a medias se lee como
trabajo sin terminar, pero inventarle un icono a una macro es peor.
"""
import io
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SVGS = os.path.join(REPO, 'docs', 'iconos', 'categorias')
JSON_ICONOS = os.path.join(REPO, 'catalogo', 'iconos-categorias.json')
ESTRUCTURA = os.path.join(REPO, 'catalogo', 'estructura-categorias-v2.json')

MAPA = {
    'Carros': {
        'Baterías': 'baterias',
        'Filtros': 'filtros',
        'Frenos': 'frenos',
        'Iluminación': 'iluminacion',
        'Llantas y rines': 'llantas-y-rines',
        'Lubricantes y mantenimiento': 'lubricantes-y-mantenimiento',
        'Motor y transmisión': 'motor-y-transmision',
        'Suspensión y dirección': 'suspension-y-direccion',
        # Accesorios tiene dibujo PROPIO por seccion desde la segunda tanda:
        # el de carro son soporte de celular, ambientador y aspiradora; el
        # de moto (el generico de antes) son guantes, mando y retrovisor.
        'Accesorios': 'accesorios-carro',
        'Eléctrico y electrónico': 'electrico-y-electronico',
        # Solo la carroceria: el PDF traia ademas un copo de nieve y dos
        # rizos de aire (la climatizacion) y Wilbis pidio dejar el coche
        # solo. Se quitan en gen-iconos-categoria.py, no aqui.
        'Carrocería y climatización': 'carroceria',
        'Tecnología y seguridad': 'tecnologia-y-seguridad',
    },
    'Motos': {
        'Baterías': 'baterias',
        'Filtros': 'filtros',
        'Frenos': 'frenos',
        'Iluminación': 'iluminacion',
        'Lubricantes y mantenimiento': 'lubricantes-y-mantenimiento',
        'Llantas y rines': 'llantas-y-rines-moto',
        'Chasis y carrocería': 'chasis-y-carroceria',
        'Accesorios': 'accesorios',
        'Tecnología y seguridad': 'tecnologia-y-seguridad',
        # Segunda tanda: motos estrena motor y suspension PROPIOS. Antes se
        # quedaron sin icono a proposito, porque el de carros lleva volante
        # y un bloque de motor de automovil.
        'Motor y transmisión': 'motor-y-transmision-moto',
        'Suspensión y dirección': 'suspension-y-direccion-moto',
        'Cascos': 'cascos',
        'Ropa': 'ropa',
        'Eléctrico y electrónico': 'electrico-y-electronico',
    },
    'Herramientas': {
        'Herramientas manuales': 'herramientas-manuales',
        'Cuidado y limpieza': 'cuidado-y-limpieza',
        'Herramientas eléctricas y neumáticas': 'herramientas-electricas-y-neumaticas',
        'Diagnóstico y medición': 'diagnostico-y-medicion',
        'Consumibles de taller': 'consumibles-de-taller',
        'Equipos de lavado y pulido': 'equipos-de-lavado-y-pulido',
        'Equipos de taller': 'equipos-de-taller',
    },
}


def data_uri(ruta):
    """Mismo formato que ya usaban los siete primeros: comillas simples y
    <, > y # escapados. Sin saltos de linea, que en un atributo src sobran."""
    s = io.open(ruta, encoding='utf-8').read()
    s = ' '.join(s.split())
    s = s.replace('"', "'").replace('<', '%3C').replace('>', '%3E').replace('#', '%23')
    return 'data:image/svg+xml;utf8,' + s


def main():
    escribir = '--escribir' in sys.argv
    arbol = json.load(io.open(ESTRUCTURA, encoding='utf-8'))
    doc = json.load(io.open(JSON_ICONOS, encoding='utf-8'))

    marca, faltan, perdidos = {}, [], []
    for sec, asign in MAPA.items():
        # Cada seccion es una LISTA de objetos {nombre, slug, subs}, no
        # un diccionario: list() sobre ella devuelve los objetos, no sus
        # nombres, y el reparto salia vacio sin decir por que.
        macros = [m['nombre'] for m in arbol.get(sec, []) if isinstance(m, dict)]
        marca[sec] = {}
        for nombre in macros:
            slug = asign.get(nombre)
            if not slug:
                faltan.append((sec, nombre))
                continue
            ruta = os.path.join(SVGS, slug + '.svg')
            if not os.path.exists(ruta):
                perdidos.append((sec, nombre, slug))
                continue
            marca[sec][nombre] = data_uri(ruta)
        print('%-14s %2d de %2d macros con icono' % (sec, len(marca[sec]), len(macros)))

    if perdidos:
        print('\nSVG que no existen:')
        for s, n, g in perdidos:
            print('  %s / %s -> %s.svg' % (s, n, g))
        return 1
    print('\nSin icono todavia (se quedan con el marco REEMPLAZAR):')
    for s, n in faltan:
        print('  %-14s %s' % (s, n))

    if escribir:
        doc['marca'] = marca
        with io.open(JSON_ICONOS, 'w', encoding='utf-8') as fh:
            json.dump(doc, fh, ensure_ascii=False, indent=2)
            fh.write('\n')
        print('\nescrito %s' % os.path.relpath(JSON_ICONOS, REPO))
    else:
        print('\n(en seco; --escribir para guardarlo)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
