/*
 * La puerta de los vehiculos, en el header.
 *
 * Una sola puerta: se agregan ahi, se consultan ahi, se cambia cual manda y
 * se quitan ahi. Cris busca repuestos y nada mas, asi no hay dos sitios que
 * hagan lo mismo.
 *
 *   variante "circulo"  movil: circulo de 30 px con un + chiquito en la
 *                       esquina mientras no hay vehiculo.
 *   variante "pildora"  escritorio y tablet: pildora con el carro y el +
 *                       al lado, sin circulo; con vehiculo muestra el nombre.
 *
 * HASTA 3 VEHICULOS. El activo es el que filtra la tienda: va en rojo con el
 * chulo al final. Los demas quedan en blanco con el borde gris, a un clic de
 * tomar el relevo. Tres alcanzan para el carro propio, el de la casa y el
 * del trabajo; mas convierten la lista en algo que hay que leer en vez de
 * reconocer de un vistazo.
 *
 * Al guardar, el cuadro se encoge hacia el icono y el icono rebota. El
 * movimiento es la explicacion de donde quedo guardado el carro: sin el, un
 * circulo que se llena no le dice nada a nadie.
 *
 * La X y el clic por fuera cierran sin tocar nada. Borrar esta en un solo
 * lugar, el boton "Quitar", y siempre actua sobre el activo.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useRuntime } from 'vtex.render-runtime'
import { useCssHandles } from 'vtex.css-handles'

import vehiculos from './data/vehiculos-colombia.json'
import {
  seccionDe, rutaDe, leerEstado, escribirEstado, suscribirEstado,
  nombreDe, nombreConMotor, posMarca, posModelo, alPedirAbrir, MAX_VEHICULOS,
  motoresDe, pideMotor, esElectrico, modeloCoincide, esVersion, plano, VERSIONES,
} from './vehiculo'

import { circuloDe, lineaDe } from './iconosVehiculo'

const CSS_HANDLES = ['vehiculoHeader', 'vehiculoBoton', 'vehiculoPanel']
const RED = '#FF371E'
const INK = '#010101'

/* Lo que tarda el cuadro en viajar al icono. Si se cambia aqui hay que
   cambiarlo en la animacion rxVehGuardar, o el cuadro desaparece antes de
   llegar (o se queda colgado despues). */
const VIAJE = 400
const REBOTE = 1050

export default function VehiculoHeader({
  variante = 'pildora',
  etiquetaVacia = 'Agregar vehículo',
}) {
  const handles = useCssHandles(CSS_HANDLES)
  const { route } = useRuntime()
  const seccion = seccionDe(rutaDe(route))

  const [estado, setEstado] = useState({ lista: [], activo: 0 })
  const [vista, setVista] = useState(null)    // null|'lista'|'marca'|'modelo'|'ano'
  const [modo, setModo] = useState('agregar') // 'agregar' suma; 'cambiar' reemplaza el activo
  const [guardando, setGuardando] = useState(false)
  const [pop, setPop] = useState(false)
  const [marca, setMarca] = useState(null)
  const [modelo, setModelo] = useState(null)
  const [ano, setAno] = useState(null)
  const [busca, setBusca] = useState('')
  const [guia, setGuia] = useState(null)   // 'ano' | 'motor': que campo busca
  const relojes = useRef([])
  const boton = useRef(null)

  useEffect(() => {
    setEstado(leerEstado(seccion))
    return suscribirEstado(seccion, setEstado)
  }, [seccion])

  useEffect(() => () => relojes.current.forEach(clearTimeout), [])

  /* El "Cambiar" de la linea "Para tu ..." de la pagina abre este panel.

     Cris lo abre tambien, y puede llegar con el vehiculo ya nombrado: quien
     escribio "pastillas corolla" ya dijo marca y modelo, y volver a
     preguntarselos es el camino mas corto a que abandone. En ese caso se
     entra directo al paso del año, y detras viene el motor si ese modelo lo
     necesita.

     Se comprueba contra la base antes de saltar: un {marca, modelo} que no
     existe dejaria el panel preguntando el año de un carro inexistente. Y si
     ya hay el maximo de vehiculos se abre la lista, porque lo que falta no es
     un paso mas sino sacar uno. */
  useEffect(() => alPedirAbrir(seccion, desde => {
    const sirve = desde && desde.marca && desde.modelo &&
      (vehiculos[seccion === 'motos' ? 'motos' : 'carros'] || {})[desde.marca] &&
      ((vehiculos[seccion === 'motos' ? 'motos' : 'carros'] || {})[desde.marca] || {})[desde.modelo]
    const topado = (leerEstado(seccion).lista || []).length >= MAX_VEHICULOS
    if (!sirve || topado) {
      setVista('lista')
      return
    }
    setModo('agregar')
    setMarca(desde.marca)
    setModelo(desde.modelo)
    setAno(null)
    setBusca('')
    setVista('ano')
  }), [seccion])

  /* Esc cierra, como cualquier dialogo. Sin esto quien navega con teclado
     queda atrapado detras de la capa oscura. */
  useEffect(() => {
    if (vista === null) return undefined
    const alTecla = e => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        setVista(null)
        if (boton.current) boton.current.focus()
      }
    }
    window.addEventListener('keydown', alTecla)
    return () => window.removeEventListener('keydown', alTecla)
  }, [vista])

  const base = useMemo(
    () => vehiculos[seccion === 'motos' ? 'motos' : 'carros'] || {},
    [seccion]
  )
  const marcas = useMemo(
    () => Object.keys(base).sort((a, b) => posMarca(seccion, a) - posMarca(seccion, b)),
    [base, seccion]
  )
  const modelosDe = m =>
    Object.keys(base[m] || {}).sort((a, b) => posModelo(m, a) - posModelo(m, b))

  const luego = (fn, ms) => relojes.current.push(setTimeout(fn, ms))

  const lista = estado.lista || []
  const activo = lista[estado.activo] || null
  const hay = !!activo
  const nombre = nombreConMotor(activo)
  const lleno = lista.length >= MAX_VEHICULOS

  /* Queda guardado: el cuadro viaja al icono y el icono acusa recibo. */
  const guardar = v => {
    const cambia = modo === 'cambiar' && lista.length > 0
    const nueva = cambia ? lista.map((x, i) => (i === estado.activo ? v : x)) : lista.concat([v])
    const i = cambia ? estado.activo : nueva.length - 1
    setGuardando(true)
    escribirEstado(seccion, { lista: nueva, activo: i })
    luego(() => {
      setGuardando(false)
      setVista(null)
      setPop(true)
    }, VIAJE)
    luego(() => setPop(false), REBOTE)
  }

  /* Tocar otro de la lista lo pone a filtrar la tienda. */
  const activar = i => escribirEstado(seccion, { lista, activo: i })

  const quitar = () => {
    const nueva = lista.filter((_, i) => i !== estado.activo)
    escribirEstado(seccion, { lista: nueva, activo: 0 })
  }

  const empezar = comoModo => {
    setModo(comoModo)
    setMarca(null)
    setModelo(null)
    setAno(null)
    setBusca('')
    setVista('marca')
  }

  /* El año no siempre es el ultimo paso: si ese modelo y ese año tienen mas
     de un motor, falta uno. Dos Corolla 2021 llevan filtro distinto segun
     sean 1.8 hibrido o 2.0. */
  const trasElAno = y => {
    setAno(y)
    if (pideMotor(seccion, marca, modelo, y)) {
      setVista('motor')
      return
    }
    /* Al electrico puro no se le pregunta nada, pero si se le anota: de eso
       depende que no le ofrezcamos filtro de aceite ni bujias. Al que se
       vende en las dos formas —el Kwid— si se le pregunta, y por eso ya
       entro por pideMotor() mas arriba. */
    const unico = motoresDe(seccion, marca, modelo, y)[0]
    const motor = unico && unico.electrico ? unico.id : undefined
    guardar(motor ? { marca, modelo, ano: y, motor } : { marca, modelo, ano: y })
  }

  const esMotoSeccion = seccion === 'motos'
  const cerrar = () => setVista(null)
  const esPaso = vista === 'marca' || vista === 'modelo' || vista === 'ano' || vista === 'motor'
  const enGuia = vista === 'guia'

  let titulo = 'Mis vehículos'
  let opciones = []
  let cuantas = 0          // cuantas habia antes de filtrar
  let acabado = null       // escribio una version en vez de un modelo
  if (vista === 'marca') {
    titulo = '¿De qué marca es?'
    cuantas = marcas.length
    opciones = marcas
      .filter(m => plano(m).includes(plano(busca)))
      .map(m => ({
        clave: m,
        texto: m,
        elegir: () => { setMarca(m); setModelo(null); setBusca(''); setVista('modelo') },
      }))
  } else if (vista === 'modelo') {
    titulo = `¿Qué ${marca} tienes?`
    const todos = modelosDe(marca)
    cuantas = todos.length
    acabado = esVersion(marca, busca)
    opciones = todos
      .filter(m => modeloCoincide(seccion, marca, m, busca))
      .map(m => ({
        clave: m,
        texto: m,
        elegir: () => { setModelo(m); setBusca(''); setVista('ano') },
      }))
  } else if (vista === 'ano') {
    /* Se nombra el vehiculo. En el camino largo (marca -> modelo -> año) es
       una confirmacion de lo que acaba de tocar; llegando de Cris, que entro
       directo aqui con lo que el cliente escribio, es la unica señal de que
       Cris le entendio. "¿De qué año es?" a secas, sin decir de que, es donde
       alguien que escribio "boxer" se entera tarde de que le estamos
       preguntando por un Peugeot. */
    titulo = marca && modelo
      ? `¿De qué año es tu ${nombreDe({ marca, modelo })}?`
      : '¿De qué año es?'
    const rango = (base[marca] || {})[modelo] || [1990, 2027]
    const anos = []
    for (let y = rango[1]; y >= rango[0]; y -= 1) anos.push(String(y))
    opciones = anos.map(y => ({
      clave: y,
      texto: y,
      elegir: () => trasElAno(y),
    }))
  } else if (vista === 'guia') {
    titulo = guia === 'motor'
      ? (esMotoSeccion ? '¿Dónde dice el cilindraje?' : '¿Dónde dice el motor?')
      : '¿Dónde dice el año?'
  } else if (vista === 'motor') {
    /* En moto el dato es el cilindraje y asi lo pide la gente: "¿es la 100
       o la 125?". Preguntar "que motor tiene" suena a otra cosa. */
    const suyo = marca && modelo
      ? nombreDe({ marca, modelo }) + (ano ? ' ' + ano : '')
      : null
    titulo = esMotoSeccion
      ? (suyo ? `¿De qué cilindraje es tu ${suyo}?` : '¿De qué cilindraje es?')
      : (suyo ? `¿Qué motor tiene tu ${suyo}?` : '¿Qué motor tiene?')
    opciones = motoresDe(seccion, marca, modelo, ano).map(mo => ({
      clave: mo.id,
      texto: mo.nombre,
      nota: mo.nota,
      elegir: () => guardar({ marca, modelo, ano, motor: mo.id }),
    }))
  }

  /* Una fila de la tarjeta de propiedad dibujada. */
  const campoTp = (etiqueta, valor, encendido) => (
    <div className={`rx-veh__tp-fila${encendido ? ' rx-veh__tp-fila--luz' : ''}`}>
      <span className="rx-veh__tp-et">{etiqueta}</span>
      <span className="rx-veh__tp-va">{valor}</span>
    </div>
  )

  /* El cilindraje de ejemplo sale de los motores que ese carro puede tener,
     para que el numero de la tarjeta calce con lo que acaba de ver. */
  const ccEjemplo = () => {
    const ms = motoresDe(seccion, marca, modelo, ano)
    const con = ms.map(m => (m.nombre.match(/(\d{3,4})\s*cc/) || [])[1]).filter(Boolean)
    return con[0] || '1248'
  }

  /* Los iconos que paso Wilbis. Antes aqui habia un carro y una moto
     dibujados a mano, que servian de relleno pero no eran los de la marca.

     Dos dibujos distintos a proposito (ver react/iconosVehiculo.js):
       - celular: el del CIRCULO, que ya trae el estado —contorno con "+"
         si no hay vehiculo, lleno si si— porque ahi no cabe texto al lado;
       - escritorio: solo la LINEA, porque el estado lo dice el texto de la
         pildora y una linea combina con la lupa y el carrito.
     El "+" y el relleno vienen DENTRO del SVG del circulo, asi que ya no
     hay que montarle una insignia aparte. */
  const esMoto = seccion === 'motos'

  const pintar = (ico, alto, estilo) => (
    <svg viewBox={ico.vb} height={alto} aria-hidden="true" focusable="false"
      style={{ width: 'auto', flexShrink: 0, display: 'block', ...(estilo || {}) }}
      dangerouslySetInnerHTML={{ __html: ico.d }} />
  )

  const equis = (color, tam) => (
    <svg width={tam} height={tam} viewBox="0 0 10 10" fill="none" stroke={color}
      strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M1 1l8 8M9 1l-8 8" />
    </svg>
  )

  const css = `
    /* min-width:0 en toda la cadena. Un hijo flex nunca baja de su contenido
       si no se le dice, asi que sin esto la pildora se quedaba rigida en
       253 px y la fila del header se desbordaba 43 px a 1024 y 299 a 768.
       El ellipsis del nombre solo entra en juego cuando el ancho puede
       ceder; el icono, el contador y la flecha no se deforman porque
       llevan flex-shrink:0 propio. */
    .rx-veh { position: relative; display: flex; align-items: center; min-width: 0 }
    .rx-veh__btn { border: 0; background: transparent; cursor: pointer; padding: 0;
      display: flex; align-items: center; justify-content: center; font: inherit }

    /* Movil: circulo de 30 px. El + va chiquito y en la esquina para no
       taparle el carro, que es lo que tiene que reconocerse primero. */
    /* El circulo, el borde y la insignia "+" vienen DENTRO del SVG que paso
       Wilbis, asi que aqui ya no se dibuja ninguno: solo se reserva el
       hueco. Antes esta regla pintaba un borde propio y le montaba encima
       un "+" aparte; con el icono de marca eso saldria por duplicado.

       44x44 Y NO 30x30. Dos cosas a la vez:

       1. El AREA TACTIL. 30 px es menos del minimo comodo para un dedo, y
          la hamburguesa de al lado ya tenia 44. Este es el boton mas
          importante de la tienda —es el que hace que deje de mostrar lo que
          no sirve— y era el mas dificil de acertar. El area va en el
          contenedor; el dibujo se queda en 32.

       2. QUE SE VEA. El icono medía 30 px de CAJA pero el dibujo solo
          ocupaba el 56% de ella, asi que se veia de 17. Ahora el SVG va
          recortado al dibujo (ver react/iconosVehiculo.js).

          Y el dibujo va a 40, no a 32. Con vehiculo guardado el icono es
          el carro en BLANCO sobre el circulo rojo, y ese trazo es fino: a
          32 px queda por debajo del pixel y el icono entero se lee como
          una mancha roja — el dibujo del vehiculo desaparece. Comprobado
          renderizando el mismo SVG a 32, 36, 40 y 44: desde 40 se
          distingue el carro de la moto. A 40 el circulo casi llena el
          boton de 44, que es lo correcto para un boton de icono redondo. */
    .rx-veh__circulo { width: 44px; height: 44px; box-sizing: border-box;
      display: flex; align-items: center; justify-content: center;
      position: relative }
    /* Cuantos hay guardados. Solo aparece con mas de uno: con uno solo seria
       un "1" que no informa nada. */
    .rx-veh__cuantos { position: absolute; top: 2px; right: 1px; min-width: 15px; height: 15px;
      box-sizing: border-box; padding: 0 3px; border-radius: 999px; background: ${INK};
      border: 1.5px solid #fff; color: #fff; font-size: 9px; font-weight: 800;
      line-height: 12px; text-align: center }

    /* Escritorio: pildora. Punteada mientras esta vacia (es un hueco por
       llenar) y continua cuando ya hay carro. */
    /* 280 y no 250. Con 250 un "Chevrolet Onix 1.0T" se cortaba por DOS
       pixeles y quedaba "Chevrolet Onix 1....": la peor elipsis posible,
       parece roto y no ahorra nada. El nombre del vehiculo es la
       informacion que justifica toda la tienda —es lo que dice que esta
       filtrando por TU carro—, asi que se le dan los 30 px. Se los quita al
       buscador, que pasa de 580 a ~550 y no se nota. Los nombres de verdad
       largos siguen con elipsis, pero cortando donde se entiende. */
    .rx-veh__pildora { display: flex; align-items: center; gap: 8px; height: 44px;
      padding: 0 16px; border-radius: 999px; max-width: 280px; min-width: 0;
      box-sizing: border-box;
      border: 1.5px dashed rgba(255,55,30,.55); background: transparent }
    .rx-veh__pildora--lleno { border-style: solid; border-color: rgba(255,55,30,.45);
      background: rgba(255,55,30,.09) }
    /* MENOS ANCHO EN PANTALLA INTERMEDIA. En portatil e iPad la fila del
       header no da para los 253 px que pide "Kia Picanto 1.25" entero: el
       contenido medido era de 1067 px rigidos y a 1024 se desbordaba 43.
       Se desbordaba por arriba, no por abajo, asi que la pildora acababa
       encima del icono de la cuenta — que es justo lo que se ve en la foto
       que paso Wilbis.
       No se deja a la negociacion del flex porque los hijos reales de esa
       fila son divs de Tachyons sin handle, con min-width:auto, y para
       tocarlos haria falta el combinador ">", que el validador de CSS de
       VTEX no admite fuera de vtex.login.css. Un tope por media query es
       predecible y se lee de un vistazo. El nombre se recorta solo. */
    @media screen and (max-width: 80rem) { .rx-veh__pildora { max-width: 210px } }
    @media screen and (max-width: 64rem) { .rx-veh__pildora { max-width: 165px } }
    /* iPad en vertical (768): sin la etiqueta "Cuenta" y con la pildora
       aqui, la fila entra sin desbordarse. */
    @media screen and (max-width: 48rem) { .rx-veh__pildora { max-width: 128px } }
    .rx-veh__texto { font-size: 13.5px; font-weight: 700; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis; min-width: 0; flex: 0 1 auto;
      color: ${RED} }
    .rx-veh__pildora--lleno .rx-veh__texto { color: ${INK} }
    .rx-veh__contador { font-size: 10.5px; font-weight: 800; color: #fff; background: ${INK};
      border-radius: 999px; padding: 1px 6px; flex-shrink: 0 }

    .rx-veh__capa { position: fixed; inset: 0; background: rgba(1,1,1,.26); border: 0;
      padding: 0; margin: 0; cursor: default; z-index: 60 }

    .rx-veh__panel { position: absolute; top: calc(100% + 10px); right: 0; width: 290px;
      z-index: 61; background: #fff; border-radius: 18px; border: 1px solid rgba(1,1,1,.06);
      box-shadow: 0 22px 50px -14px rgba(1,1,1,.36); overflow: hidden;
      transform-origin: 100% 0 }
    .rx-veh__cab { display: flex; align-items: center; justify-content: space-between;
      gap: 10px; padding: 14px 12px 10px 16px }
    .rx-veh__cab b { font-size: 13.5px; font-weight: 800 }
    .rx-veh__cerrar { width: 30px; height: 30px; flex-shrink: 0; border: 0; border-radius: 999px;
      background: rgba(1,1,1,.05); display: flex; align-items: center; justify-content: center;
      cursor: pointer; padding: 0 }
    .rx-veh__cuerpo { padding: 0 16px 14px }

    /* La lista. El activo en rojo con el chulo; los demas en blanco con el
       borde gris, que se lee como "disponible" sin competir con el que manda. */
    .rx-veh__lista { display: flex; flex-direction: column; gap: 7px }
    .rx-veh__ficha { display: flex; align-items: center; gap: 10px; width: 100%;
      border-radius: 14px; padding: 11px; text-align: left; font: inherit; cursor: pointer;
      background: #fff; border: 1px solid rgba(1,1,1,.12) }
    .rx-veh__ficha--activo { background: rgba(255,55,30,.07); border-color: rgba(255,55,30,.22);
      cursor: default }
    .rx-veh__ficha:not(.rx-veh__ficha--activo):hover { border-color: rgba(255,55,30,.45) }
    .rx-veh__disco { width: 38px; height: 38px; flex-shrink: 0; border-radius: 999px;
      display: flex; align-items: center; justify-content: center; box-sizing: border-box;
      border: 1.5px solid rgba(255,55,30,.5); background: #fff }
    /* El del activo trae su propio circulo dentro del SVG: aqui solo se
       reserva el hueco, sin borde ni fondo que lo dupliquen. */
    .rx-veh__disco--propio { border: 0; background: none }
    .rx-veh__nom { display: block; font-size: 13.5px; font-weight: 800; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis; color: ${INK} }
    .rx-veh__sub { display: block; font-size: 11.5px; color: #6b6b70; font-weight: 600;
      margin-top: 1px }

    .rx-veh__acciones { display: flex; gap: 8px; margin-top: 12px }
    .rx-veh__accion { flex: 1 1 0; min-height: 44px; border-radius: 999px; font-size: 13px;
      font-weight: 700; cursor: pointer; font-family: inherit }
    .rx-veh__accion--quitar { border: 1.5px solid rgba(1,1,1,.14); background: #fff; color: ${INK} }
    .rx-veh__accion--cambiar { border: 0; background: ${RED}; color: #fff }

    .rx-veh__opciones { display: flex; flex-wrap: wrap; gap: 6px; max-height: 300px;
      overflow-y: auto }
    .rx-veh__chip { border: 1.5px solid rgba(1,1,1,.12); background: #f7f7f8; color: ${INK};
      border-radius: 999px; padding: 9px 13px; font-size: 13px; font-weight: 600;
      cursor: pointer; min-height: 40px; font-family: inherit }
    .rx-veh__chip:hover { border-color: ${RED}; color: ${RED} }
    /* Con nota el chip deja de ser pildora: dos renglones no caben redondos.
       La nota es el nombre comercial con el que la gente reconoce su carro
       ("Morning", "Ion"), que es mas util que los centimetros cubicos. */
    .rx-veh__chip--nota { border-radius: 14px; text-align: left; display: block;
      padding: 8px 13px }
    .rx-veh__nota { display: block; font-size: 11px; font-weight: 500;
      color: #6B6B70; margin-top: 2px }
    .rx-veh__chip--nota:hover .rx-veh__nota { color: ${RED} }

    .rx-veh__buscar { width: 100%; box-sizing: border-box; margin-bottom: 8px;
      border: 1.5px solid rgba(1,1,1,.12); border-radius: 12px; padding: 9px 12px;
      font-size: 13px; font-family: inherit; font-weight: 600; color: ${INK};
      background: #fff }
    .rx-veh__buscar:focus { outline: 0; border-color: ${RED} }
    .rx-veh__buscar::placeholder { color: #9A9AA2; font-weight: 500 }
    .rx-veh__nada { font-size: 12.5px; color: #55555C; line-height: 1.5; padding: 4px 0 2px }
    .rx-veh__nada b { color: ${INK} }

    /* La tarjeta de propiedad dibujada. No es una foto: es el esqueleto del
       documento con el campo que buscamos encendido. Lo que confunde a todo
       el mundo es que el AÑO en la tarjeta se llama MODELO. */
    .rx-veh__tp { border: 1.5px solid rgba(1,1,1,.14); border-radius: 12px;
      overflow: hidden; background: #fff }
    .rx-veh__tp-cab { background: #F2F2F4; padding: 7px 10px; display: flex;
      align-items: center; justify-content: space-between; gap: 8px }
    .rx-veh__tp-cab span { font-size: 8.5px; font-weight: 800; letter-spacing: .08em;
      text-transform: uppercase; color: #6B6B70 }
    .rx-veh__tp-placa { font-size: 10px; font-weight: 800; letter-spacing: .1em;
      color: ${INK} }
    .rx-veh__tp-fila { display: flex; align-items: baseline; gap: 8px;
      padding: 6px 10px; border-top: 1px solid rgba(1,1,1,.07) }
    .rx-veh__tp-et { font-size: 8.5px; font-weight: 800; letter-spacing: .07em;
      text-transform: uppercase; color: #9A9AA2; width: 74px; flex-shrink: 0 }
    .rx-veh__tp-va { font-size: 11.5px; font-weight: 700; color: ${INK} }
    .rx-veh__tp-fila--luz { background: rgba(255,55,30,.07);
      box-shadow: inset 2.5px 0 0 ${RED} }
    .rx-veh__tp-fila--luz .rx-veh__tp-et { color: ${RED} }
    .rx-veh__tp-pie { font-size: 12.5px; color: #55555C; line-height: 1.5; margin-top: 10px }
    .rx-veh__tp-pie b { color: ${INK} }

    .rx-veh__sumar { width: 100%; margin-top: 12px; padding: 12px 0 0;
      border: 0; border-top: 1px solid rgba(1,1,1,.08); background: none; cursor: pointer;
      display: flex; align-items: center; gap: 8px; font: inherit; font-size: 12.5px;
      font-weight: 700; color: ${RED}; min-height: 44px }
    .rx-veh__sumar[disabled] { color: #9a9aa2; cursor: default }
    .rx-veh__tope { font-size: 10px; font-weight: 800; letter-spacing: .06em;
      text-transform: uppercase; background: #f2f2f4; color: #9a9aa2; border-radius: 999px;
      padding: 3px 7px; margin-left: auto }
    .rx-veh__nota { margin: 0 0 12px; font-size: 12.5px; color: #55555c; line-height: 1.5 }
    .rx-veh__agregar { width: 100%; min-height: 44px; border: 0; background: ${RED}; color: #fff;
      border-radius: 999px; font-size: 13px; font-weight: 700; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 7px; font-family: inherit }

    @keyframes rxVehGuardar {
      0%   { opacity: 1; transform: translate(0,0) scale(1) }
      55%  { opacity: .5 }
      100% { opacity: 0; transform: translate(0,-24px) scale(.18) }
    }
    @keyframes rxVehEntra {
      0%   { opacity: 0; transform: translateY(-7px) scale(.97) }
      100% { opacity: 1; transform: none }
    }
    @keyframes rxVehPop {
      0%,100% { transform: scale(1) }
      30%     { transform: scale(1.3) }
      62%     { transform: scale(.92) }
      82%     { transform: scale(1.07) }
    }
    @keyframes rxVehOnda {
      0%   { box-shadow: 0 0 0 0 rgba(255,55,30,.55) }
      100% { box-shadow: 0 0 0 14px rgba(255,55,30,0) }
    }
    .rx-veh__panel--entra { animation: rxVehEntra .16s ease-out }
    .rx-veh__panel--guardando { animation: rxVehGuardar ${VIAJE}ms cubic-bezier(.45,0,.55,1) forwards;
      pointer-events: none }
    .rx-veh__pop { animation: rxVehPop .54s cubic-bezier(.3,1.4,.5,1) .02s,
      rxVehOnda .62s ease-out .02s }

    @media (prefers-reduced-motion: reduce) {
      .rx-veh__panel--entra, .rx-veh__pop { animation: none }
      .rx-veh__panel--guardando { animation: none; opacity: 0 }
    }
  `

  const panelVisible = vista !== null || guardando
  const etiquetaBoton = hay
    ? `Mis vehículos, ${lista.length} guardado${lista.length > 1 ? 's' : ''}. Filtrando por ${nombre}`
    : 'Agregar mi vehículo'

  /* EN HERRAMIENTAS NO HAY VEHICULO QUE PEDIR. Una copa de 14 o un
     torquimetro no dependen del carro, y el resto de la seccion ya lo dice:
     la landing no filtra, el destacado no muestra columna de vehiculo y las
     recomendaciones no lo nombran. Dejar aqui un boton de "Agregar
     vehiculo" contradecia todo eso y hacia pensar que la seccion si filtra.
     Se retira entero: boton y panel. */
  if (seccion === 'herramientas') return null

  return (
    <div className={`rx-veh ${handles.vehiculoHeader || ''}`}>
      <style>{css}</style>

      <button
        ref={boton}
        type="button"
        className={`rx-veh__btn ${handles.vehiculoBoton || ''}`}
        aria-expanded={vista !== null}
        aria-label={etiquetaBoton}
        onClick={() => setVista(vista === null ? 'lista' : null)}
      >
        {variante === 'circulo' ? (
          <span className={`rx-veh__circulo rx-veh__circulo--propio ${pop ? 'rx-veh__pop' : ''}`}>
            {pintar(circuloDe(seccion, hay), 40)}
            {lista.length > 1 ? (
              <span className="rx-veh__cuantos" aria-hidden="true">{lista.length}</span>
            ) : null}
          </span>
        ) : (
          <span className={`rx-veh__pildora ${hay ? 'rx-veh__pildora--lleno' : ''} ${pop ? 'rx-veh__pop' : ''}`}>
            {pintar(lineaDe(seccion), 17, { color: RED })}
            {!hay ? (
              <svg width="12" height="12" viewBox="0 0 10 10" fill="none" stroke={RED}
                strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                <path d="M5 1v8M1 5h8" />
              </svg>
            ) : null}
            <span className="rx-veh__texto">{hay ? nombre : etiquetaVacia}</span>
            {lista.length > 1 ? (
              <span className="rx-veh__contador" aria-hidden="true">{lista.length}</span>
            ) : null}
            {hay ? (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke={RED}
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                style={{ flexShrink: 0 }}>
                <path d="M2 4.5 6 8.5 10 4.5" />
              </svg>
            ) : null}
          </span>
        )}
      </button>

      {/* Clic por fuera: cierra sin tocar nada. */}
      {vista !== null ? (
        <button type="button" className="rx-veh__capa" aria-label="Cerrar sin hacer cambios"
          onClick={cerrar} />
      ) : null}

      {panelVisible ? (
        <div
          role="dialog"
          aria-label="Mis vehículos"
          className={`rx-veh__panel ${guardando ? 'rx-veh__panel--guardando' : 'rx-veh__panel--entra'} ${handles.vehiculoPanel || ''}`}
        >
          <div className="rx-veh__cab">
            <b>{titulo}</b>
            <button type="button" className="rx-veh__cerrar" aria-label="Cerrar" onClick={cerrar}>
              {equis('#6B6B70', 10)}
            </button>
          </div>

          {esPaso ? (
            <div className="rx-veh__cuerpo">
              {/* Con 74 Chevrolet o 28 Toyota la lista deja de servir para
                  reconocer: hay que poder escribir. Y lo que escriben no
                  siempre es el modelo ("morning", "spice"), asi que el
                  filtro entiende los apodos. */}
              {(vista === 'marca' || vista === 'modelo') && cuantas > 10 ? (
                <input
                  className="rx-veh__buscar"
                  type="search"
                  value={busca}
                  onChange={e => setBusca(e.target.value)}
                  placeholder={vista === 'marca' ? 'Buscar marca…' : `Buscar ${marca}…`}
                  aria-label={vista === 'marca' ? 'Buscar marca' : 'Buscar modelo'}
                />
              ) : null}
              {acabado ? (
                <div className="rx-veh__nada">
                  <b>{acabado}</b> es una versión, no un modelo. En la tarjeta de propiedad
                  sale en la LÍNEA, después del modelo. Escribe el modelo: Picanto, Rio,
                  Sportage.
                </div>
              ) : null}
              {!acabado && busca && opciones.length === 0 ? (
                <div className="rx-veh__nada">
                  Ningún {vista === 'marca' ? 'marca' : marca} con ese nombre. Revisa la
                  LÍNEA de tu tarjeta de propiedad.
                </div>
              ) : null}
              <div className="rx-veh__opciones">
                {opciones.map(o => (
                  <button
                    key={o.clave}
                    type="button"
                    className={`rx-veh__chip${o.nota ? ' rx-veh__chip--nota' : ''}`}
                    onClick={o.elegir}
                  >
                    {o.texto}
                    {o.nota ? <span className="rx-veh__nota">{o.nota}</span> : null}
                  </button>
                ))}
              </div>
              {vista === 'ano' || vista === 'motor' ? (
                <button
                  type="button"
                  style={{ marginTop: '12px', border: 0, background: 'transparent', color: RED,
                    fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', padding: '6px 0',
                    fontFamily: 'inherit' }}
                  onClick={() => { setGuia(vista); setVista('guia') }}
                >
                  {vista === 'motor'
                    ? (esMotoSeccion ? 'No sé el cilindraje' : 'No sé cuál es')
                    : 'No sé el año'}
                </button>
              ) : null}
            </div>
          ) : null}

          {enGuia ? (
            <div className="rx-veh__cuerpo">
              <div className="rx-veh__tp">
                <div className="rx-veh__tp-cab">
                  <span>Licencia de tránsito</span>
                  <span className="rx-veh__tp-placa">ABC 123</span>
                </div>
                {campoTp('Marca', (marca || 'Kia').toUpperCase(), false)}
                {campoTp('Línea', [
                  (modelo || 'Picanto').toUpperCase(),
                  ((VERSIONES[marca] || [])[0] || '').toUpperCase(),
                  'AT',
                ].filter(Boolean).join(' '), false)}
                {campoTp('Modelo', ano || '2015', guia === 'ano')}
                {campoTp('Cilindraje', ccEjemplo(), guia === 'motor')}
              </div>
              <p className="rx-veh__tp-pie">
                {guia === 'ano' ? (
                  <>
                    El año es el campo <b>MODELO</b>. Es el que más se confunde: no es el
                    año en que compraste el carro, y tampoco es la LÍNEA.
                  </>
                ) : (
                  <>
                    El motor es el <b>CILINDRAJE</b>, en centímetros cúbicos. Es el mismo
                    número que ves arriba en las opciones: {ccEjemplo()} cc es el{' '}
                    {(motoresDe(seccion, marca, modelo, ano)[0] || {}).id || '1.25'}.
                  </>
                )}
              </p>
              <div style={{ display: 'flex', gap: '8px', marginTop: '12px',
                alignItems: 'center' }}>
                <button
                  type="button"
                  className="rx-veh__chip"
                  style={{ fontWeight: 700 }}
                  onClick={() => setVista(guia)}
                >
                  Ya lo vi, volver
                </button>
                <button
                  type="button"
                  style={{ border: 0, background: 'transparent', color: '#6B6B70',
                    fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', padding: '6px 0',
                    fontFamily: 'inherit' }}
                  onClick={() => (guia === 'motor'
                    ? guardar({ marca, modelo, ano, motor: null })
                    : trasElAno(null))}
                >
                  Seguir sin eso
                </button>
              </div>
            </div>
          ) : null}

          {!esPaso && !enGuia && hay ? (
            <div className="rx-veh__cuerpo">
              <div className="rx-veh__lista">
                {lista.map((v, i) => {
                  const esActivo = i === estado.activo
                  return (
                    <button
                      key={`${v.marca}-${v.modelo}-${v.ano || 's'}-${i}`}
                      type="button"
                      className={`rx-veh__ficha ${esActivo ? 'rx-veh__ficha--activo' : ''}`}
                      aria-pressed={esActivo}
                      aria-label={esActivo
                        ? `${nombreConMotor(v)}, filtrando la tienda`
                        : `Filtrar la tienda por ${nombreConMotor(v)}`}
                      onClick={esActivo ? undefined : () => activar(i)}
                    >
                      {/* La ficha ACTIVA lleva el icono de "guardado" de Wilbis
                          —el circulo rojo con el vehiculo en blanco— que es
                          literalmente este estado dibujado. No se vuelve a
                          componer con un circulo de CSS y la linea dentro,
                          que era hacer a mano lo que ya existe.

                          Las otras fichas SI llevan el disco de CSS con la
                          linea: el icono "sin guardar" no sirve ahi porque
                          trae la insignia "+", y esos vehiculos ya estan
                          guardados; solo no son el activo. */}
                      {esActivo ? (
                        <span className="rx-veh__disco rx-veh__disco--propio">
                          {pintar(circuloDe(seccion, true), 38)}
                        </span>
                      ) : (
                        <span className="rx-veh__disco">
                          {pintar(lineaDe(seccion), 14, { color: RED })}
                        </span>
                      )}
                      <span style={{ flexGrow: 1, minWidth: 0 }}>
                        <span className="rx-veh__nom">{nombreConMotor(v)}</span>
                        <span className="rx-veh__sub">
                          {v.ano ? `Modelo ${v.ano}` : 'Año sin definir'}
                        </span>
                      </span>
                      {esActivo ? (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={RED}
                          strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
                          aria-hidden="true" style={{ flexShrink: 0 }}>
                          <path d="M2.5 8.5 6 12l7.5-8" />
                        </svg>
                      ) : null}
                    </button>
                  )
                })}
              </div>

              <div className="rx-veh__acciones">
                <button type="button" className="rx-veh__accion rx-veh__accion--quitar"
                  onClick={quitar}>
                  Quitar
                </button>
                <button type="button" className="rx-veh__accion rx-veh__accion--cambiar"
                  onClick={() => empezar('cambiar')}>
                  Cambiar
                </button>
              </div>

              <button type="button" className="rx-veh__sumar" disabled={lleno}
                onClick={lleno ? undefined : () => empezar('agregar')}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M8 3.5v9M3.5 8h9" />
                </svg>
                <span>Agregar otro {esMoto ? 'vehículo' : 'vehículo'}</span>
                {lleno ? <span className="rx-veh__tope">Máximo {MAX_VEHICULOS}</span> : null}
              </button>
            </div>
          ) : null}

          {!esPaso && !enGuia && !hay ? (
            <div className="rx-veh__cuerpo">
              <p className="rx-veh__nota">
                Todavía no has agregado ninguno. Cuando agregues tu {esMoto ? 'moto' : 'carro'},
                la tienda te muestra solo lo que le sirve.
              </p>
              <button type="button" className="rx-veh__agregar" onClick={() => empezar('agregar')}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#fff"
                  strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M8 3v10M3 8h10" />
                </svg>
                Agregar mi {esMoto ? 'moto' : 'carro'}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

VehiculoHeader.schema = {
  title: 'Vehículo (header)',
  type: 'object',
  properties: {
    variante: {
      title: 'Forma',
      type: 'string',
      enum: ['circulo', 'pildora'],
      default: 'pildora',
    },
    etiquetaVacia: { title: 'Texto sin vehículo', type: 'string', default: 'Agregar vehículo' },
  },
}
