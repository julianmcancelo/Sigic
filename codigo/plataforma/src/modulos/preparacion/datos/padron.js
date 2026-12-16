/** Reglas del padrón de la pantalla de butacas: estados, jura, filtros y plano. */

export const esRechazado = (g) => g.estado === 'RECHAZADO' || g.estado_flujo === 'RECHAZADO'
export const esConfirmado = (g) => g.estado === 'ACEPTADO' || g.estado_flujo === 'COMPLETO'
export const esPendiente = (g) => g.estado !== 'ACEPTADO' && g.estado !== 'RECHAZADO'
export const juraPorDios = (g) => (g.formula_juramento || '').toUpperCase().includes('DIOS')
export const juraPorPatria = (g) => (g.formula_juramento || '').toUpperCase() === 'PATRIA'
export const idTitular = (invitado) => invitado.egresado_id ?? invitado.egresadoId
export const esPadrino = (invitado) => Boolean(invitado.es_padrino || invitado.esPadrino)
export const acompanantesDe = (invitados, idGraduado) => invitados.filter((i) => i.egresado_id === idGraduado || i.egresadoId === idGraduado)

export const capacidad = (estructura) => estructura.baja.filas * estructura.baja.asientos + estructura.alta.filas * estructura.alta.asientos

/** Totales que muestran los indicadores, los filtros y los avisos. */
export function resumen(graduados, invitados, estructura) {
  const graduadosUbicados = graduados.filter((g) => g.asiento_id).length
  const invitadosUbicados = invitados.filter((i) => i.asiento_id).length
  const total = capacidad(estructura)
  const porDios = graduados.filter(juraPorDios).length
  const porPatria = graduados.filter(juraPorPatria).length
  return {
    capacidad: total,
    graduados: graduados.length,
    graduadosUbicados,
    sinButaca: graduados.length - graduadosUbicados,
    invitados: invitados.length,
    invitadosUbicados,
    ocupadas: graduadosUbicados + invitadosUbicados,
    libres: Math.max(0, total - graduadosUbicados - invitadosUbicados),
    porDios,
    porPatria,
    sinDefinir: graduados.length - porDios - porPatria,
    confirmados: graduados.filter(esConfirmado).length,
    pendientes: graduados.filter(esPendiente).length,
    rechazados: graduados.filter(esRechazado).length,
    aceptados: graduados.filter((g) => g.estado === 'ACEPTADO').length,
  }
}

/** filtros: { asistencia, asignacion, juramento, busqueda } */
export function filtrarPadron(graduados, { asistencia, asignacion, juramento, busqueda }) {
  const q = busqueda.toLowerCase().trim()
  return graduados.filter((g) => {
    if (asistencia === 'CONFIRMADOS' && !esConfirmado(g)) return false
    if (asistencia === 'PENDIENTES' && (g.estado === 'ACEPTADO' || esRechazado(g))) return false
    if (asistencia === 'RECHAZADOS' && !esRechazado(g)) return false
    if (asignacion === 'SIN_ASIENTO' && g.asiento_id) return false
    if (asignacion === 'CON_ASIENTO' && !g.asiento_id) return false
    if (juramento === 'DIOS_Y_PATRIA' && !juraPorDios(g)) return false
    if (juramento === 'PATRIA' && !juraPorPatria(g)) return false
    if (juramento === 'SIN_DEFINIR' && g.formula_juramento) return false
    if (!q) return true
    return (g.nombre && g.nombre.toLowerCase().includes(q))
      || (g.dni && String(g.dni).includes(q))
      || (g.carrera && g.carrera.toLowerCase().includes(q))
      || (g.asiento_id && g.asiento_id.toLowerCase().includes(q))
      || (g.formula_juramento && g.formula_juramento.toLowerCase().includes(q))
  })
}

/**
 * Lo que dibuja el plano: el rol de cada butaca (con las ocupadas pintadas
 * según quién las ocupa) y los datos del cartel de cada butaca ocupada.
 */
export function planoVisual(graduados, invitados, mapaRoles, verJuramento) {
  const roles = { ...mapaRoles }
  const datosPorAsiento = {}
  graduados.filter((g) => g.asiento_id).forEach((g) => {
    const dios = juraPorDios(g)
    roles[g.asiento_id] = verJuramento ? (dios ? 'jura_dios' : 'jura_patria') : 'egresado'
    datosPorAsiento[g.asiento_id] = {
      nombre: g.nombre,
      carrera: g.carrera,
      tipo: 'Graduado',
      juramento: dios ? 'Dios y Patria' : g.formula_juramento === 'PATRIA' ? 'Por la Patria' : 'General / Sin Definir',
    }
  })
  invitados.filter((i) => i.asiento_id).forEach((i) => {
    roles[i.asiento_id] = 'acompanante'
    const titular = graduados.find((g) => g.id === idTitular(i))
    datosPorAsiento[i.asiento_id] = {
      nombre: i.nombre,
      carrera: titular ? `Acompañante de ${titular.nombre}` : 'Acompañante',
      tipo: esPadrino(i) ? 'Padrino de Diploma' : 'Acompañante',
    }
  })
  return { roles, datosPorAsiento }
}

/** Ficha de una butaca: quién la ocupa o, si está libre, su rol en el plano. */
export function fichaAsiento(asientoId, graduados, invitados, mapaRoles) {
  const graduado = graduados.find((g) => g.asiento_id === asientoId)
  if (graduado) {
    return { asientoId, tipo: 'Graduado', nombre: graduado.nombre, dni: graduado.dni, carrera: graduado.carrera, objeto: graduado }
  }
  const invitado = invitados.find((i) => i.asiento_id === asientoId)
  if (invitado) {
    const titular = graduados.find((g) => g.id === idTitular(invitado))
    return { asientoId, tipo: 'Acompañante', nombre: invitado.nombre, dni: invitado.dni, carrera: titular ? `Acompaña a: ${titular.nombre}` : 'Acompañante', objeto: invitado }
  }
  return { asientoId, tipo: 'Vacio', rolActual: mapaRoles[asientoId] || 'disponible', nombre: 'Butaca libre', dni: null, carrera: null, objeto: null }
}
