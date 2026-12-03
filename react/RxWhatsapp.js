/*
 * "SI NO VES LO QUE BUSCAS, ESCRIBENOS".
 *
 * EL NUMERO NO ESTA DEFINIDO (Q5 abierta, pendiente de la respuesta de
 * William sobre el WhatsApp Business). Asi que:
 *
 *   - Sin numero, el boton NO desaparece y tampoco queda muerto: lleva al
 *     formulario de /contacto, que si funciona. Un boton de WhatsApp que no
 *     abre nada es peor que no tener la seccion.
 *   - Con numero, se arma el enlace wa.me y el mensaje viene ESCRITO con el
 *     vehiculo guardado: "Hola, busco un repuesto para mi Chevrolet Aveo".
 *     Eso le ahorra a la persona la parte que mas abandona (escribir marca,
 *     linea y año desde cero) y al vendedor la pregunta de siempre.
 *
 * En herramientas no se nombra vehiculo: una copa no es de un carro.
 */
import React, { useEffect, useState } from 'react'
import { useRuntime } from 'vtex.render-runtime'
import { useCssHandles } from 'vtex.css-handles'
import { seccionDe, rutaDe, leer, completoDe, suscribir } from './vehiculo'
import { useRevelar, CSS_BASE, clasesRev, retardo } from './rxRevelar'

const CSS_HANDLES = ['rxWhatsapp']
const RED = '#FF371E'
const VERDE = '#25D366'

/* wa.me solo acepta digitos, con indicativo y sin + ni espacios. */
export const soloDigitos = n => String(n || '').replace(/[^0-9]/g, '')

export function enlaceWhatsapp(numero, mensaje) {
  const n = soloDigitos(numero)
  if (!n) return null
  return 'https://wa.me/' + n + (mensaje ? '?text=' + encodeURIComponent(mensaje) : '')
}

export function mensajeCon(base, vehiculo) {
  const b = String(base || '').trim()
  const v = vehiculo ? completoDe(vehiculo) : ''
  if (!b) return ''
  return v ? b + ' para mi ' + v : b
}

export default function RxWhatsapp({
  titulo = '¿No ves lo que buscas?',
  texto = 'Escríbenos y te decimos si lo tenemos o en cuánto lo conseguimos. ' +
    'Dinos la pieza y para qué vehículo es.',
  numero = '',
  mensaje = 'Hola, busco un repuesto',
  botonTexto = 'Escribir por WhatsApp',
  botonAlterno = 'Escríbenos',
  urlAlterna = '/contacto',

  /* La banda de imagen con velo oscuro que tenia el bloque anterior. Vacia
     = tarjeta gris, que sigue siendo legible; con imagen, la banda.

     NO se deja una URL por defecto a proposito. La version anterior traia
     una foto de Unsplash enlazada en caliente: una direccion de un tercero
     que puede cambiar o caerse y dejar la seccion en negro, en la pagina
     que mas pesa de la landing. La foto va subida al CMS de VTEX
     (Admin > Storefront > Files) o a un dominio propio. */
  imagen = '',
  veloOscuro = 62,
}) {
  const handles = useCssHandles(CSS_HANDLES)
  const { route } = useRuntime()
  const seccion = seccionDe(rutaDe(route))
  const [vehiculo, setVehiculo] = useState(null)
  const [refRev, visible] = useRevelar()

  useEffect(() => {
    if (seccion === 'herramientas') { setVehiculo(null); return undefined }
    setVehiculo(leer(seccion))
    return suscribir(seccion, v => setVehiculo(v))
  }, [seccion])

  const url = enlaceWhatsapp(numero, mensajeCon(mensaje, vehiculo))
  const esWa = !!url
  const destino = url || urlAlterna
  if (!destino) return null

  /* El velo tiene que ser lo bastante oscuro para que el texto blanco pase
     contraste AA sobre CUALQUIER foto, no solo sobre una clara. 62% era el
     valor del bloque anterior y da de sobra; por debajo de ~50% una foto
     con cielo deja el titular ilegible. */
  const velo = Math.max(35, Math.min(85, Number(veloOscuro) || 62)) / 100
  const conImagen = !!String(imagen || '').trim()

  const css = CSS_BASE + `
.rx-wa{background:var(--rx-gris);border-radius:1.25rem;padding:1.75rem 1.25rem;
  display:flex;flex-direction:column;gap:.75rem;align-items:flex-start;position:relative;
  overflow:hidden}
.rx-wa--foto{background-color:#010101;background-size:cover;background-position:center;
  min-height:18rem;justify-content:center;padding:2.5rem 1.5rem}
.rx-wa--foto .rx-wa__t,.rx-wa--foto .rx-wa__d{color:#fff}
.rx-wa__t{font-size:1.25rem;line-height:1.2;letter-spacing:-.02em;font-weight:800;margin:0}
.rx-wa__d{font-size:.875rem;line-height:1.55;color:var(--rx-suave);margin:0;max-width:40rem}
.rx-wa__b{display:inline-flex;align-items:center;gap:.5rem;margin-top:.25rem;
  background:${RED};color:#fff;font-weight:800;font-size:.875rem;padding:.6875rem 1.25rem;
  border-radius:999px;text-decoration:none;transition:filter .2s ease}
.rx-wa__b--wa{background:${VERDE}}
.rx-wa__b:hover{filter:brightness(.93)}
@media screen and (min-width:48rem){
  .rx-wa{padding:2.5rem 2rem}
  .rx-wa--foto{min-height:22rem;padding:3.5rem 3rem}
  .rx-wa__t{font-size:1.5rem}
  .rx-wa--foto .rx-wa__t{font-size:2rem}
}
`

  return (
    <section className={`rx-s ${handles.rxWhatsapp || ''}`} ref={refRev}>
      <style>{css}</style>
      <div
        className={'rx-wa ' + (conImagen ? 'rx-wa--foto ' : '') + clasesRev(visible, 0)}
        style={conImagen
          ? {
            ...retardo(visible, 0),
            backgroundImage: 'linear-gradient(rgba(1,1,1,' + velo + '),rgba(1,1,1,' + velo +
              ')),url("' + imagen + '")',
          }
          : retardo(visible, 0)}
      >
        <h2 className="rx-wa__t">{titulo}</h2>
        <p className="rx-wa__d">{texto}</p>
        <a
          className={'rx-wa__b' + (esWa ? ' rx-wa__b--wa' : '')}
          href={destino}
          {...(esWa ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {esWa ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"
              aria-hidden="true">
              <path d="M12.04 2C6.6 2 2.18 6.42 2.18 11.86c0 1.74.46 3.44 1.32 4.93L2 22l5.35-1.4a9.8 9.8 0 004.69 1.2h.01c5.43 0 9.85-4.42 9.85-9.86C21.9 6.42 17.47 2 12.04 2zm5.76 13.93c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.02.23-3.5-.73-2.99-1.17-4.87-4.25-5.02-4.45-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.17 1.03-2.46.27-.3.58-.37.78-.37.2 0 .4 0 .58.01.19.01.44-.07.68.52.24.59.83 2.03.9 2.18.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.03 1.12 1 2.06 1.3 2.35 1.45.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.7.8 1.99.95.29.15.48.22.55.34.07.13.07.74-.17 1.42z" />
            </svg>
          ) : null}
          {esWa ? botonTexto : botonAlterno}
        </a>
      </div>
    </section>
  )
}

const texto_ = (title, description) => ({ title, description, type: 'string' })

RxWhatsapp.schema = {
  title: 'Escríbenos (WhatsApp)',
  description:
    'Mientras el número esté vacío, el botón lleva al formulario de contacto. ' +
    'En cuanto se ponga el número, se convierte en un enlace de WhatsApp con el ' +
    'mensaje ya escrito, incluyendo el vehículo que la persona tenga guardado.',
  type: 'object',
  properties: {
    titulo: texto_('Título'),
    texto: { title: 'Texto', type: 'string', widget: { 'ui:widget': 'textarea' } },
    numero: texto_('Número de WhatsApp',
      'Con indicativo del país y solo dígitos: 573001234567. Vacío = botón a /contacto.'),
    mensaje: texto_('Mensaje que lleva escrito',
      'Se le agrega solo el vehículo guardado: "... para mi Chevrolet Aveo · 2012".'),
    botonTexto: texto_('Botón — texto (con número)'),
    botonAlterno: texto_('Botón — texto (sin número)'),
    urlAlterna: texto_('Botón — destino sin número'),
    imagen: texto_('Imagen de fondo',
      'URL de la foto. Súbela a Admin > Storefront > Files o a un dominio propio: ' +
      'una dirección de un tercero puede caerse y dejar la sección en negro. ' +
      'Vacía = tarjeta gris.'),
    veloOscuro: {
      title: 'Oscurecer la foto (%)',
      description: 'Cuánto se oscurece para que el texto blanco se lea. 62 es el valor ' +
        'que tenía el bloque anterior. Por debajo de 50 una foto clara deja el titular ilegible.',
      type: 'number', default: 62,
    },
  },
}
