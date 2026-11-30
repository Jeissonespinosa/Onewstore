/*
 * La tarjeta de producto de las secciones de las landings.
 *
 * Misma anatomia que la de "Tambien te puede interesar": foto, nombre a dos
 * lineas, rotulo de vehiculo y precio abajo. El rotulo no es decoracion: es
 * lo que separa una recomendacion de una devolucion, asi que se pinta
 * siempre que el producto declare vehiculo.
 *
 * "Consultar precio" en lugar de "$ 0": hay productos sin precio cargado y
 * un cero se lee como oferta.
 */
import React from 'react'

const RED = '#FF371E'
const AMBAR = '#B4690E'

export const CSS_TARJETA = `
.rx-c{border:1px solid rgba(1,1,1,.1);border-radius:.75rem;padding:.625rem;display:flex;
  flex-direction:column;gap:.375rem;text-decoration:none;color:inherit;background:#fff;
  transition:border-color .2s ease,box-shadow .2s ease,transform .2s ease}
.rx-c:hover{border-color:${RED};box-shadow:0 .5rem 1.25rem rgba(1,1,1,.07);transform:translateY(-.125rem)}
.rx-c__img{width:100%;aspect-ratio:1;object-fit:contain;background:#F7F7F8;border-radius:.5rem}
.rx-c__sin-img{width:100%;aspect-ratio:1;background:#F7F7F8;border-radius:.5rem}
.rx-c__nom{font-size:.8125rem;font-weight:600;line-height:1.3;display:-webkit-box;
  -webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.rx-c__marca{font-size:.625rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;
  color:#9A9AA2}
.rx-c__para{font-size:.6875rem;font-weight:700;color:${AMBAR};line-height:1.3}
.rx-c__pie{margin-top:auto;display:flex;align-items:baseline;gap:.4rem;flex-wrap:wrap}
.rx-c__precio{font-size:.9375rem;font-weight:800;color:#010101}
.rx-c__antes{font-size:.75rem;color:#9A9AA2;text-decoration:line-through}
.rx-c__consultar{font-size:.75rem;color:#9A9AA2;margin-top:auto}
.rx-c__agotado{font-size:.6875rem;font-weight:700;color:#9A9AA2}
.rx-c__pauta{align-self:flex-start;font-size:.5625rem;font-weight:800;letter-spacing:.06em;
  text-transform:uppercase;background:#ECECEF;color:#6B6B70;border-radius:999px;
  padding:.125rem .4375rem}
@media (prefers-reduced-motion:reduce){.rx-c,.rx-c:hover{transition:none;transform:none}}
`

export default function RxTarjeta({ p, pautado = false, className = '', style }) {
  if (!p) return null
  return (
    <a className={'rx-c ' + className} href={p.url || '#'} style={style}>
      {p.imagen
        ? <img className="rx-c__img" src={p.imagen} alt="" loading="lazy" />
        : <span className="rx-c__sin-img" aria-hidden="true" />}
      {/* Ley 1480 de 2011 y el decreto de publicidad: un espacio pagado se
          identifica como tal. Ademas, sin el sello el cliente no puede
          distinguir una recomendacion de un anuncio, que es justo lo que
          hace que deje de confiar en las dos. */}
      {pautado ? <span className="rx-c__pauta">Patrocinado</span> : null}
      {p.marca ? <span className="rx-c__marca">{p.marca}</span> : null}
      <span className="rx-c__nom">{p.nombre}</span>
      {p.paraQue ? <span className="rx-c__para">Para {p.paraQue}</span> : null}
      {p.precioTexto ? (
        <span className="rx-c__pie">
          <span className="rx-c__precio">{p.precioTexto}</span>
          {p.antes ? <span className="rx-c__antes">{p.antes}</span> : null}
          {p.agotado ? <span className="rx-c__agotado">Agotado</span> : null}
        </span>
      ) : <span className="rx-c__consultar">Consultar precio</span>}
    </a>
  )
}
