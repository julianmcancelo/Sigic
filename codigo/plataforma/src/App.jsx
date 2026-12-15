/**
 * App.jsx - Componente Principal (Orquestador).
 * Controla todas las sesiones (Admin y Graduado) y decide qué pantalla mostrar
 * basándose en el estado de autenticación, la URL y el flujo de trabajo del graduado.
 * 
 * Flujo del graduado:
 * 1. Inicia sesión → Si estado es PENDIENTE → PantallaAceptacion
 * 2. Si acepta → PanelGraduado (cargar invitados, elegir entregadores)
 * 3. Si rechaza → Inhabilitado, se cierra sesión automáticamente
 */
import React, { useState, useEffect, useRef } from 'react'
import { Info } from 'lucide-react'

import { ModalAcercaDe } from '@/compartido/componentes/ModalAcercaDe'
import { ModalActualizarSigic } from '@/compartido/componentes/ModalActualizarSigic'
import { aplicarTemaGlobal, obtenerTemaActual } from '@/compartido/datos/fondos-pantalla'

// Importación de Páginas
import { PaginaInicioSesion } from '@/modulos/acceso/PaginaInicioSesion'
import { FormularioInicioSesion } from '@/modulos/acceso/FormularioInicioSesion'
import { PanelGraduado } from '@/modulos/portal-graduado/PanelGraduado'
import { HistorialGraduado } from '@/modulos/portal-graduado/HistorialGraduado'
import { InicioSesionGraduado } from '@/modulos/acceso/InicioSesionGraduado'
import { PantallaSeleccionAcceso } from '@/modulos/acceso/PantallaSeleccionAcceso'
import { AsistenteConfiguracionInicial } from '@/modulos/configuracion-inicial/AsistenteConfiguracionInicial'
import { PantallaAceptacion } from '@/modulos/portal-graduado/PantallaAceptacion'
import { ManualUsuarioWeb } from '@/modulos/manual/ManualUsuarioWeb'
import { PortalInstitucionalBeltran } from '@/modulos/portal-institucional/PortalInstitucionalBeltran'
import { SugerenciaFlotantePaso } from '@/compartido/componentes/SugerenciaFlotantePaso'
import { MarcoAdministrativo } from '@/compartido/marco/MarcoAdministrativo'
import { AccesoDenegado } from '@/compartido/componentes/AccesoDenegado'
import { ID_MODULO_INICIO, MODULOS_DEL_MENU, obtenerModulo } from '@/modulos/registro'


// Componentes Globales
import { PantallaCargaInicial } from '@/compartido/componentes/PantallaCargaInicial'
import { MenuInicio } from '@/compartido/componentes/MenuInicio'
import PantallaBloqueoLicencia from '@/compartido/componentes/PantallaBloqueoLicencia'
import PantallaPuenteQrNfcMovil from '@/compartido/componentes/PantallaPuenteQrNfcMovil'
import { obtenerVistaInicial, puedeAccederVista, esPorteria, esAdministrativo } from '@/compartido/permisos'
import { normalizarCorreoInstitucional } from '@/compartido/datos/correo'
import { EscritorioSigic } from '@/modulos/escritorio/EscritorioSigic'

// Servicios
import { validarToken, responderInvitacion } from '@/cliente/api/graduados'
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'
import { obtenerEstadoConfiguracionInicial, obtenerAjustes, actualizarAjuste } from '@/cliente/api/ajustes'
import { limpiarTokenSesion, guardarTokenSesion, obtenerTokenSesion } from '@/cliente/api/base'
import { cerrarSesionServidor, validarSesionLocal } from '@/cliente/api/sesion'
import { obtenerEstadoLicenciaSeguridad, desbloquearConTarjetaNFC, autorizarDesafioLoginQrNfc } from '@/cliente/api/seguridad'


function App() {
  useEffect(() => {
    if (!window.__TAURI_INTERNALS__) return
    import('@tauri-apps/plugin-updater').then(async ({ check }) => {
      const actualizacion = await check()
      if (!actualizacion || !window.confirm(`Hay una actualización de SiGIC Escritorio disponible (${actualizacion.version}).\n\n¿Deseás descargarla e instalarla ahora?`)) return
      await actualizacion.downloadAndInstall()
    }).catch(() => {})
  }, [])
  // ─── 0. DETECCIÓN DE CONTEXTO (URL) ───
  const [tokenURL, setTokenURL] = useState(
    () => typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('token') : null
  )
  const [qrNfcChallengeURL, setQrNfcChallengeURL] = useState(
    () => {
      if (typeof window === 'undefined') return null
      const params = new URLSearchParams(window.location.search)
      return params.get('qr_nfc') || params.get('challenge') || null
    }
  )
  const [esModoPreview, setEsModoPreview] = useState(() => {
    if (typeof window === 'undefined') return false
    const params = new URLSearchParams(window.location.search)
    return params.get('vista') === 'preview' || 
           params.get('admin_preview') === '1' ||
           Boolean(sessionStorage.getItem('sigic_admin_preview'))
  })
  const [datosToken, setDatosToken] = useState(null)
  const [errorToken, setErrorToken] = useState(null)
  const [validandoToken, setValidandoToken] = useState(!!tokenURL)

  // ─── 1. SESIÓN DE ADMINISTRADOR ───
  const [adminActivo, setAdminActivo] = useState(() => {
    if (typeof window === 'undefined') return false
    const params = new URLSearchParams(window.location.search)
    const adminToken = params.get('admin_token')
    if (adminToken) {
      guardarTokenSesion(adminToken)
      localStorage.setItem('sesion_admin', 'true')
      return true
    }
    return localStorage.getItem('sesion_admin') === 'true'
  })
  const [adminUser, setAdminUser] = useState(
    () => {
      if (typeof window === 'undefined') return { nombre: '', correo: '' }
      const usuario = JSON.parse(localStorage.getItem('admin_user') || 'null')
      if (usuario?.correo) {
        const actualizado = { ...usuario, correo: normalizarCorreoInstitucional(usuario.correo) }
        localStorage.setItem('admin_user', JSON.stringify(actualizado))
        return actualizado
      }
      return usuario ?? { nombre: '', correo: '' }
    },
  )

  // ─── 2. SESIÓN DE GRADUADO (OTP) ───
  const [graduadoActivo, setGraduadoActivo] = useState(
    () => {
      if (typeof window === 'undefined') return false
      return localStorage.getItem('sesion_graduado') === 'true' || Boolean(sessionStorage.getItem('preview_graduado_usuario'))
    }
  )
  const [graduadoUsuario, setGraduadoUsuario] = useState(
    () => {
      if (typeof window === 'undefined') return null
      const preview = sessionStorage.getItem('preview_graduado_usuario')
      if (preview) {
        try { return JSON.parse(preview) } catch (_) {}
      }
      return JSON.parse(localStorage.getItem('graduado_usuario') || 'null')
    }
  )

  // ─── 3. ESTADO DE NAVEGACIÓN Y DISEÑO ───
  const [estiloInterfaz, setEstiloInterfaz] = useState('dashboard')

  const cambiarEstiloInterfaz = (nuevoEstilo) => {
    setEstiloInterfaz(nuevoEstilo)
    if (typeof window !== 'undefined') {
      localStorage.setItem('sigic_estilo_interfaz', nuevoEstilo)
    }
  }

  const [pantallaAdmin, setPantallaAdmin] = useState(() => {
    if (typeof window !== 'undefined') {
      const moduloSolicitado = new URLSearchParams(window.location.search).get('modulo')
      if (moduloSolicitado && /^[a-z-]+$/.test(moduloSolicitado)) {
        return moduloSolicitado
      }
      try {
        const u = JSON.parse(localStorage.getItem('admin_user') || 'null');
        const estilo = localStorage.getItem('sigic_estilo_interfaz') || 'dashboard';
        if (estilo === 'escritorio' && u?.rol === 'ADMINISTRATIVO' && esAdministrativo(u)) {
          return 'centro-control';
        }
        if (u && (u.rol === 'PORTERIA' || u.rol === 'SEGURIDAD')) {
          return 'control-ingreso';
        }
      } catch (e) {
        // Ignorar
      }
    }
    return 'bienvenida';
  })

    useEffect(() => {
    if (!adminActivo || !adminUser) return
    if (!puedeAccederVista(adminUser, pantallaAdmin)) {
      setPantallaAdmin(obtenerVistaInicial(adminUser))
    }
  }, [adminActivo, adminUser, pantallaAdmin])



  const [vistaLogin, setVistaLogin] = useState(() => {
    const p = window.location.pathname
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
    if (p === '/landing' || p === '/evento' || p === '/nerd' || params?.get('vista') === 'landing') return 'landing'
    if (p === '/manual') return 'manual'
    if (p === '/admin') {
      if (typeof window !== 'undefined' && localStorage.getItem('acceso_directo_admin') === 'false') {
        return null
      }
      return 'admin'
    }
    if (p === '/egresado' || p === '/graduado' || p === '/carga') return 'graduado'
    return null
  })

  const [ceremoniaActiva, setCeremoniaActiva] = useState(null)
  const [menuInicioGlobalAbierto, setMenuInicioGlobalAbierto] = useState(false)
  const [mostrarModalActualizar, setMostrarModalActualizar] = useState(false)
  const [mostrarModalLoginActualizacion, setMostrarModalLoginActualizacion] = useState(false)
  const [mostrarModalAcercaDeGlobal, setMostrarModalAcercaDeGlobal] = useState(false)

  // Escuchar eventos globales de Ctrl+K y apertura de menú en cualquier pantalla
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setMenuInicioGlobalAbierto(abierto => !abierto)
      }
    }
    const handleAbrirMenu = () => setMenuInicioGlobalAbierto(abierto => !abierto)
    const handleSolicitarActualizador = () => {
      if (adminActivoRef.current || localStorage.getItem('sesion_admin') === 'true') {
        setMostrarModalActualizar(true)
      } else {
        setMostrarModalLoginActualizacion(true)
      }
    }
    window.addEventListener('sigic-solicitar-actualizador', handleSolicitarActualizador)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('sigic-abrir-menu', handleAbrirMenu)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('sigic-abrir-menu', handleAbrirMenu)
      window.removeEventListener('sigic-solicitar-actualizador', handleSolicitarActualizador)
    }
  }, [])

  const [fondoIdGlobal, setFondoIdGlobal] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('sigic_fondo') || 'beltran' : 'beltran'))
  const [cuadriculaActivaGlobal, setCuadriculaActivaGlobal] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('sigic_cuadricula') !== 'false' : true))
  const [marcaAguaActivaGlobal, setMarcaAguaActivaGlobal] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('sigic_marca_agua') !== 'false' : true))

  // Sincronización reactiva del tema en toda la aplicación
  useEffect(() => {
    aplicarTemaGlobal(fondoIdGlobal)

    const handleFondo = (e) => {
      if (e.detail) {
        setFondoIdGlobal(e.detail)
        aplicarTemaGlobal(e.detail)
      }
    }
    const handleCuadricula = (e) => {
      if (typeof e.detail === 'boolean') setCuadriculaActivaGlobal(e.detail)
    }
    const handleMarcaAgua = (e) => {
      if (typeof e.detail === 'boolean') setMarcaAguaActivaGlobal(e.detail)
    }

    window.addEventListener('sigic-fondo-cambiado', handleFondo)
    window.addEventListener('sigic-cuadricula-cambiada', handleCuadricula)
    window.addEventListener('sigic-marca-agua-cambiada', handleMarcaAgua)
    return () => {
      window.removeEventListener('sigic-fondo-cambiado', handleFondo)
      window.removeEventListener('sigic-cuadricula-cambiada', handleCuadricula)
      window.removeEventListener('sigic-marca-agua-cambiada', handleMarcaAgua)
    }
  }, [fondoIdGlobal])

  const temaConfigGlobal = obtenerTemaActual(fondoIdGlobal)

  async function sincronizarEntornoCeremonia() {
    const ceremonia = await obtenerCeremoniaActiva()
    setCeremoniaActiva(ceremonia)
    window.dispatchEvent(new CustomEvent('sigic-ceremonia-cambiada', { detail: ceremonia }))
    return ceremonia
  }
  
  // ─── 3.0 ESTADO DE CONFIGURACIÓN INICIAL (SETUP) ───
  const [requiereSetup, setRequiereSetup] = useState(null)
  const [estadoLicenciaSeguridad, setEstadoLicenciaSeguridad] = useState(null)
  const [cargandoSetup, setCargandoSetup] = useState(true)
  const [yaMostroSplashSesion, setYaMostroSplashSesion] = useState(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('sigic_splash_mostrado') === 'true'
    }
    return false
  })

  const [mostrarPresentacionInicial, setMostrarPresentacionInicial] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('mostrar_presentacion_inicial') !== 'false'
    }
    return true
  })

  const [enMantenimiento, setEnMantenimiento] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('modo_mantenimiento') === 'true'
    }
    return false
  })

  const [accesoOculto, setAccesoOculto] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('acceso_oculto_egresado') !== 'false'
    }
    return true
  })

  const [accesoDirectoAdmin, setAccesoDirectoAdmin] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('acceso_directo_admin') !== 'false'
    }
    return true
  })

  function toggleMantenimiento() {
    const nuevo = !enMantenimiento
    setEnMantenimiento(nuevo)
    localStorage.setItem('modo_mantenimiento', nuevo.toString())
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sigic-mantenimiento-cambiado', { detail: nuevo }))
    }
    actualizarAjuste('modo_mantenimiento', nuevo.toString()).catch(err => {
      console.warn("Error guardando modo mantenimiento", err)
    })
  }

  // Sincronizar cambios en tiempo real del modo mantenimiento desde el manual o ajustes
  useEffect(() => {
    const sincronizarMantenimiento = (evento) => {
      if (evento && typeof evento.detail === 'boolean') {
        setEnMantenimiento(evento.detail)
      } else if (typeof window !== 'undefined') {
        setEnMantenimiento(localStorage.getItem('modo_mantenimiento') === 'true')
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('sigic-mantenimiento-cambiado', sincronizarMantenimiento)
      window.addEventListener('storage', sincronizarMantenimiento)
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('sigic-mantenimiento-cambiado', sincronizarMantenimiento)
        window.removeEventListener('storage', sincronizarMantenimiento)
      }
    }
  }, [])

  // Refs para evitar stale closures en el interceptor global
  const adminActivoRef = useRef(adminActivo)
  const graduadoActivoRef = useRef(graduadoActivo)
  
  useEffect(() => {
    adminActivoRef.current = adminActivo
  }, [adminActivo])
  
  useEffect(() => {
    graduadoActivoRef.current = graduadoActivo
  }, [graduadoActivo])

  // Sincronizar sesiones entre pestañas de forma activa
  useEffect(() => {
    const sincronizarPestanas = (e) => {
      if (e.key === 'sesion_admin') {
        const nuevoEstado = e.newValue === 'true'
        setAdminActivo(nuevoEstado)
        if (!nuevoEstado) setAdminUser({ nombre: '', correo: '' })
      }
      if (e.key === 'sesion_graduado') {
        // Si esta pestaña tiene una sesión de admin activa, ignoramos para no cerrarle la sesión al admin
        if (adminActivoRef.current || localStorage.getItem('sesion_admin') === 'true') {
          return
        }
        const nuevoEstado = e.newValue === 'true'
        setGraduadoActivo(nuevoEstado)
        if (!nuevoEstado) setGraduadoUsuario(null)
      }
      if (e.key === 'admin_user') {
        setAdminUser(e.newValue ? JSON.parse(e.newValue) : { nombre: '', correo: '' })
      }
      if (e.key === 'graduado_usuario') {
        // Si esta pestaña tiene sesión de admin activa, ignoramos
        if (adminActivoRef.current || localStorage.getItem('sesion_admin') === 'true') {
          return
        }
        setGraduadoUsuario(e.newValue ? JSON.parse(e.newValue) : null)
      }
      if (e.key === 'mostrar_presentacion_inicial') {
        const mostrar = e.newValue !== 'false'
        setMostrarPresentacionInicial(mostrar)
        if (!mostrar) setVistaLogin('admin')
      }
    }
    window.addEventListener('storage', sincronizarPestanas)
    return () => window.removeEventListener('storage', sincronizarPestanas)
  }, [])

  useEffect(() => {
    const aplicarPresentacion = (evento) => {
      const mostrar = evento.detail?.mostrar !== false
      setMostrarPresentacionInicial(mostrar)
      if (!mostrar) setVistaLogin('admin')
    }
    window.addEventListener('sigic-presentacion-cambiada', aplicarPresentacion)
    return () => window.removeEventListener('sigic-presentacion-cambiada', aplicarPresentacion)
  }, [])

  // Sincronizar estado inicial y ceremonia activa al iniciar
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

  // ─── 3.0.1 INTERCEPTOR DE 401 Y SESIÓN EXPIRADA ───
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.__fetch_interceptado) {
      window.__fetch_interceptado = true
      const originalFetch = window.fetch
      window.fetch = async function (...args) {
        const urlParam = args[0]
        let url = ''
        if (typeof urlParam === 'string') {
          url = urlParam
        } else if (urlParam && typeof urlParam === 'object') {
          url = urlParam.url || ''
        }

        const response = await originalFetch(...args)
        
        const esRutaAuth = url.includes('/verificar-otp') || 
                           url.includes('/auth/') || 
                           url.includes('/egresados/token/') ||
                           url.includes('/solicitar-otp')

        const token = obtenerTokenSesion()

        if (token && (response.status === 401 || response.status === 403) && !esRutaAuth) {
          // No cerrar la sesión si el admin está en modo preview del egresado
          const esAdminPreview = sessionStorage.getItem('sigic_admin_preview') === '1'
          if (!esAdminPreview) {
            window.dispatchEvent(new CustomEvent('sigic-desautorizado'))
          }
        }
        return response;
      }
    }

    const manejarDesautorizado = () => {
      console.warn('La sesión expiró o ya no tiene autorización. Cerrando el acceso actual...')
      if (adminActivoRef.current) cerrarSesionAdmin()
      if (graduadoActivoRef.current) cerrarSesionGraduado()
    }


    window.addEventListener('sigic-desautorizado', manejarDesautorizado)
    return () => {
      window.removeEventListener('sigic-desautorizado', manejarDesautorizado)
    }
  }, [])

  // Las inscripciones rechazadas o finalizadas conservan acceso de consulta.
  useEffect(() => {
    if (graduadoActivo && graduadoUsuario && !['PENDIENTE', 'ACEPTADO', 'CONFIRMADO', 'RECHAZADO'].includes(graduadoUsuario.estado)) {
      cerrarSesionGraduado()
    }
  }, [graduadoActivo, graduadoUsuario])


  // Limpiar cualquier sesión previa si ingresamos por URL con un token
  useEffect(() => {
    if (tokenURL) {
      const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
      const esAdmin = typeof window !== 'undefined' && localStorage.getItem('sesion_admin') === 'true'
      const esPreview = params?.get('vista') === 'preview' || 
                        params?.get('admin_preview') === '1' || 
                        esAdmin || 
                        esModoPreview

      if (esPreview) {
        setEsModoPreview(true)
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('sigic_admin_preview', '1')
        }
        console.log("Acceso a token en modo vista previa de administración: preservando sesión de admin.")
      } else {
        console.log("Detectado token de acceso en URL. Limpiando sesiones previas para evitar conflictos...")
        localStorage.removeItem('sesion_admin')
        localStorage.removeItem('admin_user')
        setAdminActivo(false)
        setAdminUser({ nombre: '', correo: '' })
        limpiarTokenSesion()
      }
      
      // Siempre aislamos el estado previo del graduado
      setGraduadoActivo(false)
      setGraduadoUsuario(null)
    }
  }, [tokenURL, esModoPreview])

  // ─── 3.1 VALIDACIÓN DE TOKEN ───
  useEffect(() => {
    async function validar() {
      if (!tokenURL) return
      
      setValidandoToken(true)
      try {
        // En modo preview de admin, guardar el JWT real antes de que validarToken lo sobrescriba
        const esAdmin = typeof window !== 'undefined' && localStorage.getItem('sesion_admin') === 'true'
        const tokenAdminActual = esAdmin ? obtenerTokenSesion() : null

        const datos = await validarToken(tokenURL)

        // El portal usa la sesión del graduado recién validada. El token anterior
        // se reserva exclusivamente para volver a la administración al cerrar.
        if (tokenAdminActual) {
          sessionStorage.setItem('sigic_admin_token_backup', tokenAdminActual)
        }

        setDatosToken(datos)
        // El token personal incluido en la invitación ya fue validado por el
        // servidor y genera una sesión segura. Abrimos directamente la decisión
        // de asistencia, sin pedir un segundo inicio de sesión por OTP.
        manejarLoginGraduadoExitoso(datos.egresado)
      } catch (err) {
        console.error("Token inválido:", err.message)
        setErrorToken(err.message || 'Este link de invitación ya no es válido o está mal escrito.')
      } finally {
        setValidandoToken(false)
      }
    }
    validar()
  }, [tokenURL])

  // Escucha eventos globales para cambiar de vista
  useEffect(() => {
    const manejarNav = () => setVistaLogin('graduado')
    const manejarManual = () => setVistaLogin('manual')
    window.addEventListener('ir-a-login-egresado', manejarNav)
    window.addEventListener('ir-a-manual', manejarManual)
    return () => {
      window.removeEventListener('ir-a-login-egresado', manejarNav)
      window.removeEventListener('ir-a-manual', manejarManual)
    }
  }, [])

  // ─── 4. LÓGICA DE ADMINISTRACIÓN ───
  function manejarLoginAdminExitoso(datos) {
    // Limpiar sesión de graduado previa para disparar la sincronización en otras pestañas
    localStorage.removeItem('sesion_graduado')
    localStorage.removeItem('graduado_usuario')
    setGraduadoActivo(false)
    setGraduadoUsuario(null)

    const datosNormalizados = { ...datos, correo: normalizarCorreoInstitucional(datos?.correo) }
    setAdminUser(datosNormalizados)
    setAdminActivo(true)
    localStorage.setItem('sesion_admin', 'true')
    localStorage.setItem('admin_user', JSON.stringify(datosNormalizados))
    
    if (datosNormalizados?.rol === 'ADMINISTRATIVO') {
      setPantallaAdmin(estiloInterfaz === 'dashboard' ? 'bienvenida' : (esAdministrativo(datosNormalizados) ? 'centro-control' : 'bienvenida'))
    } else if (datosNormalizados && (datosNormalizados.rol === 'PORTERIA' || datosNormalizados.rol === 'SEGURIDAD')) {
      setPantallaAdmin('control-ingreso')
    } else {
      setPantallaAdmin('bienvenida')
    }
    
    setVistaLogin(null)
  }

  async function cerrarSesionAdmin() {
    setAdminUser({ nombre: '', correo: '' })
    setAdminActivo(false)
    localStorage.removeItem('sesion_admin')
    localStorage.removeItem('admin_user')
    limpiarTokenSesion()
    try {
      await cerrarSesionServidor()
    } catch (_) {}
    setVistaLogin(null)
    if (typeof window !== 'undefined') {
      window.location.href = '/'
    }
  }

  // ─── 5. LÓGICA DE GRADUADO ───
  function manejarLoginGraduadoExitoso(datos) {
    const esAdmin = typeof window !== 'undefined' && localStorage.getItem('sesion_admin') === 'true'
    const esPreview = esModoPreview || esAdmin

    if (!esPreview) {
      // Limpiar sesión de administrador previa para disparar la sincronización en otras pestañas
      localStorage.removeItem('sesion_admin')
      localStorage.removeItem('admin_user')
      setAdminActivo(false)
      setAdminUser({ nombre: '', correo: '' })

      setGraduadoUsuario(datos)
      setGraduadoActivo(true)
      localStorage.setItem('sesion_graduado', 'true')
      localStorage.setItem('graduado_usuario', JSON.stringify(datos))
    } else {
      // Modo vista previa de administración: aislamiento total en sessionStorage
      setGraduadoUsuario(datos)
      setGraduadoActivo(true)
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('preview_graduado_usuario', JSON.stringify(datos))
      }
    }
    
    // En vista previa de administración se conserva el JWT real del administrador:
    // el servidor lo autoriza como personal para leer y editar al graduado.
    const tokenActual = obtenerTokenSesion()
    if (esPreview && tokenActual && typeof window !== 'undefined' && !sessionStorage.getItem('sigic_admin_token_backup')) {
      sessionStorage.setItem('sigic_admin_token_backup', tokenActual)
    }
    
    setVistaLogin(null)
    setTokenURL(null)
    if (typeof window !== 'undefined' && !esPreview) {
      window.history.replaceState({}, document.title, "/")
    }
  }

  function cerrarSesionGraduado() {
    setGraduadoUsuario(null)
    setGraduadoActivo(false)

    if (typeof window !== 'undefined') {
      // Restaurar el JWT del admin si salimos del modo preview
      const tokenBackup = sessionStorage.getItem('sigic_admin_token_backup')
      if (tokenBackup) {
        guardarTokenSesion(tokenBackup)
        sessionStorage.removeItem('sigic_admin_token_backup')
      }
      sessionStorage.removeItem('preview_graduado_usuario')
      sessionStorage.removeItem('sigic_admin_preview')
    }

    if (!esModoPreview) {
      localStorage.removeItem('sesion_graduado')
      localStorage.removeItem('graduado_usuario')
      limpiarTokenSesion()
    }

    setTokenURL(null)
    setEsModoPreview(false)

    if (esModoPreview && typeof window !== 'undefined' && window.opener) {
      window.close()
    } else if (typeof window !== 'undefined') {
      window.history.replaceState({}, document.title, "/")
    }
  }

  // ─── 5.1 FLUJO DE ACEPTACIÓN/RECHAZO ───
  async function manejarAceptarInvitacion() {
    await responderInvitacion(graduadoUsuario.id, 'ACEPTADO')
    const historial = (graduadoUsuario.historial || []).map((registro) =>
      String(registro.id) === String(graduadoUsuario.id) ? { ...registro, estado: 'ACEPTADO' } : registro
    )
    const actualizado = { ...graduadoUsuario, estado: 'ACEPTADO', historial }
    setGraduadoUsuario(actualizado)
    if (!esModoPreview) {
      localStorage.setItem('graduado_usuario', JSON.stringify(actualizado))
    } else if (typeof window !== 'undefined') {
      sessionStorage.setItem('preview_graduado_usuario', JSON.stringify(actualizado))
    }
  }

  async function manejarRechazarInvitacion() {
    await responderInvitacion(graduadoUsuario.id, 'RECHAZADO')
    const historial = (graduadoUsuario.historial || []).map((registro) =>
      String(registro.id) === String(graduadoUsuario.id) ? { ...registro, estado: 'RECHAZADO' } : registro
    )
    const actualizado = { ...graduadoUsuario, estado: 'RECHAZADO', historial }
    setGraduadoUsuario(actualizado)
    if (!esModoPreview) {
      localStorage.setItem('graduado_usuario', JSON.stringify(actualizado))
    } else if (typeof window !== 'undefined') {
      sessionStorage.setItem('preview_graduado_usuario', JSON.stringify(actualizado))
    }
  }

  function limpiarTodo() {
    if (esModoPreview) {
      if (typeof window !== 'undefined' && window.opener) {
        window.close()
      } else {
        cerrarSesionGraduado()
      }
      return
    }
    localStorage.clear()
    window.location.href = '/'
  }

  // ──────────────────────────────────────────────────────────────
  // ─── 6. RENDERIZADO DINÁMICO (Orquestador de Vistas) ───
  // ──────────────────────────────────────────────────────────────
  let contenido = null

  // CASO EXPLICITO: Acceso directo y libre al Manual de Usuario
  if (typeof window !== 'undefined' && window.location.pathname === '/manual') {
    return <ManualUsuarioWeb onVolver={() => window.location.href = '/'} />
  }

  // CASO PUENTE QR + NFC MOVIL: Cuando el celular escanea el QR de una PC para autorizarla con Tag NFC
  if (qrNfcChallengeURL) {
    return (
      <PantallaPuenteQrNfcMovil
        challengeId={qrNfcChallengeURL}
        adminActivo={adminActivo}
        adminUser={adminUser}
        onFinalizado={() => {
          setQrNfcChallengeURL(null)
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, document.title, window.location.pathname)
          }
        }}
      />
    )
  }

  // CASO SEGURIDAD CRIPTOGRAFICA: Licencia bloqueada o dominio no autorizado
  if (estadoLicenciaSeguridad?.bloqueado) {
    return (
      <PantallaBloqueoLicencia
        estadoLicencia={estadoLicenciaSeguridad}
        onLoginExitoso={(usuario) => manejarLoginAdminExitoso(usuario)}
        onDesbloqueado={(nuevoEstado) => {
          setEstadoLicenciaSeguridad(nuevoEstado || { bloqueado: false, valida: true })
        }}
      />
    )
  }

  // CASO 0: Cargando estado inicial
  if (cargandoSetup) {
    // Si ya vio el splash en esta sesión de navegación (ej: tocó F5), no volvemos a mostrar el splash a pantalla completa
    if (yaMostroSplashSesion) {
      return null
    }
    return <PantallaCargaInicial />
  }

  // CASO 0.1: Sistema Virgen (Requiere Asistente de Configuración)
  if (requiereSetup) {
    return (
      <AsistenteConfiguracionInicial
        onFinalizado={(res) => {
          if (res?.usuario) {
            manejarLoginAdminExitoso(res.usuario)
            setRequiereSetup(false)
            setPantallaAdmin('bienvenida')
            sincronizarEntornoCeremonia()
          } else {
            window.location.href = '/'
          }
        }}
      />
    )
  }

  // CASO A: El usuario entró por un Link Directo (?token=...)
  if (tokenURL) {
    if (validandoToken) {
      contenido = (
        <div className="flex min-h-screen items-center justify-center bg-[#F0F4F8]">
          <div className="text-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#29ABE2] border-t-transparent mx-auto mb-3" />
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#29ABE2]">Verificando Acceso</p>
          </div>
        </div>
      )
    } else if (errorToken) {
      contenido = (
        <div className="flex min-h-screen items-center justify-center bg-[#F0F4F8] p-4">
          <div className="max-w-md w-full rounded-[32px] bg-white p-10 text-center shadow-xl border border-red-100/50">
            <h2 className="text-lg font-black text-red-500 mb-2">Acceso denegado</h2>
            <p className="text-xs text-slate-600 font-bold leading-relaxed">{errorToken}</p>
            {errorToken && errorToken.includes('inasistencia') && (
              <div className="mt-5 pt-4 border-t border-slate-100/80">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Contacto de Soporte</p>
                <a href="mailto:soporte@ibeltran.com.ar" className="text-xs font-black text-[#0EA5E9] hover:underline">
                  soporte@ibeltran.com.ar
                </a>
              </div>
            )}
            <button 
              onClick={limpiarTodo}
              className="mt-6 w-full py-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-900/10"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      )
    } else if (datosToken) {
      contenido = <div className="flex min-h-screen bg-[#F0F4F8]" />
    } else {
      contenido = <div className="flex min-h-screen bg-[#F0F4F8]" />
    }
  }

  // CASO B: Hay una sesión de Graduado activa
  else if (graduadoActivo && graduadoUsuario) {
    const ceremoniaSeleccionadaActiva = graduadoUsuario.ceremonia_activa === true || graduadoUsuario.ceremonia_activa === 1
    // Subcase B.1: Estado PENDIENTE → Pantalla de Aceptación
    if (graduadoUsuario.estado === 'PENDIENTE' && ceremoniaSeleccionadaActiva) {
      contenido = (
        <PantallaAceptacion
          graduado={graduadoUsuario}
          onAceptar={manejarAceptarInvitacion}
          onRechazar={manejarRechazarInvitacion}
        />
      )
    }
    // Subcase B.2: Estado ACEPTADO → Panel completo del graduado
    else if ((graduadoUsuario.estado === 'ACEPTADO' || graduadoUsuario.estado === 'CONFIRMADO') && ceremoniaSeleccionadaActiva) {
      contenido = <PanelGraduado key={graduadoUsuario.id} graduadoSesion={graduadoUsuario} onCerrarSesion={cerrarSesionGraduado} />
    }
    // Rechazadas y ceremonias anteriores: consulta histórica protegida.
    else {
      contenido = (
        <HistorialGraduado
          graduado={graduadoUsuario}
          onCerrarSesion={cerrarSesionGraduado}
          onRevertirRechazo={manejarAceptarInvitacion}
          onCambiarCeremonia={() => {
            cerrarSesionGraduado()
            setVistaLogin('graduado')
          }}
        />
      )
    }

    if (esModoPreview) {
      contenido = (
        <div className="min-h-screen flex flex-col bg-[#F0F4F8]">
          <div className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-md text-white px-4 sm:px-6 py-2.5 flex items-center justify-between border-b border-sky-500/40 shadow-lg">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-sky-400 animate-pulse" />
              <span className="bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border border-sky-500/30 shrink-0">
                Vista Previa Admin
              </span>
              <span className="text-slate-400 text-xs font-bold hidden sm:inline">|</span>
              <span className="text-xs font-bold text-slate-200 truncate">
                Visualizando portal de {graduadoUsuario.nombre} {graduadoUsuario.dni ? `(${graduadoUsuario.dni})` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={cerrarSesionGraduado}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-600 text-white text-[11px] font-bold transition-all cursor-pointer border border-white/10 shrink-0 ml-3"
            >
              Cerrar Vista Previa
            </button>
          </div>
          <div className="flex-1">
            {contenido}
          </div>
        </div>
      )
    }
  }

  // CASO C: El usuario es Administrador logueado.
  // Cada sección es un módulo independiente (ver src/modulos/registro.js) y todas,
  // incluida la pantalla inicial, se dibujan dentro del mismo MarcoAdministrativo.
  else if (adminActivo) {
    const esRolPorteria = adminUser?.rol === 'PORTERIA' || adminUser?.rol === 'SEGURIDAD'
    const contextoModulo = {
      usuario: adminUser,
      ceremoniaActiva,
      estiloInterfaz,
      esRolPorteria,
      navegar: setPantallaAdmin,
      volverAlInicio: () => setPantallaAdmin(ID_MODULO_INICIO),
      cerrarSesion: cerrarSesionAdmin,
      sincronizarCeremonia: sincronizarEntornoCeremonia,
      irAlPortalGraduado: () => setVistaLogin('graduado'),
    }

    // El personal de portería y seguridad sólo trabaja en el control de ingreso.
    let moduloActual = obtenerModulo(esRolPorteria ? 'control-ingreso' : pantallaAdmin)
    if (moduloActual.disponible && !moduloActual.disponible(contextoModulo)) {
      moduloActual = obtenerModulo(ID_MODULO_INICIO)
    }

    contenido = moduloActual.permitido && !moduloActual.permitido(adminUser)
      ? <AccesoDenegado onVolver={contextoModulo.volverAlInicio} />
      : moduloActual.renderizar(contextoModulo)

    // En el formato web, todas las pantallas comparten el mismo marco visual.
    if (estiloInterfaz === 'dashboard') {
      contenido = (
        <MarcoAdministrativo
          modulo={moduloActual}
          usuario={adminUser}
          ceremoniaActiva={ceremoniaActiva}
          tema={temaConfigGlobal}
          cuadriculaActiva={cuadriculaActivaGlobal}
          marcaAguaActiva={marcaAguaActivaGlobal}
          mostrarCircuito={!esPorteria(adminUser)}
          onNavegar={setPantallaAdmin}
          onVolverAlInicio={contextoModulo.volverAlInicio}
          onCerrarSesion={cerrarSesionAdmin}
        >
          {contenido}
        </MarcoAdministrativo>
      )
    }
  }

  // CASO D: Login Manual
  else if (window.location.hostname !== 'graduados.sigic.com.ar' && (vistaLogin === 'admin' || (window.location.hostname === 'app.sigic.com.ar' && !vistaLogin))) {
    contenido = (
      <PaginaInicioSesion 
        onInicioSesionExitoso={manejarLoginAdminExitoso} 
        onVolver={() => setVistaLogin(null)}
        onIrAEgresado={() => window.location.hostname === 'app.sigic.com.ar' ? window.location.assign('https://graduados.sigic.com.ar') : setVistaLogin('graduado')}
        onIrAManual={() => setVistaLogin('manual')}
      />
    )
  } else if (vistaLogin === 'graduado' || window.location.hostname === 'graduados.sigic.com.ar') {
    contenido = (
      <InicioSesionGraduado 
        onLoginExitoso={manejarLoginGraduadoExitoso} 
        onVolver={() => window.location.hostname === 'graduados.sigic.com.ar' ? window.location.assign('https://sigic.com.ar') : setVistaLogin(null)}
      />
    )
  } else if (vistaLogin === 'manual') {
    contenido = (
      <ManualUsuarioWeb 
        onVolver={() => setVistaLogin(null)} 
      />
    )
  } else if (vistaLogin === 'landing') {
    contenido = (
      <PortalInstitucionalBeltran
        onIrAEgresado={() => setVistaLogin('graduado')}
        onIrAAdmin={() => setVistaLogin('admin')}
        onIrAManual={() => setVistaLogin('manual')}
        onVolver={() => setVistaLogin(null)}
      />
    )
  }

  // CASO E.1: acceso administrativo directo, sin portada de bienvenida
  else if (false && !mostrarPresentacionInicial) {
    contenido = (
      <PaginaInicioSesion
        onInicioSesionExitoso={manejarLoginAdminExitoso}
      />
    )
  }

  // CASO E.2: Selección Inicial
  else {
    contenido = (
      <PantallaSeleccionAcceso 
        enMantenimiento={enMantenimiento}
        accesoOculto={accesoOculto}
        onSeleccionarAdmin={() => setVistaLogin('admin')}
        onSeleccionarEgresado={() => setVistaLogin('graduado')}
        onSeleccionarManual={() => setVistaLogin('manual')}
        onSeleccionarLanding={() => setVistaLogin('landing')}
        onLoginAdminExitoso={manejarLoginAdminExitoso}
        onLoginGraduadoExitoso={manejarLoginGraduadoExitoso}
      />
    )
  }

  const contenidoDeEscritorio = (adminActivo && estiloInterfaz === 'escritorio') ? (
    <EscritorioSigic
      pantallaActual={pantallaAdmin}
      onNavegar={setPantallaAdmin}
      usuario={adminUser}
      onCerrarSesion={cerrarSesionAdmin}
      onCambiarEstiloInterfaz={cambiarEstiloInterfaz}
    >
      {contenido}
    </EscritorioSigic>
  ) : (
    contenido
  )

  return (
    <>
      {contenidoDeEscritorio}

      {/* Asistente Flotante Inteligente entre Pasos Administrativos */}
      {adminActivo && !esPorteria(adminUser) && pantallaAdmin && pantallaAdmin !== 'bienvenida' && (
        <SugerenciaFlotantePaso
          vistaActual={pantallaAdmin}
          onNavegar={setPantallaAdmin}
        />
      )}

      {/* Menú SiGIC Modal Global para toda la plataforma */}
      {adminActivo && menuInicioGlobalAbierto && estiloInterfaz !== 'escritorio' && (
        <MenuInicio
          esModal={true}
          aplicaciones={[
            ...MODULOS_DEL_MENU.map((modulo) => ({ id: modulo.id, titulo: modulo.tituloCorto, icono: modulo.icono, color: modulo.color })),
            { id: 'acerca-de', titulo: 'Acerca de SiGIC', icono: Info, color: 'bg-indigo-600' },
          ]}
          usuario={adminUser}
          ceremonia={ceremoniaActiva}
          onAbrir={(id) => {
            setMenuInicioGlobalAbierto(false)
            if (id === 'cambiar-dashboard') {
              cambiarEstiloInterfaz('dashboard')
            } else if (id === 'actualizar-sigic') {
              setPantallaAdmin('actualizar-sigic')
            } else if (id === 'acerca-de') {
              setMostrarModalAcercaDeGlobal(true)
            } else {
              setPantallaAdmin(id)
            }
          }}
          onCerrar={() => setMenuInicioGlobalAbierto(false)}
          onCerrarSesion={cerrarSesionAdmin}
          onCambiarEstiloInterfaz={cambiarEstiloInterfaz}
        />
      )}
      {mostrarModalActualizar && (
        <ModalActualizarSigic
          abierto={mostrarModalActualizar}
          onCerrar={() => setMostrarModalActualizar(false)}
        />
      )}
      {mostrarModalLoginActualizacion && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-150 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-xl font-bold text-xs">
                  SiGIC
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">Acceso de Administrador Requerido</h3>
                  <p className="text-[11px] text-slate-500">Iniciá sesión para gestionar o actualizar el sistema</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMostrarModalLoginActualizacion(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold p-1 rounded-lg cursor-pointer"
              >
                ✕
              </button>
            </div>
            <FormularioInicioSesion
              onInicioSesionExitoso={(usuario) => {
                manejarLoginAdminExitoso(usuario)
                setMostrarModalLoginActualizacion(false)
                setMostrarModalActualizar(true)
              }}
            />
          </div>
        </div>
      )}
      {mostrarModalAcercaDeGlobal && (
        <ModalAcercaDe
          abierto={mostrarModalAcercaDeGlobal}
          onCerrar={() => setMostrarModalAcercaDeGlobal(false)}
          onAbrirManual={() => {
            setMostrarModalAcercaDeGlobal(false)
            setPantallaAdmin('manual-usuario')
          }}
        />
      )}
    </>
  )
}

export default App
