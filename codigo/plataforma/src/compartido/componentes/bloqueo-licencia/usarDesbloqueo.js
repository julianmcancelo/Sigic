'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  activarSerialLicenciaCriptografica, desbloquearConTarjetaNFC, conmutarBloqueoSeguridad,
  crearDesafioLoginQrNfc, consultarEstadoDesafioQrNfc,
} from '@/cliente/api/seguridad'
import { guardarTokenSesion } from '@/cliente/api/base'
import { motivoDe } from './motivos'

const PAUSA_EXITO_MS = 1400

/** Saca el certificado SIGIC-NFC-v1 de un enlace (?nfc=…) o de un texto pegado. */
function extraerTokenNfc(texto) {
  let t = (texto || '').trim()
  if (t.includes('nfc=')) {
    try { t = new URL(t).searchParams.get('nfc') || t } catch {
      const partes = t.split('nfc=')
      if (partes[1]) t = decodeURIComponent(partes[1].split('&')[0])
    }
  }
  const i = t.indexOf('SIGIC-NFC-v1.')
  return i >= 0 ? t.substring(i) : ''
}

/**
 * Estados: 'pidiendo' (formulario) → 'verificando' → 'listo' (animación y entra)
 * o 'licencia' (el código sirvió, pero la licencia sigue inválida).
 */
export function usarDesbloqueo({ onDesbloqueado, onLoginExitoso }) {
  const [metodo, setMetodo] = useState('codigo')
  const [fase, setFase] = useState('pidiendo')
  const [error, setError] = useState('')
  const [quien, setQuien] = useState('')
  const [problemaLicencia, setProblemaLicencia] = useState(null)
  const [desafioQr, setDesafioQr] = useState(null)
  const [leyendoNfc, setLeyendoNfc] = useState(false)
  const temporizador = useRef(null)

  useEffect(() => () => window.clearTimeout(temporizador.current), [])

  const elegirMetodo = (m) => { setError(''); setMetodo(m) }

  /** Resultado de cualquier método: sólo entra si el servidor dice que ya no está bloqueado. */
  const resolver = useCallback((estado, usuario) => {
    if (estado?.bloqueado) {
      setProblemaLicencia(motivoDe(estado))
      setFase('licencia')
      setMetodo('licencia')
      return
    }
    setQuien(usuario?.nombre || '')
    setFase('listo')
    temporizador.current = window.setTimeout(() => {
      if (usuario && onLoginExitoso) onLoginExitoso(usuario)
      onDesbloqueado?.(estado || { bloqueado: false, valida: true })
    }, PAUSA_EXITO_MS)
  }, [onDesbloqueado, onLoginExitoso])

  const probar = async (accion, mensajeError) => {
    setError('')
    setFase('verificando')
    try {
      await accion()
    } catch (e) {
      setFase('pidiendo')
      setError(e?.message || mensajeError)
    }
  }

  const desbloquearConCodigo = (codigo) => {
    if (codigo.trim().length < 6) { setError('Escribí tu código personal o los 6 números de tu celular.'); return }
    return probar(async () => {
      const res = await conmutarBloqueoSeguridad({ bloquear: false, codigoTotp: codigo.trim() })
      resolver(res.estado)
    }, 'El código no es correcto.')
  }

  const activarLicencia = (serial) => {
    if (!serial.trim().startsWith('SIGIC-LIC-v1.')) { setError('La licencia tiene que empezar con SIGIC-LIC-v1.'); return }
    return probar(async () => {
      const res = await activarSerialLicenciaCriptografica(serial.trim())
      resolver(res.estado)
    }, 'La licencia no es válida.')
  }

  const iniciarSesionConTarjeta = async (res) => {
    const usuario = res?.sesion?.usuario || {
      nombre: res?.datosLlave?.propietario || 'Autoridad SiGIC',
      correo: res?.datosLlave?.correo || '', email: res?.datosLlave?.correo || '',
      rol: res?.datosLlave?.rol || 'SUPER_ADMIN',
    }
    if (res?.sesion?.token) {
      guardarTokenSesion(res.sesion.token)
      localStorage.setItem('sesion_admin', 'true')
      localStorage.setItem('admin_user', JSON.stringify(usuario))
    }
    resolver(res.estado || { bloqueado: false, valida: true }, res?.sesion?.token ? usuario : null)
  }

  const desbloquearConTarjeta = (texto) => {
    const token = extraerTokenNfc(texto)
    if (!token) { setError('Ese enlace no trae una tarjeta SiGIC válida.'); return }
    return probar(async () => iniciarSesionConTarjeta(await desbloquearConTarjetaNFC(token, false)), 'No se pudo verificar la tarjeta.')
  }

  const leerTarjetaEnEsteEquipo = async () => {
    setError('')
    if (!('NDEFReader' in window)) {
      setError('Este navegador no lee tarjetas. Usá el QR con tu celular o pegá el enlace de la tarjeta.')
      return
    }
    try {
      setLeyendoNfc(true)
      const lector = new window.NDEFReader()
      await lector.scan()
      lector.onreading = (ev) => {
        const dec = new TextDecoder()
        for (const r of ev.message.records) {
          const texto = dec.decode(r.data)
          if (texto.includes('SIGIC-NFC-v1.') || texto.includes('nfc=')) { setLeyendoNfc(false); desbloquearConTarjeta(texto); return }
        }
        setLeyendoNfc(false)
        setError('Esa tarjeta no es de SiGIC.')
      }
    } catch (e) {
      setLeyendoNfc(false)
      setError(e?.message || 'No se pudo iniciar el lector.')
    }
  }

  // QR para autorizar con la tarjeta desde el celular.
  useEffect(() => {
    if (metodo !== 'tarjeta') return undefined
    let cancelado = false
    crearDesafioLoginQrNfc(window.location.origin).then((r) => { if (!cancelado) setDesafioQr(r) }).catch(() => {})
    return () => { cancelado = true }
  }, [metodo])

  useEffect(() => {
    if (metodo !== 'tarjeta' || !desafioQr?.challengeId || fase !== 'pidiendo') return undefined
    let cancelado = false
    const id = window.setInterval(async () => {
      try {
        const r = await consultarEstadoDesafioQrNfc(desafioQr.challengeId)
        if (cancelado || r.estado !== 'AUTORIZADO' || !r.sesion?.token || !r.sesion?.usuario) return
        window.clearInterval(id)
        guardarTokenSesion(r.sesion.token)
        localStorage.setItem('sesion_admin', 'true')
        localStorage.setItem('admin_user', JSON.stringify(r.sesion.usuario))
        resolver({ bloqueado: false, valida: true }, r.sesion.usuario)
      } catch { /* sigue esperando */ }
    }, 1700)
    return () => { cancelado = true; window.clearInterval(id) }
  }, [metodo, desafioQr?.challengeId, fase, resolver])

  return {
    metodo, elegirMetodo, fase, error, quien, problemaLicencia, desafioQr, leyendoNfc,
    desbloquearConCodigo, activarLicencia, desbloquearConTarjeta, leerTarjetaEnEsteEquipo,
  }
}
