import { useEffect, useState } from 'react'
import { obtenerGraduados } from '@/cliente/api/graduados'
import { obtenerInvitados, marcarPresente } from '@/cliente/api/invitados'
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'

/** Graduados, invitados y ceremonia en curso para los reportes. */
export function useReportes() {
  const [ceremonia, setCeremonia] = useState(null)
  const [graduados, setGraduados] = useState([])
  const [invitados, setInvitados] = useState([])
  const [cargando, setCargando] = useState(true)
  const [ocupadoId, setOcupadoId] = useState(null)
  const [mensaje, setMensaje] = useState(null)

  async function cargar() {
    setCargando(true)
    setMensaje(null)
    try {
      const [g, i, c] = await Promise.all([obtenerGraduados(), obtenerInvitados(), obtenerCeremoniaActiva().catch(() => null)])
      setGraduados(g)
      setInvitados(i)
      setCeremonia(c)
    } catch (e) {
      console.error(e)
      setMensaje({ tipo: 'error', texto: 'No pudimos traer los datos. Revisá la conexión y tocá «Actualizar».' })
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [])

  async function marcarLlegada(invitado) {
    setOcupadoId(invitado.id)
    try {
      await marcarPresente(invitado.id)
      setInvitados(await obtenerInvitados())
      setMensaje({ tipo: 'exito', texto: `Listo: ${invitado.nombre} figura como presente.` })
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e.message || 'No se pudo marcar la llegada. Probá de nuevo.' })
    } finally {
      setOcupadoId(null)
    }
  }

  return { ceremonia, graduados, invitados, cargando, ocupadoId, mensaje, cerrarMensaje: () => setMensaje(null), recargar: cargar, marcarLlegada }
}
