/*
 * POLITICAS.
 *
 * Una sola pagina con un ancla por documento, para que el footer pueda
 * enlazar directo a cada uno (/politicas#devoluciones) sin inventar cinco
 * rutas que hoy estarian todas vacias.
 *
 * ================================================================
 * POR QUE EL TEXTO ESTA VACIO
 * ================================================================
 * Las politicas las esta redactando un abogado (spec 001). NO se escriben
 * aqui ni "de muestra": un plazo de devolucion, una excepcion de garantia o
 * una finalidad de tratamiento de datos inventada por mi es una obligacion
 * que la tienda tendria que cumplir, y en Colombia la SIC sanciona el
 * incumplimiento de lo que la propia tienda publica.
 *
 * Lo que SI se hace:
 *   - Los titulos estan, con el nombre legal correcto de cada documento.
 *   - Cada seccion existe y tiene su ancla, asi que el enlace del footer
 *     nunca cae en un 404.
 *   - Mientras el cuerpo este vacio, la seccion dice que esta en revision y
 *     ofrece el canal de contacto. Eso es cierto, y es mucho mejor que un
 *     enlace muerto o que un texto falso.
 *
 * Cuando lleguen los textos se pegan en Admin > Storefront > Site Editor.
 * Aceptan varios parrafos: se separan con una linea en blanco.
 *
 * Los cuatro primeros no son opcionales en Colombia:
 *   - Terminos y condiciones y el derecho de retracto: Ley 1480 de 2011.
 *   - Garantia legal: Ley 1480, articulos 7 y siguientes.
 *   - Tratamiento de datos personales: Ley 1581 de 2012. Esta hace falta
 *     desde el momento en que la tienda recibe un correo en un formulario.
 */
import React from 'react'
import { useCssHandles } from 'vtex.css-handles'

const CSS_HANDLES = ['rxPoliticas']
const RED = '#FF371E'
const INK = '#010101'
const TINTA_SUAVE = '#55555C'

/* Un texto largo pegado del documento del abogado viene con parrafos
   separados por lineas en blanco. Pintarlo como un solo bloque lo vuelve
   ilegible. */
const enParrafos = t =>
  String(t || '')
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean)

export default function RxPoliticas({
  titulo = 'Políticas',
  entrada = 'Estos son los documentos que rigen las compras en Repuestox.',

  t1 = 'Términos y condiciones',
  a1 = 'terminos',
  c1 = '',

  t2 = 'Devoluciones y derecho de retracto',
  a2 = 'devoluciones',
  c2 = '',

  t3 = 'Garantía',
  a3 = 'garantia',
  c3 = '',

  t4 = 'Tratamiento de datos personales',
  a4 = 'datos',
  c4 = '',

  t5 = 'Envíos y entregas',
  a5 = 'envios',
  c5 = '',

  enRevision = 'Este documento está en revisión legal y lo publicamos aquí en cuanto esté ' +
    'listo. Si necesitas saber algo de este punto antes de comprar, escríbenos y te ' +
    'respondemos por escrito.',
}) {
  const handles = useCssHandles(CSS_HANDLES)

  const docs = [
    { t: t1, a: a1, c: c1 },
    { t: t2, a: a2, c: c2 },
    { t: t3, a: a3, c: c3 },
    { t: t4, a: a4, c: c4 },
    { t: t5, a: a5, c: c5 },
  ].filter(d => String(d.t || '').trim())

  const css = `
    .rx-po{max-width:52rem;margin:0 auto;padding:2rem 1rem 3.5rem;color:${INK}}
    .rx-po__h1{font-size:1.875rem;line-height:1.15;letter-spacing:-.02em;font-weight:800;margin:0}
    .rx-po__entrada{font-size:1rem;line-height:1.55;color:${TINTA_SUAVE};margin:.75rem 0 0}
    .rx-po__indice{margin:1.75rem 0 0;padding:1rem 1.125rem;background:#F7F7F8;
      border-radius:.875rem;display:flex;flex-wrap:wrap;gap:.375rem 1rem}
    .rx-po__indice a{font-size:.8125rem;font-weight:700;color:${RED};text-decoration:none}
    .rx-po__indice a:hover{text-decoration:underline}
    .rx-po__doc{margin-top:2.5rem;scroll-margin-top:6rem}
    .rx-po__h2{font-size:1.25rem;font-weight:800;letter-spacing:-.01em;margin:0 0 .875rem;
      padding-bottom:.5rem;border-bottom:2px solid ${RED};display:inline-block}
    .rx-po__p{font-size:.9375rem;line-height:1.65;color:${TINTA_SUAVE};margin:0 0 .875rem}
    .rx-po__pend{font-size:.875rem;line-height:1.6;color:${TINTA_SUAVE};margin:0;
      padding:1rem 1.125rem;border:1px dashed rgba(1,1,1,.18);border-radius:.875rem}
    .rx-po__pend a{color:${RED};font-weight:700}
    @media screen and (min-width:48rem){
      .rx-po{padding:3rem 1.5rem 4.5rem}
      .rx-po__h1{font-size:2.5rem}
      .rx-po__h2{font-size:1.375rem}
    }
  `

  return (
    <section className={`rx-po ${handles.rxPoliticas || ''}`}>
      <style>{css}</style>
      <h1 className="rx-po__h1">{titulo}</h1>
      {entrada ? <p className="rx-po__entrada">{entrada}</p> : null}

      {docs.length > 1 ? (
        <nav className="rx-po__indice" aria-label="Índice de políticas">
          {docs.map(d => <a key={d.a} href={'#' + d.a}>{d.t}</a>)}
        </nav>
      ) : null}

      {docs.map(d => {
        const parrafos = enParrafos(d.c)
        return (
          <div className="rx-po__doc" id={d.a} key={d.a}>
            <h2 className="rx-po__h2">{d.t}</h2>
            {parrafos.length
              ? parrafos.map((p, i) => <p className="rx-po__p" key={i}>{p}</p>)
              : (
                <p className="rx-po__pend">
                  {enRevision} <a href="/contacto">Escríbenos</a>.
                </p>
              )}
          </div>
        )
      })}
    </section>
  )
}

const texto = (title, description) => ({ title, description, type: 'string' })
const documento = (title, description) => ({
  title, description, type: 'string', widget: { 'ui:widget': 'textarea' },
})

const props = {
  titulo: texto('Título'),
  entrada: texto('Entrada'),
  enRevision: documento('Texto mientras no haya documento',
    'Se muestra en cada política que esté vacía.'),
}
;[1, 2, 3, 4, 5].forEach(i => {
  props['t' + i] = texto('Política ' + i + ' — título', 'Vacío = no se publica.')
  props['a' + i] = texto('Política ' + i + ' — ancla',
    'Lo que va después del # en la URL. No la cambies si el footer ya enlaza a ella.')
  props['c' + i] = documento('Política ' + i + ' — documento',
    'Pega aquí el texto del abogado. Separa los párrafos con una línea en blanco.')
})

RxPoliticas.schema = {
  title: 'Políticas',
  description:
    'Mientras una política no tenga texto, se publica el aviso de que está en revisión ' +
    'legal. No se inventan plazos ni condiciones.',
  type: 'object',
  properties: props,
}
