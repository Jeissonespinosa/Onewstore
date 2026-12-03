/*
 * LO PRIMERO DE LA LANDING: el H1 y el vehiculo.
 *
 * POR QUE REEMPLAZA AL TEXTO QUE HABIA.
 * Antes aqui habia una frase fija: "Guarda tu carro —marca, linea, año y
 * motor— y la tienda deja de mostrarte lo que no le sirve". Le decia
 * GUARDA TU CARRO a alguien que ya tenia un Kia Picanto guardado. Una
 * instruccion que ya cumpliste no es informacion, es ruido, y encima hace
 * dudar de si de verdad quedo guardado.
 *
 * Ahora el bloque mira el estado y dice lo que toca:
 *
 *   - Sin vehiculo: lo invita a decirlo, con un boton que abre el mismo
 *     panel del header. Es el paso que hace util toda la tienda, asi que
 *     va arriba del todo y no escondido en un icono.
 *   - Con vehiculo: lo NOMBRA —"Estas viendo repuestos para tu Kia
 *     Picanto"— y ofrece cambiarlo. Nombrarlo cierra un hueco real: quien
 *     presta el celular puede estar navegando filtrado por el carro de
 *     otro sin enterarse.
 *   - En herramientas no hay vehiculo que pedir, y decirlo evita que
 *     alguien lo busque: "Aqui no se filtra por vehiculo".
 *
 * El H1 vive aqui porque esta pagina no tenia ninguno (medido: cero) y
 * porque el hero ROTA: un H1 que cambia cada cinco segundos no es el
 * titulo de nada.
 */
import React, { useEffect, useState } from 'react'
import { useRuntime } from 'vtex.render-runtime'
import { useCssHandles } from 'vtex.css-handles'
import { seccionDe, rutaDe, leer, suscribir, nombreConMotor, pedirAbrir } from './vehiculo'

const CSS_HANDLES = ['rxIntroSeccion']
const RED = '#FF371E'
const INK = '#010101'
const TINTA_SUAVE = '#55555C'

export default function RxIntroSeccion({
  titulo = '',
  sinVehiculo = '',
  conVehiculo = 'Estás viendo repuestos para tu',
  botonAgregar = '',
  botonCambiar = 'Cambiar',
  textoHerramientas = 'Aquí no se filtra por vehículo: la herramienta no depende del carro.',
}) {
  const handles = useCssHandles(CSS_HANDLES)
  const { route } = useRuntime()
  const ruta = rutaDe(route)
  const seccion = seccionDe(ruta)
  const [vehiculo, setVehiculo] = useState(null)

  useEffect(() => {
    if (seccion === 'herramientas') { setVehiculo(null); return undefined }
    setVehiculo(leer(seccion))
    return suscribir(seccion, v => setVehiculo(v))
  }, [seccion])

  if (!String(titulo || '').trim()) return null

  const esHerramientas = seccion === 'herramientas'
  const cosa = seccion === 'motos' ? 'moto' : 'carro'
  const nombre = vehiculo ? nombreConMotor(vehiculo) : null

  const css = `
    .rx-in{max-width:96rem;margin:0 auto;padding:1.5rem 1rem 0;color:${INK}}
    .rx-in__h1{font-size:1.5rem;line-height:1.15;letter-spacing:-.02em;font-weight:800;margin:0}
    .rx-in__caja{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem;
      margin-top:.875rem;padding:.875rem 1rem;border-radius:.875rem;
      background:#F7F7F8;border:1px solid rgba(1,1,1,.08)}
    .rx-in__caja--pide{border:1.5px solid ${RED};background:rgba(255,55,30,.05)}
    .rx-in__txt{font-size:.9375rem;line-height:1.45;color:${TINTA_SUAVE};margin:0;
      flex:1 1 16rem;min-width:0}
    .rx-in__veh{font-weight:800;color:${INK}}
    .rx-in__b{flex-shrink:0;background:${RED};color:#fff;border:0;font:inherit;
      font-weight:800;font-size:.875rem;padding:.625rem 1.125rem;border-radius:999px;
      cursor:pointer;min-height:2.75rem}
    .rx-in__b:hover{filter:brightness(.93)}
    .rx-in__b--suave{background:none;color:${RED};text-decoration:underline;padding:.625rem .5rem}
    .rx-in__plano{font-size:.9375rem;line-height:1.55;color:${TINTA_SUAVE};
      margin:.5rem 0 0;max-width:46rem}
    @media screen and (min-width:48rem){
      .rx-in{padding:2rem 1.5rem 0}
      .rx-in__h1{font-size:1.875rem}
    }
  `

  return (
    <section className={`rx-in ${handles.rxIntroSeccion || ''}`}>
      <style>{css}</style>
      <h1 className="rx-in__h1">{titulo}</h1>

      {esHerramientas ? (
        textoHerramientas ? <p className="rx-in__plano">{textoHerramientas}</p> : null
      ) : nombre ? (
        <div className="rx-in__caja">
          <p className="rx-in__txt">
            {conVehiculo} <span className="rx-in__veh">{nombre}</span>.
          </p>
          <button type="button" className="rx-in__b rx-in__b--suave"
            onClick={() => pedirAbrir(seccion, null)}>
            {botonCambiar}
          </button>
        </div>
      ) : (
        <div className="rx-in__caja rx-in__caja--pide">
          <p className="rx-in__txt">
            {sinVehiculo || ('Dinos qué ' + cosa + ' tienes y dejamos de mostrarte lo que no le sirve.')}
          </p>
          <button type="button" className="rx-in__b"
            onClick={() => pedirAbrir(seccion, null)}>
            {botonAgregar || ('Agrega tu ' + cosa)}
          </button>
        </div>
      )}
    </section>
  )
}

const texto = (title, description) => ({ title, description, type: 'string' })

RxIntroSeccion.schema = {
  title: 'Intro de la sección (H1 + vehículo)',
  description: 'El H1 de la página. Debajo, el selector de vehículo: invita a ponerlo ' +
    'si no hay, y lo nombra si ya está. En herramientas no pide vehículo.',
  type: 'object',
  properties: {
    titulo: texto('Título (H1)'),
    sinVehiculo: texto('Texto cuando NO hay vehículo', 'Vacío = se arma solo.'),
    conVehiculo: texto('Texto cuando SÍ hay vehículo', 'Se le pega el nombre del vehículo.'),
    botonAgregar: texto('Botón para agregarlo', 'Vacío = "Agrega tu carro" / "tu moto".'),
    botonCambiar: texto('Botón para cambiarlo'),
    textoHerramientas: texto('Texto en herramientas'),
  },
}
