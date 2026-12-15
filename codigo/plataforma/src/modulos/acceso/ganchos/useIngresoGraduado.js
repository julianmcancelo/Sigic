import { useEffect, useRef, useState } from 'react'
import { solicitarOTP, verificarOTP } from '@/cliente/api/graduados'

const VIGENCIA_POR_DEFECTO = 600 // 10 minutos

/** «02:05» para los temporizadores. */
export function formatearTiempo(segundos) {
  return `${String(Math.floor(segundos / 60)).padStart(2, '0')}:${String(segundos % 60).padStart(2, '0')}`
}

function useCuentaRegresiva(activa, segundos, setSegundos) {
  useEffect(() => {
    if (!activa || segundos <= 0) return undefined
    const intervalo = setInterval(() => setSegundos((previo) => Math.max(0, previo - 1)), 1000)
    return () => clearInterval(intervalo)
  }, [activa, segundos, setSegundos])
}

/** Ingreso del graduado: pedir un código con correo o DNI y verificarlo. */
export function useIngresoGraduado({ emailInicial = '', onLoginExitoso }) {
  const [identificador, setIdentificador] = useState(emailInicial)
  const [tipoAcceso, setTipoAcceso] = useState('correo')
  const [codigo, setCodigoCrudo] = useState('')
  const [paso, setPaso] = useState(1) // 1: identificarse, 2: código
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [mensajeEnvio, setMensajeEnvio] = useState('')
  const [tiempoRestante, setTiempoRestante] = useState(VIGENCIA_POR_DEFECTO)
  const [tiempoReintento, setTiempoReintento] = useState(0)
  const [inscripciones, setInscripciones] = useState([])
  const [inscripcionSeleccionada, setInscripcionSeleccionada] = useState(null)

  useCuentaRegresiva(paso === 2, tiempoRestante, setTiempoRestante)
  useCuentaRegresiva(true, tiempoReintento, setTiempoReintento)

  const identificadorValido = tipoAcceso === 'correo'
    ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identificador.trim())
    : /^\d{7,10}$/.test(identificador.replace(/\D/g, ''))

  async function pedirCodigo(evento) {
    if (evento) evento.preventDefault()
    if (!identificador.trim()) return
    setCargando(true)
    setError('')
    try {
      const respuesta = await solicitarOTP(identificador, inscripcionSeleccionada)
      if (respuesta.requiereSeleccion) {
        setInscripciones(respuesta.inscripciones || [])
        setInscripcionSeleccionada(null)
        return
      }
      setInscripcionSeleccionada(respuesta.inscripcionId || inscripcionSeleccionada)
      setPaso(2)
      setTiempoRestante(respuesta.expiraEnSegundos || VIGENCIA_POR_DEFECTO)
      setMensajeEnvio(`Te mandamos el código a ${respuesta.destino || 'tu correo registrado'}.`)
    } catch (err) {
      setError(err.message)
      if (err.segundosRestantes) setTiempoReintento(err.segundosRestantes)
    } finally {
      setCargando(false)
    }
  }

  // Si llega con el correo cargado (desde un enlace), pide el código una sola vez.
  const pedidoAutomatico = useRef(false)
  useEffect(() => {
    if (!emailInicial || pedidoAutomatico.current) return
    pedidoAutomatico.current = true
    pedirCodigo()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailInicial])

  async function verificarCodigo(evento) {
    if (evento) evento.preventDefault()
    if (codigo.length !== 6) return
    setCargando(true)
    setError('')
    try {
      const datos = await verificarOTP(identificador, codigo, inscripcionSeleccionada)
      const graduado = datos.egresado || datos.usuario
      onLoginExitoso({ ...graduado, historial: datos.historial || [] })
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  function limpiarInscripciones() {
    setInscripciones([])
    setInscripcionSeleccionada(null)
  }

  function cambiarTipoAcceso(tipo) {
    setTipoAcceso(tipo)
    setIdentificador('')
    setError('')
    setTiempoReintento(0)
    limpiarInscripciones()
  }

  function cambiarIdentificador(evento) {
    const valor = tipoAcceso === 'dni' ? evento.target.value.replace(/\D/g, '').slice(0, 10) : evento.target.value
    setIdentificador(valor)
    limpiarInscripciones()
    if (error) setError('')
  }

  function elegirInscripcion(id) {
    setInscripcionSeleccionada(id)
    setError('')
  }

  function reintentarTrasInasistencia() {
    setIdentificador('')
    setError('')
    limpiarInscripciones()
  }

  function volverAlPrimerPaso() {
    setPaso(1)
    setTiempoRestante(VIGENCIA_POR_DEFECTO)
    setError('')
    setCodigoCrudo('')
    setMensajeEnvio('')
    limpiarInscripciones()
  }

  return {
    paso, cargando, error, mensajeEnvio,
    tipoAcceso, cambiarTipoAcceso, identificador, cambiarIdentificador, identificadorValido,
    inscripciones, inscripcionSeleccionada, elegirInscripcion,
    tiempoReintento, tiempoRestante, pedirCodigo, reintentarTrasInasistencia,
    codigo, cambiarCodigo: (valor) => setCodigoCrudo(valor.replace(/\D/g, '').slice(0, 6)),
    verificarCodigo, volverAlPrimerPaso,
    esInasistencia: paso === 1 && Boolean(error) && error.includes('inasistencia') && inscripciones.length === 0,
  }
}
