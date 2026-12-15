import { useState, useEffect } from 'react'
import { obtenerDispositivosMoviles } from '@/cliente/api/ajustes'
import { desvincularDispositivoAdmin } from '@/cliente/api/usuarios'
import { useSincronizacion, emitirCambioSincronizacion } from '@/cliente/sincronizacion/sincronizacion'

/** Celulares de la app de portería y cierre de sesión remoto. */
export function useDispositivosPorteria(avisos) {
  const [dispositivos, setDispositivos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [seleccionado, setSeleccionado] = useState(null)
  const [desvinculandoId, setDesvinculandoId] = useState(null)

  async function cargar(mostrarCargando = true) {
    if (mostrarCargando) setCargando(true)
    try {
      const datos = await obtenerDispositivosMoviles()
      setDispositivos(Array.isArray(datos) ? datos : [])
    } catch (err) {
      console.error('Error al cargar dispositivos:', err)
    } finally {
      if (mostrarCargando) setCargando(false)
    }
  }

  useEffect(() => { cargar(true) }, [])
  useSincronizacion(['DISPOSITIVOS', 'USUARIOS', 'CEREMONIAS'], () => cargar(false))

  async function cerrarSesionRemota(dispositivoId) {
    if (!confirm('¿Cerrar la sesión en este celular? Quien lo tenga va a tener que volver a conectarse.')) return
    setDesvinculandoId(dispositivoId)
    try {
      await desvincularDispositivoAdmin(dispositivoId)
      setDispositivos((prev) => prev.map((d) => (d.dispositivoId === dispositivoId ? { ...d, sesionActiva: 0, enLinea: false } : d)))
      avisos.mostrarExito('Listo, el celular quedó desconectado.', 3000)
      emitirCambioSincronizacion('DISPOSITIVOS')
    } catch (err) {
      avisos.mostrarError(err.message || 'No se pudo desconectar el celular.')
    } finally {
      setDesvinculandoId(null)
      if (seleccionado?.dispositivoId === dispositivoId) setSeleccionado(null)
    }
  }

  return {
    dispositivos, cargando, seleccionado, setSeleccionado, desvinculandoId, cargar, cerrarSesionRemota,
    enLinea: dispositivos.filter((d) => d.enLinea).length,
  }
}
