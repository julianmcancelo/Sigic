/** Roles que se pueden asignar desde Portería. */
export const ROLES = [
  { id: 'ADMINISTRATIVO', nombre: 'Administrativo', descripcion: 'Gestión y edición general' },
  { id: 'PORTERIA', nombre: 'Portería', descripcion: 'Escaneo y control de accesos' },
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

/** Opciones del filtro con su cantidad. */
export function opcionesFiltro(usuarios, sinPermiso) {
  const activos = usuarios.filter(estaActivo).length
  return [
    { valor: 'todos', texto: `Todos (${usuarios.length})` },
    { valor: 'porteria', texto: `Solo Portería (${usuarios.filter((u) => u.rol === 'PORTERIA').length})` },
    { valor: 'administrativos', texto: `Administrativos (${usuarios.filter(esAdministrativo).length})` },
    { valor: 'activos', texto: `Cuentas Activas (${activos})` },
    { valor: 'autorizados', texto: 'Autorizados en Ceremonia' },
    { valor: 'sin-acceso', texto: `Portería Sin Permiso (${sinPermiso})` },
    { valor: 'inactivos', texto: `Bloqueados (${usuarios.length - activos})` },
  ]
}

export function filtrarDispositivos(dispositivos, busqueda) {
  const termino = normalizarBusqueda(busqueda.trim())
  return dispositivos.filter((d) =>
    normalizarBusqueda(`${d.nombreDispositivo || ''} ${d.modelo || ''} ${d.marca || ''} ${d.usuarioNombre || ''} ${d.usuarioEmail || ''}`).includes(termino))
}
