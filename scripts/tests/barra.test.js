/*
 * Que pestaña se enciende en la franja de secciones.
 *
 *   node scripts/tests/barra.test.js
 *
 * Lo que se protege: que NO se marque una seccion en la que no estas.
 * seccionDe() de vehiculo.js devuelve 'carros' para todo lo que no sea
 * /motos ni /herramientas —y hace bien, el selector del header necesita una
 * seccion siempre— pero usarla aqui encendia Carros en /contacto. Desde que
 * el menu "Categorias" se fia de esta señal para esconder su columna de
 * secciones, marcar mal cuesta el doble.
 */
const fs = require('fs')
const src = fs.readFileSync('react/RxBarraSecciones.js', 'utf8')
const codigo = src
  .split('\n')
  .filter(l => !l.startsWith('import'))
  .join('\n')
  // Se corta antes del primer JSX: eval() de Node no lo entiende y aqui
  // solo hacen falta las funciones puras.
  .split('const Icono')[0]
  .replace(/^export (function|const) /gm, '$1 ')
eval(codigo + '\nglobal.seccionDeVerdad = seccionDeVerdad; global.SECCIONES = SECCIONES;')

let fallos = 0
const prueba = (nombre, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(`  ${ok ? 'OK  ' : 'FALLA'} ${nombre}`)
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        real:     ${JSON.stringify(real)}`)
}

console.log('=== las landings ===')
prueba('/carros', seccionDeVerdad('/carros'), 'carros')
prueba('/motos', seccionDeVerdad('/motos'), 'motos')
prueba('/herramientas', seccionDeVerdad('/herramientas'), 'herramientas')

console.log('\n=== dentro de una seccion ===')
prueba('una macro', seccionDeVerdad('/carros/frenos'), 'carros')
prueba('una hoja', seccionDeVerdad('/motos/frenos/pastillas-de-freno'), 'motos')
prueba('con query', seccionDeVerdad('/carros/frenos?map=c,c'), 'carros')
prueba('con barra final', seccionDeVerdad('/carros/'), 'carros')

console.log('\n=== FUERA de toda seccion: no se marca nada ===')
// Esto es lo que estaba mal. seccionDe() devolvia 'carros' en los cuatro.
prueba('la home', seccionDeVerdad('/'), null)
prueba('/contacto', seccionDeVerdad('/contacto'), null)
prueba('/politicas', seccionDeVerdad('/politicas'), null)
prueba('/quienes-somos', seccionDeVerdad('/quienes-somos'), null)
prueba('/preguntas-frecuentes', seccionDeVerdad('/preguntas-frecuentes'), null)
prueba('una ficha de producto', seccionDeVerdad('/pastillas-bosch-aveo/p'), null)
prueba('una busqueda', seccionDeVerdad('/?_q=frenos'), null)

console.log('\n=== nombres que EMPIEZAN igual pero no son ===')
// /carroceria no es /carros. Comparar con indexOf a secas lo daria por bueno.
prueba('/carroceria', seccionDeVerdad('/carroceria'), null)
prueba('/motosierra', seccionDeVerdad('/motosierra'), null)
prueba('/herramientas-usadas', seccionDeVerdad('/herramientas-usadas'), null)

console.log('\n=== basura ===')
prueba('vacio', seccionDeVerdad(''), null)
prueba('nulo', seccionDeVerdad(null), null)
prueba('mayusculas', seccionDeVerdad('/CARROS/Frenos'), 'carros')

console.log(fallos ? `\n${fallos} PRUEBAS FALLIDAS` : '\nTodas las pruebas pasaron')
process.exit(fallos ? 1 : 0)
