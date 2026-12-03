#!/usr/bin/env python3
"""Saca de la tienda la marca de demostracion de VTEX ("Brand name", 2000000).

    python3 scripts/arreglar-marca-demo.py             # plan, no toca nada
    python3 scripts/arreglar-marca-demo.py --ejecutar

QUE ES. VTEX crea esa marca con toda cuenta nueva. Se delata sola: su titulo
es "Brand_Page_Title" y su descripcion es el texto de ejemplo en ingles
("Description of the type of brand, used by the search engines..."). Esta
ACTIVA, asi que sale en la tienda: en /carros se lee "BRAND NAME" encima del
nombre de tres productos.

EL ORDEN IMPORTA. Primero se mueven los productos y solo despues se desactiva
la marca. Al reves quedan tres productos apuntando a una marca inactiva, que
es peor que el problema: rompe la pagina de marca y el indexado los puede
sacar del buscador.

POR QUE SE LEE EL PRODUCTO ENTERO ANTES DE ESCRIBIRLO. El PUT de producto de
VTEX REEMPLAZA el objeto completo, no hace merge. Mandar {"BrandId": N} borra
nombre, descripcion, categoria y todo lo demas. Aqui se hace GET, se cambia
UN campo sobre el objeto que vino, y se manda de vuelta entero.

AL COMPROBAR, MIRA brand/list Y NO brand/{id}. Los dos leen marcas pero no
dicen lo mismo: despues de escribir, el directo sigue devolviendo la version
vieja durante un rato (cache), mientras la lista ya trae la nueva. Comprobando
por el directo parece que el cambio no se aplico.

ESTO ES CATALOGO DE PRODUCCION. No pasa por release ni por el tema: lo que
cambia se ve en la tienda en cuanto reindexe. Por eso el modo por defecto es
el plan y hay que pedir --ejecutar a proposito.
"""
import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

BASE = 'https://onewstore.vtexcommercestable.com.br'

MARCA_DEMO = 2000000
MARCA_NUEVA = 'Autostyle'
# Los tres que hoy llevan la marca de demostracion. Se comprueban uno por uno
# antes de tocarlos: si alguno ya no la tiene, se deja en paz.
PRODUCTOS = [2, 3, 4]


def token():
    try:
        out = subprocess.run(['vtex', 'local', 'token'], capture_output=True, text=True,
                             stdin=subprocess.DEVNULL, timeout=25)
    except subprocess.TimeoutExpired:
        sys.exit('ERROR: la sesion de VTEX vencio. Corre: vtex login onewstore')
    for l in reversed((out.stdout or '').strip().splitlines()):
        l = l.strip()
        if len(l) > 100 and ' ' not in l and l.isascii():
            return l
    sys.exit('ERROR: no hay sesion de VTEX. Corre: vtex login onewstore')


def call(tk, method, path, body=None):
    if method == 'GET':
        # Sin esto una segunda corrida lee la respuesta cacheada y cree que
        # no hizo nada.
        path += ('&' if '?' in path else '?') + '_=%d' % int(time.time() * 1000)
    req = urllib.request.Request(
        BASE + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={'VtexIdclientAutCookie': tk, 'Content-Type': 'application/json',
                 'Accept': 'application/json', 'Cache-Control': 'no-cache'})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            t = r.read().decode()
            return r.status, (json.loads(t) if t.strip() else None)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


def marca_por_nombre(tk, nombre):
    est, marcas = call(tk, 'GET', '/api/catalog_system/pvt/brand/list')
    if est != 200 or not isinstance(marcas, list):
        sys.exit('ERROR leyendo las marcas: %s %s' % (est, marcas))
    for b in marcas:
        if str(b.get('name', '')).strip().lower() == nombre.strip().lower():
            return b
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ejecutar', action='store_true',
                    help='aplica los cambios; sin esto solo imprime el plan')
    args = ap.parse_args()
    tk = token()
    hacer = args.ejecutar

    print('MODO: %s\n' % ('EJECUTAR (se escribe en el catalogo)' if hacer
                          else 'PLAN (no se toca nada)'))

    # --- 1. la marca nueva ---------------------------------------------------
    ya = marca_por_nombre(tk, MARCA_NUEVA)
    if ya:
        id_nueva = ya['id']
        print('1. Marca "%s": YA EXISTE (id %s). No se crea otra.' % (MARCA_NUEVA, id_nueva))
    elif not hacer:
        id_nueva = None
        print('1. Marca "%s": se crearia (hoy no existe).' % MARCA_NUEVA)
    else:
        # OJO CON EL NOMBRE DEL CAMPO. El cuerpo de ESCRITURA de marcas usa
        # "Active"; el de LECTURA devuelve "isActive". No son el mismo campo
        # con distinta caja: son dos nombres distintos. Mandando IsActive la
        # marca se creo INACTIVA sin un solo error —VTEX ignora el campo que
        # no conoce y Active queda en false por defecto— y los tres productos
        # quedaron colgando de una marca apagada, justo lo que este script
        # existe para evitar. Se mandan los dos por si acaso.
        est, r = call(tk, 'POST', '/api/catalog/pvt/brand', {
            'Name': MARCA_NUEVA, 'Active': True, 'IsActive': True,
            'Title': MARCA_NUEVA, 'MetaTagDescription': '',
        })
        if est not in (200, 201):
            sys.exit('ERROR creando la marca: %s %s' % (est, r))
        id_nueva = r.get('Id') or r.get('id')
        if not r.get('Active', True):
            # Cinturon: si aun asi nace apagada, se enciende antes de
            # colgarle productos.
            call(tk, 'PUT', '/api/catalog/pvt/brand/%s' % id_nueva, {
                'Id': id_nueva, 'Name': MARCA_NUEVA, 'Title': MARCA_NUEVA,
                'MetaTagDescription': '', 'Active': True, 'IsActive': True,
            })
            print('1. Marca "%s": CREADA con id %s (nacio inactiva, se activo).'
                  % (MARCA_NUEVA, id_nueva))
        else:
            print('1. Marca "%s": CREADA con id %s.' % (MARCA_NUEVA, id_nueva))

    # --- 2. los productos ----------------------------------------------------
    print('\n2. Productos')
    movidos = 0
    for pid in PRODUCTOS:
        est, p = call(tk, 'GET', '/api/catalog/pvt/product/%d' % pid)
        if est != 200 or not isinstance(p, dict):
            print('   %-4s NO SE PUDO LEER (%s). Se salta.' % (pid, est))
            continue
        nombre = p.get('Name', '?')
        if p.get('BrandId') != MARCA_DEMO:
            print('   %-4s "%s"\n        ya no tiene la marca demo (BrandId %s). Se deja.'
                  % (pid, nombre[:46], p.get('BrandId')))
            continue
        if not hacer:
            print('   %-4s "%s"\n        BrandId %s -> %s' %
                  (pid, nombre[:46], MARCA_DEMO, id_nueva or '(la nueva)'))
            movidos += 1
            continue
        # El objeto ENTERO con un solo campo distinto: el PUT reemplaza.
        p['BrandId'] = id_nueva
        est, r = call(tk, 'PUT', '/api/catalog/pvt/product/%d' % pid, p)
        if est in (200, 201):
            print('   %-4s "%s"\n        MOVIDO a %s.' % (pid, nombre[:46], id_nueva))
            movidos += 1
        else:
            print('   %-4s "%s"\n        ERROR %s: %s' % (pid, nombre[:46], est, r))

    # --- 3. desactivar la de demostracion ------------------------------------
    print('\n3. Marca de demostracion (id %d)' % MARCA_DEMO)
    est, demo = call(tk, 'GET', '/api/catalog_system/pvt/brand/%d' % MARCA_DEMO)
    if est != 200 or not isinstance(demo, dict):
        print('   no se pudo leer (%s). Se salta.' % est)
    elif not demo.get('isActive', demo.get('IsActive')):
        print('   ya estaba inactiva. Nada que hacer.')
    elif not hacer:
        print('   se desactivaria (VTEX no deja borrar marcas, solo desactivar).')
    elif movidos < len([p for p in PRODUCTOS]):
        # Si algun producto no se movio, desactivar deja ese producto colgando
        # de una marca inactiva: peor que el problema original.
        print('   NO se desactiva: quedaron productos sin mover. Revisa los errores de arriba.')
    else:
        est, r = call(tk, 'PUT', '/api/catalog/pvt/brand/%d' % MARCA_DEMO, {
            'Id': MARCA_DEMO,
            'Name': demo.get('name') or demo.get('Name'),
            'Title': demo.get('title') or demo.get('Title') or '',
            'MetaTagDescription': demo.get('metaTagDescription') or '',
            'Active': False, 'IsActive': False,
        })
        print('   DESACTIVADA.' if est in (200, 201) else '   ERROR %s: %s' % (est, r))

    if not hacer:
        print('\nNada de esto se aplico. Para hacerlo:')
        print('  python3 scripts/arreglar-marca-demo.py --ejecutar')
    else:
        print('\nListo. El cambio se ve en la tienda cuando Intelligent Search reindexe.')


if __name__ == '__main__':
    main()
