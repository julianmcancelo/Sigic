import { useState, useEffect } from 'react'
import { obtenerGraduados, eliminarGraduado, vaciarGraduados, corroborarGraduado, actualizarGraduado } from '@/cliente/api/graduados'
import { obtenerInvitados } from '@/cliente/api/invitados'
import { useSincronizacion, emitirCambioSincronizacion } from '@/cliente/sincronizacion/sincronizacion'

/**
 * Datos del padrón: graduados e invitados de la ceremonia mostrada, el padrón
 * histórico de todas las ceremonias y las acciones sobre cada graduado.
 * Se recarga solo cuando cambia la ceremonia o llega un evento de sincronización.
 * confirmar: la función de useConfirmacion, para las acciones peligrosas.
 */
export function useGraduados(ceremoniaActiva, confirmar) {
  const [graduados, setGraduados] = useState([])
  const [invitados, setInvitados] = useState([])
  const [padronGeneral, setPadronGeneral] = useState([])
  const [cargando, setCargando] = useState(true)
  const [cargandoPadronGeneral, setCargandoPadronGeneral] = useState(false)
  const [error, setError] = useState('')
  const [ceremoniaMostrada, setCeremoniaMostrada] = useState(ceremoniaActiva || null)
  const [corroborandoId, setCorroborandoId] = useState(null)

  useEffect(() => {
    setCeremoniaMostrada(ceremoniaActiva || null)
    cargarDatos(ceremoniaActiva?.id)
    cargarPadronGeneral()
  }, [ceremoniaActiva?.id])

  // El selector de ceremonias del encabezado avisa con este evento.
  useEffect(() => {
    const actualizarEntorno = (evento) => {
      const ceremonia = evento.detail || null
      setCeremoniaMostrada(ceremonia)
      cargarDatos(ceremonia?.id)
      cargarPadronGeneral()
    }
    window.addEventListener('sigic-ceremonia-cambiada', actualizarEntorno)
    return () => window.removeEventListener('sigic-ceremonia-cambiada', actualizarEntorno)
  }, [])

  // Cambios en vivo desde el portal del graduado, otras pestañas u otros usuarios.
  useSincronizacion(['BUTACAS', 'EGRESADOS', 'INVITADOS', 'CEREMONIAS'], () => {
    cargarDatos(undefined, false)
    cargarPadronGeneral()
  })

  async function cargarPadronGeneral() {
    setCargandoPadronGeneral(true)
    try {
      const listaGlobal = await obtenerGraduados('todas')
      if (Array.isArray(listaGlobal)) setPadronGeneral(listaGlobal)
    } catch (e) {
      console.warn('No se pudo cargar el padrón general histórico:', e)
    } finally {
      setCargandoPadronGeneral(false)
    }
  }

  async function cargarDatos(ceremoniaId = ceremoniaMostrada?.id || ceremoniaActiva?.id, mostrarSpinner = true) {
    if (mostrarSpinner) setCargando(true)
    setError('')
    try {
      const [listaGrad, listaInv] = await Promise.all([obtenerGraduados(ceremoniaId), obtenerInvitados(ceremoniaId)])
      setGraduados(listaGrad)
      const idsGraduados = new Set(listaGrad.map((graduado) => String(graduado.id)))
      setInvitados(listaInv.filter((invitado) => idsGraduados.has(String(invitado.egresadoId || invitado.egresado_id))))
    } catch {
      setError('Error de conexión al servidor')
    } finally {
      if (mostrarSpinner) setCargando(false)
    }
  }

  const invitadosDe = (id) => invitados.filter((i) => i.egresadoId === id || i.egresado_id === id)

  async function eliminar(id) {
    const graduado = graduados.find((item) => item.id === id)
    const confirmado = await confirmar({
      titulo: 'Eliminar graduado',
      descripcion: `Se eliminará a ${graduado?.nombre || 'este graduado'} junto con sus acompañantes, padrinos y asignaciones.`,
      textoConfirmar: 'Eliminar graduado',
      tipo: 'peligro',
    })
    if (!confirmado) return
    try {
      await eliminarGraduado(id)
      emitirCambioSincronizacion('EGRESADOS', { id })
      emitirCambioSincronizacion('BUTACAS')
      cargarDatos(undefined, false)
    } catch (err) {
      alert(err.message)
    }
  }

  async function vaciar() {
    const confirmado = await confirmar({
      titulo: 'Vaciar todo el padrón',
      descripcion: `Se eliminarán los ${graduados.length} graduados registrados y todos sus datos asociados. Esta acción no se puede deshacer.`,
      textoConfirmar: 'Vaciar padrón',
      tipo: 'peligro',
    })
    if (!confirmado) return
    try {
      await vaciarGraduados()
      emitirCambioSincronizacion('EGRESADOS')
      emitirCambioSincronizacion('BUTACAS')
      cargarDatos(undefined, false)
    } catch (err) {
      alert(err.message)
    }
  }

  async function corroborar(graduado) {
    setCorroborandoId(graduado.id)
    try {
      const respuesta = await corroborarGraduado(graduado.id)
      setGraduados((actuales) => actuales.map((item) => (item.id === graduado.id
        ? { ...item, identidad_corrobada_en: respuesta.graduado.identidad_corrobada_en }
        : item)))
      emitirCambioSincronizacion('EGRESADOS', { id: graduado.id })
    } catch (err) {
      alert(err.message)
    } finally {
      setCorroborandoId(null)
    }
  }

  /** Guarda la edición y devuelve el graduado actualizado. Si falla, lanza el error. */
  async function actualizar(id, datos) {
    const actualizado = await actualizarGraduado(id, datos)
    setGraduados((actuales) => actuales.map((item) => (item.id === actualizado.id ? { ...item, ...actualizado } : item)))
    emitirCambioSincronizacion('EGRESADOS', { id: actualizado.id })
    return actualizado
  }

  /** Recarga después de importar un archivo y avisa al resto de la plataforma. */
  function recargarTrasImportar() {
    cargarDatos()
    emitirCambioSincronizacion('EGRESADOS')
  }

  return {
    graduados, invitados, padronGeneral, ceremoniaMostrada,
    cargando, cargandoPadronGeneral, error, corroborandoId,
    cargarDatos, invitadosDe, eliminar, vaciar, corroborar, actualizar, recargarTrasImportar,
  }
}
