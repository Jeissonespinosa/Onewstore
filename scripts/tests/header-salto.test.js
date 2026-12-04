/*
 * El salto del header en celular.
 *
 *   node scripts/tests/header-salto.test.js
 *
 * POR QUE EXISTE. vtex.store-header monta UN arbol y lo elige con
 * useDevice().isMobile. En el runtime que manda el servidor deviceInfo no
 * viene y hints.mobile es false, asi que el PRIMER render es siempre el de
 * escritorio, tambien en un telefono; cuando el runtime mide el ancho, el
 * switch cambia y React releva un arbol por el otro. Eso es el brinco.
 *
 * El parche es CSS en linea dentro de icono-rx, y descansa en una sola cosa
 * fragil: que icono-rx siga colgando de los DOS header-layout. Si alguien lo
 * deja solo en uno, el parche se muere en silencio y el salto vuelve sin que
 * nada falle. Eso es lo que vigila este test.
 *
 * Los 156 px no son un numero bonito: son los tres franjas del header movil
 * medidas en /motos, 50 de pestañas + 57 de la fila + 49 de atajos.
 */
const fs = require('fs')

let fallos = 0
const prueba = (nombre, ok, detalle) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'OK  ' : 'FALLA'} ${nombre}`)
  if (!ok && detalle) console.log('        ' + detalle)
}

const icono = fs.readFileSync('react/IconoRx.js', 'utf8')
const header = fs.readFileSync('store/blocks/header/header.jsonc', 'utf8')

/* Solo el CSS, sin el comentario de arriba: ese nombra --sticky-header-mobile
   al explicar el prefijo, y si se mira el archivo entero el test se enciende
   por su propia documentacion. Pasó. */
const css = (icono.match(/const SIN_SALTO = `([\s\S]*?)`/) || [, ''])[1]

console.log('=== icono-rx cuelga de los DOS arboles (si no, el parche no aplica) ===')
{
  /* Parsear, no recortar a mano. El primer intento buscaba
     indexOf('"header-layout.mobile"') y caia en la MENCION de dentro de
     "header": { "blocks": [...] }, no en la definicion del bloque: las dos
     pruebas acababan leyendo el mismo trozo y el sabotaje pasaba limpio. */
  const sinComentarios = header
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
  let bloques
  try {
    bloques = JSON.parse(sinComentarios)
  } catch (e) {
    bloques = null
  }
  prueba('header.jsonc se pudo parsear', bloques !== null,
    'sin esto las pruebas de abajo no comprueban nada: ' + (bloques === null))

  const hijos = (id) => ((bloques && bloques[id] && bloques[id].children) || [])
  const lleva = (id) => hijos(id).some((c) => /^icono-rx/.test(c))

  prueba('header-layout.desktop incluye icono-rx', lleva('header-layout.desktop'),
    'sin icono-rx en el arbol de escritorio, el <style> no existe en el ' +
    'primer render, que es justo el que hay que tapar. Hijos: ' +
    JSON.stringify(hijos('header-layout.desktop')))
  prueba('header-layout.mobile incluye icono-rx', lleva('header-layout.mobile'),
    'sin el, al relevarse el arbol se pierden las reglas y el hueco salta. ' +
    'Hijos: ' + JSON.stringify(hijos('header-layout.mobile')))
}

console.log('\n=== el <style> se pinta de verdad, no solo en Helmet ===')
{
  const iStyle = icono.indexOf('<style>{SIN_SALTO}</style>')
  const iHelmet = icono.indexOf('<Helmet>')
  prueba('IconoRx devuelve un <style>', iStyle >= 0)
  /* Comprobar la POSICION, no la presencia: dentro de <Helmet> el regex
     seguia casando y el sabotaje pasaba. Helmet aplica en un efecto, o sea
     despues del primer pintado, que es justo lo que hay que cubrir. */
  prueba('y el <style> va FUERA de <Helmet>', iStyle >= 0 && iHelmet >= 0 && iStyle < iHelmet,
    `style en ${iStyle}, Helmet en ${iHelmet}`)
}
prueba('y sigue poniendo el favicon', /rel="icon"/.test(icono))

prueba('el literal SIN_SALTO se pudo leer', css.length > 50,
  'si la extraccion falla, las pruebas de abajo pasan sobre cadena vacia')

console.log('\n=== reserva el alto medido del header movil ===')
prueba('reserva 156px', /height:156px/.test(css),
  '50 pestañas + 57 fila + 49 atajos = 156')
/* Con !important o la regla no existe: vtex.sticky-layout escribe el alto
   en linea y un estilo en linea gana a la hoja. La primera version iba sin
   el y el wrapper de escritorio se quedaba en 171; el salto vertical de
   15 px seguia entero. */
prueba('y con !important, o no aplica', /height:156px\s*!important/.test(css),
  'sticky-layout pone height en el atributo style; sin !important se pierde')
prueba('solo por debajo de 40rem', /max-width:39\.99rem/.test(css),
  'por encima de 40rem el primer render ya acierta y no hay que tapar nada')
prueba('apaga el contenido del arbol equivocado', /opacity:0/.test(css))
prueba('oculta la barra de telemarketing, que solo existe en escritorio',
  /vtex-telemarketing-2-x-container/.test(css),
  'si no, su franja aporta alto que se pierde al relevarse el arbol')
/* Y la FILA, no solo la barra. Ocultar solo el container dejaba 15 px del
   relleno propio del flex-row: el contenido de la pagina subia de y=171 a
   y=156 al relevarse el arbol. Se midio despues del primer parche. */
prueba('y tambien la fila que la envuelve',
  /vtex-flex-layout-0-x-flexRow--telemarketingRow\{display:none\}/.test(css),
  'sin esto queda un residuo de 15px')
prueba('la fila tiene blockClass en header.jsonc',
  /"blockClass":\s*"telemarketingRow"/.test(header),
  'sin blockClass el selector de arriba no apunta a nada')

console.log('\n=== y NO toca el arbol de movil ===')
{
  // --sticky-header es prefijo de --sticky-header-mobile. Un selector de
  // clase casa el token completo, asi que esto esta bien; el test fija la
  // intencion para que nadie lo "arregle" con un *= o un ^=.
  prueba('apunta al wrapper de escritorio',
    /\.vtex-sticky-layout-0-x-wrapper--sticky-header\{/.test(css))
  prueba('no hay selector que atrape --sticky-header-mobile',
    !/sticky-header-mobile/.test(css),
    'el movil es el arbol bueno: taparlo deja el header en blanco')
}


console.log('\n=== los handles del CSS en linea coinciden con el manifest ===')
{
  /* test_store_blocks.py ya valida esto para los archivos .css, pero un
     <style> dentro de un componente no es un archivo .css y se le escapa.
     Asi me cole un vtex-telemarketing-1-x cuando el manifest dice 2.x: la
     regla no apuntaba a nada y el residuo de 15 px seguia ahi. */
  const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'))
  const deps = manifest.dependencies || {}
  const malos = []
  const re = /vtex-([a-z-]+?)-(\d+)-x-/g
  let m
  while ((m = re.exec(css)) !== null) {
    const app = 'vtex.' + m[1]
    const enCss = m[2] + '.x'
    const enManifest = deps[app]
    if (!enManifest) { malos.push(`${app} no esta en el manifest`) }
    else if (enManifest !== enCss) { malos.push(`${app}: css dice ${enCss}, manifest dice ${enManifest}`) }
  }
  prueba('ningun handle con version equivocada', malos.length === 0, malos.join(' | '))
}

console.log(`\n${fallos === 0 ? 'todo OK' : fallos + ' fallo(s)'}`)
process.exit(fallos === 0 ? 0 : 1)
