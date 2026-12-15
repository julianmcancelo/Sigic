import { useEffect, useState } from 'react'
import { obtenerAjustes, actualizarAjuste } from '@/cliente/api/ajustes'
import { interruptorActivo } from '../datos/ajustes'

function avisarMantenimiento(activo) {
  localStorage.setItem('modo_mantenimiento', String(activo))
  window.dispatchEvent(new CustomEvent('sigic-mantenimiento-cambiado', { detail: activo }))
}

/** Ajustes guardados en el servidor. `guardados` es lo último que confirmó el servidor. */
export function useAjustes() {
  const [ajustes, setAjustes] = useState({})
  const [guardados, setGuardados] = useState({})
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState(null)
  const [mensaje, setMensaje] = useState(null)

  const avisar = (tipo, texto) => setMensaje({ tipo, texto })

  useEffect(() => {
    obtenerAjustes()
      .then((datos) => {
        const planos = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v.valor]))
        setAjustes(planos)
        setGuardados(planos)
        if (planos.modo_mantenimiento !== undefined) avisarMantenimiento(planos.modo_mantenimiento === 'true')
      })
      .catch(() => avisar('error', 'No pudimos traer los ajustes. Revisá la conexión y probá de nuevo.'))
      .finally(() => setCargando(false))
  }, [])

  const cambiar = (clave, valor) => setAjustes((a) => ({ ...a, [clave]: valor }))
  const cambiados = (claves) => claves.filter((c) => (ajustes[c] ?? '') !== (guardados[c] ?? ''))

  /** Guarda sólo las claves que cambiaron. */
  async function guardar(claves, id) {
    const lista = cambiados(claves)
    if (!lista.length) return
    setOcupado(id)
    try {
      for (const clave of lista) await actualizarAjuste(clave, ajustes[clave])
      setGuardados((g) => ({ ...g, ...Object.fromEntries(lista.map((c) => [c, ajustes[c]])) }))
      avisar('exito', 'Cambios guardados.')
    } catch {
      avisar('error', 'No se pudieron guardar los cambios. Probá de nuevo.')
    } finally {
      setOcupado(null)
    }
  }

  async function alternar(clave) {
    const anterior = interruptorActivo(ajustes, clave)
    const nuevo = !anterior
    cambiar(clave, String(nuevo))
    setOcupado(clave)
    try {
      await actualizarAjuste(clave, String(nuevo))
      setGuardados((g) => ({ ...g, [clave]: String(nuevo) }))
      if (clave === 'modo_mantenimiento') {
        avisarMantenimiento(nuevo)
        window.dispatchEvent(new Event('storage'))
      }
      avisar('exito', nuevo ? 'Quedó prendido.' : 'Quedó apagado.')
    } catch {
      cambiar(clave, String(anterior))
      avisar('error', 'No se pudo cambiar. Probá de nuevo.')
    } finally {
      setOcupado(null)
    }
  }

  return { ajustes, cargando, ocupado, mensaje, avisar, cerrarMensaje: () => setMensaje(null), cambiar, cambiados, guardar, alternar }
}
