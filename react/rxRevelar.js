/*
 * Revelado al desplazar, compartido por las secciones de las landings.
 *
 * REGLA DE ORO: lo que no se puede animar, se MUESTRA. Una animacion de
 * entrada esconde el contenido y lo devuelve cuando el navegador avisa que
 * entro en pantalla. Si ese aviso no llega nunca —IntersectionObserver no
 * existe, el observer falla, el JS no corre— la seccion se queda en blanco
 * para siempre, y un bloque vacio es mucho peor que un bloque sin animacion.
 * Asi que el estado inicial es VISIBLE y solo se esconde cuando ya se
 * comprobo que hay observer para volver a mostrarlo.
 *
 * Y a quien pidio menos movimiento no se le esconde nada: entra visible y
 * ahi se queda.
 */
import { useEffect, useRef, useState } from 'react'

export const hayObserver = () =>
  typeof window !== 'undefined' && typeof window.IntersectionObserver === 'function'

export const menosMovimiento = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch (e) {
    return false
  }
}

/* Devuelve [ref, visible]. Se cuelga del elemento y avisa una sola vez:
   una vez revelado, no se vuelve a esconder al salir de pantalla.

   QUIEN DECIDE SI HAY QUE ESCONDER ES EL OBSERVER, NO UNA MEDIDA.

   Primero lo intente midiendo al montar: si el elemento ya estaba en
   pantalla, no se escondia. No funciono, y la razon es que al montar LA
   PAGINA TODAVIA ES CORTA — el hero, el riel de recomendados y la
   cuadricula de categorias se llenan despues—, asi que todas las secciones
   caian dentro del umbral de "ya se ve" y ninguna se escondia nunca.
   Medido en vivo: la seccion de confianza acaba en y=2524, pero al montar
   estaba muy arriba.

   Ahora el elemento nace VISIBLE (que es ademas lo que pinta el servidor,
   asi que la hidratacion no cambia ninguna clase) y la primera llamada del
   observer decide:

     - si ya esta en pantalla, se queda visible y se desconecta: nada que
       animar, y nada que parpadee;
     - si no, recien ahi se esconde, lo cual el usuario no puede ver porque
       esta fuera de pantalla, y se revela cuando llegue.

   Fail-open igual: sin observer, con movimiento reducido, o si en 3 s no
   dijo nada, se queda visible. Un bloque sin animacion es un detalle; un
   bloque invisible es contenido perdido. */
export function useRevelar({ margen = '0px 0px -12% 0px' } = {}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (!hayObserver() || menosMovimiento()) return undefined
    const nodo = ref.current
    if (!nodo) return undefined

    let primera = true
    /* Cinturon: si el observer NO CONTESTA NUNCA (pestaña en segundo plano,
       navegador raro), el contenido se muestra igual.

       Se cancela en cuanto contesta la primera vez. Si no se cancelara,
       a los 3 s revelaria la seccion estando fuera de pantalla, y quien
       tarde mas de 3 s en bajar —casi todo el mundo— no veria ninguna
       animacion: el efecto solo funcionaria para quien baja corriendo. */
    let red = setTimeout(() => { setVisible(true); obs.disconnect() }, 3000)

    const obs = new window.IntersectionObserver(
      entradas => {
        const dentro = entradas.some(e => e.isIntersecting)
        if (primera) {
          primera = false
          clearTimeout(red)
          red = null
          /* Ya se ve: se deja como esta y no se anima. */
          if (dentro) { obs.disconnect(); return }
          setVisible(false)
          return
        }
        if (dentro) {
          setVisible(true)
          obs.disconnect()
        }
      },
      { rootMargin: margen, threshold: 0.08 }
    )
    obs.observe(nodo)
    return () => { if (red) clearTimeout(red); obs.disconnect() }
  }, [margen])

  return [ref, visible]
}

/* CSS comun a todas las secciones nuevas. Se inyecta una sola vez por
   seccion que lo pida; el navegador deduplica reglas identicas y asi cada
   componente sigue siendo autonomo (se puede quitar un bloque del tema sin
   dejar CSS huerfano en styles/). */
export const CSS_BASE = `
.rx-s{--rx-rojo:#FF371E;--rx-tinta:#010101;--rx-suave:#55555C;--rx-linea:rgba(1,1,1,.1);
  --rx-gris:#F7F7F8;max-width:96rem;margin:0 auto;padding:2.5rem 1rem;color:var(--rx-tinta)}
.rx-s__cab{display:flex;align-items:flex-end;justify-content:space-between;gap:1rem;
  flex-wrap:wrap;margin:0 0 1.25rem}
.rx-s__t{font-size:1.375rem;line-height:1.15;letter-spacing:-.02em;font-weight:800;margin:0}
.rx-s__st{font-size:.875rem;line-height:1.5;color:var(--rx-suave);margin:.35rem 0 0}
.rx-s__mas{font-size:.8125rem;font-weight:800;color:var(--rx-rojo);text-decoration:none;
  white-space:nowrap}
.rx-s__mas:hover{text-decoration:underline}
.rx-rev{opacity:1;transform:none}
.rx-rev--oculto{opacity:0;transform:translateY(1.25rem)}
.rx-rev--entra{animation:rxEntra .62s cubic-bezier(.22,.61,.36,1) both}
@keyframes rxEntra{0%{opacity:0;transform:translateY(1.25rem)}100%{opacity:1;transform:none}}
@media screen and (min-width:48rem){
  .rx-s{padding:3.5rem 1.5rem}
  .rx-s__t{font-size:1.75rem}
}
@media (prefers-reduced-motion:reduce){
  .rx-rev,.rx-rev--oculto,.rx-rev--entra{opacity:1!important;transform:none!important;animation:none!important}
}
`

/* Clase + retardo escalonado para cada hijo de una lista revelada. */
export const clasesRev = (visible, i = 0) =>
  'rx-rev ' + (visible ? 'rx-rev--entra' : 'rx-rev--oculto')

export const retardo = (visible, i = 0) =>
  visible ? { animationDelay: (i * 0.07).toFixed(2) + 's' } : undefined
