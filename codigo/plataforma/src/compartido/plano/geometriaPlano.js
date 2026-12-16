import { filasDePlanta, leerPlanta } from './formaSala'

/**
 * Dónde va cada butaca en pantalla. Las filas se centran; los pasillos dejan
 * un hueco; con curvatura, cada fila es un arco alrededor del escenario (los
 * extremos se acercan al escenario y las butacas giran para mirarlo).
 *
 * Devuelve { ancho, alto, escenario: { x, y, ancho, alto }, filas: [...] }:
 * cada fila trae su letra, sus butacas ({ id, numero, x, y, giro }) y dónde
 * van las letras de los costados. x, y son el centro de cada butaca, en px.
 */
export function calcularPlano(clave, planta, medidas) {
  const { butaca: W, alto: H, separacion: g, entreFilas: gf } = medidas
  const pasillo = Math.round(W * 0.8)
  const leida = leerPlanta(planta)
  const filas = filasDePlanta(planta)

  // Posición de cada butaca a lo largo de su fila (centro), con la fila centrada en 0.
  const recorridos = filas.map((fila) => {
    const centros = []
    let x = 0
    for (let n = 1; n <= fila.butacas; n++) {
      centros.push(x + W / 2)
      x += W + (n < fila.butacas ? g : 0)
      if (fila.pasillos.includes(n)) x += pasillo
    }
    return { fila, largo: x, centros: centros.map((c) => c - x / 2) }
  })
  const largoMaximo = Math.max(W, ...recorridos.map((r) => r.largo))
  const paso = H + gf

  // Curva: la fila más larga abarca hasta ~125° con curvatura 100.
  const angulo = (leida.curvatura / 100) * 2.2
  const indiceMayor = Math.max(0, recorridos.findIndex((r) => r.largo === largoMaximo))
  const radioBase = angulo > 0 ? Math.max(H * 2, largoMaximo / angulo - indiceMayor * paso) : 0

  const ubicar = (s, indiceFila) => {
    if (!radioBase) return { x: s, y: indiceFila * paso, giro: 0 }
    const radio = radioBase + indiceFila * paso
    const theta = s / radio
    return { x: radio * Math.sin(theta), y: radio * Math.cos(theta) - radioBase, giro: (-theta * 180) / Math.PI }
  }

  const etiqueta = W * 0.75
  let filasUbicadas = recorridos.map(({ fila, largo, centros }) => ({
    letra: fila.letra,
    butacas: centros.map((s, i) => ({ id: `${clave}-${fila.letra}-${i + 1}`, numero: i + 1, ...ubicar(s, fila.indice) })),
    izquierda: ubicar(-largo / 2 - etiqueta, fila.indice),
    derecha: ubicar(largo / 2 + etiqueta, fila.indice),
  }))

  // Caja que contiene todo; se corre para que empiece en (margen, escenario).
  const margen = W * 0.9
  const puntos = filasUbicadas.flatMap((f) => [...f.butacas, f.izquierda, f.derecha])
  const radioCaja = Math.hypot(W, H) / 2
  const minX = Math.min(-largoMaximo / 2, ...puntos.map((p) => p.x - radioCaja))
  const maxX = Math.max(largoMaximo / 2, ...puntos.map((p) => p.x + radioCaja))
  const minY = Math.min(0, ...puntos.map((p) => p.y - radioCaja))
  const maxY = Math.max(0, ...puntos.map((p) => p.y + radioCaja))

  const altoEscenario = Math.round(H * 0.75)
  const arriba = altoEscenario + Math.round(H * 0.6)
  const ancho = Math.ceil(maxX - minX + margen * 2)
  const dx = margen - minX
  const dy = arriba - minY
  const mover = (p) => ({ ...p, x: p.x + dx, y: p.y + dy })
  filasUbicadas = filasUbicadas.map((f) => ({ ...f, butacas: f.butacas.map(mover), izquierda: mover(f.izquierda), derecha: mover(f.derecha) }))

  const proporcion = { angosto: 0.38, mediano: 0.62, ancho: 0.92 }[leida.escenario]
  const anchoEscenario = Math.max(W * 4, (maxX - minX) * proporcion)
  return {
    ancho,
    alto: Math.ceil(maxY - minY + arriba + margen * 0.6),
    curva: leida.curvatura,
    escenario: { x: dx - anchoEscenario / 2, y: 0, ancho: anchoEscenario, alto: altoEscenario },
    filas: filasUbicadas,
  }
}
