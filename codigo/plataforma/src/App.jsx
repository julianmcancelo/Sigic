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
import React, { useState, useEffect } from 'react'
import { Info } from 'lucide-react'

import { ModalAcercaDe } from '@/compartido/componentes/ModalAcercaDe'
import { useAparienciaGlobal } from '@/aplicacion/ganchos/useAparienciaGlobal'
import { useArranqueApp } from '@/aplicacion/ganchos/useArranqueApp'
import { useSincronizacionPestanas } from '@/aplicacion/ganchos/useSincronizacionPestanas'
import { resolverVista } from '@/aplicacion/resolverVista'
import { VistaInvitacion } from '@/aplicacion/vistas/VistaInvitacion'
import { VistaGraduado } from '@/aplicacion/vistas/VistaGraduado'
import { VistaAdministrador } from '@/aplicacion/vistas/VistaAdministrador'
import { useModoMantenimiento } from '@/aplicacion/ganchos/useModoMantenimiento'

// Importación de Páginas
import { PaginaInicioSesion } from '@/modulos/acceso/PaginaInicioSesion'
import { InicioSesionGraduado } from '@/modulos/acceso/InicioSesionGraduado'
import { PantallaSeleccionAcceso } from '@/modulos/acceso/PantallaSeleccionAcceso'
import { AsistenteConfiguracionInicial } from '@/modulos/configuracion-inicial/AsistenteConfiguracionInicial'
import { ManualUsuarioWeb } from '@/modulos/manual/ManualUsuarioWeb'
import { PortalInstitucionalBeltran } from '@/modulos/portal-institucional/PortalInstitucionalBeltran'
import { SugerenciaFlotantePaso } from '@/compartido/componentes/SugerenciaFlotantePaso'
import { MODULOS_DEL_MENU } from '@/modulos/registro'


// Componentes Globales
import { PantallaCargaInicial } from '@/compartido/componentes/PantallaCargaInicial'
import { MenuInicio } from '@/compartido/componentes/MenuInicio'
import PantallaBloqueoLicencia from '@/compartido/componentes/PantallaBloqueoLicencia'
import PantallaPuenteQrNfcMovil from '@/compartido/componentes/PantallaPuenteQrNfcMovil'
import { obtenerVistaInicial, puedeAccederVista, esPorteria } from '@/compartido/permisos'
import { normalizarCorreoInstitucional } from '@/compartido/datos/correo'
import {
  leerTokenInvitacion, leerDesafioQrNfc, leerModoPreview, leerSesionAdminInicial,
  leerUsuarioAdminInicial, leerSesionGraduadoInicial, leerUsuarioGraduadoInicial,
} from '@/aplicacion/lecturaInicial'

// Servicios
import { validarToken, responderInvitacion } from '@/cliente/api/graduados'
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'
import { limpiarTokenSesion, guardarTokenSesion, obtenerTokenSesion } from '@/cliente/api/base'
import { cerrarSesionServidor } from '@/cliente/api/sesion'


function App() {

  // ─── 0. DETECCIÓN DE CONTEXTO (URL) ───
  const [tokenURL, setTokenURL] = useState(leerTokenInvitacion)
  const [qrNfcChallengeURL, setQrNfcChallengeURL] = useState(leerDesafioQrNfc)
  const [esModoPreview, setEsModoPreview] = useState(leerModoPreview)
  const [datosToken, setDatosToken] = useState(null)
  const [errorToken, setErrorToken] = useState(null)
  const [validandoToken, setValidandoToken] = useState(!!tokenURL)

  // ─── 1. SESIÓN DE ADMINISTRADOR ───
  const [adminActivo, setAdminActivo] = useState(leerSesionAdminInicial)
  const [adminUser, setAdminUser] = useState(leerUsuarioAdminInicial)

  // ─── 2. SESIÓN DE GRADUADO (OTP) ───
  const [graduadoActivo, setGraduadoActivo] = useState(leerSesionGraduadoInicial)
  const [graduadoUsuario, setGraduadoUsuario] = useState(leerUsuarioGraduadoInicial)

  // ─── 3. ESTADO DE NAVEGACIÓN Y DISEÑO ───

  const [pantallaAdmin, setPantallaAdmin] = useState(() => {
    if (typeof window !== 'undefined') {
      const moduloSolicitado = new URLSearchParams(window.location.search).get('modulo')
      if (moduloSolicitado && /^[a-z-]+$/.test(moduloSolicitado)) {
        return moduloSolicitado
      }
      try {
        const u = JSON.parse(localStorage.getItem('admin_user') || 'null');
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
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('sigic-abrir-menu', handleAbrirMenu)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('sigic-abrir-menu', handleAbrirMenu)
    }
  }, [])

  const { cuadriculaActivaGlobal, marcaAguaActivaGlobal, temaConfigGlobal } = useAparienciaGlobal()

  async function sincronizarEntornoCeremonia() {
    const ceremonia = await obtenerCeremoniaActiva()
    setCeremoniaActiva(ceremonia)
    window.dispatchEvent(new CustomEvent('sigic-ceremonia-cambiada', { detail: ceremonia }))
    return ceremonia
  }
  
  // ─── 3.0 ESTADO DE CONFIGURACIÓN INICIAL (SETUP) ───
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

  const [enMantenimiento, setEnMantenimiento] = useModoMantenimiento()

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

  const { adminActivoRef, graduadoActivoRef } = useSincronizacionPestanas({
    adminActivo, graduadoActivo,
    setAdminActivo, setAdminUser,
    setGraduadoActivo, setGraduadoUsuario,
    setMostrarPresentacionInicial, setVistaLogin,
  })

  const {
    requiereSetup, setRequiereSetup,
    estadoLicenciaSeguridad, setEstadoLicenciaSeguridad,
    cargandoSetup,
  } = useArranqueApp({
    tokenURL,
    setAdminUser, setAdminActivo,
    setCeremoniaActiva,
    setEnMantenimiento, setAccesoOculto, setAccesoDirectoAdmin,
    setMostrarPresentacionInicial, setVistaLogin,
    setYaMostroSplashSesion,
  })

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
      setPantallaAdmin('bienvenida')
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
  const enNavegador = typeof window !== 'undefined'
  const vista = resolverVista({
    ruta: enNavegador ? window.location.pathname : '',
    host: enNavegador ? window.location.hostname : '',
    desafioQrNfc: qrNfcChallengeURL,
    licenciaBloqueada: Boolean(estadoLicenciaSeguridad?.bloqueado),
    cargando: cargandoSetup,
    requiereConfiguracion: requiereSetup,
    tokenInvitacion: tokenURL,
    graduadoActivo, graduadoUsuario, adminActivo, vistaLogin,
  })
  const hostGraduados = enNavegador && window.location.hostname === 'graduados.sigic.com.ar'
  const hostApp = enNavegador && window.location.hostname === 'app.sigic.com.ar'

  // Pantallas que ocupan todo y no llevan menú ni asistente encima.
  if (vista === 'manual-directo') {
    return <ManualUsuarioWeb onVolver={() => window.location.href = '/'} />
  }

  // El celular escanea el QR de una PC para autorizarla con la tarjeta NFC.
  if (vista === 'puente-qr-nfc') {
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

  // Licencia bloqueada o dominio no autorizado.
  if (vista === 'licencia-bloqueada') {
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

  // Cargando el estado inicial. Si ya vio la pantalla de carga en esta sesión
  // del navegador (por ejemplo tocó F5), no se vuelve a mostrar completa.
  if (vista === 'cargando') {
    return yaMostroSplashSesion ? null : <PantallaCargaInicial />
  }

  // Sistema virgen: requiere el asistente de configuración.
  if (vista === 'configuracion-inicial') {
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

  let contenido = null
  switch (vista) {
    case 'invitacion':
      contenido = <VistaInvitacion validando={validandoToken} error={errorToken} onVolver={limpiarTodo} />
      break
    case 'graduado':
      contenido = (
        <VistaGraduado
          graduado={graduadoUsuario}
          esModoPreview={esModoPreview}
          onAceptar={manejarAceptarInvitacion}
          onRechazar={manejarRechazarInvitacion}
          onCerrarSesion={cerrarSesionGraduado}
          onCambiarCeremonia={() => {
            cerrarSesionGraduado()
            setVistaLogin('graduado')
          }}
        />
      )
      break
    case 'administrador':
      contenido = (
        <VistaAdministrador
          usuario={adminUser}
          ceremoniaActiva={ceremoniaActiva}
          pantalla={pantallaAdmin}
          onNavegar={setPantallaAdmin}
          tema={temaConfigGlobal}
          cuadriculaActiva={cuadriculaActivaGlobal}
          marcaAguaActiva={marcaAguaActivaGlobal}
          onCerrarSesion={cerrarSesionAdmin}
          onSincronizarCeremonia={sincronizarEntornoCeremonia}
          onIrAlPortalGraduado={() => setVistaLogin('graduado')}
        />
      )
      break
    case 'acceso-personal':
      contenido = (
        <PaginaInicioSesion
          onInicioSesionExitoso={manejarLoginAdminExitoso}
          onVolver={() => setVistaLogin(null)}
          onIrAEgresado={() => hostApp ? window.location.assign('https://graduados.sigic.com.ar') : setVistaLogin('graduado')}
          onIrAManual={() => setVistaLogin('manual')}
        />
      )
      break
    case 'acceso-graduado':
      contenido = (
        <InicioSesionGraduado
          onLoginExitoso={manejarLoginGraduadoExitoso}
          onVolver={() => hostGraduados ? window.location.assign('https://sigic.com.ar') : setVistaLogin(null)}
        />
      )
      break
    case 'manual':
      contenido = <ManualUsuarioWeb onVolver={() => setVistaLogin(null)} />
      break
    case 'portal-institucional':
      contenido = (
        <PortalInstitucionalBeltran
          onIrAEgresado={() => setVistaLogin('graduado')}
          onIrAAdmin={() => setVistaLogin('admin')}
          onIrAManual={() => setVistaLogin('manual')}
          onVolver={() => setVistaLogin(null)}
        />
      )
      break
    default:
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

  return (
    <>
      {contenido}

      {/* Asistente Flotante Inteligente entre Pasos Administrativos */}
      {adminActivo && !esPorteria(adminUser) && pantallaAdmin && pantallaAdmin !== 'bienvenida' && (
        <SugerenciaFlotantePaso
          vistaActual={pantallaAdmin}
          onNavegar={setPantallaAdmin}
        />
      )}

      {/* Menú SiGIC Modal Global para toda la plataforma */}
      {adminActivo && menuInicioGlobalAbierto && (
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
            if (id === 'acerca-de') {
              setMostrarModalAcercaDeGlobal(true)
            } else {
              setPantallaAdmin(id)
            }
          }}
          onCerrar={() => setMenuInicioGlobalAbierto(false)}
          onCerrarSesion={cerrarSesionAdmin}
        />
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
