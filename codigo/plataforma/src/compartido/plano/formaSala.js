/**
 * Forma de la sala: reglas puras que comparten la pantalla de butacas, el
 * plano y la asignación automática del servidor.
 *
 * Cada planta de `estructura` ('baja', 'alta') guarda `filas` y `asientos`
 * (largo de la fila más larga, para lo que sólo lee esos dos datos) y, si se
 * personalizó, `forma`:
 *   - butacasPorFila: número de butacas de cada fila, de adelante hacia atrás;
 *   - pasillos: después de qué butaca hay un pasillo, contando en la fila más
 *     larga (en las filas más cortas se ubica en la misma proporción);
 *   - curvatura: 0 (recta) a 100 (muy curva);
 *   - escenario: 'angosto' | 'mediano' | 'ancho'.
 * Los ids de butaca no cambian: `${planta}-${letraFila}-${numero}`.
 */

export const LIMITES = { filas: 40, butacas: 60, curvatura: 100 }
export const ANCHOS_ESCENARIO = ['angosto', 'mediano', 'ancho']
export const NOMBRES_PLANTA = { baja: 'Platea baja', alta: 'Pullman' }

const entero = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, Math.round(Number(valor) || 0)))

/** A, B, … Z, AA, AB… (las mismas letras que usaba la librería del plano). */
export function letraFila(indice) {
  if (indice < 26) return String.fromCharCode(65 + indice)
  return String.fromCharCode(65 + Math.floor(indice / 26) - 1) + String.fromCharCode(65 + (indice % 26))
}

/** Planta completa y válida, aunque venga sin `forma` o con datos viejos. */
export function leerPlanta(planta) {
  const filas = entero(planta?.filas, 0, LIMITES.filas)
  const base = entero(planta?.asientos, 0, LIMITES.butacas)
  const forma = planta?.forma || {}
  const lista = Array.isArray(forma.butacasPorFila) ? forma.butacasPorFila : []
  const butacasPorFila = Array.from({ length: filas }, (_, i) => entero(lista[i] ?? base, 1, LIMITES.butacas))
  const largoMaximo = butacasPorFila.length ? Math.max(...butacasPorFila) : base
  const pasillos = [...new Set((Array.isArray(forma.pasillos) ? forma.pasillos : []).map((p) => entero(p, 0, LIMITES.butacas)))]
    .filter((p) => p >= 1 && p < largoMaximo)
    .sort((a, b) => a - b)
  return {
    filas,
    asientos: largoMaximo,
    butacasPorFila,
    pasillos,
    curvatura: entero(forma.curvatura, 0, LIMITES.curvatura),
    escenario: ANCHOS_ESCENARIO.includes(forma.escenario) ? forma.escenario : 'mediano',
  }
}

/** Arma la planta para guardar: `asientos` siempre es el largo de la fila más larga. */
function escribirPlanta(leida) {
  const iguales = leida.butacasPorFila.every((n) => n === leida.butacasPorFila[0])
  const sinForma = iguales && !leida.pasillos.length && !leida.curvatura && leida.escenario === 'mediano'
  const planta = { filas: leida.filas, asientos: leida.butacasPorFila.length ? Math.max(...leida.butacasPorFila) : leida.asientos }
  if (sinForma) return planta
  return { ...planta, forma: { butacasPorFila: leida.butacasPorFila, pasillos: leida.pasillos, curvatura: leida.curvatura, escenario: leida.escenario } }
}

/** Posiciones de pasillo de una fila de `butacas`, escaladas desde la fila más larga. */
export function pasillosDeFila(pasillos, butacas, largoMaximo) {
  if (!largoMaximo) return []
  const posiciones = pasillos.map((p) => Math.round((p * butacas) / largoMaximo)).filter((p) => p >= 1 && p < butacas)
  return [...new Set(posiciones)]
}

/** Filas de una planta: [{ indice, letra, butacas, pasillos }]. */
export function filasDePlanta(planta) {
  const leida = leerPlanta(planta)
  return leida.butacasPorFila.map((butacas, indice) => ({
    indice,
    letra: letraFila(indice),
    butacas,
    pasillos: pasillosDeFila(leida.pasillos, butacas, leida.asientos),
  }))
}

/** Ids de todas las butacas que existen en una planta, fila por fila. */
export function butacasDePlanta(clave, planta) {
  return filasDePlanta(planta).flatMap((fila) => Array.from({ length: fila.butacas }, (_, i) => `${clave}-${fila.letra}-${i + 1}`))
}

export const capacidadPlanta = (planta) => leerPlanta(planta).butacasPorFila.reduce((suma, n) => suma + n, 0)

/** Butacas de toda la sala (todas las plantas). */
export function capacidadSala(estructura) {
  return Object.values(estructura || {}).reduce((suma, planta) => suma + capacidadPlanta(planta), 0)
}

// ── Cambios (devuelven una planta nueva, lista para guardar) ─────────────────

export function cambiarFilas(planta, cantidad) {
  const leida = leerPlanta(planta)
  const filas = entero(cantidad, 1, LIMITES.filas)
  const ultima = leida.butacasPorFila[leida.butacasPorFila.length - 1] ?? (leida.asientos || 10)
  const butacasPorFila = Array.from({ length: filas }, (_, i) => leida.butacasPorFila[i] ?? ultima)
  return escribirPlanta({ ...leida, filas, butacasPorFila })
}

/** La misma cantidad de butacas en todas las filas. */
export function igualarButacas(planta, cantidad) {
  const leida = leerPlanta(planta)
  const n = entero(cantidad, 1, LIMITES.butacas)
  return escribirPlanta({ ...leida, butacasPorFila: leida.butacasPorFila.map(() => n) })
}

export function cambiarButacasDeFila(planta, indice, cantidad) {
  const leida = leerPlanta(planta)
  const butacasPorFila = leida.butacasPorFila.map((n, i) => (i === indice ? entero(cantidad, 1, LIMITES.butacas) : n))
  return escribirPlanta({ ...leida, butacasPorFila })
}

/** Abanico: cada fila tiene `paso` butacas más que la de adelante. */
export function escalonarButacas(planta, primera, paso) {
  const leida = leerPlanta(planta)
  const butacasPorFila = leida.butacasPorFila.map((_, i) => entero(Number(primera) + i * Number(paso), 1, LIMITES.butacas))
  return escribirPlanta({ ...leida, butacasPorFila })
}

export function agregarPasillo(planta, despuesDe) {
  const leida = leerPlanta(planta)
  return escribirPlanta(leerPlanta({ ...planta, forma: { ...leida, pasillos: [...leida.pasillos, entero(despuesDe, 0, LIMITES.butacas)] } }))
}

export function quitarPasillo(planta, despuesDe) {
  const leida = leerPlanta(planta)
  return escribirPlanta({ ...leida, pasillos: leida.pasillos.filter((p) => p !== despuesDe) })
}

export function cambiarCurvatura(planta, curvatura) {
  return escribirPlanta({ ...leerPlanta(planta), curvatura: entero(curvatura, 0, LIMITES.curvatura) })
}

export function cambiarEscenario(planta, escenario) {
  return escribirPlanta({ ...leerPlanta(planta), escenario: ANCHOS_ESCENARIO.includes(escenario) ? escenario : 'mediano' })
}
