#!/usr/bin/env python3
"""Que el cazador de compatibilidades imposibles cace, y que no cace de mas.

Las dos mitades importan igual. Un validador que no detecta "Chevrolet Logan"
no sirve; uno que marca "Chevrolet Vitara" —que SI existe, porque media gama
de Suzuki se vendio aqui con el emblema de Chevrolet— es peor, porque enseña
al seller a ignorar los avisos.

    python3 scripts/tests/aplicaciones.test.py
"""
import importlib.util, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)

spec = importlib.util.spec_from_file_location(
    'validar', os.path.join(ROOT, 'scripts', 'validar-aplicaciones.py'))
V = importlib.util.module_from_spec(spec)
spec.loader.exec_module(V)

fallos = []


def ok(cond, que):
    print(('  verde ' if cond else '  ROJO  ') + que)
    if not cond:
        fallos.append(que)


base = V.base_vehiculos()
ok(len(base) > 40, 'la base tiene marcas (%d marcas, %d modelos)'
   % (len(base), sum(len(m) for m in base.values())))


def tipos(marcas, modelos, anos=None, anios=False):
    return [p for p in V.revisar('X', '', marcas, modelos, anos or [], base, anios)]


# --- 1. lo correcto no se marca -------------------------------------------
ok(tipos(['Chevrolet'], ['Aveo']) == [],
   'un producto de una marca y un modelo pasa limpio')

ok(tipos(['Chevrolet'], ['Aveo', 'Spark GT', 'Onix']) == [],
   'varios modelos de la MISMA marca pasan limpio')

# Los gemelos son el caso que mas facil se marca mal: el Vitara existe bajo
# Chevrolet y bajo Suzuki, asi que ninguna de las cuatro combinaciones es
# falsa y el validador tiene que callarse.
gemelo = tipos(['Chevrolet', 'Suzuki'], ['Vitara', 'Grand Vitara'])
ok(gemelo == [], 'los gemelos Chevrolet/Suzuki NO se marcan (%d avisos)' % len(gemelo))

# --- 2. el cruce se marca, y solo el cruce --------------------------------
cruce = tipos(['Chevrolet', 'Renault'], ['Aveo', 'Logan'])
imposibles = {(a, b) for t, a, b in cruce if t == 'par-imposible'}
ok(imposibles == {('Chevrolet', 'Logan'), ('Renault', 'Aveo')},
   'Chevrolet+Renault x Aveo+Logan marca exactamente los 2 pares falsos — %s'
   % sorted(imposibles))

ok(not any(t == 'par-imposible' and (a, b) in {('Chevrolet', 'Aveo'), ('Renault', 'Logan')}
           for t, a, b in cruce),
   'no marca los 2 pares que SI existen')

tres = tipos(['BMW', 'Mazda', 'Volkswagen'], ['Serie 1', 'Mazda 3', 'Gol'])
n = sum(1 for t, _, _ in tres if t == 'par-imposible')
ok(n == 6, '3 marcas x 3 modelos sin cruce real -> 6 pares falsos de 9 (son %d)' % n)

# --- 3. lo que no esta en la base -----------------------------------------
desc = tipos(['Marca Inventada'], ['Aveo'])
ok(any(t == 'marca-desconocida' for t, _, _ in desc), 'una marca que no existe se marca')
ok(any(t == 'modelo-suelto' for t, _, _ in desc),
   'un modelo que no cuelga de ninguna marca del producto se marca')

suelto = tipos(['Chevrolet'], ['Aveo', 'Hilux'])
ok(any(t == 'modelo-suelto' and b == 'Hilux' for t, _, b in suelto),
   'un modelo de otra marca metido en una sola marca se marca (Chevrolet + Hilux)')

# --- 4. los años -----------------------------------------------------------
rango = base['Chevrolet']['Onix']
antes = str(rango[0] - 6)
sinAnios = tipos(['Chevrolet'], ['Onix'], [antes], anios=False)
conAnios = tipos(['Chevrolet'], ['Onix'], [antes], anios=True)
ok(not any(t == 'anos-fuera' for t, _, _ in sinAnios),
   'sin --anos no se revisan los años')
ok(any(t == 'anos-fuera' for t, _, _ in conAnios),
   'con --anos, un Onix de %s (se hizo desde %d) se marca' % (antes, rango[0]))
ok(not any(t == 'anos-fuera' for t, _, _ in
           tipos(['Chevrolet'], ['Onix'], [str(rango[0]), str(rango[1])], anios=True)),
   'con --anos, los años dentro de produccion no se marcan')

# --- 5. el archivo de prueba de verdad -------------------------------------
# No se exige que este limpio: hoy no lo esta, y arreglarlo es una decision
# de catalogo. Lo que se exige es que el validador lo VEA.
reales = list(V.de_prueba())
rotos = [r for r in reales
         if any(t == 'par-imposible' for t, _, _ in V.revisar(r[0], r[1], r[2], r[3], r[4], base, False))]
ok(len(reales) > 20, 'productos-prueba.json tiene productos (%d)' % len(reales))
ok(len(rotos) > 0,
   'y el validador ve los que estan rotos: %s' % ', '.join(r[0] for r in rotos))

print()
if fallos:
    print('%d ROJO' % len(fallos))
    sys.exit(1)
print('TODO VERDE')
