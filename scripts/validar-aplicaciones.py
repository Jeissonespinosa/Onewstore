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
import argparse, json, os, subprocess, sys, time, urllib.request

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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--vtex', action='store_true',
                    help='audita el catalogo real en vez de productos-prueba.json')
    ap.add_argument('--anos', action='store_true',
                    help='revisa tambien que los años caigan dentro de la produccion del modelo')
    args = ap.parse_args()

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
