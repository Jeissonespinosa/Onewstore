# 003 — Tareas

> Cada tarea indica cómo verificarla. Los `AC-n` de `spec.md` se comprueban en los grupos 3 a 5.

## 1. Línea base y spike de `vtex.menu`

- [x] 1.1 Medir Lighthouse (rendimiento) en inicio, un listado de categoría y una ficha de producto del workspace, y guardar los valores en `specs/003-menu-categorias-global/baseline.md`. Verificación: el archivo existe con 3 puntuaciones y la fecha.
- [x] 1.2 En un workspace propio con `vtex link`, montar a mano un `menu` de prueba (2 secciones, 2 niveles) en el header de escritorio y en un `drawer` móvil, y comprobar: submenús anidados, acordeón vertical, cierre con Esc y clic fuera, foco al cerrar y `aria-expanded`. Verificación: tabla "requisito → nativo / no nativo" en `plan.md` (sección de decisiones) para cada comportamiento.
- [x] 1.3 Si algún requisito obligatorio de la spec no es nativo, decidir con el equipo entre componente React mínimo o ajustar la spec, y registrar la decisión en `plan.md`. Verificación: `plan.md` sin decisiones pendientes sobre el spike.

## 2. Generador de entradas del menú

- [x] 2.1 Ampliar `scripts/gen-categorias.py` para generar `react/category-menu.json` (datos para el componente React, ver plan decisión 3) con secciones → macros → subcategorías (macros sin subcategorías: sus tipos; subcategorías de tipo filtros: sin hijos), con enlace "Ver todo" por nivel. Verificación: `python3 scripts/gen-categorias.py --dry-run` lista el archivo nuevo, no reporta enlaces rotos y no deja salida en `store/blocks/`.
- [x] 2.2 Añadir en `scripts/tests/test_gen_categorias.py` pruebas de: conteo de entradas (3 secciones, 33 macros, 37 subcategorías), macro sin subcategorías, subcategoría de tipo filtros, idempotencia y que el archivo versionado coincida con el JSON. Verificación: `python3 -m unittest scripts/tests/test_gen_categorias.py` en verde.
- [x] 2.3 Ejecutar el generador y versionar `react/category-menu.json`. Verificación: el archivo está en git, es JSON válido y la prueba de sincronía con el árbol pasa (no usa `vtex link`: no es un bloque).
- [x] 2.4 Documentar en `README.md` la nueva salida del generador y el requisito de Python 3. Verificación: el README lista `react/category-menu.json` entre las salidas.

## 3. Menú en escritorio

- [x] 3.1 Añadir en `store/blocks/header/header.jsonc` el disparador "Categorías" en `flex-layout.row#4-desktop`, enlazado al menú generado. Verificación: en el workspace, el acceso aparece en inicio, categoría, ficha de producto y búsqueda (AC-1; el checkout nativo queda fuera, ver spec.md).
- [x] 3.2 Crear los estilos del menú (CSS Module `react/CategoryMenu.css`, ver plan decisión 9) con tokens del theme para el panel, el estado activo y el foco visible; resolver el CSS huérfano `.flexCol--headerNavLinks` (eliminado de `vtex.flex-layout.css`, `vtex.store-header.css` y `vtex.login.css`). Verificación: revisión visual a 1280 px y navegación por teclado con foco visible.
- [x] 3.3 Comprobar el comportamiento en escritorio: abrir, elegir sección → macro → subcategoría, "Ver todo", resaltado de la categoría actual, cierre con Esc y clic fuera, y acceso tras hacer scroll. Verificación: cada escenario de "Mega-menú en escritorio", "Indicación de la categoría actual", "Cierre del menú" y "Acceso global" pasa a mano.

## 4. Menú en móvil

- [x] 4.1 Añadir la variante `drawer` a `react/CategoryMenu.js` (acordeón de 3 niveles en un portal, ver plan decisión 10) con tests en `react/__tests__`, y poner el bloque en `flex-layout.row#1-mobile` de `header.jsonc`. Verificación: los tests de Jest pasan y, a 360 px, el botón abre el drawer.
- [x] 4.2 Estilos del drawer y del acordeón en `react/CategoryMenu.css` (plan decisión 9). Verificación: revisión visual a 360 y 768 px.
- [x] 4.3 Comprobar los tres niveles en móvil, el cierre del drawer y el acceso con el header fijo. Verificación: criterio "Recorrer los tres niveles" pasa a mano en el workspace.

## 5. Accesibilidad, rendimiento y cierre

- [x] 5.1 Probar el recorrido solo con teclado (Tab, Enter, Esc) y con un lector de pantalla, en escritorio y móvil. Verificación: criterios "Recorrido solo con teclado" y "Estado anunciado" pasan; hallazgos corregidos o anotados.
- [x] 5.2 Medir Lighthouse otra vez en las tres páginas y comparar con `baseline.md`; comprobar que abrir y cerrar el menú no mueve el contenido (CLS). Verificación: ninguna página baja más de 5 puntos y no hay desplazamiento al abrir.
- [x] 5.3 Actualizar el índice de `specs/README.md` y marcar la spec 003 como `implementing` o `done` según corresponda. Verificación: el índice refleja el estado y enlaza a la spec 003.

## Cierre

- Marcar la spec 003 como `done` en `specs/README.md` tras la revisión del equipo.

## Resultado del cierre

Verificado por Claude en el workspace `devdiego` (no publicado):
- `AC-1` botón visible en home, listado, ficha y búsqueda (escritorio 1280 px; en móvil, ficha y listado a 360 y 768 px). El checkout nativo queda excluido (decisión del plan).
- `AC-2` desde una ficha, Carros → Llantas y rines → Llantas navega a `/carros/llantas-y-rines/llantas`.
- `AC-3` drawer en móvil con 3 niveles, a 360 y 768 px.
- `AC-4` teclado real: Enter, flechas, Tab atrapado en el drawer y Esc con retorno del foco.
- `AC-5` el generador no reporta enlaces rotos ("enlaces del menú: todos válidos").
- `AC-6` el acceso sigue disponible con scroll (header fijo). Corregido el solapamiento con el buscador de sección.

Del lado del equipo / aceptado:
- `AC-7` Lighthouse en escritorio bajó −8 (inicio) y −10 (ficha): excepción aceptada por Diego, ver `baseline.md`.
- Lector de pantalla: NVDA aprobado por Diego; sin probar en móvil real (VoiceOver/TalkBack).
- Header transparente de la home: el botón negro se confunde con la foto oscura; aceptado por Diego.
- Revisión del equipo antes de fusionar a `release`; sin push ni PR.
- Verificación en producción tras publicar.

## 6. Fix: rutas reales de VTEX (2026-12-26, ver plan «Fix»)

- [x] 6.1 Crear `scripts/sincronizar-urls-vtex.py`:
  - Lee el árbol público, empareja por ID y añade `url` a cada entrada de
    `catalogo/categorias-vtex.json`.
  - Por defecto solo muestra los cambios; con `--escribir` los guarda.
  - Avisa de los IDs del registro que no están en el árbol.

  Tests en `scripts/tests/` con un árbol falso, sin red.
  Verificación: tests en verde; en modo de solo mostrar reporta 597 entradas y 87 rutas
  distintas; con `--escribir`, el JSON sigue siendo válido y conserva sus claves.
- [x] 6.2 Cambiar `gen-categorias.py` para que publique la `url` en el menú, el índice de Cris,
  los enlaces de tarjetas y rieles y las columnas de ruta de los CSV.
  - Que aborte si a un nodo de catálogo le falta la `url`.
  - Que `valid_paths` use la `url`.

  Tests nuevos en `test_gen_categorias.py`: menú con la `url`, error si falta, ruta interna
  intacta para la compatibilidad.
  Verificación: suites de Python en verde, sin fallos nuevos frente a la línea base.
- [x] 6.3 Regenerar con `python scripts/gen-categorias.py` (primero `--dry-run`) y revisar el
  diff: solo cambian las rutas de las 87 categorías.
  - Actualizar las rutas fijas de `scripts/tests/cris.test.js`.

  Verificación: `cris`, `tambien` y `visto` pasan; `--dry-run` sin enlaces rotos; ninguna
  ruta del menú ni del índice de Cris queda fuera de las `url` del registro.
- [x] 6.4 Comprobar contra VTEX que todas las rutas únicas del menú y del índice de Cris
  responden distinto de `NotFound` en `/api/catalog_system/pub/portal/pagetype/`, con
  llamadas en serie. Verificación: 0 `NotFound`.
- [x] 6.5 Prueba en el navegador, **a cargo de Diego** porque pide sesión: en `pruebatema`,
  menú → Carros → Motor y transmisión → Clutch (embrague) abre la categoría con productos o
  vacía, pero no la página de «no encontrado»; lo mismo con Motos → Frenos → Mordazas.
  Verificación: lo confirma Diego.
- [x] 6.6 Documentar:
  - En la spec 003, el estado «done, con fix».
  - En `catalogo/categorias-vtex.json`, que su `_nota` explique el campo `url` y cuándo
    sincronizar.
  - En el resumen, anotar la tarea del admin: desactivar `Repuestos mecanicos carro` (id 2).

  Verificación: los textos están presentes.

### Resultado del grupo 6 (2026-12-26)

Verificado por Claude:
- **6.1:** `sincronizar-urls-vtex.py` con 5 tests en verde.
  - Escribió `url` en las 597 entradas del registro; 87 son distintas de su clave.
  - Las claves y los demás datos no cambiaron.
  - Una segunda corrida da 0 cambios.
- **6.2:** `test_gen_categorias` tiene 57 tests (5 nuevos) y todos pasan tras regenerar.
  `test_sinonimos`, `test_store_blocks`, `test_motorizaciones` y `test_sincronizar_urls`
  también pasan.
- **6.3:** `--dry-run` sin enlaces rotos, y regeneración hecha.
  - Se comprobó que el diff de `category-menu.json`, `cris-index.json` y los dos CSV
    consiste solo en cambiar las rutas de las 87 categorías.
  - En `cris.test.js` se actualizaron 5 rutas fijas, y todas las pruebas de Node pasan.
- **6.4:** se consultaron a VTEX las 596 rutas únicas del menú y del índice de Cris con
  `pagetype`: 3 `Department`, 33 `Category`, 560 `SubCategory` y **0 `NotFound`**.

- **6.5:** Claude lo probó en el navegador sobre `pruebatema`, con `vtex link` de esta rama
  y la sesión iniciada por Diego, en escritorio (~1536 px):
  - El menú enlaza a `…/mordazas--calipers-`, `…/servofreno--booster-`,
    `…/clutch--embrague-`, `…/reparticion--distribucion-` y `…/gnv--gas-vehicular-`.
  - Con clic desde el menú, Carros › Frenos › Mordazas (calipers), Carros › Motor y
    transmisión › Clutch (embrague) y Motos › Frenos › Mordazas (calipers) abren la
    categoría nativa de VTEX (`store.search#category` o `#subcategory`, que tienen los
    mismos bloques). Salen sin productos, igual que una categoría vacía sin paréntesis
    (`campanas-de-freno`), y nunca con la página de «no encontrado».
  - Al estar en Clutch, el menú la marca como la página actual.
  - Antes del link, la versión vieja de `pruebatema` llevaba a `clutch-embrague`.

Observado y fuera de este fix:
- El título de las páginas termina en «- undefined»: falta el nombre de la tienda en la
  configuración.
- En la consola salen avisos de React en desarrollo: `enterKeyHint` en Cris y
  «rules of hooks» en `SearchResultFlexible`, que es de VTEX. No vienen de este cambio.

Pendiente:
- **Admin, fuera de este fix:** desactivar la raíz sobrante `Repuestos mecanicos carro`
  (id 2).
- **Fallos que ya existían antes del fix (en `release` fallan igual):**
  - `vehiculo-header.test.js`: «la guarda está antes del render».
  - `CategoryMenu.test.js`: 2 casos de «categoría actual (RF-5)». Buscan un botón «Motos»
    que el menú ya no pinta con ese rol.
