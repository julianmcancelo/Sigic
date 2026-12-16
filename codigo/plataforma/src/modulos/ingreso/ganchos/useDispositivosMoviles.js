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
    if (!window.confirm('¿Quitar este celular? No va a poder registrar ingresos hasta que lo vuelvas a conectar.')) return
    setDesvinculandoId(dispositivoId)
    try {
      await desvincularDispositivoAdmin(dispositivoId)
      await cargar()
      avisar('exito', 'Listo, se quitó el celular.')
      reproducirSonido('exito')
    } catch (err) {
      console.error('Error al desvincular:', err)
      avisar('advertencia', 'No se pudo quitar el celular. Probá de nuevo en un ratito.')
      reproducirSonido('advertencia')
    } finally {
      setDesvinculandoId(null)
    }
  }

  return { dispositivos, cargando, desvinculandoId, cargar, desvincular }
}
