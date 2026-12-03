/*
 * FOOTER: marca a la izquierda, listas al centro, medios de pago a la derecha.
 *
 * POR QUE ESTO ES UN COMPONENTE Y NO TRES flex-layout.col.
 *
 * Lo intente con flex-layout y no se puede repartir el ancho. VTEX envuelve
 * cada col en un div .stretchChildrenWidth —y ESE es el item flex de la
 * fila, no el .flexCol--<blockClass>, al que si se puede apuntar—, asi que
 * la columna de pagos se quedaba en ancho 0 con los iconos desbordando.
 * Los dos caminos para llegar al envoltorio estan cerrados:
 *
 *   - la prop "width" de la col: lo que no entiende lo escribe como
 *     width:0% EN LINEA. Comprobado: "13rem" y "15%" acabaron los dos en
 *     style="width:0%", y "grow" en el invalido style="width:grow".
 *   - apuntarle por CSS: el linter de VTEX tumba el build entero por el
 *     combinador ">" y por :nth-child(1) ("Only :nth-child(odd) and
 *     :nth-child(even) can be used").
 *
 * Dentro de un componente el CSS va en un <style> que el builder de styles
 * no revisa, asi que la rejilla se escribe entera y de una vez.
 *
 * El precio es que los iconos de pago ya no salen del bloque
 * accepted-payment-methods de VTEX, sino de la misma fuente que los iconos
 * de redes que ya usaba este footer. No se pierde informacion: ese bloque
 * tambien tenia los metodos escritos a mano en sus props.
 *
 * El patron es el de Exito (y el de casi cualquier tienda grande): columnas
 * con encabezado y una lista vertical debajo, en vez de una fila larga de
 * enlaces separados por puntos. La diferencia no es estetica: agrupados por
 * intencion —comprar, pedir ayuda, leer lo legal— se encuentran de un
 * vistazo, y la columna legal deja de competir con la navegacion.
 *
 * En celular las columnas se apilan. NO se vuelven acordeon: Exito lo hace
 * porque tiene 30 enlaces por columna; aqui son tres o cinco, y esconder
 * cinco enlaces detras de un toque es trabajo de mas para el que entra.
 *
 * El contenido son props: cada columna es un titulo y una lista de lineas
 * "Texto | /ruta". Una linea sin barra se pinta como texto (sirve para un
 * telefono o un horario). Una columna sin enlaces no se pinta.
 */
import React from 'react'
import { useCssHandles } from 'vtex.css-handles'

const CSS_HANDLES = ['rxFooterCuerpo']
const RED = '#FF371E'
const INK = '#010101'
const TINTA_SUAVE = '#55555C'

/* "Preguntas frecuentes | /preguntas-frecuentes" -> {texto, url} */
export function leerLineas(texto) {
  return String(texto || '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(l => {
      const i = l.indexOf('|')
      if (i < 0) return { texto: l, url: null }
      return { texto: l.slice(0, i).trim(), url: l.slice(i + 1).trim() || null }
    })
    .filter(x => x.texto)
}

/* Los iconos salen del mismo CDN que ya usaba el footer para las redes.
   El nombre va en el alt: si el CDN no responde, el metodo se sigue
   leyendo, que es lo que importa en un sello de confianza. */
const ICONO = 'https://cdn.simpleicons.org/'
const MARCAS_PAGO = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  dinersclub: 'Diners Club',
  americanexpress: 'American Express',
  paypal: 'PayPal',
}

export default function RxFooterCuerpo({
  marcaTitulo = 'Repuestox',
  marcaTexto = 'La pieza exacta, sin adivinar.',

  pagosTitulo = 'Tus compras seguras con',
  /* Mientras no se decida la pasarela (Q3 abierta) estos tres son los que
     ya estaban declarados en el bloque anterior. Cuando se cierre se
     ajusta aqui: no se anuncia un medio de pago que no se acepta. */
  pagos = 'visa, mastercard, dinersclub',

  t1 = 'Comprar',
  l1 = 'Repuestos para carro | /carros\n' +
    'Repuestos para moto | /motos\n' +
    'Herramienta de taller | /herramientas',

  t2 = 'Ayuda',
  l2 = 'Preguntas frecuentes | /preguntas-frecuentes\n' +
    'Contacto | /contacto\n' +
    'Quiénes somos | /quienes-somos',

  /* Los nombres son los legales. "Devoluciones" a secas se queda corto:
     el retracto es un derecho distinto de la garantia y del cambio. */
  t3 = 'Legal',
  l3 = 'Términos y condiciones | /politicas#terminos\n' +
    'Devoluciones y retracto | /politicas#devoluciones\n' +
    'Garantía | /politicas#garantia\n' +
    'Tratamiento de datos | /politicas#datos\n' +
    'Envíos y entregas | /politicas#envios',
}) {
  const handles = useCssHandles(CSS_HANDLES)

  const columnas = [{ t: t1, l: l1 }, { t: t2, l: l2 }, { t: t3, l: l3 }]
    .map(c => ({ t: c.t, items: leerLineas(c.l) }))
    .filter(c => c.items.length)

  const medios = String(pagos || '')
    .split(',')
    .map(x => x.trim().toLowerCase())
    .filter(x => MARCAS_PAGO[x])

  if (!columnas.length && !medios.length) return null

  const css = `
    .rx-fc{display:grid;gap:2rem;max-width:96rem;margin:0 auto;padding:2.5rem 1rem 1.5rem;
      grid-template-columns:1fr}
    .rx-fc__marca-t{font-size:1rem;font-weight:800;letter-spacing:-.01em;color:${INK};margin:0}
    .rx-fc__marca-d{font-size:.8125rem;line-height:1.5;color:${TINTA_SUAVE};margin:.35rem 0 0}
    .rx-fc__listas{display:grid;gap:1.75rem 2rem;grid-template-columns:repeat(2,minmax(0,1fr))}
    .rx-fc__t{font-size:.75rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;
      color:${INK};margin:0 0 .75rem}
    .rx-fc__ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.5rem}
    .rx-fc__a{font-size:.8125rem;line-height:1.4;color:${TINTA_SUAVE};text-decoration:none}
    .rx-fc__a:hover{color:${RED};text-decoration:underline}
    .rx-fc__txt{font-size:.8125rem;line-height:1.4;color:${TINTA_SUAVE}}
    .rx-fc__pagos-t{font-size:.75rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;
      color:${INK};margin:0 0 .75rem}
    .rx-fc__pagos{display:flex;flex-wrap:wrap;gap:.625rem;align-items:center}
    .rx-fc__pago{height:1.75rem;width:auto;opacity:.9}
    @media screen and (min-width:48rem){
      .rx-fc{padding:3rem 1.5rem 1.5rem;gap:2.5rem;
        /* marca | listas | pagos. La del medio se queda con lo que sobra. */
        grid-template-columns:13rem minmax(0,1fr) auto;align-items:start}
      .rx-fc__listas{grid-template-columns:repeat(3,minmax(0,1fr))}
      /* Los iconos pegados al borde derecho, como el sello de "compra
         segura" de las tiendas grandes. */
      .rx-fc__zona-pagos{text-align:right}
      .rx-fc__pagos{justify-content:flex-end}
    }
  `

  return (
    <div className={`rx-fc ${handles.rxFooterCuerpo || ''}`}>
      <style>{css}</style>

      <div>
        {marcaTitulo ? <p className="rx-fc__marca-t">{marcaTitulo}</p> : null}
        {marcaTexto ? <p className="rx-fc__marca-d">{marcaTexto}</p> : null}
      </div>

      <div className="rx-fc__listas">
        {columnas.map(c => (
          <div key={c.t}>
            {c.t ? <h3 className="rx-fc__t">{c.t}</h3> : null}
            <ul className="rx-fc__ul">
              {c.items.map(it => (
                <li key={it.texto}>
                  {it.url
                    ? <a className="rx-fc__a" href={it.url}>{it.texto}</a>
                    : <span className="rx-fc__txt">{it.texto}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {medios.length ? (
        <div className="rx-fc__zona-pagos">
          {pagosTitulo ? <h3 className="rx-fc__pagos-t">{pagosTitulo}</h3> : null}
          <div className="rx-fc__pagos">
            {/* La clave va en un <span> y no en el <img>: VTEX reescribe los
                <img> envolviendolos en su MaybeLazyImage, y la clave se
                queda dentro del envoltorio en vez de en el elemento del
                arreglo. React avisaba por consola en cada render. */}
            {medios.map(m => (
              <span key={m} style={{ display: 'inline-flex' }}>
                <img className="rx-fc__pago" src={ICONO + m + '/55555C'}
                  alt={MARCAS_PAGO[m]} title={MARCAS_PAGO[m]} loading="lazy" />
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

const texto = (title, description) => ({ title, description, type: 'string' })
const lista = title => ({
  title,
  description: 'Una por línea: "Texto | /ruta". Sin la barra se pinta como texto ' +
    '(útil para un teléfono o un horario). Columna sin líneas = no se pinta.',
  type: 'string',
  widget: { 'ui:widget': 'textarea' },
})

RxFooterCuerpo.schema = {
  title: 'Footer — marca, enlaces y medios de pago',
  type: 'object',
  properties: {
    marcaTitulo: texto('Marca — título'),
    marcaTexto: texto('Marca — frase'),
    t1: texto('Columna 1 — título'), l1: lista('Columna 1 — enlaces'),
    t2: texto('Columna 2 — título'), l2: lista('Columna 2 — enlaces'),
    t3: texto('Columna 3 — título'), l3: lista('Columna 3 — enlaces'),
    pagosTitulo: texto('Medios de pago — rótulo'),
    pagos: texto('Medios de pago',
      'Separados por coma. Se aceptan: visa, mastercard, dinersclub, ' +
      'americanexpress, paypal. No anuncies uno que la tienda no acepte.'),
  },
}
