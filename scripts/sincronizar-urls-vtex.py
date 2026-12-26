#!/usr/bin/env python3
"""Guarda en catalogo/categorias-vtex.json la ruta que VTEX publica para cada
categoria (campo "url"), emparejando por ID con el arbol publico de VTEX.

Por que hace falta: VTEX no arma la ruta igual que scripts/gen-categorias.py.
"Mordazas (calipers)" queda en VTEX como /carros/frenos/mordazas--calipers-
(cada parentesis pasa a guion y los guiones no se juntan), mientras que el
generador calcula /carros/frenos/mordazas-calipers, que en VTEX da NotFound.
En vez de imitar la regla de VTEX, se le pregunta a VTEX.

Las claves del registro NO cambian: siguen siendo la ruta calculada, que es la
clave interna que usan compatibilidad-por-categoria.json, _filtros y
crear-productos-prueba.py. Solo se anade "url".

Hay que volver a correrlo si se crea o se renombra una categoria en VTEX
(renombrar cambia la ruta). El arbol de VTEX tarda unos minutos en reflejar
los cambios.

    python scripts/sincronizar-urls-vtex.py             # muestra lo que cambiaria
    python scripts/sincronizar-urls-vtex.py --escribir  # lo guarda

No pide token: el arbol de categorias es una API publica de solo lectura.
"""
import argparse
import json
import os
import sys
import urllib.request
from collections import OrderedDict
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGISTRO = os.path.join(ROOT, 'catalogo', 'categorias-vtex.json')
ARBOL_URL = ('https://onewstore.vtexcommercestable.com.br'
             '/api/catalog_system/pub/category/tree/%d')
NIVELES = 5


def rutas_por_id(arbol):
    """{id: ruta} de todas las categorias del arbol de VTEX, en minusculas
    y sin barra final."""
    out = {}

    def walk(nodos):
        for n in nodos:
            out[n['id']] = urlparse(n['url']).path.rstrip('/').lower()
            walk(n.get('children') or [])
    walk(arbol)
    return out


def sincronizar(registro, arbol):
    """Devuelve (registro_nuevo, cambios, faltan).

    cambios: [(clave, url_anterior, url_nueva)] de las entradas cuya url cambia.
    faltan:  [(clave, id)] de las entradas cuyo id no esta en el arbol
             (categoria inactiva o borrada). Sus entradas no se tocan."""
    por_id = rutas_por_id(arbol)
    nuevo = OrderedDict((k, v) for k, v in registro.items() if k != 'categorias')
    cats = OrderedDict()
    cambios, faltan = [], []
    for clave, entrada in registro['categorias'].items():
        entrada = OrderedDict(entrada)
        url = por_id.get(entrada['id'])
        if url is None:
            faltan.append((clave, entrada['id']))
        elif entrada.get('url') != url:
            cambios.append((clave, entrada.get('url'), url))
            entrada['url'] = url
        cats[clave] = entrada
    nuevo['categorias'] = cats
    return nuevo, cambios, faltan


def descargar_arbol():
    req = urllib.request.Request(ARBOL_URL % NIVELES,
                                 headers={'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.load(resp)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--escribir', action='store_true',
                    help='guarda el registro (por defecto solo muestra los cambios)')
    args = ap.parse_args(argv)

    with open(REGISTRO, encoding='utf-8') as fh:
        registro = json.load(fh, object_pairs_hook=OrderedDict)
    nuevo, cambios, faltan = sincronizar(registro, descargar_arbol())

    distintas = sum(1 for k, e in nuevo['categorias'].items() if e.get('url', k) != k)
    print('registro: %d categorias · url distinta de la clave: %d · cambios: %d'
          % (len(nuevo['categorias']), distintas, len(cambios)))
    for clave, antes, despues in cambios:
        if despues != clave or antes is not None:
            print('  %-60s -> %s' % (clave, despues))
    if faltan:
        print('\nERROR: %d categoria(s) del registro no estan en el arbol de VTEX '
              '(inactivas o borradas):' % len(faltan))
        for clave, cid in faltan:
            print('  id %-5s %s' % (cid, clave))
        print('No se escribio nada.')
        return 1
    if not args.escribir:
        print('\nSolo se muestran los cambios. Para guardarlos: --escribir')
        return 0
    if cambios:
        with open(REGISTRO, 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(json.dumps(nuevo, ensure_ascii=False, indent=2) + '\n')
        print('\nescrito %s' % os.path.relpath(REGISTRO, ROOT))
    return 0


if __name__ == '__main__':
    sys.exit(main())
