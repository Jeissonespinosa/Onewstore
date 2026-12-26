#!/usr/bin/env python3
"""Caza las compatibilidades imposibles: "Chevrolet Logan", "BMW Mazda 3".

    python3 scripts/validar-aplicaciones.py                 # productos-prueba.json
    python3 scripts/validar-aplicaciones.py --vtex          # el catalogo de verdad
    python3 scripts/validar-aplicaciones.py --anos          # mira tambien los años

POR QUE EXISTE ESTO.

VTEX no guarda la compatibilidad como combinaciones, guarda TRES LISTAS
SUELTAS: Marca vehiculo, Modelo, Año. Un repuesto etiquetado asi

    Marca vehiculo: Chevrolet, Renault
    Modelo:         Aveo, Logan

no dice "sirve para el Aveo y para el Logan". Dice "marca ∈ {Chevrolet,
Renault} Y modelo ∈ {Aveo, Logan}", y el buscador lo cruza: tambien responde
a Chevrolet Logan y a Renault Aveo, que no existen.

No es un fallo de quien carga el producto — es como funciona el filtro. El
seller hace lo razonable y el resultado es un carro inventado.

Desde el storefront no se puede arreglar: VTEX decide que productos devuelve
antes de que la tienda pinte nada. Lo unico que se puede hacer es verlo, que
es lo que hace este script, y decidir con el dato delante:

  a) un producto por marca cuando los modelos no se comparten, o
  b) una sola especificacion "Aplicacion" multi-valor, un valor por
     combinacion real (Toyota|Hilux|2016-2020), generada con script.

El storefront, por su lado, ya no se lo traga callado: vehiculoDeRuta()
devuelve modeloImposible y la pagina lo dice en vez de fingir que filtro.
"""
import argparse, importlib.util, json, os, subprocess, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VEHICULOS = os.path.join(ROOT, 'react', 'data', 'vehiculos-colombia.json')
PRUEBA = os.path.join(ROOT, 'catalogo', 'productos-prueba.json')
BASE = 'https://onewstore.vtexcommercestable.com.br'


def base_vehiculos():
    """{marca: {modelo: (desde, hasta)}} con carros y motos juntos."""
    datos = json.load(open(VEHICULOS, encoding='utf-8'))
    out = {}
    for seccion in datos.values():
        for marca, modelos in seccion.items():
            for modelo, rango in modelos.items():
                out.setdefault(marca, {})[modelo] = tuple(rango)
    return out


def revisar(ref, nombre, marcas, modelos, anos, base, mirar_anos):
    """Lista de problemas de un producto. Vacia si esta bien."""
    problemas = []

    desconocidas = [m for m in marcas if m not in base]
    for m in desconocidas:
        problemas.append(('marca-desconocida', m, ''))

    # El cruce: cada par marca x modelo que la marca nunca fabrico.
    if len(marcas) > 1 or len(modelos) > 1:
        for ma in marcas:
            if ma not in base:
                continue
            for mo in modelos:
                if mo not in base[ma]:
                    problemas.append(('par-imposible', ma, mo))

    # Un modelo que no esta bajo ninguna de las marcas del producto: o esta
    # mal escrito, o falta la marca.
    for mo in modelos:
        if not any(mo in base.get(ma, {}) for ma in marcas):
            problemas.append(('modelo-suelto', '', mo))

    if mirar_anos and anos:
        ys = sorted(int(a) for a in anos if str(a).isdigit())
        if ys:
            for ma in marcas:
                for mo in modelos:
                    r = base.get(ma, {}).get(mo)
                    if not r:
                        continue
                    fuera = [y for y in ys if y < r[0] or y > r[1]]
                    if fuera:
                        problemas.append(
                            ('anos-fuera', '%s %s' % (ma, mo),
                             '%d año(s) fuera de %d-%d: %s' %
                             (len(fuera), r[0], r[1],
                              ', '.join(str(y) for y in fuera[:6]))))
    return problemas


def de_prueba():
    datos = json.load(open(PRUEBA, encoding='utf-8'))['productos']
    for p in datos:
        c = p.get('compat') or {}
        yield (p.get('ref', '?'), p.get('nombre', ''),
               c.get('Marca vehículo') or [], c.get('Modelo') or [], c.get('Año') or [])


def token():
    try:
        out = subprocess.run(['vtex', 'local', 'token'], capture_output=True, text=True,
                             stdin=subprocess.DEVNULL, timeout=25)
    except (subprocess.TimeoutExpired, FileNotFoundError):
        sys.exit('ERROR: no hay sesion de VTEX. Corre: vtex login onewstore')
    for l in reversed((out.stdout or '').strip().splitlines()):
        l = l.strip()
        if len(l) > 100 and ' ' not in l and l.isascii():
            return l
    sys.exit('ERROR: no hay sesion de VTEX. Corre: vtex login onewstore')


def call(tk, method, path, body=None):
    """GET/POST a la API de catalogo. Rompe el cache en los GET: VTEX sirve
    los endpoints pub cacheados y justo despues de crear algo contestan con
    lo de antes."""
    if method == 'GET':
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
        return e.code, e.read().decode()[:250]


def de_vtex():
    """Recorre el catalogo real. Pagina de 50 en 50 hasta que se acabe."""
    tk = token()
    paso, desde = 50, 1
    while True:
        url = ('%s/api/catalog_system/pvt/products/GetProductAndSkuIds'
               '?_from=%d&_to=%d&_=%d' % (BASE, desde, desde + paso - 1, int(time.time() * 1000)))
        req = urllib.request.Request(url, headers={
            'VtexIdclientAutCookie': tk, 'Accept': 'application/json'})
        with urllib.request.urlopen(req, timeout=90) as r:
            cuerpo = json.loads(r.read().decode())
        ids = list((cuerpo.get('data') or {}).keys())
        if not ids:
            return
        for pid in ids:
            req = urllib.request.Request(
                '%s/api/catalog_system/pvt/products/%s/specification' % (BASE, pid),
                headers={'VtexIdclientAutCookie': tk, 'Accept': 'application/json'})
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    specs = json.loads(r.read().decode() or '[]')
            except Exception as e:
                print('  (no pude leer el producto %s: %s)' % (pid, e))
                continue
            d = {s.get('Name'): (s.get('Value') or []) for s in specs}
            yield (pid, d.get('_nombre', [''])[0] if '_nombre' in d else '',
                   d.get('Marca vehículo', []), d.get('Modelo', []), d.get('Año', []))
        desde += paso


def cobertura_motor():
    """Cuantos productos llevan Motor lleno.

    Es la condicion que falta para poner MOTOR_FILTRA = true en
    react/vehiculo.js. La especificacion existir no basta: si ningun producto
    la lleva, encender el filtro deja la pagina vacia para todo el que escoja
    motor — el mismo fallo que no tenerla, con otra causa.
    """
    tk = token()
    paso, desde = 50, 1
    total = con = 0
    sin_motor_sensibles = []

    # QUE PIEZA DEPENDE DEL MOTOR SE DECIDE POR CATEGORIA, NO POR EL NOMBRE.
    #
    # La primera version de esto buscaba palabras en el nombre del producto y
    # se equivocaba en los tres casos que encontro: "Aceite Motul 3000 4T" es
    # de moto (y motos no tiene el campo), "Bomba de freno" es del sistema de
    # frenos, y "Filtro de cabina" es el del aire acondicionado. Ninguno
    # cambia con el motor.
    #
    # La lista buena vive en llenar-motor-prueba.py, con el porque de cada
    # categoria al lado, y se lee de ahi para que no haya dos.
    spec_ll = importlib.util.spec_from_file_location(
        'llenar', os.path.join(ROOT, 'scripts', 'llenar-motor-prueba.py'))
    ll = importlib.util.module_from_spec(spec_ll)
    spec_ll.loader.exec_module(ll)
    registro = json.load(open(os.path.join(ROOT, 'catalogo', 'categorias-vtex.json'),
                              encoding='utf-8'))['categorias']
    ruta_de_id = {c['id']: ruta for ruta, c in registro.items()}
    ids_motor = {cid for cid, ruta in ruta_de_id.items() if ruta in ll.CATEGORIAS_MOTOR}
    while True:
        st, ids = call(tk, 'GET',
                       '/api/catalog_system/pvt/products/GetProductAndSkuIds'
                       '?_from=%d&_to=%d' % (desde, desde + paso - 1))
        pids = list((ids.get('data') or {}).keys()) if isinstance(ids, dict) else []
        if not pids:
            break
        for pid in pids:
            st, sp = call(tk, 'GET',
                          '/api/catalog_system/pvt/products/%s/specification' % pid)
            if st != 200 or not isinstance(sp, list):
                continue
            total += 1
            d = {x.get('Name'): (x.get('Value') or []) for x in sp}
            if d.get('Motor'):
                con += 1
            else:
                st2, prod = call(tk, 'GET', '/api/catalog/pvt/product/%s' % pid)
                prod = prod if isinstance(prod, dict) else {}
                if prod.get('CategoryId') in ids_motor:
                    sin_motor_sensibles.append((pid, prod.get('Name', '')[:58]))
        desde += paso

    print('  %d productos, %d con Motor lleno (%.0f%%)'
          % (total, con, (100.0 * con / total) if total else 0))
    if sin_motor_sensibles:
        print('\n  %d productos que SI dependen del motor y lo tienen vacio:'
              % len(sin_motor_sensibles))
        for pid, nombre in sin_motor_sensibles[:15]:
            print('      %-8s %s' % (pid, nombre))
        if len(sin_motor_sensibles) > 15:
            print('      ... y %d mas' % (len(sin_motor_sensibles) - 15))
    print()
    if con == 0:
        print('  NO enciendas MOTOR_FILTRA todavia: ningun producto lleva el campo,')
        print('  asi que filtrar por motor devolveria cero resultados siempre.')
        return 1
    print('  Hay cobertura. Revisa que los sensibles esten cubiertos antes de')
    print('  poner MOTOR_FILTRA = true en react/vehiculo.js.')
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--vtex', action='store_true',
                    help='audita el catalogo real en vez de productos-prueba.json')
    ap.add_argument('--anos', action='store_true',
                    help='revisa tambien que los años caigan dentro de la produccion del modelo')
    ap.add_argument('--motor', action='store_true',
                    help='cuantos productos llevan lleno el campo Motor (necesita VTEX)')
    args = ap.parse_args()

    if args.motor:
        return cobertura_motor()

    base = base_vehiculos()
    fuente = de_vtex() if args.vtex else de_prueba()
    print('  base: %d marcas, %d modelos'
          % (len(base), sum(len(m) for m in base.values())))
    print('  fuente: %s\n' % ('VTEX (catalogo real)' if args.vtex else
                              os.path.relpath(PRUEBA, ROOT)))

    total = malos = pares = 0
    for ref, nombre, marcas, modelos, anos in fuente:
        total += 1
        problemas = revisar(ref, nombre, marcas, modelos, anos, base, args.anos)
        if not problemas:
            continue
        malos += 1
        pares += sum(1 for t, _, _ in problemas if t == 'par-imposible')
        print('  %s  %s' % (ref, nombre[:62]))
        print('      %d marca(s) x %d modelo(s)' % (len(marcas), len(modelos)))
        for tipo, a, b in problemas[:8]:
            if tipo == 'par-imposible':
                print('      IMPOSIBLE   "%s %s" — %s nunca hizo ese modelo' % (a, b, a))
            elif tipo == 'modelo-suelto':
                print('      SUELTO      "%s" no esta bajo ninguna marca del producto' % b)
            elif tipo == 'marca-desconocida':
                print('      DESCONOCIDA "%s" no esta en vehiculos-colombia.json' % a)
            else:
                print('      AÑOS        %s: %s' % (a, b))
        sobran = len(problemas) - 8
        if sobran > 0:
            print('      ... y %d mas' % sobran)
        print()

    print('  %d producto(s) revisados, %d con problemas, %d pares fantasma'
          % (total, malos, pares))
    if malos:
        print('\n  Cada par fantasma es una pagina que dice tener una pieza para un')
        print('  carro que no existe. Ver docs/busqueda-placa-vin.md.')
    return 1 if malos else 0


if __name__ == '__main__':
    sys.exit(main())
