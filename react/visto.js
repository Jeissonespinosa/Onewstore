/*
 * LO QUE LA PERSONA YA MIRO.
 *
 * Vive en el navegador y no sale de ahi. No hace falta cuenta, ni backend,
 * ni pedirle permiso a nadie: es la lista de lo que ESTA persona abrio en
 * ESTE navegador, igual que el vehiculo guardado.
 *
 * Para repuestos es de lo mas util que hay. Comprar una pieza no es una
 * decision de un minuto: se abren tres pastillas, se comparan precios, se
 * cierra y se vuelve al otro dia. Sin esto hay que buscar otra vez desde
 * cero, y el que vuelve es justamente el que iba a comprar.
 *
 * LIMITES A PROPOSITO:
 *   - Se guarda lo MINIMO para pintar la tarjeta (id, nombre, foto, precio
 *     y para que sirve). Nada de historial de navegacion ni de busquedas.
 *   - 12 productos. Mas no cabe en pantalla y solo engorda el almacen.
 *   - 30 dias. Un precio de hace tres meses ya no es el precio, y mostrarlo
 *     como si lo fuera es peor que no mostrar nada.
 *   - Si localStorage falla —ventana privada, almacenamiento bloqueado— no
 *     se cae nada: devuelve vacio y la seccion no se pinta.
 */
export const CLAVE = 'rx-visto'
export const MAX = 12
export const DIAS = 30
const MS_DIA = 24 * 60 * 60 * 1000

/* La forma que se guarda. Se recorta a proposito: lo que no se pinta, no
   se guarda. */
export function aGuardable(p, ahora) {
  if (!p || !p.id) return null
  return {
    id: String(p.id),
    nombre: String(p.nombre || '').slice(0, 120),
    url: p.url || null,
    imagen: p.imagen || null,
    precioTexto: p.precioTexto || '',
    paraQue: p.paraQue || null,
    /* Cuando se vio, para poder caducar y para ordenar. */
    visto: ahora || Date.now(),
  }
}

export function vigentes(lista, ahora) {
  const t = ahora || Date.now()
  const corte = t - DIAS * MS_DIA
  return (Array.isArray(lista) ? lista : [])
    .filter(p => p && p.id && typeof p.visto === 'number' && p.visto > corte)
    .sort((a, b) => b.visto - a.visto)
    .slice(0, MAX)
}

/* Pone el producto de primero y quita el duplicado anterior: si alguien
   vuelve a abrir la misma pastilla, no tiene que salir dos veces. */
export function conProducto(lista, p, ahora) {
  const nuevo = aGuardable(p, ahora)
  if (!nuevo) return vigentes(lista, ahora)
  const resto = (Array.isArray(lista) ? lista : []).filter(x => x && String(x.id) !== nuevo.id)
  return vigentes([nuevo].concat(resto), ahora)
}

export function leer() {
  try {
    return vigentes(JSON.parse(window.localStorage.getItem(CLAVE) || '[]'))
  } catch (e) {
    /* Ventana privada, almacenamiento bloqueado, JSON corrupto: vacio. */
    return []
  }
}

export function anotar(p) {
  try {
    const lista = conProducto(leer(), p)
    window.localStorage.setItem(CLAVE, JSON.stringify(lista))
    return lista
  } catch (e) {
    return []
  }
}

export function olvidar() {
  try {
    window.localStorage.removeItem(CLAVE)
  } catch (e) {
    /* nada que hacer */
  }
}
