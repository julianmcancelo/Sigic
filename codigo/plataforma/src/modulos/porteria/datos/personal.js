/** Roles que se pueden asignar desde Portería. */
export const ROLES = [
  { id: 'PORTERIA', nombre: 'Portería', descripcion: 'Controla el ingreso con el celular' },
  { id: 'ADMINISTRATIVO', nombre: 'Administración', descripcion: 'Maneja todo el sistema' },
]

export const estaActivo = (persona) => Number(persona.activo) === 1
export const esAdministrativo = (persona) => persona.rol === 'ADMINISTRATIVO'

/** Texto en minúsculas y sin tildes, para buscar sin importar acentos. */
export const normalizarBusqueda = (valor) => String(valor || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Personal que coincide con la búsqueda y el filtro.
 * autorizados: { [idUsuario]: true } para la ceremonia en foco.
 */
export function filtrarPersonal(usuarios, busqueda, filtro, autorizados) {
  const termino = normalizarBusqueda(busqueda.trim())
  return usuarios.filter((u) => {
    if (!normalizarBusqueda(`${u.nombre} ${u.email} ${u.rol}`).includes(termino)) return false
    const autorizado = !!autorizados[String(u.id)]
    switch (filtro) {
      case 'administrativos': return esAdministrativo(u)
      case 'porteria': return u.rol === 'PORTERIA'
      case 'autorizados': return estaActivo(u) && (esAdministrativo(u) || autorizado)
      case 'sin-acceso': return u.rol === 'PORTERIA' && !autorizado
      case 'activos': return estaActivo(u)
      case 'inactivos': return !estaActivo(u)
      default: return true
    }
  })
}

/** Opciones del filtro con su cantidad. sinPermiso: personal de portería sin permiso en la ceremonia. */
export function opcionesFiltro(usuarios, autorizados, sinPermiso) {
  const habilitados = usuarios.filter((u) => estaActivo(u) && (esAdministrativo(u) || autorizados[String(u.id)])).length
  return [
    { valor: 'todos', texto: 'Todos', cantidad: usuarios.length },
    { valor: 'autorizados', texto: 'Pueden trabajar', cantidad: habilitados },
    { valor: 'sin-acceso', texto: 'Sin permiso', cantidad: sinPermiso },
    { valor: 'inactivos', texto: 'Suspendidos', cantidad: usuarios.filter((u) => !estaActivo(u)).length },
  ]
}

/** Cómo está un celular, en palabras simples. */
export function estadoDispositivo(d) {
  if (d.enLinea) return { texto: 'Conectado ahora', tono: 'exito' }
  if (Number(d.sesionActiva) === 1) return { texto: 'Sesión abierta', tono: 'alerta' }
  return { texto: 'Desconectado', tono: 'neutro' }
}

export const nombreDispositivo = (d) => d.nombreDispositivo || [d.marca, d.modelo].filter(Boolean).join(' ') || 'Celular sin nombre'

export function filtrarDispositivos(dispositivos, busqueda) {
  const termino = normalizarBusqueda(busqueda.trim())
  return dispositivos.filter((d) =>
    normalizarBusqueda(`${d.nombreDispositivo || ''} ${d.modelo || ''} ${d.marca || ''} ${d.usuarioNombre || ''} ${d.usuarioEmail || ''}`).includes(termino))
}
