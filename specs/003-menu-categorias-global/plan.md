# 003 — Plan técnico

> Derivado de `spec.md`. Decisiones asumidas (marcadas abajo) quedan abiertas a revisión del equipo.

## Context

- El header (`store/blocks/header/header.jsonc`) tiene `header-layout.desktop` y `header-layout.mobile`, ambos con `sticky-layout`. No hay menú; solo logo, login y minicart. Hay CSS huérfano `.flexCol--headerNavLinks` de un menú anterior.
- `vtex.menu 2.x`, `vtex.store-drawer 0.x` y `vtex.sticky-layout 0.x` ya están en `manifest.json`, pero no se usan en `store/`.
- Árbol fuente (`catalogo/estructura-categorias-v2.json`): 3 secciones, 33 macros, 37 subcategorías, 497 tipos. 25 macros no tienen subcategorías (sus tipos cuelgan directo) y 5 subcategorías son de tipo "filtros": tienen página, pero sus valores no.
- `scripts/gen-categorias.py` ya recorre el árbol (`build_tree`), valida enlaces (`check_links`) y escribe de forma atómica. Escribe en `store/blocks/home/`. Tiene suite en `scripts/tests/test_gen_categorias.py`, incluida una prueba de que la salida versionada está al día con el JSON.
- Python no está instalado en la máquina donde se redactó este plan, así que el generador y sus tests no se pudieron ejecutar ahí. Hace falta Python 3 para implementar.
- Las páginas de categoría existen como rutas del theme aunque el catálogo de VTEX no tenga el árbol cargado (spec 000 §5.1).

## Goals / Non-Goals

**Goals:**
- Un único generador y una única fuente de verdad para páginas y menú.
- Menú con el mismo árbol en escritorio y móvil, con el menor número de bloques posible.

**Non-Goals:**
- Mostrar los 497 tipos en el menú: se llega a ellos desde la página de la subcategoría.
- Resaltar o destacar categorías promocionales (queda para una spec futura).
- Tocar el checkout o las páginas de categoría generadas.

## Decisions

1. **Mega-menú de `vtex.menu` en escritorio, drawer de `vtex.store-drawer` con `vtex.menu` vertical en móvil.** Son apps ya instaladas, evitan código React propio (constitución #1) y comparten la definición de entradas. *Actualización:* el drawer ya no usa `vtex.store-drawer` (decisión 10). *Alternativa:* menú lateral permanente tipo Mercado Libre; se descarta porque ocupa espacio en cada página y no encaja con el header actual. *Alternativa:* componente React propio; se descarta mientras `vtex.menu` cubra la necesidad (ver decisión 6).

2. **Tres niveles en el menú: sección → macro → subcategoría.** Con 567 páginas, mostrar solo hasta subcategoría (33 + 37 entradas más las 3 secciones) mantiene el panel manejable; los tipos viven en la página de la subcategoría. Para macros sin subcategorías, el segundo nivel son sus tipos. La spec 003 dejaba esto como pregunta abierta; se asume "3 niveles" y se anota para revisión.

3. **Ampliar `gen-categorias.py` para escribir `react/category-menu.json`.** Es un archivo de datos generado (no un bloque de `store/`): el árbol sección → macro → subcategoría que consume el componente React (decisión de la tarea 1.3). Sale de `build_tree()` y reutiliza `check_links` para validar que cada `path` existe en `routes`. Se escribe en `react/` y no en `store/blocks/` porque un bloque de interfaz desconocida rompería `vtex link` hasta que exista el componente. *Alternativa (descartada, 2026-11-15):* `store/blocks/header/category-menu.jsonc` con bloques `menu#`; no encaja con el componente propio. *Alternativa:* un script aparte; se descarta para no duplicar el recorrido ni la validación.

4. **Bloques de layout a mano, entradas generadas.** `header.jsonc` (a mano) solo referencia el bloque del componente y el `drawer`; el árbol vive en el archivo de datos generado. Así un cambio de categorías nunca obliga a editar el header.

5. **Estado activo con la funcionalidad nativa de `vtex.menu` si existe; si no, con CSS sobre el `href` activo.** Se resuelve en el spike (tarea 1).

6. **Spike antes de implementar.** Comprobar en un workspace con `vtex link`: submenús anidados en `vtex.menu`, orientación vertical con acordeón en el drawer, cierre con Esc, `aria-expanded` y foco al cerrar. Si algún comportamiento obligatorio de la spec no existe de forma nativa, se evalúa un componente React mínimo (con test en `react/__tests__`) antes de cambiar la spec. *Resultado esperado:* `vtex.menu` cubre todo salvo, quizá, el foco de retorno y el Esc.

7. **Acceso en el header.** Escritorio: nuevo `flex-layout.col` con el disparador entre el logo y el espaciador de `flex-layout.row#4-desktop`. Móvil: `drawer-trigger` antes del logo en `flex-layout.row#1-mobile`.

8. **Rendimiento.** Reservar el alto del disparador en CSS para evitar CLS (el panel es `position: absolute`, no mueve el contenido: medido 0 px). El panel solo se monta al abrir, así que no añade ~300 enlaces al HTML inicial.

9. **Estilos como CSS Module en `react/CategoryMenu.css`** (decisión del 2026-11-15, desviación de la letra de la constitución #4). El styles builder de VTEX ignora `styles/css/onewstore.store-theme.css` ("is not a dependency": un theme no puede depender de sí mismo) y rechaza como "selectores deprecados" las reglas `:global(.onewstore-store-theme-5-x-…)` puestas en otro archivo, como `vtex.store-header.css`. Un CSS Module cumple el espíritu de la regla (sin estilos inline, valores alineados con `styles/configs/style.json`) y permite `:hover`, `:focus-visible` y media queries. Cada elemento lleva además su handle de `vtex.css-handles` para poder personalizarlo desde fuera. La constitución #4 debería recoger esta excepción para componentes React propios.

### Resultados del spike (tarea 1.2)

Probado el 2026-11-15 en el workspace `devdiego` (`vtex.menu` 2.x, `vtex.store-drawer` 0.x) con un menú de prueba de 2 secciones y 2 niveles. Escritorio a 1536 px; móvil en un iframe de 360 px (la herramienta del navegador no cambia el ancho de la ventana). No se probó con lector de pantalla.

| Requisito | Resultado | Observación |
|---|---|---|
| Submenús anidados (escritorio) | **Nativo** | Se renderizan; el ítem alterna `isOpen` / `isClosed`. |
| Ocultar el submenú cerrado | **No nativo** | Sin CSS propio queda siempre visible; se resuelve con estilos (tarea 3.2). |
| Apertura | **Solo hover** | Con foco de teclado en el ítem el submenú sigue `isClosed`. |
| Cierre con Esc (escritorio) | **No nativo** | Esc no cambia el estado ni mueve el foco. |
| `aria-expanded` en los ítems | **No nativo** | Los ítems son `li` sin atributos; el `nav` no tiene `aria-label`. |
| Drawer móvil: abrir, overlay, botón de cierre | **Nativo** | Abre desde el `drawer-trigger`. |
| Acordeón vertical en el drawer | **Parcial** | Aparece el "+" (prop `accordion`), pero los hijos se ven desplegados desde el inicio; hay que confirmarlo y ajustarlo con CSS. |
| Cierre del drawer con Esc | **No nativo** | El drawer sigue `opened` y el foco queda en `BODY`. |
| Foco al cerrar | **No nativo** | Tras Esc el foco no vuelve al disparador. |

**Conclusión provisional:** `vtex.menu` y `vtex.store-drawer` cubren la estructura y el drawer, pero no teclado (Esc, foco), `aria-expanded` ni foco de retorno (RF-7, AC-4 y la sección 5 de la spec). 

**Decisión (tarea 1.3, aprobada por Diego el 2026-11-15):** se construye un **componente React mínimo** con test en `react/__tests__`, en lugar de ajustar la spec. Debe cubrir Esc, apertura y recorrido con teclado, `aria-expanded`, `aria-label` en el `nav` y foco de retorno al disparador, tanto en escritorio como en el drawer. Sigue usando `vtex.menu` / `vtex.store-drawer` para la estructura y los estilos donde sea posible; el alcance exacto (envolver los bloques nativos o renderizar el árbol propio) se define al implementar los grupos 3 y 4 y se anota aquí. La spec no cambia: RF-7, AC-4 y la sección 5 se mantienen.

10. **El drawer móvil es una variante del propio componente (`variant="drawer"`), no `vtex.store-drawer`** (decisión del 2026-11-15, consecuencia de 1.3). `vtex.store-drawer` no cierra con Esc, no devuelve el foco y no expone `aria-modal` (spike), así que el componente propio aporta su drawer: diálogo `role="dialog"` + `aria-modal`, foco que entra al abrir y vuelve al disparador, Tab atrapado dentro, Esc, cierre por overlay y bloqueo del scroll del fondo. Se monta en un **portal** sobre `document.body`: el header fijo usa `backdrop-filter`, y un `position: fixed` dentro de un ancestro con `backdrop-filter` se posiciona respecto a ese ancestro y no a la pantalla. En móvil el árbol es un acordeón de tres niveles (sección → macro → subcategoría), un solo ítem abierto por nivel.

## Risks / Trade-offs

- **`vtex.menu` no cubre un requisito (Esc, foco, ARIA, acordeón)** → el spike lo detecta antes de escribir el generador; plan B: componente React mínimo.
- **Archivo generado demasiado grande para el relink incremental** → estimar tamaño en el spike; el README ya documenta reiniciar `vtex link` para archivos grandes. Solo se generan ~73 entradas, lejos del tamaño de las páginas de categoría.
- **Enlaces a páginas con listado vacío** (catálogo sin cargar) → aceptado; la página existe y carga. Se resuelve cuando se cargue el catálogo (spec 000, Q8).
- **Regresión de LCP/CLS** → medir la línea base de Lighthouse **antes** de tocar el header y comparar al final.
- **Python no disponible en algún equipo** → bloquea regenerar; documentar el requisito en el README.
- **Árbol cambia y el menú queda desfasado** → la prueba existente de "salida versionada al día" se amplía para cubrir el archivo del menú.

## Migration Plan

1. Medir la línea base de Lighthouse en el workspace.
2. Implementar en una rama propia y un workspace propio (`vtex use <nombre>` + `vtex link`).
3. Regenerar con `python3 scripts/gen-categorias.py` y hacer commit del archivo generado.
4. Publicar con el flujo habitual de release del theme.
5. **Reversión:** quitar el bloque del disparador de `header.jsonc` y restaurar la versión anterior; el archivo generado puede quedar sin efecto.

## Open Questions

- ¿Se destacan categorías promocionales en el menú? Se pospone; no cambia ni la spec ni las tareas.
- ¿Se mantiene o se elimina el CSS huérfano `.flexCol--headerNavLinks`? Se decide al implementar los estilos nuevos.

---

## Fix (2026-12-26): las rutas del menú no coinciden con las de VTEX

Rama `fix/003-rutas-categorias-vtex`, desde `release`.

### Contexto (observado)
- El árbol ya está creado en VTEX: 597 categorías, con los mismos IDs y nombres que
  `catalogo/categorias-vtex.json`. Las 34 macros tienen `"catalogo": true`, así que VTEX sirve
  todas las páginas de categoría y `store/routes.json` no genera ninguna.
- `gen-categorias.py` calcula cada ruta con su propio `slugify`, que convierte
  «Mordazas (calipers)» en `mordazas-calipers`. VTEX la publica como `mordazas--calipers-`:
  cambia cada paréntesis por un guion y no junta los guiones.
- Hay 87 categorías afectadas: las que llevan paréntesis en el nombre y todas las que cuelgan
  de ellas. Su ruta da `pageType: NotFound` en
  `/api/catalog_system/pub/portal/pagetype/<ruta>` (comprobado con `mordazas-calipers` y con
  `clutch-embrague/discos-de-clutch`).
- Enlaces afectados: 30 del menú (`react/category-menu.json`), 120 del índice de Cris
  (`react/cris-index.json`) y las columnas de ruta de los CSV para el admin.
  `VehiculoEnPagina` y `TambienTeInteresa` buscan la página actual en el índice comparando
  con `window.location.pathname`. En esas 87 categorías no la encuentran.
- `check_menu` no lo detectó porque valida contra las rutas calculadas por el mismo
  generador, no contra VTEX.
- Línea base antes del fix: `test_gen_categorias` 52 OK; `test_sinonimos` y
  `test_store_blocks` 32 OK; `cris`, `tambien` y `visto` (node) pasan; `--dry-run` sin
  enlaces rotos.

### Objetivos / no-objetivos
- **Objetivo:** que el menú, el índice de Cris y los CSV usen la ruta que publica VTEX, y que el
  generador falle si una ruta no existe en VTEX.
- **No-objetivos:**
  - Renombrar categorías en VTEX (era la opción B).
  - Cambiar el orden del menú: VTEX ordena por ID, el menú está ordenado a propósito.
  - Desactivar la raíz sobrante `Repuestos mecanicos carro` (id 2): es tarea del admin y
    queda anotada.
  - Cambiar las claves internas.

### Decisiones
1. **La ruta calculada se mantiene como clave interna; la ruta de VTEX se añade aparte.**
   - `categorias-vtex.json` conserva sus claves y cada entrada gana un campo `url`.
   - Siguen usando la ruta calculada `compatibilidad-por-categoria.json`, `_filtros`,
     `crear-productos-prueba.py` y los IDs de bloque.
   - *Alternativa descartada:* cambiar las claves a la ruta de VTEX, porque rompe esos cuatro
     consumidores.
2. **La `url` sale del árbol público de VTEX, buscada por ID.**
   - Lo hace un script nuevo, `scripts/sincronizar-urls-vtex.py`. Por defecto solo muestra
     los cambios; con `--escribir` los guarda.
   - Usa `GET /api/catalog_system/pub/category/tree/5`, que no pide token.
   - Si una categoría del registro no aparece en el árbol (inactiva o borrada), avisa y no
     escribe.
   - *Alternativas descartadas:* una llamada a `pagetype` por categoría (597 llamadas), o
     imitar en Python la regla de VTEX para armar rutas (opción C: se rompe si VTEX cambia
     la regla).
3. **El generador no se conecta a internet.** Lee la `url` del registro.
   - Para cada nodo con `"catalogo": true`, publica la `url` en el menú, en el `path` del
     índice de Cris, en los enlaces de tarjetas y rieles y en la columna de ruta de los CSV.
   - Si a uno de esos nodos le falta la `url`, aborta y dice qué ruta falta y que hay que
     correr la sincronización.
   - Los nodos sin `"catalogo"` (hoy ninguno) siguen con su ruta calculada.
4. **Validación contra VTEX.** `valid_paths` toma las rutas de los nodos de catálogo desde la
   `url` del registro, así que `check_menu` y `check_links` pasan a comprobar contra lo que
   existe en VTEX.

### Riesgos
- Si alguien renombra una categoría en VTEX, su ruta cambia y hay que volver a sincronizar.
  Va documentado en el script y en este plan.
- El árbol de VTEX tarda minutos en reflejar lo recién creado (ver la `_nota` del registro).
  Una categoría nueva sin `url` hace fallar el generador, que es lo que se busca.
- Las rutas con `--` y `-` al final se ven feas: se acepta a cambio de no tocar el admin.
- No se puede ver en el navegador sin una sesión iniciada: tanto la tienda como `pruebatema`
  piden login. Se verifica con la API `pagetype`, y la prueba visual la hace Diego.

### Reversión
Revertir el commit del fix y regenerar. El campo `url` del registro no estorba a nadie si se
queda.
