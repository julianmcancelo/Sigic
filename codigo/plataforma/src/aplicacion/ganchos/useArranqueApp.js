'use client'
import { useState, useEffect } from 'react'
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'
import { obtenerEstadoConfiguracionInicial, obtenerAjustes } from '@/cliente/api/ajustes'
import { limpiarTokenSesion, guardarTokenSesion, obtenerTokenSesion } from '@/cliente/api/base'
import { validarSesionLocal } from '@/cliente/api/sesion'
import { obtenerEstadoLicenciaSeguridad, desbloquearConTarjetaNFC, autorizarDesafioLoginQrNfc } from '@/cliente/api/seguridad'

/**
 * Arranque de la aplicación: tarjeta NFC en la URL, licencia, configuración
 * inicial, validación de la sesión guardada, ceremonia activa, ajustes del
 * servidor y pausa del splash. Se ejecuta una sola vez al abrir.
 */
export function useArranqueApp({
  tokenURL,
  setAdminUser, setAdminActivo,
  setCeremoniaActiva,
  setEnMantenimiento, setAccesoOculto, setAccesoDirectoAdmin,
  setMostrarPresentacionInicial, setVistaLogin,
  setYaMostroSplashSesion,
}) {
  const [requiereSetup, setRequiereSetup] = useState(null)
  const [estadoLicenciaSeguridad, setEstadoLicenciaSeguridad] = useState(null)
  const [cargandoSetup, setCargandoSetup] = useState(true)

  useEffect(() => {
    async function inicializarApp() {
      const inicioCarga = Date.now()
      try {
        try {
          // Si el usuario abrio la plataforma acercando un Tag NFC (?nfc=SIGIC-NFC-v1...),
          // autorizar automaticamente el celular, desbloquear el sistema e iniciar sesion.
          if (typeof window !== 'undefined') {
            const paramsUrl = new URLSearchParams(window.location.search)
            let nfcParam = paramsUrl.get('nfc')
            if (nfcParam) {
              nfcParam = decodeURIComponent(nfcParam).trim()
            }
            if (nfcParam && nfcParam.includes('SIGIC-NFC-v1.')) {
              if (!nfcParam.startsWith('SIGIC-NFC-v1.')) {
                const idx = nfcParam.indexOf('SIGIC-NFC-v1.')
                nfcParam = nfcParam.substring(idx)
              }
              try {
                const resNfc = await desbloquearConTarjetaNFC(nfcParam, false)
                if (resNfc?.estado) {
                  setEstadoLicenciaSeguridad(resNfc.estado)
                }
                if (resNfc?.sesion?.token && resNfc?.sesion?.usuario) {
                  guardarTokenSesion(resNfc.sesion.token)
                  localStorage.setItem('sesion_admin', 'true')
                  localStorage.setItem('admin_user', JSON.stringify(resNfc.sesion.usuario))
                  setAdminUser(resNfc.sesion.usuario)
                  setAdminActivo(true)
                }
                const desafioPendiente = localStorage.getItem('sigic_pending_qr_nfc')
                if (desafioPendiente) {
                  try {
                    await autorizarDesafioLoginQrNfc({
                      challengeId: desafioPendiente,
                      tokenNfc: nfcParam,
                    })
                    localStorage.removeItem('sigic_pending_qr_nfc')
                  } catch (_) {}
                }
                // Si la URL traía un desafío explícito además del NFC, autorizarlo
                const desafioUrl = paramsUrl.get('qr_nfc') || paramsUrl.get('challenge')
                if (desafioUrl) {
                  try {
                    await autorizarDesafioLoginQrNfc({
                      challengeId: desafioUrl,
                      tokenNfc: nfcParam,
                    })
                  } catch (_) {}
                }
                window.history.replaceState({}, document.title, window.location.pathname)
              } catch (errNfc) {
                console.warn('No se pudo autorizar con el Tag NFC de la URL:', errNfc.message)
              }
            }
          }
          const lic = await obtenerEstadoLicenciaSeguridad()
          setEstadoLicenciaSeguridad(lic)
        } catch (_) {}
        const estado = await obtenerEstadoConfiguracionInicial()
        setRequiereSetup(estado.requiereConfiguracionInicial)
        
        if (!estado.requiereConfiguracionInicial) {
          // Handshake de sesión: validar si la sesión local guardada sigue vigente en el servidor
          const tokenActual = obtenerTokenSesion()
          const sesionAdminLocal = typeof window !== 'undefined' && localStorage.getItem('sesion_admin') === 'true'
          if (sesionAdminLocal && tokenActual) {
            try {
              const resSesion = await validarSesionLocal()
              if (resSesion?.usuario) {
                setAdminUser(resSesion.usuario)
                localStorage.setItem('admin_user', JSON.stringify(resSesion.usuario))
              }
            } catch (errSesion) {
              console.warn('La sesión guardada ya no es válida en el servidor tras el reinicio. Limpiando credenciales obsoletas.')
              localStorage.removeItem('sesion_admin')
              localStorage.removeItem('admin_user')
              limpiarTokenSesion()
              setAdminActivo(false)
              setAdminUser({ nombre: '', correo: '' })
            }
          }

          const c = await obtenerCeremoniaActiva()
          setCeremoniaActiva(c)

          try {
            const ajustesDb = await obtenerAjustes()
            if (ajustesDb) {
              if (ajustesDb.modo_mantenimiento) {
                const modoMant = ajustesDb.modo_mantenimiento.valor === 'true'
                setEnMantenimiento(modoMant)
                localStorage.setItem('modo_mantenimiento', modoMant.toString())
              }
              if (ajustesDb.acceso_oculto_egresado) {
                const oculto = ajustesDb.acceso_oculto_egresado.valor !== 'false'
                setAccesoOculto(oculto)
                localStorage.setItem('acceso_oculto_egresado', oculto.toString())
              }
              if (ajustesDb.acceso_directo_admin) {
                const directo = ajustesDb.acceso_directo_admin.valor !== 'false'
                setAccesoDirectoAdmin(directo)
                localStorage.setItem('acceso_directo_admin', directo.toString())
                if (!directo && window.location.pathname === '/admin') {
                  window.location.href = '/'
                }
              }
              if (ajustesDb.mostrar_presentacion_inicial) {
                const preferenciaLocalAnterior = localStorage.getItem('mostrar_presentacion_inicial')
                const mostrar = ajustesDb.mostrar_presentacion_inicial.valor !== 'false'
                setMostrarPresentacionInicial(mostrar)
                localStorage.setItem('mostrar_presentacion_inicial', mostrar.toString())
                if (window.location.pathname === '/' && !tokenURL) {
                  if (!mostrar) {
                    setVistaLogin('admin')
                  } else if (preferenciaLocalAnterior === 'false') {
                    setVistaLogin(null)
                  }
                }
              }
            }
          } catch (errAjustes) {
            console.warn("Error leyendo ajustes", errAjustes)
          }
        }
      } catch (e) {
        console.warn("No se pudo contactar al servidor para el estado inicial:", e.message)
      } finally {
        // Apertura inteligente: solo demora si es la primera vez que abre la sesión.
        // Si recarga con F5 o ya cargó previamente, no demora ni bloquea con splash.
        const yaVisto = typeof window !== 'undefined' && sessionStorage.getItem('sigic_splash_mostrado') === 'true'
        if (!yaVisto) {
          const esperaRestante = Math.max(0, 1000 - (Date.now() - inicioCarga))
          if (esperaRestante > 0) {
            await new Promise(resolve => setTimeout(resolve, esperaRestante))
          }
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('sigic_splash_mostrado', 'true')
            setYaMostroSplashSesion(true)
          }
        }
        setCargandoSetup(false)
      }
    }
    inicializarApp()
  }, [])

  return { requiereSetup, setRequiereSetup, estadoLicenciaSeguridad, setEstadoLicenciaSeguridad, cargandoSetup }
}
