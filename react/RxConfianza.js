/*
 * ENVIOS · COMPRA SEGURA · RESEÑAS — tres tarjetas que se revelan.
 *
 * QUE DICEN Y POR QUE NO DICEN MAS.
 *
 * Una tarjeta de confianza es una PROMESA, y la tienda tiene que poder
 * cumplirla. Dos de las tres dependen de decisiones que el equipo todavia no
 * cerro:
 *
 *   - Envios: no se sabe quien despacha ni con que transportadoras (Q4
 *     abierta). "Envios en 24 horas" seria una promesa que nadie se
 *     comprometio a cumplir, y la primera entrega tarde la cobra el cliente
 *     en una queja.
 *   - Pagos: la pasarela no esta decidida (Q3 abierta). Por eso el texto
 *     por defecto habla de lo que SI es cierto en cualquier caso: el pago
 *     pasa por la pasarela de VTEX y la tienda no guarda los datos de la
 *     tarjeta.
 *   - Reseñas: no hay ventas, asi que no hay reseñas. Poner estrellas
 *     inventadas es publicidad engañosa, y ademas se nota. El texto por
 *     defecto lo dice de frente.
 *
 * Los tres textos son props: el dia que el equipo cierre envios y pagos, se
 * ajustan en Admin > Storefront > Site Editor sin tocar codigo. Una tarjeta
 * cuyo texto se borre deja de pintarse.
 */
import React from 'react'
import { useCssHandles } from 'vtex.css-handles'
import { useRevelar, CSS_BASE, clasesRev, retardo } from './rxRevelar'

const CSS_HANDLES = ['rxConfianza']
const RED = '#FF371E'

/* Dibujados a mano para no depender de una libreria de iconos ni de un CDN
   que manaña cambie de ruta. */
const ICONOS = {
  envio: 'M1 6h11v8H1zM12 9h4l3 3v2h-7zM5.5 16.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM15.5 16.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
  escudo: 'M10 1l7 3v5c0 4.2-2.9 8-7 9-4.1-1-7-4.8-7-9V4zM7 10l2.2 2.2L13.5 8',
  estrella: 'M10 1.8l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z',
}

export default function RxConfianza({
  titulo = '',

  t1 = 'Envíos a todo el país',
  d1 = 'Al confirmar el pedido ves la cobertura y el tiempo de entrega para tu dirección.',
  i1 = 'envio',
  u1 = '',

  t2 = 'Compra segura',
  d2 = 'El pago se procesa en la pasarela de VTEX. La tienda nunca guarda los datos de tu tarjeta.',
  i2 = 'escudo',
  u2 = '',

  t3 = 'Reseñas de verdad',
  d3 = 'Somos nuevos y todavía no tenemos reseñas. Cuando las haya, vas a ver las reales: ' +
    'no publicamos opiniones que no sean de clientes.',
  i3 = 'estrella',
  u3 = '',
}) {
  const handles = useCssHandles(CSS_HANDLES)
  const [refRev, visible] = useRevelar()

  const tarjetas = [
    { t: t1, d: d1, i: i1, u: u1 },
    { t: t2, d: d2, i: i2, u: u2 },
    { t: t3, d: d3, i: i3, u: u3 },
  ].filter(c => String(c.t || '').trim() && String(c.d || '').trim())

  if (!tarjetas.length) return null

  const css = CSS_BASE + `
.rx-cf__grid{display:grid;gap:.875rem;grid-template-columns:1fr}
.rx-cf__card{display:flex;flex-direction:column;gap:.5rem;padding:1.25rem;
  border:1px solid var(--rx-linea);border-radius:1rem;background:#fff;
  text-decoration:none;color:inherit;transition:border-color .2s ease,box-shadow .2s ease}
a.rx-cf__card:hover{border-color:${RED};box-shadow:0 .5rem 1.25rem rgba(1,1,1,.07)}
.rx-cf__ico{width:2.5rem;height:2.5rem;border-radius:.75rem;background:rgba(255,55,30,.08);
  display:flex;align-items:center;justify-content:center;flex-shrink:0}
.rx-cf__t{font-size:1rem;font-weight:800;letter-spacing:-.01em;margin:0}
.rx-cf__d{font-size:.8125rem;line-height:1.55;color:var(--rx-suave);margin:0}
@media screen and (min-width:48rem){
  .rx-cf__grid{grid-template-columns:repeat(3,1fr);gap:1.25rem}
}
`

  return (
    <section className={`rx-s ${handles.rxConfianza || ''}`} ref={refRev}>
      <style>{css}</style>
      {titulo ? (
        <div className="rx-s__cab"><h2 className="rx-s__t">{titulo}</h2></div>
      ) : null}
      <div className="rx-cf__grid">
        {tarjetas.map((c, i) => {
          const Caja = c.u ? 'a' : 'div'
          return (
            <Caja
              key={c.t}
              className={'rx-cf__card ' + clasesRev(visible, i)}
              style={retardo(visible, i)}
              {...(c.u ? { href: c.u } : {})}
            >
              <span className="rx-cf__ico">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={RED}
                  strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
                  aria-hidden="true">
                  <path d={ICONOS[c.i] || ICONOS.escudo} />
                </svg>
              </span>
              <h3 className="rx-cf__t">{c.t}</h3>
              <p className="rx-cf__d">{c.d}</p>
            </Caja>
          )
        })}
      </div>
    </section>
  )
}

const texto = (title, description) => ({ title, description, type: 'string' })
const parrafo = (title, description) => ({
  title, description, type: 'string', widget: { 'ui:widget': 'textarea' },
})
const icono = title => ({
  title, type: 'string', enum: ['envio', 'escudo', 'estrella'],
  enumNames: ['Camión', 'Escudo', 'Estrella'],
})

const props = { titulo: texto('Título de la sección', 'Vacío = sin título.') }
;[1, 2, 3].forEach(i => {
  props['t' + i] = texto('Tarjeta ' + i + ' — título')
  props['d' + i] = parrafo('Tarjeta ' + i + ' — texto',
    'Si se borra, la tarjeta no se pinta. No prometas plazos que no estén decididos.')
  props['i' + i] = icono('Tarjeta ' + i + ' — ícono')
  props['u' + i] = texto('Tarjeta ' + i + ' — enlace', 'Opcional.')
})

RxConfianza.schema = {
  title: 'Envíos, compra segura y reseñas',
  description: 'Una tarjeta sin texto no se pinta.',
  type: 'object',
  properties: props,
}
