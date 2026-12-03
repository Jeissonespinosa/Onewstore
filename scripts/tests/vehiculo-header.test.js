/*
 * El selector de vehiculo: donde se pinta y donde no.
 *
 *   node scripts/tests/vehiculo-header.test.js
 *
 * POR QUE EXISTE. La guarda de "en herramientas no se pinta" se escribio
 * DOS veces y la primera no llego al archivo: el script que la metia
 * termino sin guardar. Y la comprobacion contra la pagina dio por buena esa
 * primera vez, porque en ese momento el componente estaba CAIDO por otro
 * error (lineaDe is not defined) y no se pintaba en ninguna seccion. Un
 * componente roto y un componente que decide no pintarse se ven igual desde
 * fuera: los dos dejan cero elementos.
 *
 * Esto lo comprueba en la fuente, donde no hay forma de confundir las dos
 * cosas.
 */
const fs = require('fs')

let fallos = 0
const prueba = (nombre, ok, detalle) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'OK  ' : 'FALLA'} ${nombre}`)
  if (!ok && detalle) console.log('        ' + detalle)
}

const src = fs.readFileSync('react/VehiculoHeader.js', 'utf8')

console.log('=== la guarda de herramientas existe ===')
prueba('hay un return null para herramientas',
  /seccion\s*===\s*'herramientas'\s*\)\s*return null/.test(src),
  'sin esto, /herramientas muestra "Agregar vehiculo" y contradice al resto ' +
  'de la seccion, que no filtra por vehiculo')

console.log('\n=== y va ANTES de pintar nada ===')
{
  // Si quedara despues del return principal no se ejecutaria nunca.
  const guarda = src.search(/seccion\s*===\s*'herramientas'\s*\)\s*return null/)
  const pinta = src.search(/\n  return \(\n    <div className=\{`rx-veh/)
  prueba('la guarda esta antes del render', guarda >= 0 && pinta >= 0 && guarda < pinta,
    `guarda en ${guarda}, render en ${pinta}`)
}

console.log('\n=== usa los iconos de la marca, no un dibujo propio ===')
// Antes dibujaba un carro y una moto a mano aqui mismo (viewBox 30x22).
prueba('importa iconosVehiculo', /from '\.\/iconosVehiculo'/.test(src))
prueba('usa circuloDe (celular)', /circuloDe\(/.test(src))
prueba('usa lineaDe (escritorio)', /lineaDe\(/.test(src))
prueba('ya no queda el dibujo a mano', !/viewBox="0 0 30 22"/.test(src),
  'ese era el carro/moto dibujado a mano que reemplazaron los iconos de marca')

console.log('\n=== todo lo que usa esta importado ===')
{
  // El fallo que tumbo el componente entero: se uso lineaDe sin importarlo,
  // y VTEX lo envuelve en un ErrorBoundary, asi que la pagina siguio como si
  // nada con un hueco donde iba el selector.
  const importados = new Set()
  src.replace(/import\s*\{([^}]+)\}\s*from/g, (_, lista) =>
    lista.split(',').forEach(x => importados.add(x.trim().split(' as ').pop().trim())))
  src.replace(/import\s+(\w+)\s+from/g, (_, n) => importados.add(n))
  const faltan = ['circuloDe', 'lineaDe'].filter(n => !importados.has(n))
  prueba('circuloDe y lineaDe estan importados', faltan.length === 0,
    'falta importar: ' + faltan.join(', '))
}

console.log(fallos ? `\n${fallos} PRUEBAS FALLIDAS` : '\nTodas las pruebas pasaron')
process.exit(fallos ? 1 : 0)
