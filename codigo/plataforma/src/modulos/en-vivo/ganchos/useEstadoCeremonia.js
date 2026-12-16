'use client'

import { useCallback, useEffect, useState } from 'react'
import { BASE_API, cabeceras } from '@/cliente/api/base'
import { obtenerGraduados } from '@/cliente/api/graduados'

const CADA_MS = 15000

/** Estado de la ceremonia activa: se carga al entrar y se refresca solo cada 15 segundos. */
export function useEstadoCeremonia() {
  const [estado, setEstado] = useState(null)
  const [graduados, setGraduados] = useState([])
  const [cargando, setCargando] = useState(true)
  const [actualizando, setActualizando] = useState(false)
  const [error, setError] = useState('')

  const cargar = useCallback(async ({ silencioso = false } = {}) => {
    if (!silencioso) setCargando(true)
    setActualizando(true)
    try {
      const [respuesta, lista] = await Promise.all([
        fetch(`${BASE_API}/stats`, { headers: cabeceras() }),
        obtenerGraduados().catch(() => []),
      ])
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.error || 'No se pudo consultar el estado de la ceremonia.')
      setEstado(datos)
      setGraduados(lista)
      setError('')
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el tablero.')
    } finally {
      setCargando(false)
      setActualizando(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos del servidor
    cargar()
    const reloj = window.setInterval(() => cargar({ silencioso: true }), CADA_MS)
    return () => window.clearInterval(reloj)
  }, [cargar])

  return { estado, graduados, cargando, actualizando, error, recargar: () => cargar() }
}
