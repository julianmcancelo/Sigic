import { useState, useEffect } from 'react'
import { sincronizarLoteAcreditacion } from '@/cliente/api/acreditacion'
import {
  obtenerColaAcreditacionSinConexion,
  limpiarColaAcreditacionSinConexion,
} from '@/cliente/sincronizacion/sincronizacion-sin-conexion'
import { reproducirSonido } from '@/modulos/ingreso/datos/sonidos'

/**
 * Estado de la red y de los ingresos guardados sin conexión. Al volver la red
 * sube solo la cola pendiente. avisar(tipo, texto) muestra el resultado;
 * alSincronizar() recarga los datos después de subir la cola.
 */
export function useConexionIngreso({ avisar, alSincronizar, sonidoHabilitado }) {
  const [enLinea, setEnLinea] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))
  const [pendientes, setPendientes] = useState(() => obtenerColaAcreditacionSinConexion().length)
  const [sincronizando, setSincronizando] = useState(false)

  async function sincronizarPendientes() {
    const cola = obtenerColaAcreditacionSinConexion()
    if (!cola || cola.length === 0) {
      setPendientes(0)
      return
    }
    setSincronizando(true)
    try {
      await sincronizarLoteAcreditacion(cola)
      limpiarColaAcreditacionSinConexion()
      setPendientes(0)
      avisar('exito', `Listo, se subieron ${cola.length} ${cola.length === 1 ? 'ingreso que estaba guardado' : 'ingresos que estaban guardados'}.`)
      if (sonidoHabilitado) reproducirSonido('exito')
      await alSincronizar()
    } catch (err) {
      console.error('Error al sincronizar cola offline:', err)
      avisar('advertencia', 'No se pudieron subir los ingresos guardados. Se vuelve a intentar solo cuando haya internet.')
    } finally {
      setSincronizando(false)
    }
  }

  useEffect(() => {
    const alConectar = () => {
      setEnLinea(true)
      sincronizarPendientes()
    }
    const alDesconectar = () => setEnLinea(false)
    window.addEventListener('online', alConectar)
    window.addEventListener('offline', alDesconectar)
    return () => {
      window.removeEventListener('online', alConectar)
      window.removeEventListener('offline', alDesconectar)
    }
  }, [])

  return { enLinea, pendientes, sincronizando, sincronizarPendientes }
}
