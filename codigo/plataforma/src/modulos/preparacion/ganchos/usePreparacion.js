import { useState, useEffect, useRef } from 'react'
import { BASE_API, cabeceras } from '@/cliente/api/base'
import { obtenerCeremoniaActiva, autoAsignarButacas } from '@/cliente/api/ceremonias'
import { obtenerGraduados, actualizarGraduado } from '@/cliente/api/graduados'
import { obtenerInvitados } from '@/cliente/api/invitados'
import { emitirCambioSincronizacion, useSincronizacion } from '@/cliente/sincronizacion/sincronizacion'
import { ESTRUCTURA_INICIAL } from '../datos/plantillas'

const urlPlano = (idCeremonia) => `${BASE_API}/configuracion/anfiteatro/estructura/${idCeremonia}`

/**
 * Datos y acciones de la pantalla de butacas: ceremonia, padrón, acompañantes
 * y plano del anfiteatro (estructura + rol de cada butaca).
 *
 * mensaje: { tipo: 'error' | 'exito' | 'advertencia', texto } o null.
 * alCambiarCeremonia: se llama cuando otra pantalla cambia la ceremonia activa
 * (evento `sigic-ceremonia-cambiada`), para que la pantalla cierre sus modales.
 */
export function usePreparacion(ceremoniaInicial, alCambiarCeremonia) {
  const [ceremonia, setCeremonia] = useState(ceremoniaInicial || null)
  const [graduados, setGraduados] = useState([])
  const [invitados, setInvitados] = useState([])
  const [estructura, setEstructura] = useState(ESTRUCTURA_INICIAL)
  const [mapaRoles, setMapaRoles] = useState({})
  const [cargando, setCargando] = useState(true)
  const [autoAsignando, setAutoAsignando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState(null)

  const solicitudDatos = useRef(0)
  const ceremoniaActual = useRef(ceremoniaInicial)
  const temporizador = useRef(null)
  const avisoCambio = useRef(alCambiarCeremonia)
  useEffect(() => { avisoCambio.current = alCambiarCeremonia })

  /** Muestra un mensaje; con milisegundos, se cierra solo. */
  function avisar(tipo, texto, milisegundos) {
    clearTimeout(temporizador.current)
    setMensaje({ tipo, texto })
    if (milisegundos) temporizador.current = setTimeout(() => setMensaje(null), milisegundos)
  }

  function cerrarMensaje() {
    clearTimeout(temporizador.current)
    setMensaje(null)
  }

  // Si la ceremonia cambia mientras carga, sólo vale la última respuesta.
  async function cargarDatos() {
    const solicitud = ++solicitudDatos.current
    setCargando(true)
    try {
      const activa = ceremoniaActual.current || await obtenerCeremoniaActiva()
      if (solicitud !== solicitudDatos.current) return
      setCeremonia(activa)
      setGraduados([])
      setInvitados([])
      setMapaRoles({})
      setEstructura(ESTRUCTURA_INICIAL)
      if (!activa?.id) return

      const [listaGraduados, listaInvitados] = await Promise.all([obtenerGraduados(activa.id), obtenerInvitados(activa.id)])
      if (solicitud !== solicitudDatos.current) return
      setGraduados(listaGraduados)
      setInvitados(listaInvitados)

      const res = await fetch(urlPlano(activa.id), { headers: cabeceras() })
      if (res.ok) {
        const plano = await res.json()
        if (solicitud !== solicitudDatos.current) return
        if (plano.estructura) setEstructura(plano.estructura)
        if (plano.mapaRoles) setMapaRoles(plano.mapaRoles)
      }
    } catch (err) {
      if (solicitud !== solicitudDatos.current) return
      avisar('error', err.message || 'Error al sincronizar datos del auditorio.')
    } finally {
      if (solicitud === solicitudDatos.current) setCargando(false)
    }
  }

  useEffect(() => {
    ceremoniaActual.current = ceremoniaInicial
    cargarDatos()
  }, [ceremoniaInicial?.id])

  useEffect(() => {
    const cambiarCeremonia = (evento) => {
      ceremoniaActual.current = evento.detail || null
      avisoCambio.current?.()
      cargarDatos()
    }
    window.addEventListener('sigic-ceremonia-cambiada', cambiarCeremonia)
    return () => {
      ++solicitudDatos.current
      clearTimeout(temporizador.current)
      window.removeEventListener('sigic-ceremonia-cambiada', cambiarCeremonia)
    }
  }, [])

  useSincronizacion(['BUTACAS', 'EGRESADOS', 'INVITADOS'], () => cargarDatos())

  async function enviarPlano() {
    return fetch(urlPlano(ceremonia.id), { method: 'POST', headers: cabeceras(), body: JSON.stringify({ estructura, mapaRoles }) })
  }

  /** Guarda el plano que ve el operador y reparte las butacas. Devuelve true si salió bien. */
  async function autoAsignar(opciones = {}) {
    if (!ceremonia?.id) return false
    setAutoAsignando(true)
    setMensaje(null)
    try {
      const guardado = await enviarPlano()
      if (!guardado.ok) throw new Error('No se pudo guardar el plano. No se asignaron butacas; intentá nuevamente.')
      const res = await autoAsignarButacas(ceremonia.id, opciones)
      avisar('exito', res.mensaje || '¡Distribución inteligente completada con éxito! Todos los alumnos y acompañantes fueron ubicados.')
      emitirCambioSincronizacion('BUTACAS')
      await cargarDatos()
      return true
    } catch (err) {
      avisar('error', err.message || 'No se pudo completar la auto-asignación.')
      return false
    } finally {
      setAutoAsignando(false)
    }
  }

  async function guardarPlano() {
    if (!ceremonia?.id) return
    setGuardando(true)
    try {
      const res = await enviarPlano()
      if (!res.ok) throw new Error('No se pudo guardar la configuración')
      avisar('exito', 'Estructura y sectores del anfiteatro guardados exitosamente.', 3000)
      emitirCambioSincronizacion('BUTACAS')
    } catch (err) {
      avisar('error', err.message || 'Error al guardar el mapa.')
    } finally {
      setGuardando(false)
    }
  }

  /** plantilla: una de datos/plantillas.js. Cambia el plano en pantalla; se guarda aparte. */
  function aplicarPlantilla(plantilla) {
    const { estructura: nueva, mapaRoles: roles } = plantilla.crear()
    if (nueva) setEstructura(nueva)
    setMapaRoles(roles)
    avisar('exito', plantilla.aviso, 3000)
  }

  function pintarAsiento(asientoId, rol) {
    setMapaRoles((previo) => ({ ...previo, [asientoId]: rol }))
  }

  /**
   * nivel: 'baja' | 'alta'; cambio: función que recibe la planta y devuelve
   * la nueva (las de compartido/plano/formaSala.js). Se guarda aparte.
   */
  function cambiarPlanta(nivel, cambio) {
    setEstructura((previo) => ({ ...previo, [nivel]: cambio(previo[nivel]) }))
  }

  /** Reincorpora a quien quedó como «no asiste» por error. */
  async function subsanarRechazo(graduado) {
    if (!window.confirm(`¿Deseas reincorporar a ${graduado.nombre}? Su estado pasará a Aceptado/Confirmado para que pueda recibir butaca y registrar acompañantes.`)) return
    try {
      await actualizarGraduado(graduado.id, { estado: 'ACEPTADO', estado_flujo: 'COMPLETO' })
      emitirCambioSincronizacion('EGRESADOS', { id: graduado.id })
      avisar('exito', `${graduado.nombre} reincorporado exitosamente como graduado confirmado.`)
      await cargarDatos()
      temporizador.current = setTimeout(() => setMensaje(null), 4000)
    } catch (err) {
      avisar('error', err.message || 'Error al reincorporar graduado.')
    }
  }

  /** Tras crear un graduado; con asientoId lo sienta ahí mismo. */
  async function graduadoCreado(nuevo, asientoId) {
    if (asientoId && nuevo?.id) {
      try {
        await fetch(`${BASE_API}/egresados/${nuevo.id}/asiento`, { method: 'PUT', headers: cabeceras(), body: JSON.stringify({ asientoId }) })
        emitirCambioSincronizacion('BUTACAS', { asientoId })
        avisar('exito', `Graduado ${nuevo.nombre} registrado y asignado a la butaca ${asientoId}.`)
      } catch {
        avisar('advertencia', `Graduado registrado, pero no se pudo vincular a la butaca ${asientoId}.`)
      }
    } else {
      avisar('exito', `Graduado ${nuevo.nombre} agregado al padrón.`)
    }
    await cargarDatos()
  }

  /** Tras confirmar butacas en el modal individual. */
  async function butacasAsignadas(resultado) {
    await cargarDatos()
    if (resultado?.credencialEnviada) avisar('exito', 'Butacas confirmadas y credencial con indicaciones del evento enviada al correo del egresado.')
    else if (resultado?.mensajeCredencial) avisar('advertencia', `Butacas guardadas. ${resultado.mensajeCredencial}`)
    else avisar('exito', 'Ubicación guardada con éxito.')
  }

  return {
    ceremonia, graduados, invitados, estructura, mapaRoles, cargando, autoAsignando, guardando, mensaje,
    avisar, cerrarMensaje, recargar: cargarDatos, autoAsignar, guardarPlano, aplicarPlantilla, pintarAsiento,
    cambiarPlanta, subsanarRechazo, graduadoCreado, butacasAsignadas,
  }
}
