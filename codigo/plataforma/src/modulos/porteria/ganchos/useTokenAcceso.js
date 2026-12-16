import { useState, useEffect } from 'react'
import { obtenerUsuarioToken } from '@/cliente/api/usuarios'

/**
 * Token de inicio de sesión para el pase QR de una persona.
 * El pase se monta de nuevo para cada persona, así que empieza cargando.
 * Si falla, avisa con alFallar (que además cierra el pase).
 */
export function useTokenAcceso(idPersona, alFallar) {
  const [token, setToken] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let vigente = true
    obtenerUsuarioToken(idPersona)
      .then((res) => { if (vigente) setToken(res.token) })
      .catch((err) => {
        console.error(err)
        if (vigente) alFallar('No se pudo preparar el código para conectar el celular.')
      })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [idPersona]) // eslint-disable-line react-hooks/exhaustive-deps -- alFallar cambia en cada render y sólo importa el actual

  return { token, cargando }
}
