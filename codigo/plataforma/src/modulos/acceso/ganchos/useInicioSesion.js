import { useEffect, useState } from 'react'
import { iniciarSesionAdmin, solicitarRestablecimientoContrasena } from '@/cliente/api/sesion'
import { validarFormularioLogin } from '@/modulos/acceso/validar-formulario-inicio-sesion'

const CLAVE_CORREO_RECORDADO = 'sigic_correo_recordado' // no renombrar: ya está guardada en los navegadores

const correoGuardado = () => (typeof window !== 'undefined' ? localStorage.getItem(CLAVE_CORREO_RECORDADO) || '' : '')

/** Estado y acciones del inicio de sesión del personal y de la recuperación de clave. */
export function useInicioSesion({ onInicioSesionExitoso }) {
  const [formulario, setFormulario] = useState(() => ({ correo: correoGuardado(), clave: '' }))
  const [recordarCorreo, setRecordarCorreo] = useState(() => Boolean(correoGuardado()))
  const [errores, setErrores] = useState({})
  const [mensajeEstado, setMensajeEstado] = useState('')
  const [bloqMayus, setBloqMayus] = useState(false)
  const [bloqueoSegundos, setBloqueoSegundos] = useState(0)
  const [verificado, setVerificado] = useState(false)
  const [cargando, setCargando] = useState(false)

  const [recuperandoClave, setRecuperandoClave] = useState(false)
  const [correoRecuperacion, setCorreoRecuperacion] = useState('')
  const [enviandoRecuperacion, setEnviandoRecuperacion] = useState(false)
  const [recuperacionEnviada, setRecuperacionEnviada] = useState(false)
  const [errorRecuperacion, setErrorRecuperacion] = useState('')

  // Cuenta regresiva cuando el servidor bloquea por demasiados intentos.
  useEffect(() => {
    if (bloqueoSegundos <= 0) return undefined
    const temporizador = window.setInterval(() => setBloqueoSegundos((valor) => Math.max(0, valor - 1)), 1000)
    return () => window.clearInterval(temporizador)
  }, [bloqueoSegundos])

  function cambiarCampo(evento) {
    const { name, value } = evento.target
    setFormulario((previo) => ({ ...previo, [name]: value }))
    setErrores((previo) => ({ ...previo, [name]: '' }))
  }

  const revisarMayusculas = (evento) => setBloqMayus(evento.getModifierState('CapsLock'))

  async function ingresar(evento) {
    evento.preventDefault()
    const nuevosErrores = validarFormularioLogin(formulario)
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      setMensajeEstado('Revisá los campos marcados.')
      return
    }

    setCargando(true)
    setVerificado(false)
    setMensajeEstado('')
    try {
      const respuesta = await iniciarSesionAdmin(formulario.correo, formulario.clave)
      setErrores({})
      setVerificado(true)
      setMensajeEstado('Listo. Abriendo tu panel…')
      if (recordarCorreo) localStorage.setItem(CLAVE_CORREO_RECORDADO, formulario.correo.trim().toLowerCase())
      else localStorage.removeItem(CLAVE_CORREO_RECORDADO)
      await new Promise((resolver) => window.setTimeout(resolver, 450))
      onInicioSesionExitoso({
        nombre: respuesta.usuario.nombre,
        correo: respuesta.usuario.email,
        id: respuesta.usuario.id,
        rol: respuesta.usuario.rol,
      })
    } catch (error) {
      setErrores({ clave: error.message })
      setMensajeEstado('No pudimos ingresar con esos datos.')
      if (error.segundosRestantes) setBloqueoSegundos(error.segundosRestantes)
    } finally {
      setCargando(false)
    }
  }

  function abrirRecuperacion() {
    setCorreoRecuperacion(formulario.correo)
    setErrorRecuperacion('')
    setRecuperacionEnviada(false)
    setRecuperandoClave(true)
  }

  async function pedirEnlace(evento) {
    evento.preventDefault()
    setEnviandoRecuperacion(true)
    setErrorRecuperacion('')
    try {
      await solicitarRestablecimientoContrasena(correoRecuperacion)
      setRecuperacionEnviada(true)
    } catch (error) {
      setErrorRecuperacion(error.message || 'No pudimos enviar el enlace.')
    } finally {
      setEnviandoRecuperacion(false)
    }
  }

  return {
    formulario, cambiarCampo, errores, mensajeEstado, verificado, cargando, bloqueoSegundos,
    recordarCorreo, setRecordarCorreo, bloqMayus, revisarMayusculas, quitarMayusculas: () => setBloqMayus(false),
    ingresar,
    recuperandoClave, abrirRecuperacion, cerrarRecuperacion: () => setRecuperandoClave(false),
    correoRecuperacion, setCorreoRecuperacion, enviandoRecuperacion, recuperacionEnviada, errorRecuperacion, pedirEnlace,
  }
}

/** «2:05» para la cuenta regresiva del bloqueo. */
export function formatearEspera(segundos) {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
}
