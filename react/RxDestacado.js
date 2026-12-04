/*
 * EL PRODUCTO DESTACADO, Y LO QUE SIRVE PARA EL VEHICULO GUARDADO.
 *
 * ================================================================
 * POR QUE NO DICE "LO MAS VENDIDO" POR DEFECTO
 * ================================================================
 *
 * Comprobado contra la tienda: Intelligent Search acepta sort=orders:desc
 * (responde 200; orders_desc y top_sale_desc dan 400), pero HOY devuelve
 * exactamente el mismo orden que sort=score:desc — es decir, el orden de
 * relevancia de siempre. La razon es simple: no hay ventas que ordenar. El
 * "mas vendido" de carros saldria siendo un ambientador de lavanda.
 *
 * Asi que el producto lo elige el equipo (prop "destacado") y el rotulo es
 * tambien una prop. Por defecto dice "Elegido por nosotros", que es verdad.
 *
 * QUE HACE FALTA PARA QUE SEA DE VERDAD "LO MAS VENDIDO":
 *   1. Ventas reales. VTEX calcula el ranking con los pedidos facturados;
 *      no hay forma de adelantarlo ni de cargarlo a mano.
 *   2. Encender la prop "usarVentas". Ese dia esta seccion pide
 *      sort=orders:desc y el rotulo pasa a "Lo más vendido" solo.
 * No hay que volver a este archivo.
 *
 * ================================================================
 * "QUE NECESITAMOS PARA QUE MUESTRE COSAS DEL VEHICULO GUARDADO"
 * ================================================================
 * Nada nuevo: ya funciona. El catalogo tiene las facetas "marca-vehiculo",
 * "modelo" y "ano", que es justo lo que guarda el selector del header.
 * Comprobado en la tienda: Chevrolet Aveo devuelve 4 productos y Bajaj 6.
 * Lo unico que falta es CATALOGO — con 53 productos la fila sale corta, y
 * eso no lo arregla el codigo.
 *
 * En herramientas no se filtra por vehiculo: una copa de 14 no depende del
 * carro.
 */
import React, { useEffect, useState } from 'react'
import { useRuntime } from 'vtex.render-runtime'
import { useCssHandles } from 'vtex.css-handles'
import { porIds, aProducto, rutaDeVehiculo } from './buscar'
import { seccionDe, rutaDe, leer, nombreDe, suscribir, pedirAbrir } from './vehiculo'
import { useRevelar, CSS_BASE, clasesRev, retardo } from './rxRevelar'
import RxTarjeta, { CSS_TARJETA } from './rxTarjeta'

const CSS_HANDLES = ['rxDestacado']
const BASE = '/api/io/_v/api/intelligent-search'
const RED = '#FF371E'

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


export default function RxDestacado({
  titulo = 'El que más sale',
  destacado = '',
  etiqueta = 'Elegido por nosotros',
  usarVentas = false,
  cuantosDelVehiculo = 4,
  tituloVehiculo = '',
  invitacion = 'Guarda tu vehículo y esta sección te muestra solo lo que le sirve.',
}) {
  const handles = useCssHandles(CSS_HANDLES)
  const { route } = useRuntime()
  const ruta = rutaDe(route)
  const seccion = seccionDe(ruta)

  const [vehiculo, setVehiculo] = useState(null)
  const [hero, setHero] = useState(null)
  /* hero === null significa DOS cosas —todavia no contesto, y contesto
     que no hay— y por eso hace falta una bandera aparte: sin ella no se
     puede reservar hueco solo mientras carga. En RxRecomendados no hizo
     falta porque alli el vacio es [] y se distingue de null. */
  const [cargando, setCargando] = useState(true)
  const [delVehiculo, setDelVehiculo] = useState([])
  const [refRev, visible] = useRevelar()

  useEffect(() => {
    if (seccion === 'herramientas') { setVehiculo(null); return undefined }
    setVehiculo(leer(seccion))
    return suscribir(seccion, v => setVehiculo(v))
  }, [seccion])

  /* El hero: el elegido a mano manda; si no hay, el primero de la seccion
     (por ventas solo si el equipo lo encendio). */
  useEffect(() => {
    let vivo = true
    /* Se reinicia en cada peticion: al navegar de /carros a /motos la
       bandera ya estaba en false y la seccion se habria quedado sin
       reservar hueco mientras llega el hero nuevo. */
    setCargando(true)
    const porVentas = usarVentas ? '&sort=' + encodeURIComponent('orders:desc') : ''
    const pedir = destacado
      ? porIds(destacado)
      : traer(BASE + '/product_search/category-1/' + seccion + '?count=1' + porVentas)
    pedir
      .then(l => { if (vivo) { setHero((l || [])[0] || null); setCargando(false) } })
      .catch(() => { if (vivo) { setHero(null); setCargando(false) } })
    return () => { vivo = false }
  }, [seccion, destacado, usarVentas])

  useEffect(() => {
    let vivo = true
    const r = rutaDeVehiculo(seccion, vehiculo)
    if (!r) { setDelVehiculo([]); return () => { vivo = false } }
    const n = Math.max(2, Math.min(8, Number(cuantosDelVehiculo) || 4))
    traer(BASE + '/product_search/' + r + '?count=' + n)
      .then(l => { if (vivo) setDelVehiculo(l || []) })
      .catch(() => { if (vivo) setDelVehiculo([]) })
    return () => { vivo = false }
  }, [seccion, cuantosDelVehiculo, vehiculo && vehiculo.marca, vehiculo && vehiculo.modelo])

  /* Mientras carga se reserva el hueco; si contesto y no hay hero, la
     seccion se va. Ver el comentario de la guarda en RxRecomendados: el
     coste de no reservar se midio en /herramientas, 366 px entrando dentro
     del pliegue. Aqui el bloque mide 279 px (25 de cabecera + 154 del hero
     + 80 de relleno + 20 del margen de la cabecera). */
  if (!cargando && !hero) return null

  const nombre = vehiculo && seccion !== 'herramientas' ? nombreDe(vehiculo) : null
  /* El rotulo solo dice "lo mas vendido" si de verdad se esta ordenando por
     ventas. Ver la cabecera del archivo. */
  const rotulo = usarVentas && !destacado ? 'Lo más vendido' : etiqueta
  /* Herramientas no tiene vehiculo: ni fila, ni invitacion a guardarlo. */
  const pideVehiculo = seccion !== 'herramientas' && !nombre
  /* Y si no hay nada que poner al lado —justo el caso de herramientas— la
     rejilla de dos columnas dejaria media seccion en blanco. Entonces no hay
     rejilla: el destacado ocupa el ancho. */
  const haySegunda = delVehiculo.length > 0 || pideVehiculo || !!nombre

  const css = CSS_BASE + CSS_TARJETA + `
.rx-d__caja{display:grid;gap:1.25rem;grid-template-columns:1fr;align-items:start}
.rx-d__hero{display:flex;gap:1rem;padding:1rem;border:1px solid var(--rx-linea);
  border-radius:1rem;background:#fff;text-decoration:none;color:inherit;
  transition:border-color .2s ease,box-shadow .2s ease}
.rx-d__hero:hover{border-color:${RED};box-shadow:0 .75rem 1.75rem rgba(1,1,1,.08)}
.rx-d__foto{width:7.5rem;height:7.5rem;flex-shrink:0;object-fit:contain;background:var(--rx-gris);
  border-radius:.75rem}
.rx-d__info{display:flex;flex-direction:column;gap:.375rem;min-width:0}
.rx-d__rot{align-self:flex-start;font-size:.5625rem;font-weight:800;letter-spacing:.08em;
  text-transform:uppercase;background:${RED};color:#fff;border-radius:999px;padding:.1875rem .5rem}
.rx-d__nom{font-size:1rem;font-weight:800;line-height:1.3;letter-spacing:-.01em}
.rx-d__para{font-size:.75rem;font-weight:700;color:#B4690E}
.rx-d__precio{font-size:1.125rem;font-weight:800;margin-top:auto}
.rx-d__lado{min-width:0}
.rx-d__lh{font-size:.8125rem;font-weight:800;margin:0 0 .625rem}
.rx-d__fila{display:grid;gap:.75rem;grid-template-columns:repeat(2,1fr)}
.rx-d__inv{padding:1rem;border:1px dashed var(--rx-linea);border-radius:1rem;
  font-size:.8125rem;line-height:1.55;color:var(--rx-suave)}
.rx-d__inv button{display:inline-block;margin-top:.625rem;background:${RED};color:#fff;
  border:0;font:inherit;font-weight:800;font-size:.8125rem;padding:.5rem 1rem;
  border-radius:999px;cursor:pointer}
/* ---- EL HERO EN HUECO ----
   Mismas clases que el de verdad, asi que el alto sale solo: medido a
   614px, 154 px (120 de foto + 32 de relleno). Solo se apaga el texto y
   se pintan las cajas de gris. El rotulo rojo tambien se agrisa: en rojo
   llamaria la atencion sobre algo que todavia no existe. */
.rx-d__hero--hueco{pointer-events:none}
.rx-d__hero--hueco .rx-d__rot,
.rx-d__hero--hueco .rx-d__nom,
.rx-d__hero--hueco .rx-d__precio{color:transparent;background:#ECECEF;border-radius:.25rem}
.rx-d__hero--hueco .rx-d__rot{display:block;width:5.5rem}
.rx-d__hero--hueco .rx-d__nom{display:block;width:85%}
.rx-d__hero--hueco .rx-d__precio{display:block;width:45%}
.rx-d__hero--hueco .rx-d__foto,
.rx-d__hero--hueco .rx-d__rot,
.rx-d__hero--hueco .rx-d__nom,
.rx-d__hero--hueco .rx-d__precio{animation:rxLatido 1.4s ease-in-out infinite alternate}
@media (prefers-reduced-motion:reduce){
  .rx-d__hero--hueco .rx-d__foto,.rx-d__hero--hueco .rx-d__rot,
  .rx-d__hero--hueco .rx-d__nom,.rx-d__hero--hueco .rx-d__precio{animation:none}
}
@media screen and (min-width:48rem){
  .rx-d__caja{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:1.75rem}
  .rx-d__caja--sola{grid-template-columns:minmax(0,1fr)}
  .rx-d__caja--sola .rx-d__hero{padding:1.5rem}
  .rx-d__foto{width:10rem;height:10rem}
  .rx-d__nom{font-size:1.125rem}
  .rx-d__fila{grid-template-columns:repeat(4,1fr)}
}
`

  return (
    <section className={`rx-s ${handles.rxDestacado || ''}`} ref={refRev}>
      <style>{css}</style>
      <div className="rx-s__cab"><h2 className="rx-s__t">{titulo}</h2></div>
      <div className={'rx-d__caja' + (haySegunda && !cargando ? '' : ' rx-d__caja--sola')}>
        {cargando ? (
          /* Sin columna de al lado mientras carga: lo que va ahi depende del
             vehiculo y de su fila de productos, y ponerlo para quitarlo
             despues es cambiar la pagina dos veces en lugar de una. */
          <span className="rx-d__hero rx-d__hero--hueco" aria-hidden="true">
            <span className="rx-d__foto" />
            <span className="rx-d__info">
              <span className="rx-d__rot">&nbsp;</span>
              <span className="rx-d__nom">&nbsp;</span>
              <span className="rx-d__precio">&nbsp;</span>
            </span>
          </span>
        ) : (
        <a className={'rx-d__hero ' + clasesRev(visible, 0)} style={retardo(visible, 0)}
          href={hero.url || '#'}>
          {hero.imagen
            ? <img className="rx-d__foto" src={hero.imagen} alt="" loading="lazy" />
            : <span className="rx-d__foto" aria-hidden="true" />}
          <span className="rx-d__info">
            <span className="rx-d__rot">{rotulo}</span>
            <span className="rx-d__nom">{hero.nombre}</span>
            {hero.paraQue ? <span className="rx-d__para">Para {hero.paraQue}</span> : null}
            {hero.precioTexto
              ? <span className="rx-d__precio">{hero.precioTexto}</span>
              : <span className="rx-c__consultar">Consultar precio</span>}
          </span>
        </a>
        )}

        {haySegunda && !cargando ? <div className="rx-d__lado">
          {delVehiculo.length ? (
            <React.Fragment>
              <h3 className="rx-d__lh">
                {tituloVehiculo || (nombre ? 'Para tu ' + nombre : 'Para tu vehículo')}
              </h3>
              <div className="rx-d__fila">
                {delVehiculo.map((p, i) => (
                  <RxTarjeta key={p.id} p={p}
                    className={clasesRev(visible, i + 1)} style={retardo(visible, i + 1)} />
                ))}
              </div>
            </React.Fragment>
          ) : null}

          {/* Sin vehiculo guardado el espacio no se deja en blanco: se
              aprovecha para pedirlo, que es lo que hace util la tienda. */}
          {pideVehiculo && !delVehiculo.length ? (
            <div className={'rx-d__inv ' + clasesRev(visible, 1)} style={retardo(visible, 1)}>
              {invitacion}
              <br />
              <button type="button" onClick={() => pedirAbrir(seccion, 'destacado')}>
                Guardar mi {seccion === 'motos' ? 'moto' : 'carro'}
              </button>
            </div>
          ) : null}

          {/* Hay vehiculo, pero el catalogo todavia no tiene nada declarado
              para el. Decirlo es mejor que dejar el hueco: el cliente
              entiende que el filtro SI esta funcionando. */}
          {nombre && !delVehiculo.length ? (
            <div className={'rx-d__inv ' + clasesRev(visible, 1)} style={retardo(visible, 1)}>
              Todavía no tenemos piezas declaradas para tu {nombre}. El catálogo está
              creciendo: escríbenos y te decimos qué podemos conseguir.
            </div>
          ) : null}
        </div> : null}
      </div>
    </section>
  )
}

const texto = (title, description) => ({ title, description, type: 'string' })

RxDestacado.schema = {
  title: 'Producto destacado',
  description:
    'Hoy el producto lo eliges tú. Para que diga "Lo más vendido" de verdad hacen ' +
    'falta ventas facturadas y encender "Ordenar por ventas reales".',
  type: 'object',
  properties: {
    titulo: texto('Título'),
    destacado: texto('Producto destacado',
      'Id o slug del producto. Si se deja vacío se toma el primero de la sección.'),
    etiqueta: texto('Rótulo del destacado',
      'No pongas "Lo más vendido" mientras no haya ventas: sería un dato inventado.'),
    usarVentas: {
      title: 'Ordenar por ventas reales',
      description:
        'Enciéndelo cuando ya haya pedidos facturados. Hoy VTEX devuelve el mismo ' +
        'orden que la relevancia, porque no hay ventas que ordenar.',
      type: 'boolean',
      default: false,
    },
    cuantosDelVehiculo: { title: 'Cuántos del vehículo guardado', type: 'number', default: 4 },
    tituloVehiculo: texto('Título de la fila del vehículo',
      'Vacío = "Para tu <vehículo>", con el nombre del vehículo guardado.'),
    invitacion: texto('Texto cuando no hay vehículo guardado'),
  },
}
