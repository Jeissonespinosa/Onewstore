/*
 * Un solo <h1> por landing.
 *
 *   node scripts/tests/encabezados.test.js
 *
 * POR QUE EXISTE. /herramientas salia con DOS h1: el de RxIntroSeccion
 * ("Herramienta de taller") y otro que venia de un rich-text del banner,
 * puesto con la almohadilla de markdown ("# Herramientas, cuidado y
 * taller"). Medido en vivo: 2 h1 en /herramientas, 1 en /carros.
 *
 * No se vio antes porque /carros y /motos arrancan con un hero-slider, que
 * no aporta encabezados, y /herramientas arranca con un banner de
 * rich-text, que si. Las tres landings comparten casi todo menos ese primer
 * bloque, asi que es justo el sitio donde se cuela una diferencia.
 *
 * El test mira los rich-text de los bloques de landing: cualquier "# " al
 * principio del texto es un h1 y ahi no debe haber ninguno.
 */
const fs = require('fs')

let fallos = 0
const prueba = (nombre, ok, detalle) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'OK  ' : 'FALLA'} ${nombre}`)
  if (!ok && detalle) console.log('        ' + detalle)
}

const sinComentarios = (t) =>
  t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

const leer = (ruta) => JSON.parse(sinComentarios(fs.readFileSync(ruta, 'utf8')))

const rail = leer('store/blocks/home/category-rail.jsonc')
const landings = leer('store/blocks/home/repuestox-landings.json')
const todos = Object.assign({}, rail, landings)

console.log('=== ningun rich-text de las landings pone un h1 ===')
{
  const conH1 = Object.keys(todos).filter((k) => {
    if (!/^rich-text#/.test(k)) return false
    const t = (todos[k].props || {}).text || ''
    return /^\s*#\s/.test(t)
  })
  prueba('cero rich-text con "# " al principio', conH1.length === 0,
    'estos devuelven <h1> y chocan con el de RxIntroSeccion: ' + conH1.join(', '))
}

console.log('\n=== y el h1 lo sigue poniendo RxIntroSeccion ===')
{
  const intro = fs.readFileSync('react/RxIntroSeccion.js', 'utf8')
  prueba('RxIntroSeccion pinta un <h1>', /<h1\s/.test(intro),
    'si se quita, las landings se quedan SIN h1, que es peor que tener dos')
}

console.log('\n=== RxTextoSeccion solo pone h1 en la variante de arriba ===')
{
  /* Se usa dos veces por landing: "intro" arriba y "pie" abajo. Si el pie
     tambien pusiera h1 serian dos por pagina otra vez. */
  const ts = fs.readFileSync('react/RxTextoSeccion.js', 'utf8')
  prueba('el h1 esta condicionado a esIntro', /esIntro\s*\n?\s*\?\s*<h1/.test(ts),
    'el pie tiene que ser h2')
  const pies = Object.keys(todos).filter((k) =>
    /^rx-texto-seccion#/.test(k) && ((todos[k].props || {}).variante === 'pie'))
  prueba('los bloques de pie declaran variante "pie"', pies.length >= 3,
    'encontrados: ' + pies.join(', '))
}

console.log(`\n${fallos === 0 ? 'todo OK' : fallos + ' fallo(s)'}`)
process.exit(fallos === 0 ? 0 : 1)
