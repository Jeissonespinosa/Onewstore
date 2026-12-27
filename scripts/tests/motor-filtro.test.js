/*
 * El motor como filtro: que el valor que pone la tienda en la URL sea el
 * mismo que el script crea en VTEX.
 *
 * ESTE ES EL FALLO QUE VIGILA. motorCanonico() en react/vehiculo.js y
 * canonico() en scripts/crear-motor-vtex.py tienen que dar exactamente lo
 * mismo. Si una se toca y la otra no, la URL apunta a un valor que no existe
 * en el catalogo y la pagina sale VACIA — peor que no filtrar, porque el
 * cliente concluye que no tenemos la pieza.
 *
 * No se compara a ojo ni con una muestra: se corren las dos sobre todas las
 * motorizaciones del archivo y se exige cero diferencias.
 *
 *   node scripts/tests/motor-filtro.test.js
 */
const fs = require('fs')
const { execFileSync } = require('child_process')

let fallos = 0
const ok = (cond, que) => {
  if (!cond) { console.log('  ROJO  ' + que); fallos++ } else { console.log('  verde ' + que) }
}

/* --- cargar react/vehiculo.js como hacen los demas tests --- */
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

/* `como` null = el archivo tal cual esta hoy; true/false = forzado, para
   poder probar los dos comportamientos sin depender de en que posicion este
   el interruptor en este momento. */
const cargar = (como) => {
  let codigo = src
    .split('\n').filter(l => !l.startsWith('import')).join('\n')
    .replace(/^export (const|function|default) /gm, '$1 ')
    .replace(/^export /gm, '')
  if (!/const MOTOR_FILTRA = (true|false)/.test(codigo)) {
    throw new Error('no encontre el interruptor MOTOR_FILTRA en react/vehiculo.js')
  }
  if (como !== null) {
    /* Forzar al valor pedido. Puede quedar igual que estaba, y esta bien:
       lo que importa es el valor final, no que haya cambiado. */
    codigo = codigo.replace(/const MOTOR_FILTRA = (true|false)/,
      'const MOTOR_FILTRA = ' + String(como))
  }
  const caja = {}
  eval(codigo + `
    caja.motorCanonico = motorCanonico
    caja.motorDeFiltro = motorDeFiltro
    caja.rutaConVehiculo = rutaConVehiculo
    caja.vehiculoDeRuta = vehiculoDeRuta
    caja.MOTOR_FILTRA = MOTOR_FILTRA
    caja.categoriaUsaMotor = categoriaUsaMotor
  `)
  return caja
}

const real = cargar(null)
const apagado = cargar(false)
const encendido = cargar(true)

/* --- 1. paridad con el script de Python, motorizacion por motorizacion --- */
const ref = JSON.parse(execFileSync('python3', ['-c', `
import importlib.util, json, sys
spec = importlib.util.spec_from_file_location('m', 'scripts/crear-motor-vtex.py')
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
datos = json.load(open('react/data/motorizaciones.json', encoding='utf-8'))
out = {}
for sec in datos:
    for marca, modelos in datos[sec].items():
        for modelo, ficha in modelos.items():
            for mo in ficha.get('motores', []):
                out[mo['nombre']] = m.canonico(mo['nombre'])
json.dump(out, sys.stdout, ensure_ascii=False)
`], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }))

const nombres = Object.keys(ref)
const distintos = nombres.filter(n => (apagado.motorCanonico(n) || null) !== (ref[n] || null))
ok(nombres.length > 400, `hay motorizaciones distintas que comparar (${nombres.length})`)
ok(distintos.length === 0,
  `motorCanonico() == canonico() en las ${nombres.length} motorizaciones` +
  (distintos.length ? ` — difieren ${distintos.length}: ` +
    distintos.slice(0, 3).map(n => `"${n}" js=${apagado.motorCanonico(n)} py=${ref[n]}`).join(' | ') : ''))

const canon = new Set(Object.values(ref).filter(Boolean))
ok(canon.has('1.4 Turbo gasolina') && canon.has('2.0 Diésel') && canon.has('Eléctrico'),
  'los canonicos tienen la forma esperada (cilindraje + aspiracion + combustible)')

/* --- 2. el interruptor apagado no toca la URL --- */
const CATS0 = Object.keys(require('../../react/data/categorias-motor.json').categorias)[0]
const RUTA = CATS0
const BUSCA = '?map=' + CATS0.replace(/^\//, '').split('/').map(() => 'c').join(',')
const VEH = { marca: 'Mazda', modelo: 'Mazda 3', ano: '2019', motor: '2.0' }

const sinMotor = apagado.rutaConVehiculo(RUTA, BUSCA, VEH)
ok(typeof real.MOTOR_FILTRA === 'boolean',
  'el interruptor existe y hoy esta ' + (real.MOTOR_FILTRA ? 'ENCENDIDO' : 'apagado'))
ok(sinMotor && sinMotor.indexOf('motor') < 0,
  'apagado: la URL NO lleva motor — ' + sinMotor)

/* --- 3. encendido, lleva el canonico y no el rotulo --- */
/* RUTA tiene que ser una categoria de motor, o la clave no se añade. */
const conMotor = encendido.rutaConVehiculo(RUTA, BUSCA, VEH)
const esperado = encendido.motorDeFiltro('carros', 'Mazda', 'Mazda 3', '2.0')
ok(!!esperado, 'el Mazda 3 2.0 tiene canonico: ' + esperado)
ok(conMotor && /[?&]map=[^&]*\bmotor\b/.test(conMotor),
  'encendido: la URL lleva la clave motor en el map — ' + conMotor)
if (esperado) {
  const slug = esperado.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  ok(conMotor.indexOf('/' + slug) >= 0,
    `encendido: el segmento es el canonico en slug ("${slug}"), no el rotulo del selector`)
}
ok(encendido.rutaConVehiculo(RUTA, BUSCA, { marca: 'Mazda', modelo: 'Mazda 3', ano: '2019' })
  .indexOf('motor') < 0, 'encendido pero sin motor escogido: la URL no lo inventa')

/* --- 3bis. SOLO donde la pieza cambia con el motor ---------------------
   Esta es la guardia que evita el desastre. En VTEX un producto sin valor en
   una especificacion queda FUERA del filtro, no dentro: medido contra el
   buscador, /carros sin filtrar da 35 productos y filtrando por
   Motor=1.2 Gasolina da 1. Si el motor se aplicara en toda la tienda, quien
   escogiera su motor dejaria de ver pastillas, carroceria y llantas. */
const CATS = require('../../react/data/categorias-motor.json').categorias
const UNA_DE_MOTOR = Object.keys(CATS)[0]
ok(UNA_DE_MOTOR && UNA_DE_MOTOR.indexOf('/carros/') === 0,
  'categorias-motor.json trae rutas de carros (' + Object.keys(CATS).length + ')')

/* LA URL PUBLICADA NO ES LA RUTA CALCULADA, y por poco nos cuesta el filtro.
   VTEX convierte cada parentesis en un guion y no los junta, asi que
   "Reparticion (distribucion)" se publica como reparticion--distribucion-.
   Son 87 de 597 categorias, y una de ellas es kits-de-reparticion. El
   navegador ve la url, asi que si estas dos se separan el filtro deja de
   aplicarse ahi en silencio. */
const REGISTRO = require('../../catalogo/categorias-vtex.json').categorias
const desincronizadas = Object.keys(CATS).filter(
  r => !REGISTRO[r] || REGISTRO[r].url !== CATS[r].url)
ok(desincronizadas.length === 0,
  'la url de cada categoria coincide con catalogo/categorias-vtex.json' +
  (desincronizadas.length
    ? ' — desincronizadas: ' + desincronizadas.join(', ') +
      ' (corre scripts/sincronizar-urls-vtex.py)'
    : ''))

const conParentesis = Object.keys(CATS).filter(r => CATS[r].url !== r)
ok(conParentesis.every(r => encendido.categoriaUsaMotor(CATS[r].url)),
  'las categorias cuya url difiere de la ruta se reconocen POR LA URL' +
  (conParentesis.length ? ' (' + conParentesis.length + ': ' +
    conParentesis.map(r => CATS[r].url).join(', ') + ')' : ' (hoy ninguna difiere)'))

const comoRuta = r => r.replace(/^\//, '').split('/')
const enCategoria = (ruta, veh) => {
  const segs = comoRuta(ruta)
  return encendido.rutaConVehiculo('/' + segs.join('/'),
    '?map=' + segs.map(() => 'c').join(','), veh)
}

const enMotor = enCategoria(UNA_DE_MOTOR, VEH)
ok(/[?&]map=[^&]*\bmotor\b/.test(enMotor || ''),
  'en ' + UNA_DE_MOTOR + ' SI se filtra por motor')

const NO_MOTOR = '/carros/frenos/pastillas-de-freno'
ok(!CATS[NO_MOTOR], NO_MOTOR + ' no esta en la lista, como debe ser')
const enFrenos = enCategoria(NO_MOTOR, VEH)
ok(enFrenos && enFrenos.indexOf('motor') < 0,
  'en pastillas de freno NO se filtra por motor — ' + enFrenos)
ok(enFrenos && enFrenos.indexOf('mazda-3') >= 0,
  'pero marca, modelo y año siguen filtrando ahi')

ok(encendido.categoriaUsaMotor(UNA_DE_MOTOR) === true &&
   encendido.categoriaUsaMotor(NO_MOTOR) === false &&
   encendido.categoriaUsaMotor('') === false,
  'categoriaUsaMotor distingue las tres situaciones')

/* --- 4. ida y vuelta: lo que se escribe se vuelve a leer --- */
const base = JSON.parse(fs.readFileSync('react/data/vehiculos-colombia.json', 'utf8')).carros
const [camino, cola] = conMotor.split('?')
const leido = encendido.vehiculoDeRuta(camino, '?' + cola, base)
ok(leido && leido.marca === 'Mazda' && leido.modelo === 'Mazda 3' && leido.ano === '2019',
  'vehiculoDeRuta vuelve a leer marca, modelo y año de la URL que acabamos de armar')
ok(leido && !!leido.motor, 'vehiculoDeRuta tambien lee el motor — ' + (leido && leido.motor))

console.log(fallos ? `\n${fallos} ROJO` : '\nTODO VERDE')
process.exit(fallos ? 1 : 0)
