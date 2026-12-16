/** Textos y reglas de «Enviar un correo». */

export const GRUPOS = [
  { id: 'TODOS', titulo: 'Todos los graduados', detalle: 'Todos los de la ceremonia que tienen correo.' },
  { id: 'CONFIRMARON', titulo: 'Los que confirmaron', detalle: 'Dijeron que vienen.' },
  { id: 'SIN_RESPONDER', titulo: 'Los que todavía no respondieron', detalle: 'No confirmaron ni avisaron que no vienen.' },
  { id: 'ACOMPANANTES', titulo: 'Acompañantes', detalle: 'Familiares y amigos que cargaron los graduados (si dejaron correo).' },
  { id: 'ELEGIDOS', titulo: 'Elegir a mano', detalle: 'Marcás uno por uno a quién se lo mandás.' },
]

export const tituloGrupo = (id) => GRUPOS.find((g) => g.id === id)?.titulo || ''

/** De a cuántos se manda por pedido (igual que en el servidor). */
export const TANDA = 5

export const LARGO_ASUNTO = 150
export const LARGO_MENSAJE = 5000

export const personas = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`

/** Parte una lista en tandas del tamaño indicado. */
export function enTandas(lista, tamano = TANDA) {
  const tandas = []
  for (let i = 0; i < lista.length; i += tamano) tandas.push(lista.slice(i, i + tamano))
  return tandas
}

export function carrerasDe(graduados) {
  return [...new Set(graduados.map((g) => g.carrera?.trim()).filter(Boolean))].sort()
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const tieneCorreo = (g) => CORREO.test(String(g?.correo || '').trim())
