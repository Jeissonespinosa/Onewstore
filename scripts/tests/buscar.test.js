/*
 * El precio que se le muestra al cliente.
 *
 *   node scripts/tests/buscar.test.js
 */
const fs = require('fs')
const src = fs.readFileSync('react/buscar.js', 'utf8')
const codigo = src
  .split('\n')
  .filter(l => !l.startsWith('import'))
  .join('\n')
  .replace(/^export (async function|function|const) /gm, '$1 ')
  .replace(/^export .*$/gm, '')
eval(codigo + '\nglobal.aProducto = aProducto; global.pesos = pesos;' +
     'global.rutaFacet = rutaFacet; global.conTope = conTope; global.loDeAbajo = loDeAbajo;' +
     'global.porIds = porIds; global.aProductoDeCatalogo = aProductoDeCatalogo;' +
     'global.rutaDeVehiculo = rutaDeVehiculo;')

let fallos = 0
const prueba = (nombre, real, esperado) => {
  const ok = JSON.stringify(real) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(`  ${ok ? 'OK  ' : 'FALLA'} ${nombre}`)
  if (!ok) console.log(`        esperado: ${JSON.stringify(esperado)}\n        real:     ${JSON.stringify(real)}`)
}

const crudo = (precio, lista, cantidad = 10) => ({
  productId: '9',
  productName: 'Llanta Aeolus AGC28 1100-20',
  brand: 'Aeolus',
  link: '/llanta-aeolus/p',
  items: [{
    images: [{ imageUrl: 'https://x/y.png' }],
    sellers: [{ commertialOffer: { Price: precio, ListPrice: lista, AvailableQuantity: cantidad } }],
  }],
})

console.log('=== el precio viene en PESOS, no en centavos ===')
// Comprobado contra /api/pricing/prices/9: basePrice 1591272 = Price 1591272.
// Dividir por 100 mostraba una llanta de camion a $15.913.
prueba('1591272 -> $ 1.591.272', aProducto(crudo(1591272, 1591272)).precioTexto, '$ 1.591.272')
prueba('con decimales se redondea', aProducto(crudo(670435.92, 670435.92)).precioTexto, '$ 670.436')

console.log('\n=== precio 0 no es gratis ===')
// Dos productos de prueba quedaron sin precio cargado. "$ 0" se lee como
// oferta y no se puede comprar.
prueba('Price 0 -> sin texto de precio', aProducto(crudo(0, 0, 0)).precioTexto, '')
prueba('y queda marcado agotado', aProducto(crudo(0, 0, 0)).agotado, true)

console.log('\n=== el tachado solo si hay descuento de verdad ===')
prueba('mismo precio -> sin tachado', aProducto(crudo(100000, 100000)).antes, null)
prueba('lista mayor -> tachado', aProducto(crudo(80000, 100000)).antes, '$ 100.000')
prueba('lista menor no inventa descuento', aProducto(crudo(100000, 80000)).antes, null)

console.log('\n=== disponibilidad ===')
prueba('con stock no esta agotado', aProducto(crudo(1000, 1000, 5)).agotado, false)
prueba('sin stock esta agotado', aProducto(crudo(1000, 1000, 0)).agotado, true)

console.log('\n=== un producto incompleto no revienta el panel ===')
prueba('sin items', aProducto({ productId: '1', productName: 'X' }).precioTexto, '')
prueba('sin imagen', aProducto({ productId: '1', items: [{ sellers: [] }] }).imagen, null)
prueba('sin link usa linkText', aProducto({ productId: '1', linkText: 'abc' }).url, '/abc/p')


console.log('\n=== lo que va debajo de los resultados ===')
/* La ruta de categoria en ESTE endpoint lleva la llave adentro. La forma de
   la tienda ("/carros/frenos?map=c,c") devuelve cero sin avisar, que fue
   justo lo que me paso al construirlo. */
prueba('la ruta de categoria lleva la llave',
  rutaFacet('/carros/frenos'), 'category-1/carros/category-2/frenos')
prueba('tres niveles', rutaFacet('/carros/frenos/pastillas-de-freno'),
  'category-1/carros/category-2/frenos/category-3/pastillas-de-freno')
prueba('sin ruta no hay facet', rutaFacet(''), '')

/* El tope de espera: si un endpoint no contesta, el bloque no se puede
   quedar colgado. Paso de verdad con sponsored_products y dejo la seccion
   entera sin pintar, incluidos los universales que si habian respondido. */
const lento = new Promise(() => {})
const rapido = Promise.resolve('listo')

/* Un producto como los que devuelve product_search, con o sin vehiculo
   declarado en las especificaciones. */
const prod = (id, nombre, props) => ({
  productId: String(id),
  productName: nombre,
  link: '/x/p',
  properties: props || [],
  items: [{ images: [], sellers: [{ commertialOffer: { Price: 1000, ListPrice: 1000, AvailableQuantity: 1 } }] }],
})
const conVehiculo = (id, nombre, marca, modelo) => prod(id, nombre, [
  { name: 'Marca vehículo', values: [marca] },
  { name: 'Modelo', values: [modelo] },
])

;(async () => {
  prueba('lo que responde, pasa', await conTope(rapido), 'listo')
  const t = Date.now()
  const r = await conTope(lento)
  prueba('lo que se cuelga se corta', r, null)
  prueba('y no espera para siempre', Date.now() - t < 6000, true)

  console.log('\n=== un "universal" no puede declarar vehiculo ===')
  /* Visto en vivo: /motos/accesorios esta marcado universal en el arbol,
     pero adentro cuelga "Defensas (mataperros)", que es de un modelo
     exacto. La defensa del Boxer CT 100 aparecia bajo el rotulo "sirve
     para cualquier vehiculo" en una pagina de Pulsar. El producto manda
     sobre el arbol. */
  const respuestas = {
    'category-1/motos/category-2/accesorios': [
      prod(1, 'Baúl trasero 45 L con base universal'),
      conVehiculo(2, 'Defensa delantera tubular Bajaj Boxer CT 100', 'Bajaj', 'Boxer CT 100'),
    ],
    'category-1/motos/category-2/frenos/category-3/pastillas-de-freno': [
      conVehiculo(3, 'Pastillas Pulsar NS 200', 'Bajaj', 'Pulsar 200 NS'),
    ],
  }
  global.fetch = async url => {
    const clave = Object.keys(respuestas).find(k => url.includes(k))
    return {
      ok: true,
      json: async () => ({ products: clave ? respuestas[clave] : [] }),
    }
  }

  const abajo = await loDeAbajo({
    categoria: '/motos/frenos/pastillas-de-freno',
    universales: ['/motos/accesorios'],
  })
  prueba('el baul universal entra',
    abajo.universales.map(p => p.nombre), ['Baúl trasero 45 L con base universal'])
  prueba('la defensa de un modelo NO entra en universales',
    abajo.universales.some(p => /Defensa/.test(p.nombre)), false)
  prueba('la categoria si trae el suyo, con rotulo',
    abajo.deLaCategoria.map(p => p.paraQue), ['Bajaj Pulsar 200 NS'])
  prueba('y ningun universal lleva rotulo de vehiculo',
    abajo.universales.filter(p => p.paraQue), [])


  /* ============================================================
     ESPACIOS DE LAS LANDINGS: traer productos concretos
     ============================================================ */

  /* El catalogo clasico devuelve otra forma que Intelligent Search. */
  const crudoCat = (id, slug, nombre, specs = {}) => ({
    productId: id,
    linkText: slug,
    productName: nombre,
    brand: 'Bosch',
    /* Absoluto y con el host del WORKSPACE: si se usa, la tienda queda llena
       de enlaces a un workspace de desarrollo. */
    link: 'https://devwilbis--onewstore.myvtex.com/' + slug + '/p',
    allSpecifications: Object.keys(specs),
    ...specs,
    items: [{
      images: [{ imageUrl: 'https://x/' + id + '.png' }],
      sellers: [{ commertialOffer: { Price: 100000, ListPrice: 100000, AvailableQuantity: 5 } }],
    }],
  })

  console.log('\n=== la forma del catalogo se traduce bien ===')
  {
    const p = aProductoDeCatalogo(
      crudoCat('11', 'bomper-bmw-serie-1', 'Bómper delantero BMW Serie 1',
        { 'Marca vehículo': ['BMW'], Modelo: ['Serie 1'] })
    )
    // Las especificaciones del catalogo NO vienen en properties sino en la
    // raiz. Sin traducirlas, el bomper saldria sin rotulo de vehiculo y
    // alguien con un Corolla lo compraria.
    prueba('el rotulo de vehiculo se arma desde allSpecifications', p.paraQue, 'BMW Serie 1')
    // p.link del catalogo apunta al workspace: hay que ignorarlo.
    prueba('la url se arma desde linkText, no desde link', p.url, '/bomper-bmw-serie-1/p')
    prueba('nombre', p.nombre, 'Bómper delantero BMW Serie 1')
    prueba('precio', p.precioTexto, '$ 100.000')
  }

  console.log('\n=== porIds respeta el ORDEN pedido ===')
  {
    // Un espacio pautado se vende EN UNA POSICION. Si el catalogo devuelve los
    // productos en otro orden, el anunciante no recibe lo que pago.
    const pedidas = []
    global.fetch = async url => {
      pedidas.push(url)
      if (url.indexOf('fq=productId') >= 0) {
        // A proposito al reves de como se pidieron.
        return { ok: true, json: async () => [
          crudoCat('30', 'c', 'Tercero'),
          crudoCat('10', 'a', 'Primero'),
          crudoCat('20', 'b', 'Segundo'),
        ] }
      }
      return { ok: true, json: async () => [] }
    }
    const r = await porIds('10,20,30')
    prueba('vuelven en el orden pedido', r.map(p => p.nombre), ['Primero', 'Segundo', 'Tercero'])
    prueba('los ids van en UNA sola peticion', pedidas.length, 1)
  }

  console.log('\n=== porIds acepta slugs y mezcla ===')
  {
    global.fetch = async url => {
      if (url.indexOf('fq=productId:10') >= 0) {
        return { ok: true, json: async () => [crudoCat('10', 'a', 'El del id')] }
      }
      if (url.indexOf('/search/mi-slug/p') >= 0) {
        return { ok: true, json: async () => [crudoCat('77', 'mi-slug', 'El del slug')] }
      }
      return { ok: true, json: async () => [] }
    }
    prueba('id + slug, en orden', (await porIds('10,mi-slug')).map(p => p.nombre),
      ['El del id', 'El del slug'])
    prueba('slug primero, tambien en orden', (await porIds(' mi-slug , 10 ')).map(p => p.nombre),
      ['El del slug', 'El del id'])
  }

  console.log('\n=== porIds no se cae con basura ===')
  {
    global.fetch = async () => ({ ok: true, json: async () => [] })
    prueba('vacio', await porIds(''), [])
    prueba('nulo', await porIds(null), [])
    prueba('solo comas', await porIds(',,,'), [])
    // Un id que no existe no debe dejar un hueco ni un undefined en la lista.
    prueba('id inexistente se omite', await porIds('99999'), [])
  }

  console.log('\n=== porIds no repite ===')
  {
    global.fetch = async url => (url.indexOf('fq=productId') >= 0
      ? { ok: true, json: async () => [crudoCat('10', 'a', 'Uno')] }
      : { ok: true, json: async () => [] })
    // El mismo producto pedido por id y por slug es UN producto.
    prueba('id repetido sale una vez', (await porIds('10,10')).length, 1)
  }


  console.log('\n=== el filtro por vehiculo exige MARCA Y MODELO ===')
  // Las especificaciones de un producto son listas PARALELAS que no se
  // emparejan. La llanta Michelin del catalogo declara:
  //   Marca: Renault, Chevrolet, Kia, Hyundai, Nissan
  //   Modelo: Logan,  Sail,      Rio, Accent,  March
  // Es para el Kia RIO. Filtrando solo por marca-vehiculo/kia tambien le
  // sale a quien guardo un Kia PICANTO, y nada en las facetas dice que
  // "Kia" va con "Rio". Esa recomendacion termina en devolucion.
  prueba('lleva marca Y modelo',
    rutaDeVehiculo('carros', { marca: 'Chevrolet', modelo: 'Aveo' }),
    'category-1/carros/marca-vehiculo/chevrolet/modelo/aveo')
  prueba('SIN modelo no se filtra: mejor nada que la pieza de otro',
    rutaDeVehiculo('carros', { marca: 'Kia' }), null)
  prueba('el año no entra (los productos se declaran por rangos)',
    rutaDeVehiculo('carros', { marca: 'Chevrolet', modelo: 'Aveo', ano: 2012 }),
    'category-1/carros/marca-vehiculo/chevrolet/modelo/aveo')
  prueba('motos igual',
    rutaDeVehiculo('motos', { marca: 'Bajaj', modelo: 'Boxer CT 100' }),
    'category-1/motos/marca-vehiculo/bajaj/modelo/boxer%20ct%20100')

  console.log('\n=== en herramientas NO se filtra por vehiculo ===')
  // Una copa de 14 no depende del carro.
  prueba('herramientas, aunque haya vehiculo guardado',
    rutaDeVehiculo('herramientas', { marca: 'Chevrolet', modelo: 'Aveo' }), null)
  prueba('sin vehiculo', rutaDeVehiculo('carros', null), null)
  prueba('vehiculo vacio', rutaDeVehiculo('carros', {}), null)

  console.log(fallos ? `\n${fallos} PRUEBAS FALLIDAS` : '\nTodas las pruebas pasaron')
  process.exit(fallos ? 1 : 0)
})()
