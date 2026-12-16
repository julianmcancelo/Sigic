import { useState, useEffect } from 'react'
import { obtenerAsistenciaOperativa, descargarManifiestoAcreditacion } from '@/cliente/api/acreditacion'
import { obtenerCeremoniaActiva, obtenerCeremonias, activarCeremonia } from '@/cliente/api/ceremonias'
import { guardarManifiestoSinConexion } from '@/cliente/sincronizacion/sincronizacion-sin-conexion'
import { useSincronizacion, emitirCambioSincronizacion } from '@/cliente/sincronizacion/sincronizacion'
import { reproducirSonido } from '@/modulos/ingreso/datos/sonidos'

/** Guarda en el navegador el padrón de la ceremonia, para validar sin conexión. */
async function precargarManifiesto(ceremoniaId) {
  try {
    const datos = await descargarManifiestoAcreditacion(ceremoniaId)
    if (datos && datos.egresados) guardarManifiestoSinConexion(datos)
  } catch (e) {
    console.warn('Manifiesto no disponible online, usando local:', e)
  }
}

/**
 * Ceremonia activa, lista de ceremonias y asistencia en sala. Se recarga con
 * los eventos de sincronización. cambiarCeremonia activa otra ceremonia;
 * avisar(tipo, texto) muestra si no se pudo.
 */
export function useEntornoIngreso(avisar = () => {}) {
  const [ceremonia, setCeremonia] = useState(null)
  const [ceremonias, setCeremonias] = useState([])
  const [cambiandoCeremonia, setCambiandoCeremonia] = useState(false)
  const [stats, setStats] = useState(null)

  async function cargarEntorno() {
    const [activa, asistencia, lista] = await Promise.allSettled([
      obtenerCeremoniaActiva(),
      obtenerAsistenciaOperativa(),
      obtenerCeremonias(),
    ])
    if (activa.status === 'fulfilled' && activa.value?.id) {
      setCeremonia(activa.value)
      precargarManifiesto(activa.value.id)
    }
    if (asistencia.status === 'fulfilled') setStats(asistencia.value)
    if (lista.status === 'fulfilled' && Array.isArray(lista.value)) setCeremonias(lista.value)
  }

  useEffect(() => { cargarEntorno() }, [])

  useSincronizacion(['EGRESADOS', 'INVITADOS', 'BUTACAS', 'CEREMONIAS'], () => cargarEntorno())

  async function cambiarCeremonia(nuevaId) {
    if (!nuevaId || String(nuevaId) === String(ceremonia?.id)) return
    setCambiandoCeremonia(true)
    try {
      await activarCeremonia(nuevaId)
      emitirCambioSincronizacion('CEREMONIAS', { id: nuevaId })
      await cargarEntorno()
      precargarManifiesto(nuevaId)
      reproducirSonido('exito')
    } catch (err) {
      console.error('Error al cambiar ceremonia:', err)
      avisar('advertencia', 'No se pudo cambiar de ceremonia. Probá de nuevo en un ratito.')
    } finally {
      setCambiandoCeremonia(false)
    }
  }

  return { ceremonia, ceremonias, stats, cambiandoCeremonia, cambiarCeremonia, cargarEntorno }
}
