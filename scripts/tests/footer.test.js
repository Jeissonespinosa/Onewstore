/*
 * Las listas del footer.
 *
 *   node scripts/tests/footer.test.js
 *
 * Lo que se protege: que una linea mal escrita en el Site Editor no deje un
 * enlace que no lleva a ningun lado, ni un vacio en la lista.
 */
const fs = require('fs')
const src = fs.readFileSync('react/RxFooterCuerpo.js', 'utf8')
const codigo = src
  .split('\n')
  .filter(l => !l.startsWith('import'))
  .join('\n')
  .split('export default')[0]
  .replace(/^export (function|const) /gm, '$1 ')
eval(codigo + '\nglobal.leerLineas = leerLineas; global.MARCAS_PAGO = MARCAS_PAGO;')

let fallos = 0
const prueba = (nombre, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(`  ${ok ? 'OK  ' : 'FALLA'} ${nombre}`)
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        real:     ${JSON.stringify(real)}`)
}

console.log('=== una linea normal ===')
prueba('texto y ruta',
  leerLineas('Contacto | /contacto'), [{ texto: 'Contacto', url: '/contacto' }])
prueba('sin espacios alrededor de la barra',
  leerLineas('Contacto|/contacto'), [{ texto: 'Contacto', url: '/contacto' }])
prueba('varias lineas',
  leerLineas('Carros | /carros\nMotos | /motos').map(x => x.url), ['/carros', '/motos'])

console.log('\n=== anclas y rutas con barra ===')
// El '|' es el separador, pero la ruta lleva '/' y a veces '#'. Partir por
// el PRIMER '|' y no por el ultimo es lo que mantiene esto simple.
prueba('ancla de politicas',
  leerLineas('Garantía | /politicas#garantia'),
  [{ texto: 'Garantía', url: '/politicas#garantia' }])
prueba('un texto con barra vertical de mas se parte en la primera',
  leerLineas('A | B | /x'), [{ texto: 'A', url: 'B | /x' }])

console.log('\n=== lo que NO debe quedar como enlace ===')
// Una linea sin barra es texto, no un enlace a "#". Un enlace que no lleva
// a ningun lado es peor que una linea de texto.
prueba('sin barra queda como texto',
  leerLineas('Lunes a sábado, 8am-6pm'),
  [{ texto: 'Lunes a sábado, 8am-6pm', url: null }])
prueba('barra sin ruta tambien queda como texto',
  leerLineas('Horario |'), [{ texto: 'Horario', url: null }])
prueba('barra con espacios y nada mas',
  leerLineas('Horario |   '), [{ texto: 'Horario', url: null }])

console.log('\n=== basura ===')
prueba('vacio', leerLineas(''), [])
prueba('nulo', leerLineas(null), [])
prueba('solo saltos de linea', leerLineas('\n\n\n'), [])
// Una linea que empieza por la barra no tiene texto: no se puede pintar.
prueba('sin texto no se pinta', leerLineas('| /carros'), [])
prueba('lineas en blanco entre medias se ignoran',
  leerLineas('Carros | /carros\n\n  \nMotos | /motos').length, 2)
prueba('se recortan los espacios',
  leerLineas('   Carros   |   /carros   '), [{ texto: 'Carros', url: '/carros' }])

console.log('\n=== los medios de pago que se pueden anunciar ===')
// Un medio de pago mal escrito en el Site Editor no puede pintar un icono
// roto ni, peor, anunciar un medio que la tienda no acepta.
const medios = p => String(p || '').split(',').map(x => x.trim().toLowerCase())
  .filter(x => MARCAS_PAGO[x])
prueba('los tres de hoy', medios('visa, mastercard, dinersclub'),
  ['visa', 'mastercard', 'dinersclub'])
prueba('mayusculas y espacios', medios('  VISA ,MasterCard '), ['visa', 'mastercard'])
prueba('uno inventado se descarta', medios('visa, bancolombia'), ['visa'])
prueba('todos inventados: ninguno', medios('efectivo, trueque'), [])
prueba('vacio', medios(''), [])
prueba('nulo', medios(null), [])

console.log(fallos ? `\n${fallos} PRUEBAS FALLIDAS` : '\nTodas las pruebas pasaron')
process.exit(fallos ? 1 : 0)
