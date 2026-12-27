/*
 * El carro que no existe: /logan/chevrolet.
 *
 * La URL puede traer una marca de verdad y un modelo de verdad que nunca
 * fueron el mismo carro, y llega sola — VTEX cruza las tres listas de
 * compatibilidad, asi que un repuesto Chevrolet+Renault / Aveo+Logan tambien
 * responde a "Chevrolet Logan".
 *
 * Antes esto salia como modelo:null y la pagina decia "Para tu Chevrolet",
 * que es la version silenciosa del mismo error. Lo que se prueba aqui es que
 * YA NO se confunde "no venia modelo" con "venia uno imposible".
 *
 *   node scripts/tests/carro-imposible.test.js
 */
const fs = require('fs')

let fallos = 0
const ok = (cond, que) => {
  if (!cond) { console.log('  ROJO  ' + que); fallos++ } else { console.log('  verde ' + que) }
}

const src = fs.readFileSync('react/vehiculo.js', 'utf8')
const motorizaciones = JSON.parse(fs.readFileSync('react/data/motorizaciones.json', 'utf8'))
const categoriasMotor = JSON.parse(fs.readFileSync('react/data/categorias-motor.json', 'utf8'))
const almacen = {}
global.window = {
  localStorage: {
    getItem: k => (k in almacen ? almacen[k] : null),
    setItem: (k, v) => { almacen[k] = String(v) },
    removeItem: k => { delete almacen[k] },
  },
  addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
}
global.CustomEvent = function CustomEvent(tipo, init) { return { type: tipo, ...(init || {}) } }

const caja = {}
eval(src.split('\n').filter(l => !l.startsWith('import')).join('\n')
  .replace(/^export (const|function|default) /gm, '$1 ')
  .replace(/^export /gm, '') + `
  caja.vehiculoDeRuta = vehiculoDeRuta
`)

const base = JSON.parse(fs.readFileSync('react/data/vehiculos-colombia.json', 'utf8')).carros
const deRuta = (ruta, map) => caja.vehiculoDeRuta(ruta, '?map=' + map, base)

/* --- el caso bueno no se marca --- */
const bueno = deRuta('/frenos/chevrolet/aveo', 'c,marca-vehiculo,modelo')
ok(bueno && bueno.marca === 'Chevrolet' && bueno.modelo === 'Aveo',
  'Chevrolet Aveo se lee entero')
ok(bueno && bueno.modeloImposible === false,
  'Chevrolet Aveo NO se marca como imposible')

/* --- sin modelo tampoco se marca: no venia, no es que este mal --- */
const soloMarca = deRuta('/frenos/chevrolet', 'c,marca-vehiculo')
ok(soloMarca && soloMarca.modelo === null, 'sin modelo en la URL, modelo es null')
ok(soloMarca && soloMarca.modeloImposible === false,
  'sin modelo NO se marca como imposible (es la distincion que faltaba)')

/* --- el caso malo --- */
const malo = deRuta('/frenos/chevrolet/logan', 'c,marca-vehiculo,modelo')
ok(malo && malo.marca === 'Chevrolet', 'Chevrolet Logan: la marca se reconoce')
ok(malo && malo.modelo === null, 'Chevrolet Logan: el modelo no se da por bueno')
ok(malo && malo.modeloImposible === true, 'Chevrolet Logan SI se marca como imposible')
ok(malo && malo.modeloCrudo === 'logan',
  'y se conserva el segmento crudo para poder nombrarlo — ' + (malo && malo.modeloCrudo))

/* --- los gemelos no son el caso malo --- */
/* Media gama de Suzuki se vendio en Colombia como Chevrolet, asi que el
   Vitara existe bajo las dos marcas. Marcarlo seria un falso positivo. */
const gemelo = deRuta('/frenos/chevrolet/vitara', 'c,marca-vehiculo,modelo')
ok(gemelo && gemelo.modeloImposible === false && gemelo.modelo === 'Vitara',
  'Chevrolet Vitara (gemelo real) NO se marca')

/* --- y la pagina lo pinta --- */
const pagina = fs.readFileSync('react/VehiculoEnPagina.js', 'utf8')
ok(/modeloImposible/.test(pagina),
  'VehiculoEnPagina lee modeloImposible')
ok(/role="alert"/.test(pagina),
  'y lo anuncia como alerta, no como nota de contexto')
ok(pagina.indexOf('const noExiste') < pagina.indexOf('const hayConflicto'),
  'se comprueba ANTES del conflicto: si el carro no existe, lo demas sobra')
ok(/!noExiste && !hayConflicto/.test(pagina),
  'y el aviso sale aunque no haya vehiculo guardado')

console.log(fallos ? `\n${fallos} ROJO` : '\nTODO VERDE')
process.exit(fallos ? 1 : 0)
