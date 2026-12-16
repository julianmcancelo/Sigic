import { useEffect, useState } from 'react'
import { enviarInvitacion, obtenerGraduados, responderInvitacion, actualizarGraduado } from '@/cliente/api/graduados'
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'
import { useSincronizacion } from '@/cliente/sincronizacion/sincronizacion'

/**
 * Graduados de la ceremonia en curso y las acciones de la convocatoria.
 * mensaje: { tipo: 'error' | 'exito', texto } o null.
 */
export function useConvocatoria(ceremoniaInicial) {
  const [ceremonia, setCeremonia] = useState(ceremoniaInicial || null)
  const [graduados, setGraduados] = useState([])
  const [cargando, setCargando] = useState(true)
  const [ocupadoId, setOcupadoId] = useState(null)
  const [mensaje, setMensaje] = useState(null)

  const avisar = (tipo, texto) => setMensaje({ tipo, texto })

  async function cargar() {
    setCargando(true)
    try {
      const activa = ceremoniaInicial || await obtenerCeremoniaActiva().catch(() => null)
      setCeremonia(activa)
      if (!activa?.id) return setGraduados([])
      const lista = await obtenerGraduados(activa.id)
      setGraduados((lista || []).filter((g) => String(g.ceremonia_id) === String(activa.id)))
    } catch (err) {
      avisar('error', err.message || 'No se pudo cargar la lista de graduados.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [ceremoniaInicial?.id])
  useSincronizacion(['EGRESADOS', 'INVITADOS', 'CEREMONIAS'], () => cargar())

  async function conGraduado(g, accion, exito, error) {
    setOcupadoId(g.id)
    setMensaje(null)
    try {
      await accion()
      avisar('exito', exito)
      await cargar()
      return true
    } catch (err) {
      avisar('error', err.message || error)
      return false
    } finally {
      setOcupadoId(null)
    }
  }

  const invitar = (g) => conGraduado(g, () => enviarInvitacion(g.id),
    g.invitacion_enviada ? `Le volvimos a mandar la invitación a ${g.nombre} (${g.correo}).` : `Invitación enviada a ${g.nombre}.`,
    'No se pudo mandar el correo.')

  const confirmar = (g) => conGraduado(g, () => responderInvitacion(g.id, 'ACEPTADO'),
    `Listo: ${g.nombre} figura como que asiste.`, 'No se pudo registrar la confirmación.')

  const guardarCorreo = (g, correo) => conGraduado(g, () => actualizarGraduado(g.id, { correo }),
    `Correo de ${g.nombre} guardado.`, 'No se pudo guardar el correo.')

  return { ceremonia, graduados, cargando, ocupadoId, mensaje, avisar, cerrarMensaje: () => setMensaje(null), recargar: cargar, invitar, confirmar, guardarCorreo }
}
