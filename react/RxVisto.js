/*
 * "LO QUE VISTE" — el riel de lo ya mirado.
 *
 * Es la seccion que Mercado Libre pone de primera en su home ("Visto
 * recientemente", "Inspirado en lo ultimo que viste"), y para repuestos es
 * mas util que en casi cualquier otro rubro: comprar una pieza no se
 * decide en un minuto. Se abren tres pastillas, se comparan precios, se
 * cierra y se vuelve al otro dia. Sin esto hay que buscarlo todo otra vez,
 * y el que vuelve es justamente el que iba a comprar.
 *
 * Sale del navegador de quien mira (ver visto.js): sin cuenta, sin
 * backend y sin que el dato salga del equipo.
 *
 * SI NO HAY NADA VISTO, NO SE PINTA. Una seccion titulada "Lo que viste"
 * vacia, en la primera visita, no explica nada y ocupa pantalla.
 */
import React, { useEffect, useState } from 'react'
import { useCssHandles } from 'vtex.css-handles'
import { useRevelar, CSS_BASE, clasesRev, retardo } from './rxRevelar'
import RxTarjeta, { CSS_TARJETA } from './rxTarjeta'
import { leer, olvidar } from './visto'

const CSS_HANDLES = ['rxVisto']

export default function RxVisto({
  titulo = 'Lo que viste',
  subtitulo = 'Sigue donde quedaste.',
  textoOlvidar = 'Borrar',
  minimo = 2,
}) {
  const handles = useCssHandles(CSS_HANDLES)
  const [lista, setLista] = useState([])
  const [refRev, visible] = useRevelar()

  /* Se lee al montar, no durante el render: localStorage no existe en el
     servidor y leerlo ahi rompe la hidratacion. */
  useEffect(() => { setLista(leer()) }, [])

  /* Con un solo producto la seccion no aporta: ese producto es el que la
     persona acaba de ver. Cobra sentido cuando hay algo que comparar. */
  const tope = Math.max(1, Number(minimo) || 2)
  if (lista.length < tope) return null

  const css = CSS_BASE + CSS_TARJETA + `
.rx-vi__riel{display:grid;gap:.75rem;grid-auto-flow:column;
  grid-auto-columns:minmax(9.5rem,1fr);overflow-x:auto;scroll-snap-type:x proximity;
  padding-bottom:.5rem;scrollbar-width:thin}
.rx-vi__riel>*{scroll-snap-align:start}
.rx-vi__olvidar{font-size:.75rem;font-weight:700;color:var(--rx-suave);
  background:none;border:0;cursor:pointer;padding:.25rem .5rem;border-radius:.375rem;
  text-decoration:underline}
.rx-vi__olvidar:hover{color:var(--rx-rojo,#FF371E)}
@media screen and (min-width:48rem){
  .rx-vi__riel{grid-auto-flow:row;grid-auto-columns:auto;overflow:visible;
    grid-template-columns:repeat(4,1fr)}
}
@media screen and (min-width:64rem){
  .rx-vi__riel{grid-template-columns:repeat(6,1fr)}
}
`

  return (
    <section className={`rx-s ${handles.rxVisto || ''}`} ref={refRev}>
      <style>{css}</style>
      <div className="rx-s__cab">
        <div>
          <h2 className="rx-s__t">{titulo}</h2>
          {subtitulo ? <p className="rx-s__st">{subtitulo}</p> : null}
        </div>
        {/* Poder borrarlo es parte del trato: son sus datos, en su
            navegador, y tiene que poder quitarlos sin buscar en ajustes. */}
        {textoOlvidar ? (
          <button type="button" className="rx-vi__olvidar"
            onClick={() => { olvidar(); setLista([]) }}>
            {textoOlvidar}
          </button>
        ) : null}
      </div>
      <div className="rx-vi__riel">
        {lista.map((p, i) => (
          <RxTarjeta key={p.id} p={p}
            className={clasesRev(visible, i)} style={retardo(visible, i)} />
        ))}
      </div>
    </section>
  )
}

const texto = (title, description) => ({ title, description, type: 'string' })

RxVisto.schema = {
  title: 'Lo que viste',
  description:
    'Sale del navegador de quien mira: sin cuenta y sin backend. Si no hay nada ' +
    'visto, la sección no se pinta.',
  type: 'object',
  properties: {
    titulo: texto('Título'),
    subtitulo: texto('Subtítulo'),
    textoOlvidar: texto('Botón de borrar', 'Vacío = sin botón. No lo quites: ' +
      'son datos de la persona y tiene que poder borrarlos.'),
    minimo: { title: 'Mínimo de productos para mostrarla', type: 'number', default: 2 },
  },
}
