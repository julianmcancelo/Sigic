import { useState } from 'react'
import { restablecerContrasena } from '@/cliente/api/sesion'
import { evaluarContrasena } from '@/modulos/acceso/datos/reglasContrasena'

const leerToken = () => (typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('token') || '')

/** Estado y envío de la contraseña nueva, con el token que llega en el enlace del correo. */
export function useRestablecerContrasena() {
  const [token] = useState(leerToken)
  const [clave, setClave] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [completado, setCompletado] = useState(false)

  const evaluacion = evaluarContrasena(clave, confirmacion)

  async function guardar(evento) {
    evento.preventDefault()
    if (!evaluacion.valida) return
    setCargando(true)
    setError('')
    try {
      await restablecerContrasena(token, clave)
      setCompletado(true)
    } catch (err) {
      setError(err.message || 'No pudimos guardar la contraseña. Es posible que el enlace haya vencido.')
    } finally {
      setCargando(false)
    }
  }

  return {
    tieneToken: Boolean(token), clave, setClave, confirmacion, setConfirmacion,
    evaluacion, cargando, error, completado, guardar,
  }
}
