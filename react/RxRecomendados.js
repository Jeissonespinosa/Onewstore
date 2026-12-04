/*
 * PRODUCTOS RECOMENDADOS — el riel que se va revelando al desplazar.
 *
 * ================================================================
 * COMO SE VENDE UN ESPACIO AQUI (la pregunta de Wilbis)
 * ================================================================
 *
 * Hay dos caminos y la seccion soporta los DOS, en este orden de prioridad:
 *
 * 1. "pautados": una lista de productos escrita a mano en
 *    Admin > Storefront > Site Editor. Se aceptan ids (11) o el slug de la
 *    URL (bomper-delantero-bmw-serie-1), separados por coma. Vender un
 *    espacio es agregar el producto del proveedor a esa lista, y se cobra
 *    por posicion porque el orden se respeta exactamente (ver porIds en
 *    buscar.js: Intelligent Search acepta fq y lo IGNORA, por eso esto va
 *    contra el catalogo clasico).
 *    ESTO FUNCIONA HOY, sin contratar nada y sin tocar codigo.
 *
 * 2. VTEX Ads (sponsored_products). El endpoint ya se consulta y responde
 *    200 con una lista VACIA, porque devolver algo exige tener contratado
 *    el modulo de retail media de VTEX y una campaña creada. Es una gestion
 *    comercial con VTEX, no codigo: el dia que se active, los productos
 *    empiezan a aparecer aqui solos. No hay que volver a este archivo.
 *
 * Los dos se marcan "Patrocinado". No es opcional: el Estatuto del
 * Consumidor (Ley 1480 de 2011) pide que la publicidad se identifique, y
 * aparte, sin el sello el cliente no puede distinguir un consejo de un
 * anuncio y acaba desconfiando de los dos.
 *
 * El resto del riel se rellena con catalogo real, nunca se deja a medias:
 * un espacio pautado vacio tiene que verse como una seccion normal, no como
 * un hueco.
 *
 * ================================================================
 * Y SI HAY VEHICULO GUARDADO
 * ================================================================
 * El relleno sale filtrado por el vehiculo activo. En herramientas no:
 * una copa de 14 no depende del carro.
 */
import React, { useEffect, useState } from 'react'
import { useRuntime } from 'vtex.render-runtime'
import { useCssHandles } from 'vtex.css-handles'
import { porIds, aProducto, rutaDeVehiculo } from './buscar'
import { seccionDe, rutaDe, leer, nombreDe, suscribir } from './vehiculo'
import { useRevelar, CSS_BASE, clasesRev, retardo } from './rxRevelar'
import RxTarjeta, { RxTarjetaHueco, CSS_TARJETA } from './rxTarjeta'

const CSS_HANDLES = ['rxRecomendados']
const BASE = '/api/io/_v/api/intelligent-search'

const traer = async url => {
  try {
    const r = await fetch(url)
    if (!r.ok) return []
    const d = await r.json()
    return ((d && d.products) || []).map(aProducto)
  } catch (e) {
    return []
  }
}

/* Lo que no se puede pautar no se pinta vacio: se rellena con catalogo.

   Devuelve las dos listas por separado porque el subtitulo solo puede
   decir "para tu <vehiculo>" si DE VERDAD vino algo del vehiculo. */
async function relleno(seccion, vehiculo, cuantos) {
  const base = 'category-1/' + seccion
  /* Marca Y modelo. Ver rutaDeVehiculo en buscar.js: filtrar solo por marca
     le ofrece al del Kia Picanto una llanta declarada para el Kia Rio. */
  const conVeh = rutaDeVehiculo(seccion, vehiculo)
  /* Las dos llamadas salen juntas para no encadenar esperas. */
  const [delVeh, deSeccion] = await Promise.all([
    conVeh ? traer(BASE + '/product_search/' + conVeh + '?count=' + cuantos) : Promise.resolve([]),
    traer(BASE + '/product_search/' + base + '?count=' + (cuantos * 2)),
  ])
  return { delVeh, deSeccion }
}

const sinRepetir = lista => {
  const visto = {}
  return lista.filter(p => p && p.id && !visto[p.id] && (visto[p.id] = true))
}

export default function RxRecomendados({
  titulo = 'Recomendados para ti',
  subtitulo = '',
  pautados = '',
  destacados = '',
  cuantos = 12,
  verMasTexto = '',
  verMasUrl = '',
}) {
  const handles = useCssHandles(CSS_HANDLES)
  const { route } = useRuntime()
  /* useRuntime devuelve un route NUEVO en cada render: se depende de la
     RUTA, que es un string y solo cambia al navegar. */
  const ruta = rutaDe(route)
  const seccion = seccionDe(ruta)

  const [vehiculo, setVehiculo] = useState(null)
  const [lista, setLista] = useState(null)
  /* Si el vehiculo no aporto ni un producto, el subtitulo no lo nombra. */
  const [hayDelVehiculo, setHayDelVehiculo] = useState(false)
  const [refRev, visible] = useRevelar()

  /* El vehiculo puede cambiar sin recargar la pagina (el selector del
     header): hay que repintar el riel cuando eso pase. */
  useEffect(() => {
    if (seccion === 'herramientas') { setVehiculo(null); return undefined }
    setVehiculo(leer(seccion))
    return suscribir(seccion, v => setVehiculo(v))
  }, [seccion])

  useEffect(() => {
    let vivo = true
    const cuantosOk = Math.max(2, Math.min(20, Number(cuantos) || 12))
    Promise.all([porIds(pautados), porIds(destacados)])
      .then(([pauta, elegidos]) =>
        relleno(seccion, vehiculo, cuantosOk).then(({ delVeh, deSeccion }) => {
          if (!vivo) return
          /* Un producto agotado en un espacio pautado sigue siendo un
             espacio pagado: se respeta. En el relleno no, que para eso hay
             catalogo de sobra. */
          const marcados = pauta.map(p => ({ ...p, pautado: true }))
          const hay = delVeh.filter(p => !p.agotado)
          const todo = sinRepetir(
            marcados.concat(elegidos, hay, deSeccion.filter(p => !p.agotado))
          )
          const final = todo.slice(0, cuantosOk)
          /* Que alguno del vehiculo haya SOBREVIVIDO el recorte: si los
             espacios pautados se comieron la fila, el subtitulo tampoco
             puede prometer piezas del vehiculo. */
          const ids = {}
          hay.forEach(p => { ids[p.id] = true })
          setHayDelVehiculo(final.some(p => ids[p.id]))
          setLista(final)
        })
      )
      .catch(() => { if (vivo) setLista([]) })
    return () => { vivo = false }
  }, [seccion, pautados, destacados, cuantos, vehiculo && vehiculo.marca, vehiculo && vehiculo.modelo])

  /* CARGANDO y VACIO no son lo mismo, y antes se trataban igual.
     lista === null es "todavia no contesto"; lista === [] es "contesto y no
     hay nada".

     Devolver null en los dos casos salia caro: la seccion no ocupaba nada y
     entraba de golpe al llegar la peticion, empujando la pagina. Medido en
     /herramientas a 614px: 366 px insertados en y=483, dentro del pliegue
     de 665, y un CLS de 0.327. En /carros y /motos no se notaba porque su
     hero-slider mide 576 px y deja el riel en y=884, fuera de pantalla: la
     misma inserccion, pero donde nadie la ve.

     Asi que mientras carga se reserva el hueco con tarjetas en gris, y solo
     si la respuesta viene vacia se quita la seccion (un titulo sobre una
     fila vacia si parece la tienda rota).

     En movil el riel es un carrusel de UNA fila, asi que su alto no depende
     de cuantas tarjetas haya y el hueco es exacto. De 48rem para arriba es
     una rejilla y el numero si cuenta: se piden las mismas que el fetch
     (cuantosOk), y si el catalogo devuelve menos, la rejilla se ajusta.
     Ahi no importa tanto porque a esa anchura el riel ya cae bajo el
     pliegue. */
  const cargando = lista === null
  if (!cargando && !lista.length) return null

  const nombre = vehiculo && seccion !== 'herramientas' ? nombreDe(vehiculo) : null
  /* Tres casos, y los tres se dicen:

     1. Hay vehiculo y hay piezas suyas en la fila: se nombra.
     2. Hay vehiculo y NO hay ninguna: se DICE. Antes se callaba y rellenaba
        con lo de la seccion, asi que alguien con un Kia Picanto guardado
        veia "Recomendados para ti" sin una sola pieza para su carro y sin
        ninguna explicacion. Parece que el filtro no funciona; en realidad
        funciona y el catalogo todavia no tiene nada para ese modelo.
     3. No hay vehiculo: no se promete nada. */
  /* Mientras carga no se sabe cual de los tres subtitulos toca
     (hayDelVehiculo sale del fetch), y poner el equivocado y corregirlo es
     peor que no poner ninguno. Se calla. */
  /* Si hay vehiculo guardado va a haber subtitulo si o si (una de las dos
     frases), asi que su linea se reserva ya. Sin vehiculo no hay subtitulo
     y no se reserva nada. Lo que no se puede saber es CUAL de las dos, y la
     larga ocupa dos lineas: en ese caso crece una. Mejor eso que perder la
     linea entera, que es lo que pasaba. */
  const reservaSub = cargando && !!vehiculo && seccion !== 'herramientas'
  const sub = cargando ? '' : subtitulo || (
    nombre && hayDelVehiculo
      ? 'Incluye piezas declaradas para tu ' + nombre + '.'
      : nombre
        ? 'Todavía no tenemos piezas declaradas para tu ' + nombre +
          '. Esto es lo demás de la sección.'
        : '')

  const css = CSS_BASE + CSS_TARJETA + `
.rx-s__st--ojo{color:#B4690E;font-weight:600}
.rx-s__st--hueco{display:block;width:70%;max-width:26rem;color:transparent;
  background:#ECECEF;border-radius:.25rem;
  animation:rxLatido 1.4s ease-in-out infinite alternate}
@media (prefers-reduced-motion:reduce){.rx-s__st--hueco{animation:none}}
.rx-rec__riel{display:grid;gap:.75rem;grid-auto-flow:column;
  grid-auto-columns:minmax(9.5rem,1fr);overflow-x:auto;scroll-snap-type:x proximity;
  padding-bottom:.5rem;scrollbar-width:thin}
.rx-rec__riel>*{scroll-snap-align:start}
/* Las columnas son un numero FIJO por tamaño, no auto-fill.
   Con auto-fill el navegador metia 6 columnas a 1440px y, con 12 productos,
   la ultima fila quedaba coja. 4 y 6 dividen 12 exacto: la cuadricula
   siempre cierra completa, en tablet y en escritorio. */
@media screen and (min-width:48rem){
  .rx-rec__riel{grid-auto-flow:row;grid-auto-columns:auto;overflow:visible;
    grid-template-columns:repeat(4,1fr)}
}
@media screen and (min-width:64rem){
  .rx-rec__riel{grid-template-columns:repeat(6,1fr)}
}
`

  return (
    <section className={`rx-s ${handles.rxRecomendados || ''}`} ref={refRev}>
      <style>{css}</style>
      <div className="rx-s__cab">
        <div>
          <h2 className="rx-s__t">{titulo}</h2>
          {sub
            ? <p className={'rx-s__st' + (nombre && !hayDelVehiculo ? ' rx-s__st--ojo' : '')}>
                {sub}
              </p>
            : reservaSub
              ? <p className="rx-s__st rx-s__st--hueco" aria-hidden="true">&nbsp;</p>
              : null}
        </div>
        {verMasTexto && verMasUrl
          ? <a className="rx-s__mas" href={verMasUrl}>{verMasTexto} →</a>
          : null}
      </div>
      <div className="rx-rec__riel">
        {cargando
          ? Array.from({ length: Math.max(2, Math.min(20, Number(cuantos) || 12)) },
              (unused, i) => (
                <RxTarjetaHueco key={'hueco' + i} conPara={seccion !== 'herramientas'} />
              ))
          : lista.map((p, i) => (
              <RxTarjeta
                key={p.id}
                p={p}
                pautado={!!p.pautado}
                className={clasesRev(visible, i)}
                style={retardo(visible, i)}
              />
            ))}
      </div>
    </section>
  )
}

const texto = (title, description) => ({ title, description, type: 'string' })

RxRecomendados.schema = {
  title: 'Productos recomendados',
  description:
    'El riel se revela al desplazar. Para vender un espacio, pon el producto en ' +
    '"Espacios pautados": se respeta el orden, así que se puede cobrar por posición.',
  type: 'object',
  properties: {
    titulo: texto('Título'),
    subtitulo: texto('Subtítulo', 'Si se deja vacío y hay vehículo guardado, se nombra solo.'),
    pautados: texto('Espacios pautados',
      'Ids o slugs separados por coma, EN EL ORDEN en que se pagaron. ' +
      'Se muestran con el sello "Patrocinado", que es obligatorio.'),
    destacados: texto('Destacados de la casa',
      'Ids o slugs separados por coma. Van después de los pautados y SIN sello, ' +
      'porque no son publicidad de un tercero.'),
    cuantos: { title: 'Cuántos productos',
      description: 'Múltiplo de 12 para que la cuadrícula cierre fila (4 por fila en tablet, 6 en escritorio).',
      type: 'number', default: 12 },
    verMasTexto: texto('Enlace — texto'),
    verMasUrl: texto('Enlace — destino'),
  },
}
