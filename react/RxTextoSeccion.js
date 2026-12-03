/*
 * EL TEXTO DE LA LANDING: el H1 de arriba y la prosa del pie.
 *
 * ================================================================
 * POR QUE EXISTE: /carros NO TENIA H1
 * ================================================================
 * Medido en la pagina en vivo: document.querySelectorAll('h1').length === 0.
 * El <title> y la meta description estaban bien, pero la pagina no declaraba
 * de que es. Es el defecto de SEO mas barato de arreglar y el mas caro de
 * dejar: el H1 es lo que le dice a Google —y a un lector de pantalla— cual
 * es el tema de la pagina.
 *
 * No se puso el H1 en el hero a proposito: el hero es un carrusel que ROTA,
 * y un H1 que cambia cada cinco segundos no es el titulo de nada.
 *
 * ================================================================
 * EL BLOQUE DEL PIE
 * ================================================================
 * La landing tenia 500 palabras contando el menu, el footer y los nombres de
 * los productos. Para una pagina de categoria eso es muy poco: casi todo es
 * imagen. El patron del bloque de prosa al pie lo usa Luegopago y es
 * estandar en comercio.
 *
 * Lo que NO se hace aqui es rellenar de palabras clave. El texto explica lo
 * que la tienda de verdad hace —decir si la pieza le sirve a TU vehiculo—,
 * que es justo lo que alguien escribe en Google ("pastillas de freno aveo
 * 2012"). Si el texto deja de ser cierto, se edita en el Site Editor; no es
 * decoracion de SEO, es la descripcion de la tienda.
 */
import React from 'react'
import { useCssHandles } from 'vtex.css-handles'

const CSS_HANDLES = ['rxTextoSeccion']
const RED = '#FF371E'
const INK = '#010101'
const TINTA_SUAVE = '#55555C'

/* Los parrafos se separan con una linea en blanco, igual que en politicas. */
const enParrafos = t =>
  String(t || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)

export default function RxTextoSeccion({
  variante = 'intro',
  titulo = '',
  entrada = '',
  cuerpo = '',
}) {
  const handles = useCssHandles(CSS_HANDLES)
  const esIntro = variante === 'intro'
  const parrafos = enParrafos(cuerpo)

  /* Sin titulo no se pinta nada: un bloque de texto vacio al pie de la
     pagina es peor que no tenerlo. */
  if (!String(titulo || '').trim()) return null
  if (!esIntro && !parrafos.length) return null

  const css = `
    .rx-ts{max-width:96rem;margin:0 auto;padding:1.5rem 1rem 0;color:${INK}}
    .rx-ts--pie{padding:2.5rem 1rem 1rem;border-top:1px solid rgba(1,1,1,.1);
      margin-top:1.5rem}
    .rx-ts__h1{font-size:1.5rem;line-height:1.15;letter-spacing:-.02em;font-weight:800;
      margin:0}
    .rx-ts__h2{font-size:1.125rem;font-weight:800;letter-spacing:-.01em;margin:0 0 .75rem;
      padding-bottom:.5rem;border-bottom:2px solid ${RED};display:inline-block}
    .rx-ts__lead{font-size:.9375rem;line-height:1.55;color:${TINTA_SUAVE};
      margin:.5rem 0 0;max-width:46rem}
    /* Prosa a ~65 caracteres: mas ancho y el ojo pierde el renglon. */
    .rx-ts__p{font-size:.875rem;line-height:1.7;color:${TINTA_SUAVE};margin:0 0 .75rem;
      max-width:42rem}
    @media screen and (min-width:48rem){
      .rx-ts{padding:2rem 1.5rem 0}
      .rx-ts--pie{padding:3rem 1.5rem 1.5rem}
      .rx-ts__h1{font-size:1.875rem}
    }
  `

  return (
    <section className={`rx-ts ${esIntro ? '' : 'rx-ts--pie'} ${handles.rxTextoSeccion || ''}`}>
      <style>{css}</style>
      {esIntro
        ? <h1 className="rx-ts__h1">{titulo}</h1>
        : <h2 className="rx-ts__h2">{titulo}</h2>}
      {esIntro && entrada ? <p className="rx-ts__lead">{entrada}</p> : null}
      {!esIntro ? parrafos.map((p, i) => <p className="rx-ts__p" key={i}>{p}</p>) : null}
    </section>
  )
}

const texto = (title, description) => ({ title, description, type: 'string' })

RxTextoSeccion.schema = {
  title: 'Texto de la sección (H1 / pie)',
  description:
    'Intro = el H1 de la página, que hoy no existe. Pie = la prosa del final. ' +
    'Sin título no se pinta.',
  type: 'object',
  properties: {
    variante: {
      title: 'Dónde va', type: 'string',
      enum: ['intro', 'pie'],
      enumNames: ['Arriba (H1)', 'Al pie (texto largo)'],
      default: 'intro',
    },
    titulo: texto('Título'),
    entrada: texto('Frase de apoyo', 'Solo en la variante de arriba.'),
    cuerpo: {
      title: 'Texto del pie',
      description: 'Separa los párrafos con una línea en blanco. Que sea cierto, ' +
        'no relleno de palabras clave.',
      type: 'string',
      widget: { 'ui:widget': 'textarea' },
    },
  },
}
