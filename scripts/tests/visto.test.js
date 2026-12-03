/*
 * Lo que la persona ya miro.
 *
 *   node scripts/tests/visto.test.js
 *
 * Lo que se protege: que no se muestre un precio caducado, que el mismo
 * producto no salga dos veces, y que una ventana privada no rompa nada.
 */
const fs = require('fs')
const src = fs.readFileSync('react/visto.js', 'utf8')
eval(src.replace(/^export (function|const) /gm, '$1 ').replace(/^export .*$/gm, '')
  + '\nglobal.aGuardable=aGuardable; global.vigentes=vigentes;'
  + 'global.conProducto=conProducto; global.leer=leer; global.anotar=anotar;'
  + 'global.MAX=MAX; global.DIAS=DIAS;')

let fallos = 0
const prueba = (nombre, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(`  ${ok ? 'OK  ' : 'FALLA'} ${nombre}`)
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        real:     ${JSON.stringify(real)}`)
}

const AHORA = 1700000000000
const DIA = 24 * 60 * 60 * 1000
const prod = (id, nombre) => ({ id, nombre, url: '/p/' + id, imagen: 'x.png',
  precioTexto: '$ 1.000', paraQue: null })
const visto = (id, hace) => ({ ...aGuardable(prod(id, 'P' + id), AHORA - hace) })

console.log('=== solo se guarda lo que se pinta ===')
{
  const g = aGuardable({ id: 9, nombre: 'Pastillas', url: '/a/p', imagen: 'i.png',
    precioTexto: '$ 90.000', paraQue: 'Chevrolet Aveo',
    // Esto NO debe viajar al almacen del navegador:
    descripcion: 'texto largo', ean: '7700000', seller: 'x' }, AHORA)
  prueba('solo los campos de la tarjeta', Object.keys(g).sort(),
    ['id','imagen','nombre','paraQue','precioTexto','url','visto'])
  prueba('el id se guarda como texto', typeof g.id, 'string')
}
prueba('sin id no se guarda', aGuardable({ nombre: 'x' }, AHORA), null)
prueba('nulo no se guarda', aGuardable(null, AHORA), null)

console.log('\n=== caduca a los 30 dias ===')
// Un precio de hace tres meses ya no es el precio. Mostrarlo como si lo
// fuera es peor que no mostrar nada.
{
  const lista = [visto('a', 1 * DIA), visto('b', 29 * DIA), visto('c', 31 * DIA),
                 visto('d', 400 * DIA)]
  prueba('se van los de mas de 30 dias',
    vigentes(lista, AHORA).map(p => p.id), ['a', 'b'])
}
prueba('sin fecha no entra',
  vigentes([{ id: 'z', nombre: 'Z' }], AHORA).map(p => p.id), [])

console.log('\n=== el mas reciente va primero ===')
{
  const lista = [visto('viejo', 10 * DIA), visto('nuevo', 1 * DIA), visto('medio', 5 * DIA)]
  prueba('orden por cuando se vio',
    vigentes(lista, AHORA).map(p => p.id), ['nuevo', 'medio', 'viejo'])
}

console.log('\n=== volver a abrir el mismo no lo duplica ===')
{
  let l = [visto('a', 5 * DIA), visto('b', 2 * DIA)]
  l = conProducto(l, prod('a', 'Pa'), AHORA)
  prueba('sale una sola vez', l.filter(p => p.id === 'a').length, 1)
  prueba('y pasa al frente', l.map(p => p.id), ['a', 'b'])
}

console.log('\n=== tope de 12 ===')
{
  let l = []
  for (let i = 0; i < 20; i++) l = conProducto(l, prod('p' + i, 'P' + i), AHORA + i)
  prueba('no guarda mas de 12', l.length, MAX)
  // Los que se van son los MAS VIEJOS, no los ultimos.
  prueba('se quedan los ultimos 12', l[0].id, 'p19')
  prueba('el mas viejo que queda', l[11].id, 'p8')
}

console.log('\n=== ventana privada: no se cae nada ===')
{
  // localStorage que lanza al tocarlo, como en Safari con almacenamiento
  // bloqueado.
  global.window = { localStorage: {
    getItem(){ throw new Error('bloqueado') },
    setItem(){ throw new Error('bloqueado') },
  } }
  prueba('leer devuelve vacio', leer(), [])
  prueba('anotar devuelve vacio y no lanza', anotar(prod('a', 'A')), [])
}

console.log('\n=== basura guardada de antes ===')
{
  global.window = { localStorage: { getItem(){ return 'no soy json' }, setItem(){} } }
  prueba('json corrupto -> vacio', leer(), [])
  global.window = { localStorage: { getItem(){ return '{"no":"un arreglo"}' }, setItem(){} } }
  prueba('forma inesperada -> vacio', leer(), [])
}

console.log(fallos ? `\n${fallos} PRUEBAS FALLIDAS` : '\nTodas las pruebas pasaron')
process.exit(fallos ? 1 : 0)
