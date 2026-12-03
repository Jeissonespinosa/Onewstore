#!/usr/bin/env python3
"""Los iconos de docs/iconos/: que llenen su caja y que no queden negros.

    python3 scripts/tests/iconos.test.py

POR QUE EXISTE. En una misma sesion dos fallos distintos salieron de no
medir un SVG, y los dos se vieron en la tienda:

  1. EL LIENZO. Los PDF de origen vienen en 160x160 con el dibujo ocupando
     solo el 53-56% del ancho. Puesto a 30 px se veia de 17, y parecia
     diminuto al lado de la hamburguesa. El numero estaba bien; lo que
     sobraba era margen vacio. No se nota mirando el archivo: se nota
     midiendo la caja del dibujo contra el viewBox.

  2. LAS LINEAS. Varias rutas no traian atributo "fill", y en SVG eso es
     NEGRO por omision. Al recolorear solo #000000 la moto y los signos "+"
     se quedaron negros mientras el circulo ya era rojo. Tampoco se ve
     leyendo el SVG: hay que buscar las rutas SIN color declarado.

Wilbis lo pidio explicito: "cada vez que modifiquemos una imagen valida bien
las lineas y el espacio que ocupa cada una de ellas". Esto es eso, medido.
"""
import glob
import os
import re
import sys
import unittest

try:
    import fitz  # PyMuPDF
except ImportError:
    fitz = None

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ICONOS = sorted(glob.glob(os.path.join(REPO, 'docs', 'iconos', '**', '*.svg'),
                          recursive=True))

ROJO = '#FF371E'
# Cuanto del lienzo tiene que ocupar el dibujo. Por debajo de esto el icono
# se ve mas chico de lo que dice su medida.
MINIMO_OCUPADO = 0.88


def caja_del_dibujo(ruta):
    """La caja que de verdad ocupan los trazos, y el lienzo declarado."""
    doc = fitz.open(stream=open(ruta, 'rb').read(), filetype='svg')
    pag = doc[0]
    dibujos = pag.get_drawings()
    if not dibujos:
        doc.close()
        return None, pag.rect
    caja = dibujos[0]['rect']
    for d in dibujos[1:]:
        caja |= d['rect']
    lienzo = pag.rect
    doc.close()
    return caja, lienzo


class TestIconos(unittest.TestCase):

    def setUp(self):
        if fitz is None:
            self.skipTest('falta PyMuPDF (import fitz) para medir los SVG')
        if not ICONOS:
            self.skipTest('no hay iconos en docs/iconos/')

    def test_el_dibujo_llena_su_lienzo(self):
        """Nada de margen vacio: 30 px de caja tienen que ser 30 px de dibujo.

        Un icono con el dibujo al 56% de su lienzo se ve a la mitad de lo
        que mide, y la correccion natural —subir el tamaño— descuadra la
        maqueta de alrededor en vez de arreglar el icono.
        """
        malos = []
        for f in ICONOS:
            caja, lienzo = caja_del_dibujo(f)
            if caja is None:
                malos.append((os.path.basename(f), 'sin trazos'))
                continue
            ancho = caja.width / lienzo.width if lienzo.width else 0
            alto = caja.height / lienzo.height if lienzo.height else 0
            # Basta con que llene UNA de las dos: un icono apaisado (el carro
            # de linea, 133x41) llena el ancho y no tiene por que llenar el alto.
            if max(ancho, alto) < MINIMO_OCUPADO:
                malos.append((os.path.basename(f),
                              'ocupa %.0f%% x %.0f%% del lienzo' % (ancho * 100, alto * 100)))
        self.assertEqual(
            malos, [],
            'Iconos con margen vacio de sobra (se veran mas chicos de lo que miden):\n'
            + '\n'.join('  %s: %s' % x for x in malos))

    def test_ninguna_linea_queda_negra(self):
        """Toda ruta declara su color.

        Una <path> sin fill ni stroke se pinta NEGRA. Es el fallo que dejo la
        moto en negro dentro de un circulo ya rojo, sin que nada avisara.
        """
        malos = []
        for f in ICONOS:
            s = open(f, encoding='utf-8').read()
            # El <path> del clipPath no se pinta: no cuenta.
            cuerpo = re.sub(r'<defs>.*?</defs>', '', s, flags=re.S)
            for m in re.finditer(r'<path\b[^>]*/?>', cuerpo):
                t = m.group(0)
                if 'fill=' not in t and 'stroke=' not in t:
                    malos.append((os.path.basename(f), t[:70]))
        self.assertEqual(
            malos, [],
            'Rutas sin color declarado: SVG las pinta NEGRAS.\n'
            + '\n'.join('  %s: %s' % x for x in malos))

    def test_los_colores_son_los_de_la_marca(self):
        """Ni negro suelto ni grises de relleno del PDF.

        El rojo es #FF371E. El blanco es el INTERIOR del trazo y se queda.
        Lo que no puede quedar es un #000000 que se escapo del recoloreado,
        ni los casi-blancos (#fefefe, #fdfdfd) ni el gris #a0a0a2 que traian
        los PDF y que a 24 px se leen como suciedad.
        """
        permitidos = {ROJO.lower(), '#ffffff', '#fff'}
        malos = []
        for f in ICONOS:
            s = open(f, encoding='utf-8').read()
            for c in set(re.findall(r'(?:fill|stroke)="(#[0-9a-fA-F]{3,6})"', s)):
                if c.lower() not in permitidos:
                    malos.append((os.path.basename(f), c))
        self.assertEqual(
            malos, [],
            'Colores que no son los de la marca:\n'
            + '\n'.join('  %s: %s' % x for x in malos))

    def test_el_svg_declara_su_tamano(self):
        """width y height, no solo viewBox.

        Safari viejo no deduce la proporcion del viewBox: resuelve
        "height: auto" a 0 y el dibujo desaparece. Ya paso con el logo del
        splash, que en celular no animaba porque no se veia.
        """
        malos = [os.path.basename(f) for f in ICONOS
                 if not (re.search(r'<svg[^>]*\swidth="', open(f, encoding='utf-8').read())
                         and re.search(r'<svg[^>]*\sheight="', open(f, encoding='utf-8').read()))]
        self.assertEqual(
            malos, [],
            'SVG sin width/height: Safari viejo los resuelve a 0 y no se ven:\n  '
            + '\n  '.join(malos))


if __name__ == '__main__':
    unittest.main(verbosity=2)
