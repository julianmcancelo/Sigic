/** Reglas de la pantalla de credenciales. */

export const confirmados = (graduados) => graduados.filter((g) => g.estado === 'ACEPTADO' || g.estado === 'CONFIRMADO' || g.asiento_id)
export const tieneCredencial = (g) => Boolean(g.credencial_enviada_en || g.credencial_envios_count > 0)
export const listoParaEnviar = (g) => Boolean(g.asiento_id && g.correo && !tieneCredencial(g))
export const pasesDe = (g, invitados) => invitados.filter((i) => i.egresado_id === g.id || i.egresadoId === g.id)

export const FILTROS = [
  { valor: 'todos', texto: 'Todos', cumple: () => true },
  { valor: 'listos', texto: 'Listos para enviar', cumple: listoParaEnviar },
  { valor: 'pendientes', texto: 'Sin credencial', cumple: (g) => !tieneCredencial(g) },
  { valor: 'enviados', texto: 'Ya la recibieron', cumple: tieneCredencial },
  { valor: 'sin_asiento', texto: 'Sin butaca', cumple: (g) => !g.asiento_id },
  { valor: 'sin_correo', texto: 'Sin correo', cumple: (g) => !g.correo },
]

export function contar(lista) {
  return Object.fromEntries(FILTROS.map((f) => [f.valor, lista.filter(f.cumple).length]))
}

export function filtrar(lista, { busqueda, estado, carrera }) {
  const q = busqueda.toLowerCase()
  const regla = FILTROS.find((f) => f.valor === estado) || FILTROS[0]
  return lista.filter((g) => regla.cumple(g) && (carrera === 'todas' || g.carrera === carrera)
    && ((g.nombre || '').toLowerCase().includes(q) || (g.dni || '').includes(busqueda) || (g.correo || '').toLowerCase().includes(q)))
}

export const carreras = (lista) => [...new Set(lista.map((g) => g.carrera).filter(Boolean))]

export function estadoCredencial(g) {
  if (tieneCredencial(g)) return { texto: 'Ya la recibió', tono: 'exito' }
  if (!g.asiento_id) return { texto: 'Falta la butaca', tono: 'alerta' }
  if (!g.correo) return { texto: 'Falta el correo', tono: 'peligro' }
  return { texto: 'Lista para enviar', tono: 'info' }
}

/** Datos que necesita ModalCredencial. */
export const paraCredencial = (g, ceremonia, invitados) => ({
  ...g, ceremonia_nombre: ceremonia?.nombre, ceremonia_fecha: ceremonia?.fecha, ceremonia_lugar: ceremonia?.lugar, invitados: pasesDe(g, invitados),
})
