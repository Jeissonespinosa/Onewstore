/*
 * El enlace de WhatsApp.
 *
 *   node scripts/tests/whatsapp.test.js
 *
 * Lo que se protege aqui: que un numero mal escrito en el Site Editor no
 * mande a la gente a un numero AJENO, y que sin numero el boton siga
 * llevando a algun lado.
 */
const fs = require('fs')

/* completoDe vive en vehiculo.js; aqui solo hace falta su forma. */
global.completoDe = v => (v && v.ano ? v.marca + ' ' + v.modelo + ' · ' + v.ano
  : v ? v.marca + ' ' + v.modelo : '')

const src = fs.readFileSync('react/RxWhatsapp.js', 'utf8')
const codigo = src
  .split('\n')
  .filter(l => !l.startsWith('import'))
  .join('\n')
  .split('export default')[0]
  .replace(/^export (async function|function|const) /gm, '$1 ')
eval(codigo + '\nglobal.soloDigitos = soloDigitos;' +
     'global.enlaceWhatsapp = enlaceWhatsapp; global.mensajeCon = mensajeCon;')

let fallos = 0
const prueba = (nombre, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(`  ${ok ? 'OK  ' : 'FALLA'} ${nombre}`)
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        real:     ${JSON.stringify(real)}`)
}

console.log('=== el numero se limpia ===')
prueba('con + y espacios', soloDigitos('+57 300 123 4567'), '573001234567')
prueba('con guiones y parentesis', soloDigitos('(57) 300-123-4567'), '573001234567')
prueba('vacio', soloDigitos(''), '')
prueba('nulo', soloDigitos(null), '')

console.log('\n=== sin numero NO hay enlace de whatsapp ===')
// Si esto devolviera "https://wa.me/", el boton abriria WhatsApp en blanco.
// El componente usa el null para mandar a /contacto.
prueba('vacio', enlaceWhatsapp('', 'hola'), null)
prueba('nulo', enlaceWhatsapp(null, 'hola'), null)
prueba('solo texto', enlaceWhatsapp('pendiente', 'hola'), null)
prueba('solo signos', enlaceWhatsapp('+ - ()', 'hola'), null)

console.log('\n=== con numero, el enlace va bien armado ===')
prueba('numero limpio',
  enlaceWhatsapp('+57 300 123 4567', ''), 'https://wa.me/573001234567')
prueba('el mensaje va codificado',
  enlaceWhatsapp('573001234567', 'Hola, busco un repuesto para mi Chevrolet Aveo'),
  'https://wa.me/573001234567?text=Hola%2C%20busco%20un%20repuesto%20para%20mi%20Chevrolet%20Aveo')
// Las tildes y los & son justo lo que rompe una URL armada a mano.
prueba('tildes y & no rompen la url',
  enlaceWhatsapp('573001234567', 'Bómper & faro'),
  'https://wa.me/573001234567?text=B%C3%B3mper%20%26%20faro')

console.log('\n=== el mensaje nombra el vehiculo guardado ===')
prueba('con vehiculo completo',
  mensajeCon('Hola, busco un repuesto', { marca: 'Chevrolet', modelo: 'Aveo', ano: 2012 }),
  'Hola, busco un repuesto para mi Chevrolet Aveo · 2012')
prueba('sin año',
  mensajeCon('Hola, busco un repuesto', { marca: 'Bajaj', modelo: 'Boxer CT 100' }),
  'Hola, busco un repuesto para mi Bajaj Boxer CT 100')
// En herramientas el componente pasa null: no se nombra vehiculo.
prueba('sin vehiculo queda el mensaje base',
  mensajeCon('Hola, busco una herramienta', null), 'Hola, busco una herramienta')
prueba('sin mensaje base no se inventa nada',
  mensajeCon('', { marca: 'Chevrolet', modelo: 'Aveo' }), '')

console.log(fallos ? `\n${fallos} PRUEBAS FALLIDAS` : '\nTodas las pruebas pasaron')
process.exit(fallos ? 1 : 0)
