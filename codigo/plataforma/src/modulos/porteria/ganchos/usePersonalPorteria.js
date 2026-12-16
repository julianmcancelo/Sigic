import { useState, useEffect, useRef } from 'react'
import {
  obtenerUsuarios, crearUsuario, actualizarUsuarioEstado, actualizarUsuarioRol, eliminarUsuario, enviarInvitacionUsuario,
} from '@/cliente/api/usuarios'
import {
  obtenerCeremonias, obtenerCeremoniaActiva, obtenerAutorizacionesCeremonia, actualizarAutorizacionCeremonia,
  autorizarTodosEnCeremonia, desautorizarTodosEnCeremonia,
} from '@/cliente/api/ceremonias'
import { useSincronizacion, emitirCambioSincronizacion } from '@/cliente/sincronizacion/sincronizacion'

/**
 * Personal del sistema y sus permisos por ceremonia.
 * autorizados: { [idUsuario]: true } para la ceremonia en foco (ceremoniaId).
 * avisos: el objeto de useAvisos, para informar el resultado de cada acción.
 */
export function usePersonalPorteria(avisos) {
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [ceremonias, setCeremonias] = useState([])
  const [cargandoCeremonias, setCargandoCeremonias] = useState(true)
  const [ceremoniaId, setCeremoniaId] = useState('')
  const [autorizados, setAutorizados] = useState({})
  const [cargandoAutorizaciones, setCargandoAutorizaciones] = useState(false)
  const [guardandoAutorizacion, setGuardandoAutorizacion] = useState(null)
  const [procesandoLote, setProcesandoLote] = useState(false)
  const [enviandoInvitacionId, setEnviandoInvitacionId] = useState(null)
  const [eliminandoId, setEliminandoId] = useState(null)
  const solicitudAutorizaciones = useRef(0)

  useEffect(() => { refrescar() }, [])
  useEffect(() => { if (ceremoniaId) cargarAutorizaciones(ceremoniaId) }, [ceremoniaId])
  useSincronizacion(['DISPOSITIVOS', 'USUARIOS', 'CEREMONIAS'], () => cargarUsuarios(false))

  async function cargarCeremonias() {
    setCargandoCeremonias(true)
    try {
      const lista = await obtenerCeremonias()
      setCeremonias(lista)
      const activa = await obtenerCeremoniaActiva()
      if (activa) setCeremoniaId(activa.id)
      else if (lista.length > 0) setCeremoniaId(lista[0].id)
    } catch (err) {
      console.error('Error al cargar ceremonias:', err)
    } finally {
      setCargandoCeremonias(false)
    }
  }

  // Si se cambia de ceremonia rápido, sólo vale la última respuesta.
  async function cargarAutorizaciones(id) {
    if (!id) return
    const solicitud = ++solicitudAutorizaciones.current
    setCargandoAutorizaciones(true)
    setAutorizados({})
    try {
      const lista = await obtenerAutorizacionesCeremonia(id)
      if (solicitud !== solicitudAutorizaciones.current) return
      const mapa = {}
      if (Array.isArray(lista)) lista.forEach((idUsuario) => { mapa[String(idUsuario)] = true })
      setAutorizados(mapa)
    } catch {
      if (solicitud === solicitudAutorizaciones.current) avisos.mostrarError('No se pudieron cargar los permisos. Actualizá para volver a intentar.')
    } finally {
      if (solicitud === solicitudAutorizaciones.current) setCargandoAutorizaciones(false)
    }
  }

  async function cargarUsuarios(mostrarCargando = true) {
    if (mostrarCargando) setCargando(true)
    avisos.cerrarError()
    try {
      const datos = await obtenerUsuarios()
      setUsuarios(Array.isArray(datos) ? datos : [])
    } catch (err) {
      console.error(err)
      avisos.mostrarError('No se pudo cargar el equipo. Probá de nuevo en un momento.')
    } finally {
      if (mostrarCargando) setCargando(false)
    }
  }

  function refrescar() {
    cargarUsuarios(true)
    cargarCeremonias()
  }

  const ocupado = guardandoAutorizacion !== null || procesandoLote || cargandoAutorizaciones

  /** Habilita o quita a una persona en la ceremonia en foco o en otra (idCeremonia). */
  async function alternarAutorizacion(idUsuario, idCeremonia = null) {
    const id = idCeremonia || ceremoniaId
    if (!id || ocupado) return
    setGuardandoAutorizacion(idUsuario)
    avisos.cerrarError()
    const actual = idCeremonia
      ? (usuarios.find((u) => u.id === idUsuario)?.ceremoniasAutorizadas || []).includes(id)
      : !!autorizados[String(idUsuario)]
    const nuevo = !actual
    try {
      await actualizarAutorizacionCeremonia(id, idUsuario, nuevo)
      if (id === ceremoniaId) setAutorizados((prev) => ({ ...prev, [String(idUsuario)]: nuevo }))
      setUsuarios((prev) => prev.map((u) => {
        if (u.id !== idUsuario) return u
        const lista = (u.ceremoniasAutorizadas || []).filter((c) => c !== id)
        return { ...u, ceremoniasAutorizadas: nuevo ? [...lista, id] : lista }
      }))
      emitirCambioSincronizacion('USUARIOS', { id: idUsuario })
    } catch (err) {
      avisos.mostrarError(err.message || 'No se pudo cambiar el permiso.')
    } finally {
      setGuardandoAutorizacion(null)
    }
  }

  async function enLote(accion, alTerminar, textoExito, textoError) {
    if (!ceremoniaId) return
    setProcesandoLote(true)
    avisos.limpiar()
    try {
      await accion(ceremoniaId)
      avisos.mostrarExito(textoExito)
      await alTerminar()
      await cargarUsuarios(false)
      emitirCambioSincronizacion('USUARIOS')
    } catch (err) {
      avisos.mostrarError(err.message || textoError)
    } finally {
      setProcesandoLote(false)
    }
  }

  const autorizarTodos = () => enLote(autorizarTodosEnCeremonia, () => cargarAutorizaciones(ceremoniaId),
    'Todo el equipo quedó habilitado para esta ceremonia.', 'No se pudo habilitar a todo el equipo.')

  function revocarTodos() {
    if (!ceremoniaId || !confirm('¿Quitarle el permiso a todo el equipo para esta ceremonia? Nadie va a poder controlar el ingreso hasta que lo habilites de nuevo.')) return
    return enLote(desautorizarTodosEnCeremonia, () => setAutorizados({}),
      'Se quitó el permiso a todo el equipo para esta ceremonia.', 'No se pudo quitar el permiso.')
  }

  async function enviarInvitacion(persona) {
    setEnviandoInvitacionId(persona.id)
    avisos.limpiar()
    try {
      await enviarInvitacionUsuario(persona.id)
      avisos.mostrarExito(`Le mandamos un correo a ${persona.email} para que entre al sistema.`, 4500)
    } catch (err) {
      avisos.mostrarError(err.message || 'No se pudo mandar el correo.')
    } finally {
      setEnviandoInvitacionId(null)
    }
  }

  async function cambiarRol(idUsuario, rol) {
    avisos.limpiar()
    try {
      await actualizarUsuarioRol(idUsuario, rol)
      setUsuarios((prev) => prev.map((u) => (u.id === idUsuario ? { ...u, rol } : u)))
      avisos.mostrarExito('Tarea actualizada.', 3000)
      emitirCambioSincronizacion('USUARIOS', { id: idUsuario })
    } catch (err) {
      avisos.mostrarError(err.message || 'No se pudo cambiar la tarea.')
    }
  }

  async function eliminar(persona) {
    if (!confirm(`¿Eliminar a ${persona.nombre || 'esta persona'} del equipo? No se puede deshacer. Si sólo querés que deje de entrar por un tiempo, usá «Suspender».`)) return
    setEliminandoId(persona.id)
    avisos.limpiar()
    try {
      await eliminarUsuario(persona.id)
      setUsuarios((prev) => prev.filter((u) => u.id !== persona.id))
      avisos.mostrarExito(`${persona.nombre} ya no forma parte del equipo.`)
      emitirCambioSincronizacion('USUARIOS', { id: persona.id })
    } catch (err) {
      avisos.mostrarError(err.message || 'No se pudo eliminar a la persona.')
    } finally {
      setEliminandoId(null)
    }
  }

  async function alternarEstado(persona) {
    avisos.limpiar()
    const nuevo = Number(persona.activo) === 1 ? 0 : 1
    try {
      await actualizarUsuarioEstado(persona.id, nuevo)
      setUsuarios((prev) => prev.map((u) => (u.id === persona.id ? { ...u, activo: nuevo } : u)))
      avisos.mostrarExito(nuevo === 1 ? `${persona.nombre} puede volver a entrar.` : `${persona.nombre} quedó suspendido y no puede entrar.`, 3000)
      emitirCambioSincronizacion('USUARIOS', { id: persona.id })
    } catch (err) {
      avisos.mostrarError(err.message || 'No se pudo cambiar el estado de la cuenta.')
    }
  }

  /** Crea la cuenta y, si se pide, la habilita en la ceremonia en foco. Lanza el error si falla. */
  async function crear({ nombre, email, password, rol, enviarInvitacion: invitar, autorizarEnCeremonia }) {
    const res = await crearUsuario({ nombre, email, password: invitar ? '' : password, rol, enviarInvitacion: invitar })
    if (res?.usuario?.id && autorizarEnCeremonia && ceremoniaId) {
      await actualizarAutorizacionCeremonia(ceremoniaId, res.usuario.id, true)
    }
    avisos.mostrarExito(invitar
      ? `${nombre} se sumó al equipo. Le mandamos un correo a ${email} para que cree su contraseña.`
      : `${nombre} se sumó al equipo.`, 4500)
    refrescar()
  }

  return {
    usuarios, cargando, ceremonias, cargandoCeremonias, ceremoniaId, setCeremoniaId,
    autorizados, cargandoAutorizaciones, guardandoAutorizacion, procesandoLote, ocupado,
    enviandoInvitacionId, eliminandoId,
    refrescar, alternarAutorizacion, autorizarTodos, revocarTodos, enviarInvitacion, cambiarRol, eliminar, alternarEstado, crear,
  }
}
