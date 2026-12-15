/** Reglas de la pantalla de ceremonias: etapas, estado, filtros y qué falta hacer. */

export const ETAPAS = [
  { id: 'BORRADOR', nombre: 'Borrador' },
  { id: 'CONFIGURACION', nombre: 'Preparando datos' },
  { id: 'CONVOCATORIA', nombre: 'Invitando graduados' },
  { id: 'PREPARACION', nombre: 'Armando butacas' },
  { id: 'EN_VIVO', nombre: 'Ceremonia en curso' },
  { id: 'FINALIZADA', nombre: 'Terminada' },
]

export const CEREMONIA_VACIA = { nombre: '', fecha: '', lugar: 'Sede Beltrán', max_invitados: 4, fecha_limite_confirmacion: '' }

export const etapaDe = (c) => c.estado_operativo || (c.activa ? 'CONFIGURACION' : 'BORRADOR')
export const indiceEtapa = (c) => Math.max(0, ETAPAS.findIndex((e) => e.id === etapaDe(c)))
export const estaActiva = (c) => c.activa === 1 || c.activa === true
export const estaTerminada = (c) => etapaDe(c) === 'FINALIZADA'

/** Datos de una ceremonia para el formulario de edición. */
export const paraFormulario = (c) => ({
  id: c.id,
  nombre: c.nombre || '',
  fecha: c.fecha ? String(c.fecha).slice(0, 10) : '',
  lugar: c.lugar || 'Sede Beltrán',
  max_invitados: c.max_invitados || 4,
  fecha_limite_confirmacion: c.fecha_limite_confirmacion ? String(c.fecha_limite_confirmacion).slice(0, 16) : '',
})

export const FILTROS = [
  { id: 'todas', texto: 'Todas', cumple: () => true },
  { id: 'activas', texto: 'En curso', cumple: estaActiva },
  { id: 'proximas', texto: 'Próximas', cumple: (c) => !estaActiva(c) && !estaTerminada(c) },
  { id: 'finalizadas', texto: 'Terminadas', cumple: estaTerminada },
]

export function filtrarCeremonias(ceremonias, filtro, busqueda) {
  const regla = FILTROS.find((f) => f.id === filtro) || FILTROS[0]
  const q = busqueda.trim().toLowerCase()
  return ceremonias.filter((c) => regla.cumple(c) && (!q || (c.nombre || '').toLowerCase().includes(q) || (c.lugar || '').toLowerCase().includes(q)))
}

const numeros = (c) => ({ graduados: Number(c.total_egresados || 0), invitaciones: Number(c.invitaciones_enviadas || 0), plano: Boolean(c.plano_configurado) })

/** Las tres tareas principales antes del acto, con dónde se hacen. */
export function tareas(c) {
  const { graduados, invitaciones, plano } = numeros(c)
  const invitados = graduados > 0 && invitaciones >= graduados
  return [
    { id: 'graduados', listo: graduados > 0, texto: graduados ? `${graduados} graduados cargados` : 'Cargar graduados', destino: 'gestion-graduados' },
    { id: 'invitaciones', listo: invitados, texto: invitados ? 'Invitaciones enviadas' : graduados ? `Invitaciones enviadas: ${invitaciones} de ${graduados}` : 'Enviar invitaciones', destino: 'convocatoria' },
    { id: 'butacas', listo: plano, texto: plano ? 'Butacas armadas' : 'Armar butacas', destino: 'preparacion-ceremonia' },
  ]
}

/** Lo próximo que conviene hacer con la ceremonia en curso. */
export function siguienteAccion(c) {
  const { graduados, invitaciones, plano } = numeros(c)
  if (graduados === 0) return { id: 'btn-paso2-cargar-graduados', texto: 'Cargar graduados', destino: 'gestion-graduados' }
  if (invitaciones < graduados) return { id: 'btn-paso3-convocatoria', texto: 'Enviar invitaciones', destino: 'convocatoria' }
  if (!plano) return { id: 'btn-paso4-preparacion', texto: 'Armar butacas', destino: 'preparacion-ceremonia' }
  return { id: 'btn-paso-control-ingreso', texto: 'Ir al control de ingreso', destino: 'control-ingreso' }
}

/** Pasos para el detalle de etapas, con lo que impide avanzar si falta algo. */
export function pasosEtapas(c) {
  const { graduados, invitaciones, plano } = numeros(c)
  const etapa = etapaDe(c)
  const pasos = [
    { id: 'datos', titulo: 'Datos de la ceremonia', listo: true, detalle: 'Fecha, lugar e invitados ya cargados.' },
    { id: 'padron', titulo: 'Graduados', listo: graduados > 0, detalle: graduados ? `${graduados} cargados.` : 'Todavía no hay graduados.', accion: 'Cargar graduados', destino: 'gestion-graduados' },
    { id: 'invitaciones', titulo: 'Invitaciones', listo: graduados > 0 && invitaciones >= graduados, detalle: graduados ? `${invitaciones} de ${graduados} enviadas.` : 'Primero cargá los graduados.', accion: 'Enviar invitaciones', destino: 'convocatoria' },
    { id: 'butacas', titulo: 'Butacas', listo: plano, detalle: plano ? 'Plano armado.' : 'Falta armar el plano y ubicar a todos.', accion: 'Armar butacas', destino: 'preparacion-ceremonia' },
    { id: 'ingreso', titulo: 'Control de ingreso', listo: etapa === 'EN_VIVO' || etapa === 'FINALIZADA', detalle: etapa === 'EN_VIVO' ? 'La puerta está abierta.' : 'Se abre el día del acto.', accion: 'Ir al control de ingreso', destino: 'control-ingreso' },
  ]
  const falta = etapa === 'CONFIGURACION' && !graduados ? { texto: 'Para invitar, primero cargá al menos un graduado.', accion: 'Cargar graduados', destino: 'gestion-graduados' }
    : etapa === 'CONVOCATORIA' && invitaciones < graduados ? { texto: `Faltan enviar ${graduados - invitaciones} invitaciones.`, accion: 'Enviar invitaciones', destino: 'convocatoria' }
      : etapa === 'PREPARACION' && !plano ? { texto: 'Para abrir la puerta, primero armá las butacas.', accion: 'Armar butacas', destino: 'preparacion-ceremonia' }
        : null
  return { pasos, falta }
}

export const fechaLarga = (valor) => (valor ? new Date(`${String(valor).slice(0, 10)}T12:00:00`).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sin fecha')
export const fechaHora = (valor) => new Date(valor).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
