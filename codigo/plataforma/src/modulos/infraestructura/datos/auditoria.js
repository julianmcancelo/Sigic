/** Filtros, texto en palabras, tiempo relativo y categorías de los movimientos. */
import { Activity, LogIn, FileSpreadsheet, QrCode, AlertTriangle, Calendar, UserCheck, Armchair, MailCheck } from 'lucide-react'

export const FILTROS_ACCION = [
  { id: 'TODAS', label: 'Todas las acciones' },
  { id: 'REINICIO_SISTEMA_FORMATEO', label: 'Formateo / Reinicio de Sistema' },
  { id: 'INICIALIZAR_SISTEMA_SETUP', label: 'Inicialización Asistente Setup' },
  { id: 'CREAR_EGRESADO', label: 'Alta Individual de Egresado' },
  { id: 'IMPORTAR_EXCEL', label: 'Importación Masiva (Excel)' },
  { id: 'ACTUALIZAR_DATOS_EGRESADO', label: 'Edición de Egresado' },
  { id: 'ELIMINAR_EGRESADO', label: 'Baja de Egresado' },
  { id: 'REGISTRAR_INVITADOS', label: 'Registro de Acompañantes' },
  { id: 'ASIGNAR_ASIENTO', label: 'Asignación Butacas' },
  { id: 'ENVIAR_INVITACIONES', label: 'Despacho de Credenciales' },
  { id: 'INGRESAR_INVITADO', label: 'Acreditación Portería' },
  { id: 'LOGIN', label: 'Inicios de Sesión (Auth)' },
  { id: 'CREAR_USUARIO', label: 'Gestión de Operadores / Cuentas' },
  { id: 'PROFESORES', label: 'Docentes / Cuerpo Académico' },
  { id: 'ENTREGADORES', label: 'Entregadores de Título' },
  { id: 'ACTIVAR_BLOQUEO_SEGURIDAD', label: 'Ciberseguridad & Bloqueo' },
  { id: 'CREAR_CEREMONIA', label: 'Gestión Ceremonias' },
  { id: 'MODIFICAR_CONFIGURACION_SISTEMA', label: 'Configuración de Sistema' },
]

export const FILTROS_ENTIDAD = [
  { id: 'TODAS', label: 'Todas las entidades' },
  { id: 'autenticacion', label: 'Autenticación & Sesiones' },
  { id: 'usuarios_sistema', label: 'Cuentas & Usuarios' },
  { id: 'egresados', label: 'Egresados' },
  { id: 'invitados', label: 'Invitados / Portería' },
  { id: 'butacas', label: 'Butacas / Anfiteatro' },
  { id: 'ceremonias', label: 'Ceremonias' },
  { id: 'profesores', label: 'Docentes' },
  { id: 'entregadores', label: 'Entregadores' },
  { id: 'seguridad_licencia', label: 'Seguridad & Licencia' },
  { id: 'sistema', label: 'Sistema & Ajustes' },
]

/**
 * Helper de traducción a lenguaje natural en español (Modo Resumen Inteligente)
 */
export function generarNarrativaHumana(accion, entidad, detalles = {}, r = {}) {
  const acc = String(accion || '').toUpperCase()
  const ent = String(entidad || '').toLowerCase()
  const det = typeof detalles === 'object' && detalles !== null ? detalles : {}
  const usuario = r.usuario_correo ? String(r.usuario_correo).split('@')[0] : 'Operador'

  // Auth / Sesión
  if (acc.includes('LOGIN') || acc.includes('INICIO_SESION')) {
    if (det.metodo === 'otp' || det.otp) return `Inicio de sesión verificado vía código OTP para ${r.usuario_correo || 'egresado'}`
    if (acc.includes('FALLIDO') || det.error) return `Intento fallido de autenticación administrativa`
    return `Inicio de sesión administrativo exitoso en SiGIC`
  }

  if (acc.includes('LOGOUT') || acc.includes('CIERRE_SESION')) {
    return `Cierre de sesión seguro y revocación de token temporal`
  }

  // Importación Excel
  if (acc.includes('IMPORTAR') || acc.includes('EXCEL') || (ent === 'egresados' && acc.includes('MASIV'))) {
    const total = det.totalImportados ?? det.total ?? det.cantidad ?? det.procesados ?? null
    if (total !== null) {
      return `Se importaron masivamente ${total} egresados al padrón oficial`
    }
    return `Importación de nómina de egresados procesada mediante planilla Excel`
  }

  // Usuarios y Operadores
  if (ent === 'usuarios' || ent === 'usuarios_sistema' || acc.includes('USUARIO')) {
    const correoUser = det.email || det.correo || (r.entidad_id ? `Usuario #${r.entidad_id}` : '')
    if (acc.includes('CREAR')) return `Alta de nuevo usuario del sistema: ${correoUser} (${det.rol || 'OPERADOR'})`
    if (acc.includes('ROL')) return `Cambio de permisos/rol asignado a ${correoUser} -> ${det.nuevoRol || ''}`
    if (acc.includes('ESTADO') || acc.includes('SUSPENDER') || acc.includes('ACTIVAR')) {
      return `Modificación de estado operativo de ${correoUser} -> ${det.activo ? 'Activo' : 'Suspendido'}`
    }
    if (acc.includes('ELIMINAR')) return `Baja definitiva de cuenta de usuario: ${correoUser}`
  }

  // Profesores / Docentes
  if (ent === 'profesores' || acc.includes('PROFESOR') || acc.includes('DOCENTE')) {
    if (acc.includes('IMPORTAR')) return `Importación de ${det.total || det.agregados || ''} profesores al claustro docente`
    if (acc.includes('CREAR')) return `Alta de docente: ${det.nombre || ''} (${det.materia || 'Cátedra'})`
    if (acc.includes('EDITAR')) return `Modificación de datos del docente #${r.entidad_id || ''}`
    if (acc.includes('DESACTIVAR') || acc.includes('ELIMINAR')) return `Baja lógica de docente del cuerpo académico`
  }

  // Entregadores de Título
  if (ent === 'entregadores' || acc.includes('ENTREGADOR')) {
    if (acc.includes('ASIGNAR')) return `Asignación de persona para entrega de título: ${det.nombrePersona || det.tipo || ''}`
    if (acc.includes('REMOVER')) return `Remoción de persona asignada a entrega de diploma`
  }

  // Asignación de Butacas / Anfiteatro
  if (acc.includes('ASIENTO') || acc.includes('BUTACA') || ent === 'butacas' || ent === 'configuracion_anfiteatro') {
    if (acc.includes('ESTRUCTURA') || acc.includes('CONFIG_ANFITEATRO')) {
      return `Guardado del plano interactivo y distribución del anfiteatro (${det.totalFilas ?? det.filas ?? ''} filas)`
    }
    if (acc.includes('SOLICITAR_ASIENTOS')) {
      return `Selección de butacas realizada por el graduado ${usuario}`
    }
    if (acc.includes('CONFIRMAR_ASIENTOS')) {
      return `Confirmación y asignación de butacas emitida por administración`
    }
    const fila = det.fila ?? det.fila_nombre ?? det.row ?? null
    const numero = det.numero ?? det.asiento ?? det.columna ?? null
    const graduado = det.graduadoNombre || det.egresado || det.alumno || null
    if (fila && numero) {
      return `Asignación de butaca fila ${fila} asiento ${numero}${graduado ? ` a ${graduado}` : ''}`
    }
    if (acc.includes('LIBERAR') || acc.includes('DESASIGNAR')) {
      return `Liberación de butaca reservada en anfiteatro principal`
    }
    return `Actualización del mapa interactivo de butacas y aforo`
  }

  // Despacho de Invitaciones / Emails
  if (acc.includes('INVITACION') || acc.includes('EMAIL') || acc.includes('CORREO') || acc.includes('NOTIFICACION')) {
    const cant = det.enviados ?? det.total ?? det.destinatarios ?? null
    if (cant !== null) {
      return `Despacho masivo completado: ${cant} invitaciones digitales enviadas por email`
    }
    return `Envío de credenciales digitales y accesos seguros por correo electrónico`
  }

  // Acreditación de Ingreso / Portería
  if (acc.includes('INGRESO') || acc.includes('ACREDIT') || acc.includes('PORTERIA') || acc.includes('CHECKIN')) {
    const nombre = det.invitadoNombre ?? det.nombre ?? det.egresadoNombre ?? null
    const tipo = det.tipo === 'egresado' ? 'egresado' : 'invitado'
    if (nombre) {
      return `Acreditación de ingreso de ${tipo} validada: ${nombre}`
    }
    return `Acreditación y validación de credencial QR en portería`
  }

  // Ciberseguridad / Bloqueos / Ed25519
  if (acc.includes('BLOQUEO') || acc.includes('SECURITY') || acc.includes('INCIDENTE') || ent === 'seguridad_licencia') {
    if (acc.includes('ACTIVAR_BLOQUEO')) {
      return `Bloqueo preventivo de seguridad activado por sospecha o comando de control`
    }
    if (acc.includes('DESACTIVAR_BLOQUEO')) {
      return `Desbloqueo de seguridad aplicado y normalización del servicio`
    }
    if (acc.includes('SERIAL') || acc.includes('LICENCIA')) {
      return `Activación de licencia criptográfica Ed25519 registrada`
    }
    return `Evento crítico de seguridad auditado en la infraestructura`
  }

  // Ceremonias
  if (ent === 'ceremonias' || acc.includes('CEREMONIA')) {
    const nombreCeremonia = det.nombre || det.titulo || (r.entidad_id ? `Ceremonia #${r.entidad_id}` : null)
    if (acc.includes('CREAR')) return `Creación de nueva ceremonia de colación: ${nombreCeremonia || 'Acto oficial'}`
    if (acc.includes('ACTIVAR')) return `Ceremonia marcada como activa para gestión y acreditaciones`
    if (acc.includes('EDITAR') || acc.includes('MODIFICAR')) return `Modificación de parámetros y fecha de ceremonia: ${nombreCeremonia || ''}`
    return `Operación registrada sobre la ceremonia de graduación`
  }

  // Configuración / Sistema / Reinicio y Formateo
  if (ent === 'sistema' || ent === 'configuracion' || ent === 'configuracion_sistema' || acc.includes('CONFIG') || acc.includes('AJUSTE') || acc.includes('REINICIO') || acc.includes('FORMATEO') || acc.includes('RESET')) {
    if (acc.includes('REINICIO') || acc.includes('FORMATEO') || acc.includes('RESET')) {
      const tablas = Array.isArray(det.tablasLimpiadas) ? det.tablasLimpiadas.length : null
      return `Reinicio y formateo general del sistema ejecutado${tablas ? ` (${tablas} tablas depuradas)` : ''}. Cadena de auditoría preservada.`
    }
    const clave = det.clave || det.parametro || det.key || null
    if (clave) return `Parámetro de sistema modificado: '${clave}' (nuevo valor: ${det.nuevoValor ?? '-'})`
    return `Ajuste global de configuración actualizado por ${usuario}`
  }

  // Padrón de Egresados genérico
  if (ent === 'egresados') {
    if (acc.includes('CREAR_EGRESADO') || acc.includes('ALTA')) {
      const nombre = det.nombre || (r.entidad_id ? `Egresado #${r.entidad_id}` : 'Nuevo graduado')
      return `Alta individual de egresado registrada: ${nombre}${det.dni ? ` (DNI ${det.dni})` : ''}`
    }
    if (acc.includes('ACTUALIZAR_DATOS') || acc.includes('EDITAR')) {
      return `Modificación de legajo/datos personales de egresado #${r.entidad_id || ''}`
    }
    if (acc.includes('ELIMINAR_EGRESADO') || acc.includes('BAJA')) {
      return `Eliminación de egresado del padrón: ${det.nombre || `#${r.entidad_id || ''}`}`
    }
    if (acc.includes('VACIAR')) {
      return `Vaciado masivo de egresados de la ceremonia activa`
    }
    if (acc.includes('ESTADO')) return `Cambio de estado administrativo del egresado (${det.nuevoEstado || det.estado || 'actualizado'})`
  }

  // Invitados / Acompañantes
  if (ent === 'invitados' || acc.includes('INVITADO')) {
    if (acc.includes('REGISTRAR')) {
      const cant = det.cantidad || (Array.isArray(det.invitados) ? det.invitados.length : null)
      return `Registro de ${cant ? `${cant} acompañante(s)` : 'acompañantes'} para egresado ${det.egresado || `#${r.entidad_id || ''}`}`
    }
    if (acc.includes('ELIMINAR')) return `Baja de invitado/acompañante registrado`
  }

  // Fallback con formato amigable
  const accionLegible = acc.replace(/_/g, ' ').toLowerCase()
  return `${accionLegible.charAt(0).toUpperCase() + accionLegible.slice(1)} sobre ${ent || 'recurso del sistema'}`
}

/**
 * Formatea fechas a formato relativo en español ("hace 5 min", "ayer a las 14:20")
 */
export function formatearTiempoRelativo(fechaIso) {
  if (!fechaIso) return { relativo: '-', exacto: '-' }
  const fecha = new Date(fechaIso)
  if (isNaN(fecha.getTime())) return { relativo: String(fechaIso), exacto: String(fechaIso) }

  const ahora = new Date()
  const diffSegundos = Math.floor((ahora.getTime() - fecha.getTime()) / 1000)
  const exacto = fecha.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const iso = fecha.toISOString()

  if (diffSegundos < 5) return { relativo: 'justo ahora', exacto, iso }
  if (diffSegundos < 60) return { relativo: `hace ${diffSegundos} seg`, exacto, iso }

  const diffMinutos = Math.floor(diffSegundos / 60)
  if (diffMinutos < 60) return { relativo: `hace ${diffMinutos} min`, exacto, iso }

  const diffHoras = Math.floor(diffMinutos / 60)
  if (diffHoras < 24) {
    return { relativo: `hace ${diffHoras} ${diffHoras === 1 ? 'hora' : 'horas'}`, exacto, iso }
  }

  const diffDias = Math.floor(diffHoras / 24)
  if (diffDias === 1) {
    const hora = fecha.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
    return { relativo: `ayer a las ${hora}`, exacto, iso }
  }
  if (diffDias < 7) {
    return { relativo: `hace ${diffDias} días`, exacto, iso }
  }

  return {
    relativo: fecha.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' }),
    exacto,
    iso,
  }
}

/**
 * Inspector JSON con resaltado de sintaxis ordenado
 */

/** Color, ícono y nombre de la categoría de un movimiento. */
export function obtenerConfigCategoria(accion, entidad) {
  const acc = String(accion || '').toUpperCase()
  const ent = String(entidad || '').toLowerCase()

  // 1. Auth (Azul)
  if (acc.includes('LOGIN') || acc.includes('AUTORIZAR') || acc.includes('SESION') || ent === 'autenticacion') {
    return {
      colorBadge: 'bg-blue-50 text-blue-700 border-blue-200/80',
      colorPunto: 'bg-blue-500 shadow-blue-500/50',
      colorBorde: 'border-blue-400',
      icono: LogIn,
      categoria: 'Autenticación',
    }
  }
  // 2. Seguridad / Bloqueo (Ámbar / Naranja)
  if (acc.includes('SEGURIDAD') || acc.includes('BLOQUEO') || acc.includes('REVOCAR') || ent === 'seguridad_licencia') {
    return {
      colorBadge: 'bg-alerta-suave text-alerta border-alerta/30',
      colorPunto: 'bg-amber-500 shadow-amber-500/50',
      colorBorde: 'border-amber-400',
      icono: AlertTriangle,
      categoria: 'Ciberseguridad',
    }
  }
  // 3. Egresados / Excel (Verde Esmeralda)
  if (acc.includes('IMPORTAR') || acc.includes('EXCEL') || ent === 'egresados') {
    return {
      colorBadge: 'bg-exito-suave text-exito border-exito/30',
      colorPunto: 'bg-emerald-500 shadow-emerald-500/50',
      colorBorde: 'border-emerald-400',
      icono: acc.includes('EXCEL') ? FileSpreadsheet : UserCheck,
      categoria: 'Egresados',
    }
  }
  // 4. Ingreso / Acreditación / Portería (Púrpura / Violeta)
  if (acc.includes('INGRESO') || acc.includes('PORTERIA') || acc.includes('CREDENTIAL') || ent === 'invitados') {
    return {
      colorBadge: 'bg-purple-50 text-purple-700 border-purple-200',
      colorPunto: 'bg-purple-500 shadow-purple-500/50',
      colorBorde: 'border-purple-400',
      icono: QrCode,
      categoria: 'Portería & Acreditación',
    }
  }
  // 5. Butacas / Anfiteatro (Cian / Sky)
  if (acc.includes('ASIENTO') || acc.includes('BUTACA') || ent === 'butacas') {
    return {
      colorBadge: 'bg-suave text-acento border-acento/30',
      colorPunto: 'bg-sky-500 shadow-sky-500/50',
      colorBorde: 'border-sky-400',
      icono: Armchair,
      categoria: 'Anfiteatro',
    }
  }
  // 6. Notificaciones / Emails (Índigo)
  if (acc.includes('INVITACION') || acc.includes('EMAIL') || acc.includes('CORREO')) {
    return {
      colorBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      colorPunto: 'bg-indigo-500 shadow-indigo-500/50',
      colorBorde: 'border-indigo-400',
      icono: MailCheck,
      categoria: 'Comunicaciones',
    }
  }
  // 7. Ceremonias (Fucsia / Rose)
  if (ent === 'ceremonias' || acc.includes('CEREMONIA')) {
    return {
      colorBadge: 'bg-peligro-suave text-peligro border-peligro/30',
      colorPunto: 'bg-rose-500 shadow-rose-500/50',
      colorBorde: 'border-rose-400',
      icono: Calendar,
      categoria: 'Ceremonias',
    }
  }
  // 8. Sistema / Ajustes (Slate)
  return {
    colorBadge: 'bg-entrada text-texto-secundario border-borde',
    colorPunto: 'bg-slate-500 shadow-slate-500/50',
    colorBorde: 'border-slate-400',
    icono: Activity,
    categoria: 'Sistema',
  }
}
