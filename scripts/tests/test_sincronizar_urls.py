"""
Tests de scripts/sincronizar-urls-vtex.py, sin red: el arbol de VTEX es falso.

    python -m unittest scripts/tests/test_sincronizar_urls.py -v
"""
import importlib.util
import os
import unittest
from collections import OrderedDict

SCRIPT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                      'sincronizar-urls-vtex.py')
_spec = importlib.util.spec_from_file_location('sincronizar_urls_vtex', SCRIPT)
sync = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(sync)

BASE = 'https://onewstore.vtexcommercestable.com.br'


def nodo(cid, ruta, hijos=()):
    return {'id': cid, 'name': ruta.rsplit('/', 1)[-1], 'url': BASE + ruta,
            'children': list(hijos)}


ARBOL = [nodo(1, '/carros', [
    nodo(2, '/carros/frenos', [
        nodo(3, '/carros/frenos/mordazas--calipers-'),
        nodo(4, '/carros/frenos/discos-de-freno'),
    ]),
])]


def registro(**extra):
    cats = OrderedDict([
        ('/carros', {'id': 1, 'nombre': 'Carros'}),
        ('/carros/frenos', {'id': 2, 'nombre': 'Frenos'}),
        ('/carros/frenos/mordazas-calipers', {'id': 3, 'nombre': 'Mordazas (calipers)'}),
        ('/carros/frenos/discos-de-freno', {'id': 4, 'nombre': 'Discos de freno'}),
    ])
    cats.update(extra)
    return OrderedDict([('_nota', 'x'), ('categorias', cats)])


class TestSincronizar(unittest.TestCase):
    def test_anade_la_url_de_vtex_por_id(self):
        nuevo, cambios, faltan = sync.sincronizar(registro(), ARBOL)
        cats = nuevo['categorias']
        self.assertEqual(cats['/carros/frenos/mordazas-calipers']['url'],
                         '/carros/frenos/mordazas--calipers-')
        self.assertEqual(cats['/carros/frenos/discos-de-freno']['url'],
                         '/carros/frenos/discos-de-freno')
        self.assertEqual(len(cambios), 4)
        self.assertEqual(faltan, [])

    def test_conserva_claves_orden_y_otros_campos(self):
        reg = registro()
        nuevo, _, _ = sync.sincronizar(reg, ARBOL)
        self.assertEqual(list(nuevo), ['_nota', 'categorias'])
        self.assertEqual(list(nuevo['categorias']), list(reg['categorias']))
        self.assertEqual(nuevo['categorias']['/carros']['nombre'], 'Carros')
        self.assertNotIn('url', reg['categorias']['/carros'], 'no muta la entrada')

    def test_segunda_corrida_sin_cambios(self):
        nuevo, _, _ = sync.sincronizar(registro(), ARBOL)
        _, cambios, _ = sync.sincronizar(nuevo, ARBOL)
        self.assertEqual(cambios, [])

    def test_id_que_no_esta_en_vtex_se_reporta(self):
        reg = registro(**{'/carros/frenos/viejo': {'id': 99, 'nombre': 'Viejo'}})
        nuevo, _, faltan = sync.sincronizar(reg, ARBOL)
        self.assertEqual(faltan, [('/carros/frenos/viejo', 99)])
        self.assertNotIn('url', nuevo['categorias']['/carros/frenos/viejo'])

    def test_ruta_en_minusculas_y_sin_barra_final(self):
        arbol = [nodo(1, '/Carros/')]
        reg = OrderedDict([('categorias', {'/carros': {'id': 1}})])
        nuevo, _, _ = sync.sincronizar(reg, arbol)
        self.assertEqual(nuevo['categorias']['/carros']['url'], '/carros')


if __name__ == '__main__':
    unittest.main()
