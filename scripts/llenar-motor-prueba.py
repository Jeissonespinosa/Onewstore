#!/usr/bin/env python3
"""Llena el campo Motor en los productos de prueba que dependen del motor.

    python3 scripts/llenar-motor-prueba.py             # plan
    python3 scripts/llenar-motor-prueba.py --ejecutar  # escribe el JSON

Despues hay que subirlo: python3 scripts/crear-productos-prueba.py --ejecutar

QUE SE LLENA Y QUE NO.

Solo las categorias donde la pieza CAMBIA con el motor. En las demas, el
campo vacio es la respuesta correcta y no un descuido: un guardafango sirva
el carro el motor que sea, y ponerle "1.2 Gasolina" lo escondería el dia que
ese modelo saque una segunda motorizacion. Vacio significa "todas", y para un
guardafango eso es verdad.

La lista de abajo es la decision, y esta puesta aqui para que se pueda
discutir en vez de quedar implicita en los datos.

DE DONDE SALE EL VALOR.

De react/data/motorizaciones.json, cruzando las marcas y modelos REALES del
producto (los pares imposibles del producto cartesiano se saltan) con los
años declarados. Si el nombre del producto trae el cilindraje —"Kit de
reparticion Gates Renault Logan 1.6"— se usa ese y se descarta el resto: es
el dato mas fiable que hay, lo puso quien cargo el producto.

ESTO SON DATOS DE PRUEBA. El valor se deduce de la motorizacion del vehiculo,
no de un catalogo de aplicaciones del fabricante. Para una pieza real de
inventario el que manda es el catalogo de Mann, Gates o NGK, no este script.
"""
import argparse, importlib.util, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FUENTE = os.path.join(ROOT, 'catalogo', 'productos-prueba.json')
MOTORIZ = os.path.join(ROOT, 'react', 'data', 'motorizaciones.json')
VEHIC = os.path.join(ROOT, 'react', 'data', 'vehiculos-colombia.json')

# Las categorias donde la pieza cambia con el motor. Por ruta y no por el
# nombre del producto: "filtro" caza el de aceite y el de cabina, y el de
# cabina es el del aire acondicionado — no tiene nada que ver con el motor.
CATEGORIAS_MOTOR = {
    '/carros/filtros/filtros-de-aceite':
        'el elemento y la rosca cambian con el bloque',
    '/carros/filtros/filtros-de-aire':
        'la caja del filtro es del motor',
    '/carros/electrico-y-electronico/encendido/bujias-de-encendido':
        'grado termico y paso de rosca por motor',
    '/carros/lubricantes-y-mantenimiento/aceite-de-motor':
        'viscosidad y norma segun el motor',
    '/carros/motor-y-transmision/reparticion-distribucion/kits-de-reparticion':
        'correa, tensor y poleas son del motor',
    '/carros/electrico-y-electronico/arranque-y-carga/alternadores':
        'amperaje y anclaje cambian con el motor',
    '/carros/electrico-y-electronico/arranque-y-carga/motores-de-arranque':
        'potencia y numero de dientes del pinon',
}

MUESTRA = ('verificado', 'investigado')


def canonico():
    spec = importlib.util.spec_from_file_location(
        'm', os.path.join(ROOT, 'scripts', 'crear-motor-vtex.py'))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m.canonico


def motores_de(mot, marca, modelo, anos, canon):
    """Canonicos de ese modelo en esos años. None si no hay ficha fiable."""
    ficha = (mot.get(marca) or {}).get(modelo)
    if not ficha or ficha.get('fuente') not in MUESTRA:
        return None
    ys = [int(a) for a in anos if str(a).isdigit()]
    out = set()
    for e in ficha.get('motores', []):
        if ys:
            dentro = any(not (e.get('desde') and y < e['desde'])
                         and not (e.get('hasta') and y > e['hasta']) for y in ys)
            if not dentro:
                continue
        c = canon(e['nombre'])
        if c:
            out.add(c)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ejecutar', action='store_true')
    args = ap.parse_args()

    canon = canonico()
    datos = json.load(open(FUENTE, encoding='utf-8'))
    mot = json.load(open(MOTORIZ, encoding='utf-8'))['carros']
    veh = json.load(open(VEHIC, encoding='utf-8'))['carros']

    tocados, saltados, sin_dato = 0, 0, []
    for p in datos['productos']:
        ruta = p.get('ruta', '')
        if ruta not in CATEGORIAS_MOTOR:
            saltados += 1
            continue
        c = p.setdefault('compat', {})
        marcas = c.get('Marca vehículo') or []
        modelos = c.get('Modelo') or []
        anos = c.get('Año') or []

        # Solo los pares que existen de verdad: el producto cartesiano mete
        # "Chevrolet Logan" y de ahi no se puede deducir nada.
        reales = [(ma, mo) for ma in marcas for mo in modelos
                  if mo in (veh.get(ma) or {})]
        union, sin_ficha = set(), []
        for ma, mo in reales:
            s = motores_de(mot, ma, mo, anos, canon)
            if s is None:
                sin_ficha.append('%s %s' % (ma, mo))
            else:
                union |= s

        # El cilindraje escrito en el nombre manda sobre la deduccion.
        delNombre = re.search(r'(\d\.\d{1,2})', p.get('nombre', ''))
        fuente = 'motorizaciones.json'
        if delNombre:
            filtrado = {v for v in union if v.startswith(delNombre.group(1) + ' ')}
            if filtrado:
                union = filtrado
                fuente = 'el cilindraje del nombre (%s)' % delNombre.group(1)

        if not union:
            sin_dato.append((p['ref'], p.get('nombre', '')[:46],
                             'sin ficha: ' + ', '.join(sin_ficha) if sin_ficha
                             else 'ningun vehiculo real declarado'))
            continue

        valores = sorted(union)
        igual = c.get('Motor') == valores
        print('  %-12s %-46s' % (p['ref'], p.get('nombre', '')[:46]))
        print('        %s%s' % ('ya estaba igual · ' if igual else '', ' | '.join(valores)))
        print('        de %s' % fuente)
        if not igual:
            c['Motor'] = valores
            tocados += 1

    print('\n  %d productos con Motor, %d saltados (su pieza no cambia con el motor)'
          % (tocados, saltados))
    if sin_dato:
        print('\n  %d que si dependen del motor pero no se pudo deducir:' % len(sin_dato))
        for ref, nombre, motivo in sin_dato:
            print('      %-12s %-46s %s' % (ref, nombre, motivo))

    if not args.ejecutar:
        print('\n  PLAN. Corre con --ejecutar para escribir el JSON.')
        return 0
    if tocados:
        with open(FUENTE, 'w', encoding='utf-8') as f:
            json.dump(datos, f, ensure_ascii=False, indent=2)
            f.write('\n')
        print('\n  escrito %s' % os.path.relpath(FUENTE, ROOT))
        print('  ahora: python3 scripts/crear-productos-prueba.py --ejecutar')
    return 0


if __name__ == '__main__':
    sys.exit(main())
