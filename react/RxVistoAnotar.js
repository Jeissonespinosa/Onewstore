/*
 * Anota en el navegador el producto que se esta viendo. No pinta nada.
 *
 * Va montado en la pagina de producto (store.product). Saca el slug de la
 * ruta —/<slug>/p— y pide ese producto con porIds(), que ya existe y ya
 * acepta slugs (ver buscar.js).
 *
 * POR QUE ASI Y NO CON EL CONTEXTO DE PRODUCTO DE VTEX. Habria sido mas
 * directo leerlo de vtex.product-context, pero ese paquete NO es
 * dependencia del tema, y agregar una dependencia al manifest por una
 * seccion de conveniencia es mover el build entero por muy poco. Con
 * porIds se reusa codigo que ya tiene pruebas y el riesgo es cero.
 *
 * El coste es una peticion mas por ficha, al catalogo, que el navegador
 * cachea. Si falla, no pasa nada: no se anota y la seccion simplemente no
 * muestra ese producto.
 */
import { useEffect } from 'react'
import { useRuntime } from 'vtex.render-runtime'
import { porIds } from './buscar'
import { rutaDe } from './vehiculo'
import { anotar } from './visto'

export const slugDeRuta = ruta => {
  const m = String(ruta || '').match(/^\/([^/]+)\/p\/?$/)
  return m ? m[1] : null
}

export default function RxVistoAnotar() {
  const { route } = useRuntime()
  /* La RUTA es un string y solo cambia al navegar; el objeto route es
     nuevo en cada render y dispararia el efecto sin parar. */
  const ruta = rutaDe(route)

  useEffect(() => {
    let vivo = true
    const slug = slugDeRuta(ruta)
    if (!slug) return undefined
    porIds(slug)
      .then(l => { if (vivo && l && l[0]) anotar(l[0]) })
      .catch(() => {})
    return () => { vivo = false }
  }, [ruta])

  return null
}

RxVistoAnotar.schema = {
  title: 'Anotar producto visto',
  description: 'No se ve. Guarda en el navegador de quien mira para la sección ' +
    '"Lo que viste". Va en la página de producto.',
  type: 'object',
  properties: {},
}
