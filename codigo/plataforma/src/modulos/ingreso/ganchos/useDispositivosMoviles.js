import { useState, useEffect } from 'react'
import { obtenerDispositivosMoviles } from '@/cliente/api/ajustes'
import { desvincularDispositivoAdmin } from '@/cliente/api/usuarios'
import { reproducirSonido } from '@/modulos/ingreso/datos/sonidos'

const INTERVALO_MS = 7000

/** Celulares de portería vinculados, actualizados cada 7 segundos. */
export function useDispositivosMoviles(avisar) {
  const [dispositivos, setDispositivos] = useState([])
  const [cargando, setCargando] = useState(false)
  const [desvinculandoId, setDesvinculandoId] = useState(null)

  async function cargar() {
    setCargando(true)
    try {
      const datos = await obtenerDispositivosMoviles()
      if (Array.isArray(datos)) setDispositivos(datos)
    } catch (err) {
      console.warn('Dispositivos móviles no disponibles:', err)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
    const intervalo = setInterval(cargar, INTERVALO_MS)
    return () => clearInterval(intervalo)
  }, [])

  async function desvincular(dispositivoId) {
    if (!dispositivoId) return
    if (!window.confirm('¿Seguro que deseas desvincular este dispositivo móvil?')) return
    setDesvinculandoId(dispositivoId)
    try {
      await desvincularDispositivoAdmin(dispositivoId)
      await cargar()
      avisar('exito', 'Terminal móvil desvinculada exitosamente.')
      reproducirSonido('exito')
    } catch (err) {
      console.error('Error al desvincular:', err)
      avisar('advertencia', err.message || 'No se pudo desvincular el dispositivo.')
      reproducirSonido('advertencia')
    } finally {
      setDesvinculandoId(null)
    }
  }

  return { dispositivos, cargando, desvinculandoId, cargar, desvincular }
}
