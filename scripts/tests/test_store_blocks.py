"""
Validador estatico del theme: grafo de bloques, rutas, interfaces y CSS.

No necesita VTEX ni red: parsea todos los store/**/*.json(c) (quitando
comentarios), construye el grafo de referencias (children / blocks / props
que apuntan a bloques) y comprueba invariantes que `vtex link` solo
detecta tarde (o nunca, como los links rotos en markdown).

Cada test lleva: SUPUESTO, ENTRADA, HOY, ESPERADO. Los bloques HOY/ESPERADO documentan el defecto que cada test cubre.

Correr:
    python3 -m pytest scripts/tests/test_store_blocks.py -v
    python3 -m unittest scripts/tests/test_store_blocks.py -v
"""
import glob
import json
import os
import re
import sys
import unittest
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _sandbox import REPO, load_jsonc  # noqa: E402

BLOCK_FILES = sorted(glob.glob(os.path.join(REPO, 'store', 'blocks.jsonc')) +
                     glob.glob(os.path.join(REPO, 'store', 'blocks', '**', '*.json*'), recursive=True))
CSS_FILES = sorted(glob.glob(os.path.join(REPO, 'styles', 'css', '**', '*.css'), recursive=True))

def catalog_paths():
    """Rutas de categorias marcadas "catalogo": true en el arbol: las sirve VTEX
    como pagina nativa de categoria, por eso no estan en routes.json (el
    generador tampoco las cuenta como enlaces rotos). Se hereda hacia abajo."""
    import unicodedata

    def slug(texto):
        t = unicodedata.normalize('NFKD', texto).encode('ascii', 'ignore').decode().lower()
        return re.sub(r'[^a-z0-9]+', '-', t).strip('-')

    with open(os.path.join(REPO, 'catalogo', 'estructura-categorias-v2.json'), encoding='utf-8') as fh:
        tree = json.load(fh)
    out = set()
    for dept, sec in (('Carros', 'carros'), ('Motos', 'motos'), ('Herramientas', 'herramientas')):
        for m in tree.get(dept, []):
            mpath = '/%s/%s' % (sec, m.get('slug') or slug(m['nombre']))
            macro_cat = bool(m.get('catalogo'))
            if macro_cat:
                out.add(mpath)
            for s in m['subs']:
                if s.get('nombre') is None:
                    continue
                spath = '%s/%s' % (mpath, s.get('slug') or slug(s['nombre']))
                sub_cat = macro_cat or bool(s.get('catalogo'))
                if sub_cat:
                    out.add(spath)
                    if s.get('vitrina') != 'filtros':
                        out.update('%s/%s' % (spath, slug(t)) for t in s['tipos'])
    return out


# Interfaces nativas de las apps declaradas en manifest.json que el theme
# usa SIN declararlas (sin '#'). Lista blanca mantenida a mano: si aparece
# una nueva, o se agrega aqui o es un typo.
NATIVE_INTERFACES = {
    # vtex.store
    'store.home', 'store.custom', 'store.search', 'store.product', 'store.account', 'store.login',
    'store.orderplaced', 'store.not-found', 'store.product-review-form', 'challenge.profile',
    'header', 'header.full', 'footer', 'my-account', 'login', 'login-content', 'telemarketing',
    # store-header / footer
    'header-layout.desktop', 'header-layout.mobile', 'footer-layout.desktop', 'footer-layout.mobile',
    'accepted-payment-methods', 'logo',
    # layouts
    'flex-layout.row', 'flex-layout.col', 'sticky-layout', 'stack-layout', 'responsive-layout.desktop',
    'responsive-layout.mobile', 'condition-layout.product', 'modal-trigger', 'modal-layout',
    'modal-header', 'modal-content', 'modal-actions', 'disclosure-layout', 'disclosure-layout-group',
    'disclosure-trigger', 'disclosure-content', 'disclosure-state-indicator', 'slider-layout',
    'list-context.product-list',
    # store-components / rich-text / image / icons / link / video
    'rich-text', 'image', 'video', 'search-bar', 'product-images', 'product-description',
    'product-name', 'product-brand', 'sku-selector', 'shipping-simulator', 'availability-subscriber',
    'share', 'product-separator', 'product-installments', 'icon-caret', 'icon-expand', 'icon-grid',
    'icon-inline-grid', 'link.product', 'vtex.store-components:product-name',
    'vtex.store-components:product-brand', 'product-specification-badges', 'product-bookmark',
    'product-questions-and-answers', 'product-rating-summary', 'product-rating-inline',
    'product-review-form', 'shelf.relatedProducts', 'product-identifier.product', 'product-quantity',
    'product-assembly-options', 'assembly-option-input-values', 'assembly-option-item-quantity-selector',
    'assembly-option-item-image', 'assembly-option-item-name', 'assembly-option-item-price',
    'assembly-option-item-children-description', 'assembly-option-item-customize',
    # product-summary / price
    'product-summary.shelf', 'product-summary-image', 'product-summary-name', 'product-summary-space',
    'product-summary-sku-selector', 'product-summary-quantity', 'product-list-price',
    'product-selling-price', 'product-price-savings', 'product-installments',
    # search-result
    'search-result-layout', 'search-result-layout.desktop', 'search-result-layout.mobile',
    'search-result-layout.customQuery', 'search-not-found-layout', 'search-content', 'gallery',
    'gallery-layout-switcher', 'gallery-layout-option', 'not-found', 'filter-navigator.v3',
    'order-by.v2', 'total-products.v2', 'search-title.v2', 'search-fetch-more', 'search-fetch-previous',
    'breadcrumb', 'breadcrumb.search',
    # minicart / cart
    'minicart.v2', 'minicart-base-content', 'minicart-empty-state', 'minicart-product-list',
    'minicart-summary', 'minicart-checkout-button', 'product-list', 'add-to-cart-button',
    # gifts / highlights / specifications / form
    'product-gifts', 'product-gift-list', 'gift-name', 'gift-description', 'gift-image', 'gift-text',
    'vtex.product-highlights@2.x:product-highlights', 'product-highlight-wrapper',
    'product-highlight-text', 'product-specification-group', 'product-specification',
    'product-specification-values', 'product-specification-text', 'form', 'form-success',
    'form-input.text', 'form-input.textarea', 'form-submit',
    # order-placed
    'order-placed', 'op-header', 'op-order', 'op-section', 'op-summary-section', 'op-bank-invoice-section',
    'op-confirmation-icon', 'op-confirmation-title', 'op-confirmation-message', 'op-print-button',
    'op-notices', 'op-order-split-notice', 'op-order-customer', 'op-order-takeaway-packages',
    'op-order-total', 'op-order-number', 'op-order-datetime', 'op-order-seller', 'op-order-options',
    'op-order-payment', 'op-order-pickup-packages', 'op-order-delivery-packages',
}

BLOCK_REF = re.compile(r'^[a-z][A-Za-z0-9.\-:@]*(#[\w\-]+)?$')


def load_theme():
    """Devuelve (defs, refs): defs[id] = [archivos]; refs = [(id_referenciado, desde, archivo)]."""
    defs, refs = defaultdict(list), []
    for f in BLOCK_FILES:
        data = load_jsonc(f)
        rel = os.path.relpath(f, REPO)
        for bid, body in data.items():
            defs[bid].append(rel)
            for key in ('children', 'blocks'):
                for c in (body.get(key) or []):
                    refs.append((c, bid, rel))
            props = body.get('props') or {}
            for pk, pv in props.items():
                if pk in ('Then', 'Else', 'GridSummary', 'ListSummary', 'Show', 'Hide') and isinstance(pv, str):
                    refs.append((pv, '%s.props.%s' % (bid, pk), rel))
            if isinstance(body.get('parent'), dict):
                for pv in body['parent'].values():
                    refs.append((pv, '%s.parent' % bid, rel))
    return defs, refs


def routes():
    with open(os.path.join(REPO, 'store', 'routes.json'), encoding='utf-8') as fh:
        return json.load(fh)


def manifest():
    with open(os.path.join(REPO, 'manifest.json'), encoding='utf-8') as fh:
        return json.load(fh)


class TestBloques(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.defs, cls.refs = load_theme()

    def test_todos_los_jsonc_parsean(self):
        for f in BLOCK_FILES:
            load_jsonc(f)  # lanza si hay coma final u otro error

    def test_sin_ids_duplicados_entre_archivos(self):
        """El builder toma el ultimo en silencio: dos definiciones del mismo id es un bug."""
        dups = {k: v for k, v in self.defs.items() if len(v) > 1}
        self.assertEqual(dups, {})

    def test_referencias_resuelven_a_bloque_definido_o_interfaz_nativa(self):
        """Cada children/blocks debe existir en el theme o ser interfaz nativa conocida."""
        bad = []
        # Interfaces propias declaradas en store/interfaces.json: se pueden usar sin '#'.
        with open(os.path.join(REPO, 'store', 'interfaces.json'), encoding='utf-8') as fh:
            propias = set(json.load(fh))
        for ref, src, f in self.refs:
            if ref in self.defs:
                continue
            base = ref.split('#')[0]
            if base in NATIVE_INTERFACES or base in propias:
                continue
            bad.append((ref, src, f))
        self.assertEqual(bad, [], 'referencias a interfaces desconocidas (typo o app sin declarar)')

    def test_referencias_tienen_forma_de_id(self):
        bad = [(r, s) for r, s, _ in self.refs if not BLOCK_REF.match(r)]
        self.assertEqual(bad, [])

    def test_store_custom_tiene_ruta_y_viceversa(self):
        r = routes()
        customs = [k for k in self.defs if k.startswith('store.custom#')]
        self.assertEqual(sorted(k for k in customs if k not in r), [], 'store.custom sin ruta')
        self.assertEqual(sorted(k for k in r if k not in self.defs), [], 'ruta sin bloque')

    def test_rutas_bien_formadas_y_unicas(self):
        r = routes()
        paths = Counter(v.get('path') for v in r.values())
        self.assertEqual([p for p, c in paths.items() if c > 1], [], 'paths duplicados')
        for k, v in r.items():
            self.assertIn('path', v, k)
            self.assertTrue(v['path'].startswith('/'), k)
            self.assertFalse(v['path'].endswith('/') and v['path'] != '/', 'barra final en %s' % k)
            self.assertNotIn('//', v['path'], k)
            self.assertNotRegex(v['path'], r'[A-Z\s]', 'mayusculas o espacios en %s' % k)

    def test_links_internos_apuntan_a_la_categoria_correcta(self):
        """
        SUPUESTO: los CTA del hero apuntan a la categoria que anuncian.
        ENTRADA: hero-slider.jsonc, rich-text#rx-carros-slide-1-cta1 = '[Ver baterías](/carros/electrico-y-electronico)'.
        HOY: cambios-v3.txt movio Baterias a macro propia (/carros/baterias, existe en
             routes.json) pero el slide sigue enviando a Electrico y electronico.
        ESPERADO: '[Ver baterías](/carros/baterias)'.
        """
        hero = load_jsonc(os.path.join(REPO, 'store', 'blocks', 'home', 'hero-slider.jsonc'))
        self.assertEqual(hero['rich-text#rx-carros-slide-1-cta1']['props']['text'],
                         '[Ver baterías](/carros/baterias)')

    def test_links_markdown_e_image_link_apuntan_a_rutas_existentes(self):
        """Todo [texto](/path) e image.link.url interno debe llevar a una pagina real.

        OJO CON LAS CATEGORIAS. Una pagina de categoria existe de dos maneras:
        como ruta en store/routes.json, o porque la categoria esta en el
        catalogo de VTEX y la sirve VTEX sola (gen-categorias.py no genera
        ruta para esas, van marcadas "catalogo": true en el arbol). Mirando
        solo routes.json, las 33 macros que sirve VTEX —/carros/frenos,
        /motos/llantas-y-rines...— salian como rotas estando perfectamente
        vivas, y un test que grita en 33 enlaces buenos tapa el malo: el
        enlace muerto de verdad que habia (/contact-us en los landings) lo
        cazo el validador de gen-categorias.py, no este.

        react/cris-index.json trae el path de TODOS los nodos del arbol, los
        sirva quien los sirva, asi que es la lista buena.

        Release resolvio lo mismo por otro lado, con catalog_paths(), que lee
        las categorias marcadas "catalogo": true. Se usan LAS DOS: cubren el
        mismo caso por caminos distintos y la union solo puede quitar falsos
        positivos, que es justo lo que este test necesita para que el enlace
        roto de verdad no se pierda entre 33 gritos.
        """
        with open(os.path.join(REPO, 'react', 'cris-index.json'), encoding='utf-8') as fh:
            del_arbol = {n['path'] for n in json.load(fh)['nodos']}
        known = (set(v['path'] for v in routes().values()) | del_arbol
                 | catalog_paths() | {'/', '/{slug}/p'})
        bad = []
        for f in BLOCK_FILES:
            for bid, body in load_jsonc(f).items():
                props = body.get('props') or {}
                links = []
                if isinstance(props.get('text'), str):
                    links += re.findall(r'\]\(([^)]*)\)', props['text'])
                if isinstance(props.get('link'), dict) and props['link'].get('url'):
                    links.append(props['link']['url'])
                if isinstance(props.get('href'), str):
                    links.append(props['href'])
                for u in links:
                    if u.startswith(('http', '#', 'mailto:', 'tel:')):
                        continue
                    # Se compara la RUTA sola: ni la query ni el ancla
                    # cambian a que pagina lleva el enlace. Los enlaces de
                    # politicas del footer (/politicas#devoluciones) son
                    # anclas dentro de /politicas, que si existe; sin
                    # recortar el '#' salian los cinco como rotos, y un test
                    # que grita en cinco enlaces buenos tapa el malo.
                    ruta = u.split('?')[0].split('#')[0]
                    if ruta not in known:
                        bad.append((u, bid, os.path.relpath(f, REPO)))
        self.assertEqual(bad, [])

    def test_nada_de_otra_tienda(self):
        """
        SUPUESTO: el theme es de Repuestox y no sirve nada de otra tienda.
        ENTRADA: todos los store/blocks/**.json(c), en cualquier prop de texto.
        ESPERADO: ni el nombre ni los assets de otra tienda.

        POR QUE EXISTE. El theme nacio de un andamio de Coexito y se quedaron
        vivas 7 rutas /linea-productos/* que decian "En Coexito te ofrecemos",
        con el claim "+65 años en el mercado" —que es la historia de ellos, no
        la nuestra— y con las 7 imagenes de heroe servidas desde
        coexitoestaticas.vtexassets.com, el CDN del otro. Se borraron en el
        commit que trajo esta prueba.

        Se mira TODA prop de texto, no solo "text": la que mas dolia era un
        "src". Un nombre se ve leyendo la pagina; un dominio ajeno en un src
        no lo ve nadie hasta que el otro borra el archivo.
        """
        ajeno = re.compile(r'co[eé]xito', re.I)
        hits = []

        def mirar(bid, valor, camino):
            if isinstance(valor, str):
                if ajeno.search(valor):
                    hits.append((bid, camino, valor[:120]))
            elif isinstance(valor, dict):
                for k, v in valor.items():
                    mirar(bid, v, camino + '.' + str(k))
            elif isinstance(valor, list):
                for i, v in enumerate(valor):
                    mirar(bid, v, camino + '[%d]' % i)

        for f in BLOCK_FILES:
            for bid, body in load_jsonc(f).items():
                mirar(bid, body, os.path.relpath(f, REPO))
        self.assertEqual(hits, [])

    def test_assets_de_otro_tenant_de_vtex(self):
        """
        SUPUESTO: ninguna imagen del theme se sirve desde el VTEX de otra tienda.
        ENTRADA: todos los "src" de los bloques que apunten a un host de VTEX.
        ESPERADO: 0.

        Habia 18. Diecisiete desde coexitoestaticas.vtexassets.com — 7 heroes
        de /linea-productos y 10 logos de marca en los landings — y una desde
        storecomponents.vteximg.com.br, la tienda de ejemplo del theme base,
        en /about-us. Se fueron con las paginas que las usaban.

        POR QUE SOLO HOSTS DE VTEX. YouTube, Unsplash o simpleicons son
        terceros y son una decision aparte. El VTEX de OTRA tienda no: es una
        cuenta ajena que podemos perder de un dia para otro, y mientras tanto
        estamos publicando sus archivos como si fueran nuestros.
        """
        de_vtex = ('vtexassets.com', 'vteximg.com.br', 'vtexcommercestable.com.br')
        nuestros = ('onewstore', 'repuestox')
        malos = []
        for f in BLOCK_FILES:
            for bid, body in load_jsonc(f).items():
                src = (body.get('props') or {}).get('src')
                if not isinstance(src, str) or not src.startswith('http'):
                    continue
                host = src.split('/')[2]
                if any(v in host for v in de_vtex) and not any(n in host for n in nuestros):
                    malos.append((os.path.relpath(f, REPO), bid, host))
        self.assertEqual(malos, [])

    # Sin el prefijo ROJO_HOY: release arreglo el defecto que lo tenia en rojo
    # (la blockClass repuestoxSplitSlotCopyCenter, que no tenia CSS, se quito
    # de repuestox-home.json). Comprobado que ese arreglo sobrevive al merge.
    def test_blockclass_tiene_css(self):
        """
        SUPUESTO: todo blockClass usado en bloques rx*/repuestox* tiene al menos una regla CSS.
        ENTRADA: repuestox-home.json, flex-layout.col#repuestox-split-herramientas-copy-slot
                 blockClass ["repuestoxSplitSlotCopy", "repuestoxSplitSlotCopyCenter"].
        HOY: no existe ningun selector --repuestoxSplitSlotCopyCenter; el centrado se hace
             por otro camino (.flexRowContent--repuestoxToolsHero ...) y la clase es ruido
             que sugiere un CSS que no esta.
        ESPERADO: cada blockClass tiene CSS o se elimina.
        """
        css = '\n'.join(open(f, encoding='utf-8').read() for f in CSS_FILES)
        # Cris reemplazo al selector de vehiculo: sus clases viven ahi.
        js = open(os.path.join(REPO, 'react', 'Cris.js'), encoding='utf-8').read()
        missing = set()
        for f in BLOCK_FILES:
            for bid, body in load_jsonc(f).items():
                bc = (body.get('props') or {}).get('blockClass')
                for c in (bc if isinstance(bc, list) else [bc]):
                    if not c or not c.startswith(('rx', 'repuestox')):
                        continue
                    if ('--%s' % c) not in css and c not in js:
                        missing.add((c, bid))
        self.assertEqual(sorted(missing), [])


class TestInterfaces(unittest.TestCase):
    def test_interfaces_json_apunta_a_componentes_existentes_y_viceversa(self):
        with open(os.path.join(REPO, 'store', 'interfaces.json'), encoding='utf-8') as fh:
            ifaces = json.load(fh)
        react_dir = os.path.join(REPO, 'react')
        # Un componente de VTEX empieza por mayuscula (Cris.js, VehiculoHeader.js);
        # lo que empieza en minuscula es un modulo auxiliar que importan los
        # componentes (vehiculo.js: el almacen del vehiculo guardado) y no
        # necesita interfaz. Sin esta distincion, cualquier helper que se
        # extraiga para no duplicar codigo rompe la prueba.
        comps = {os.path.splitext(f)[0] for f in os.listdir(react_dir)
                 if f.endswith(('.js', '.jsx', '.tsx', '.ts'))
                 and not f.startswith(('jest', 'setup'))
                 and f[:1].isupper()}
        for name, spec in ifaces.items():
            self.assertIn(spec['component'], comps, 'interfaz %s -> componente inexistente' % name)
        declared = {spec['component'] for spec in ifaces.values()}
        self.assertEqual(sorted(comps - declared), [], 'componentes en react/ sin interfaz')

    def test_bloques_custom_usan_interfaces_declaradas(self):
        with open(os.path.join(REPO, 'store', 'interfaces.json'), encoding='utf-8') as fh:
            ifaces = set(json.load(fh))
        defs, refs = load_theme()
        used = {r.split('#')[0] for r, _, _ in refs} | {d.split('#')[0] for d in defs}
        self.assertTrue(ifaces <= used, 'interfaces declaradas y nunca usadas: %s' % (ifaces - used))

    def test_manifest_declara_deps_del_componente(self):
        deps = manifest()['dependencies']
        for app in ('vtex.render-runtime', 'vtex.css-handles', 'vtex.search-graphql'):
            self.assertIn(app, deps)
        self.assertEqual(manifest()['builders'].get('react'), '3.x')

    def test_readme_no_dice_que_no_hay_react(self):
        """
        SUPUESTO: el README describe el repo.
        HOY: README.md: 'No hay código React ni build de Node' y builders sin 'react 3.x',
             pero existe react/VehicleSelector.js y manifest.json declara react 3.x.
        """
        readme = open(os.path.join(REPO, 'README.md'), encoding='utf-8').read()
        self.assertNotIn('No hay código React', readme)
        self.assertIn('react 3.x', readme)


class TestCss(unittest.TestCase):

    def test_sin_selectores_de_tipo(self):
        """Ningun selector de CSS puede nombrar una etiqueta HTML.

        POR QUE EXISTE. El linter de VTEX trata los selectores de tipo como
        deprecados y NO avisa: tumba el build entero con "App build failed:
        Usage of deprecated CSS selectors". Ya costo dos veces:

          1. from/to dentro de un @keyframes —son palabras clave, pero el
             linter las cuenta como etiquetas—; se paso a 0%/100%.
          2. "> div:nth-child(1)" para repartir las columnas del footer; sin
             el "div" selecciona lo mismo y compila.

        Y las dos veces el fallo llego por el log de vtex link varios
        minutos despues, con la tienda sirviendo la version anterior. Esto
        lo caza antes de linkear.
        """
        # Etiquetas que de verdad aparecerian en este theme. La lista corta
        # a proposito: se busca el error comun, no escribir un parser.
        etiquetas = (r'a|p|div|span|ul|ol|li|img|svg|button|input|label|table|'
                     r'tr|td|th|h1|h2|h3|h4|h5|h6|section|article|header|footer|'
                     r'nav|main|aside|form|from|to')
        # Una etiqueta al principio de un selector, o detras de un
        # combinador (espacio, >, +, ~), y no pegada a . # - _ ni dentro de
        # una palabra.
        patron = re.compile(
            r'(?:^|[\s>+~,])(' + etiquetas + r')(?=[\s.:,{>+~\[]|$)',
            re.MULTILINE)
        # vtex.login.css queda fuera, y no por comodidad: el propio build
        # lo dice en cada corrida —"CSS validation was skipped for the
        # following apps because of their current major version:
        # vtex.login@2.x"—, asi que sus 5 selectores de tipo no tumban nada
        # HOY. El mismo aviso agrega "Don't rely on this behavior when
        # updating to a newer major version": el dia que login suba de
        # mayor, hay que quitar esta excepcion y arreglarlos. Son
        # .box input, dos searchBar input y dos svg.
        EXENTOS = {'vtex.login.css'}
        malos = []
        for f in CSS_FILES:
            if os.path.basename(f) in EXENTOS:
                continue
            texto = open(f, encoding='utf-8').read()
            # Fuera los comentarios: ahi se habla de etiquetas sin que sean
            # selectores.
            texto = re.sub(r'/\*.*?\*/', '', texto, flags=re.S)
            for linea in texto.split('\n'):
                cuerpo = linea.strip()
                # Solo lineas de SELECTOR: las de propiedad llevan ':' y ';'
                # y no abren bloque.
                if not cuerpo or cuerpo.startswith('@') or cuerpo.startswith('}'):
                    continue
                if not (cuerpo.endswith('{') or cuerpo.endswith(',')):
                    continue
                for m in patron.finditer(cuerpo):
                    malos.append((os.path.relpath(f, REPO), cuerpo[:70], m.group(1)))
        self.assertEqual(
            malos, [],
            'Selectores de tipo: el build de VTEX falla con ellos.\n' +
            '\n'.join('%s: %s  -> "%s"' % x for x in malos))
    # Sin ROJO_HOY: el handle de telemarketing ya esta en 2-x. Lo corrigieron
    # las dos ramas por separado, release en el #7 y esta al revisar los
    # componentes nuevos.
    def test_versiones_de_handles_coinciden_con_manifest(self):
        """
        SUPUESTO: los selectores :global(.vtex-<app>-<major>-x-...) usan el major del manifest.
        ENTRADA: todos los styles/css/*.css contra manifest.json.
        ANTES: vtex.login.css usaba .vtex-telemarketing-1-x-container con el manifest
             declarando 2.x, asi que la regla que oculta la barra en el home no
             apuntaba a nada. Corregido; el test se queda para que no vuelva.
        ESPERADO: majors del CSS == majors del manifest.
        """
        deps = manifest()['dependencies']
        majors = {app.replace('vtex.', ''): v.split('.')[0] for app, v in deps.items()}
        bad = []
        for f in CSS_FILES:
            for m in re.finditer(r'vtex-([a-z][a-z-]*?)-(\d+)-x', open(f, encoding='utf-8').read()):
                app, major = m.group(1), m.group(2)
                if app in majors and majors[app] != major:
                    bad.append((os.path.relpath(f, REPO), m.group(0), 'manifest=%s.x' % majors[app]))
        self.assertEqual(sorted(set(bad)), [])

    def test_tokens_rx_definidos_donde_siempre_cargan(self):
        """
        SUPUESTO: var(--rx-*) esta definido en toda pagina donde se usa.
        ENTRADA: los tokens --rx-* se definen en styles/css/vtex.login.css (:global(html)).
        POR QUE AHI: el builder de VTEX rechaza :global(html) en cualquier otro override
             ("Global selector ... :global(html)", probado en vtex.store-header.css) y solo
             se salta la validacion para vtex.login@2.x. Mover los tokens no es una opcion.
        RIESGO: VTEX inyecta el override de una app solo cuando esa app renderiza en la
             pagina. Si el bloque `login` desaparece de alguno de los dos headers, todos los
             padding: 0 var(--rx-gutter), color: var(--rx-ink), etc. quedan invalidos.
        ESPERADO: (1) todo token usado esta definido en el propio archivo, en un override
             siempre presente o en vtex.login.css; (2) `login` es alcanzable desde
             header-layout.desktop y header-layout.mobile (la condicion que lo mantiene cargado).
        """
        defs_by_file = defaultdict(set)
        uses_by_file = defaultdict(set)
        for f in CSS_FILES:
            txt = open(f, encoding='utf-8').read()
            rel = os.path.relpath(f, REPO).replace(os.sep, '/')
            defs_by_file[rel] |= set(re.findall(r'(--rx-[a-z0-9-]+)\s*:', txt))
            uses_by_file[rel] |= set(re.findall(r'var\((--rx-[a-z0-9-]+)', txt))
        always = (defs_by_file['styles/css/vtex.store-header.css']
                  | defs_by_file['styles/css/vtex.flex-layout.css']
                  | defs_by_file['styles/css/vtex.login.css'])
        bad = {}
        for rel, uses in uses_by_file.items():
            missing = {u for u in uses if u not in defs_by_file[rel] and u not in always
                       and not u.startswith(('--rx-cols', '--rx-gap'))}
            if missing:
                bad[rel] = sorted(missing)
        self.assertEqual(bad, {})

        blocks = load_jsonc(os.path.join(REPO, 'store', 'blocks', 'header', 'header.jsonc'))

        def reaches_login(start, seen=()):
            if start == 'login':
                return True
            body = blocks.get(start) or {}
            kids = list(body.get('children') or []) + list(body.get('blocks') or [])
            return any(k not in seen and reaches_login(k, seen + (start,)) for k in kids)

        for layout in ('header-layout.desktop', 'header-layout.mobile'):
            self.assertTrue(reaches_login(layout),
                            '%s ya no incluye el bloque login: los tokens --rx-* dejarian de cargarse' % layout)

    def test_sin_bloques_de_reglas_duplicados(self):
        """
        SUPUESTO: cada selector se declara una vez por archivo.
        HOY: vtex.flex-layout.css repite completos los bloques 'FILTRO Y LISTADO' y
             'FILTROS' (rxFilterbar, rxFBody, rxFSide, rxFVehicleM, rxToolsSearch...) dos
             veces (~lineas 1005-1200 y 1290-1500): 40 selectores duplicados, el segundo
             pisa al primero y cualquier ajuste en uno se pierde.
        ESPERADO: sin selectores duplicados (a nivel raiz, fuera de @media).
        """
        f = os.path.join(REPO, 'styles', 'css', 'vtex.flex-layout.css')
        txt = re.sub(r'/\*.*?\*/', '', open(f, encoding='utf-8').read(), flags=re.S)
        # solo bloques de nivel raiz (fuera de @media)
        depth, sel, selectors, i = 0, '', [], 0
        while i < len(txt):
            c = txt[i]
            if c == '{':
                if depth == 0 and not sel.strip().startswith('@'):
                    selectors.append(' '.join(sel.split()))
                depth += 1
                sel = ''
            elif c == '}':
                depth -= 1
                sel = ''
            elif depth == 0:
                sel += c
            i += 1
        dups = sorted(s for s, n in Counter(selectors).items() if n > 1)
        self.assertEqual(dups, [])

    def test_css_de_bloques_eliminados(self):
        """
        SUPUESTO: no hay CSS para bloques que ya no existen.
        HOY: header/category-menu.json, footer/menu.json y home/deals.json se borraron pero
             siguen .flexCol--headerNavLinks (store-header.css: ademas es un handle de
             flex-layout, nunca matchea con el prefijo vtex-store-header), .flexRow--deals,
             .container--deals, .row--menu-row, :global(.vtex-menu-2-x-...).
        ESPERADO: cero reglas para blockClass que ningun bloque usa.
        """
        used = set()
        for f in BLOCK_FILES:
            for body in load_jsonc(f).values():
                bc = (body.get('props') or {}).get('blockClass')
                for c in (bc if isinstance(bc, list) else [bc]):
                    if c:
                        used.add(c)
        orphans = set()
        for f in CSS_FILES:
            for m in re.finditer(r'\.[A-Za-z][\w]*--([A-Za-z][\w]*)', open(f, encoding='utf-8').read()):
                cls = m.group(1)
                if cls in ('stuck', 'sticky-header', 'isActive', 'selected', 'list', 'summary'):
                    continue
                if cls not in used and cls.split('--')[0] not in used:
                    orphans.add((os.path.relpath(f, REPO), cls))
        checked = {c for _, c in orphans} & {'headerNavLinks', 'deals', 'menu-row', 'menu-link', 'headerDrawerMobile'}
        self.assertEqual(sorted(checked), [], 'CSS para blockClass de bloques borrados: %s' % sorted(orphans))

    def test_archivos_css_no_vacios(self):
        """
        HOY: styles/css/vtex.sticky-layout.css tiene 0 bytes. El CLI de VTEX descarta los
             archivos vacios al subir (ProjectFilesManager: stats.size > 0), asi que es un
             archivo fantasma que sugiere overrides que no existen.
        ESPERADO: borrarlo o darle contenido.
        """
        empty = [os.path.relpath(f, REPO) for f in CSS_FILES if os.path.getsize(f) == 0]
        self.assertEqual(empty, [])


if __name__ == '__main__':
    unittest.main()
