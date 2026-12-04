/*
 * El hueco que las secciones reservan mientras cargan.
 *
 *   node scripts/tests/hueco.test.js
 *
 * POR QUE EXISTE. RxRecomendados y RxDestacado devolvian null hasta que
 * llegaba la peticion, o sea que no ocupaban nada y entraban de golpe.
 * Medido en /herramientas a 614px: 366 px insertados en y=483, dentro del
 * pliegue de 665, CLS 0.327. En /carros y /motos no se veia porque su
 * hero-slider mide 576 px y deja el riel en y=884, fuera de pantalla: la
 * misma inserccion, pero donde nadie la nota. Por eso el defecto parecia de
 * una sola pagina.
 *
 * Lo fragil del arreglo es que CARGANDO y VACIO se distingan. Si alguien
 * vuelve a juntarlos, el hueco desaparece o —peor— se queda pintado sobre
 * una seccion que no tiene nada. Eso es lo que vigila este test.
 *
 * Las alturas no se comprueban aqui (son del navegador, no de la fuente),
 * pero quedan anotadas por si hay que repetir la medida: tarjeta 233 px sin
 * rotulo "Para ..." y 253 con el; riel 241; hero del destacado 154.
 */
const fs = require('fs')

let fallos = 0
const prueba = (nombre, ok, detalle) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'OK  ' : 'FALLA'} ${nombre}`)
  if (!ok && detalle) console.log('        ' + detalle)
}

const rec = fs.readFileSync('react/RxRecomendados.js', 'utf8')
const des = fs.readFileSync('react/RxDestacado.js', 'utf8')
const tar = fs.readFileSync('react/rxTarjeta.js', 'utf8')

console.log('=== cargando y vacio no se confunden ===')
{
  /* lista === null es "no contesto"; lista === [] es "no hay". La guarda
     vieja (!lista || !lista.length) trataba los dos igual. */
  prueba('RxRecomendados distingue null de []',
    /const cargando = lista === null/.test(rec) &&
    /if \(!cargando && !lista\.length\) return null/.test(rec),
    'si vuelve a ser (!lista || !lista.length) se pierde el hueco')
  /* En RxDestacado hero===null significa las dos cosas, asi que hace falta
     una bandera aparte. */
  prueba('RxDestacado lleva bandera propia de carga',
    /const \[cargando, setCargando\] = useState\(true\)/.test(des),
    'hero === null es a la vez "cargando" y "no hay"')
  prueba('y la apaga en el then Y en el catch',
    (des.match(/setCargando\(false\)/g) || []).length >= 2,
    'si solo se apaga en el then, un fallo de red deja el hueco pintado para siempre')
  prueba('y la reinicia en cada peticion', /setCargando\(true\)/.test(des),
    'al navegar de /carros a /motos quedaria en false y no reservaria nada')
}

console.log('\n=== el hueco se pinta solo mientras carga ===')
{
  prueba('RxRecomendados pinta huecos si cargando', /cargando\s*\n?\s*\?\s*Array\.from/.test(rec))
  prueba('RxDestacado pinta hero en hueco si cargando', /\{cargando \? \(/.test(des))
  prueba('y sin la columna de al lado', /haySegunda && !cargando/.test(des),
    'lo de al lado depende del vehiculo: ponerlo y quitarlo es mover la pagina dos veces')
}

console.log('\n=== el alto del hueco sale de las MISMAS clases ===')
{
  /* Reutilizar .rx-c y .rx-d__hero en vez de poner un min-height a mano:
     asi el alto no se desfasa el dia que alguien cambie un padding. */
  prueba('la tarjeta hueca reusa .rx-c', /className="rx-c rx-c--hueco"/.test(tar),
    'con un min-height copiado, cualquier cambio de relleno descuadra el hueco')
  prueba('el hero hueco reusa .rx-d__hero',
    /className="rx-d__hero rx-d__hero--hueco"/.test(des))
  prueba('no hay min-height a pelo en los huecos',
    !/rx-c--hueco\{[^}]*min-height/.test(tar) &&
    !/rx-d__hero--hueco\{[^}]*min-height/.test(des))
}

console.log('\n=== el rotulo "Para ..." se reserva solo donde existe ===')
{
  /* Lo llevan las piezas declaradas para un vehiculo: en /carros 11 de 12,
     en /herramientas ninguna. Suma 20 px. Sin esto el hueco acertaba en una
     seccion y se quedaba corto en las otras dos. */
  prueba('la tarjeta hueca acepta conPara', /conPara = false/.test(tar))
  prueba('y RxRecomendados lo ata a la seccion',
    /conPara=\{seccion !== 'herramientas'\}/.test(rec),
    'herramientas no filtra por vehiculo, asi que ahi no hay rotulo')
}

console.log('\n=== los huecos no se anuncian a un lector de pantalla ===')
{
  prueba('la tarjeta hueca va aria-hidden', /rx-c rx-c--hueco" aria-hidden="true"/.test(tar))
  prueba('el hero hueco va aria-hidden', /rx-d__hero--hueco" aria-hidden="true"/.test(des))
}

console.log('\n=== y respetan a quien pidio menos movimiento ===')
{
  prueba('el latido se apaga con prefers-reduced-motion',
    /prefers-reduced-motion:reduce\)\{[\s\S]{0,260}animation:none/.test(tar) &&
    /prefers-reduced-motion:reduce\)\{[\s\S]{0,260}animation:none/.test(des))
  prueba('el keyframe usa 0%/100%, no from/to',
    /@keyframes rxLatido\{0%\{/.test(tar) && !/@keyframes rxLatido\{from/.test(tar),
    'el validador de CSS de VTEX cuenta from y to como selectores de tipo')
}

console.log('\n=== RxVisto se queda como esta, a proposito ===')
{
  /* No lleva hueco y no es un olvido: para quien entra por primera vez no
     hay nada que mostrar, asi que un hueco apareceria y se iria, metiendo
     un salto donde hoy no hay ninguno. Ademas lee de localStorage (un
     fotograma, no una peticion) y cae siempre bajo el pliegue: medido,
     y=1363 en /motos y y=849 en /herramientas. */
  const vis = fs.readFileSync('react/RxVisto.js', 'utf8')
  prueba('RxVisto sigue leyendo en un efecto, no en el render',
    /useEffect\(\(\) => \{ setLista\(leer\(\)\) \}, \[\]\)/.test(vis),
    'leerlo en el render rompe la hidratacion: localStorage no existe en el servidor')
  prueba('y no se le metio un hueco', !/hueco/i.test(vis),
    'para un visitante nuevo no hay nada: el hueco se iria y eso ES un salto')
}

console.log(`\n${fallos === 0 ? 'todo OK' : fallos + ' fallo(s)'}`)
process.exit(fallos === 0 ? 0 : 1)
