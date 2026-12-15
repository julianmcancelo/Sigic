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
import { useSesionAdmin } from '@/aplicacion/ganchos/useSesionAdmin'
import { useSesionGraduado } from '@/aplicacion/ganchos/useSesionGraduado'
import { useInterceptor401 } from '@/aplicacion/ganchos/useInterceptor401'
import { useEnlaceInvitacion } from '@/aplicacion/ganchos/useEnlaceInvitacion'
import { useMenuGlobal } from '@/aplicacion/ganchos/useMenuGlobal'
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
import {
  leerTokenInvitacion, leerDesafioQrNfc, leerModoPreview, leerSesionAdminInicial,
  leerUsuarioAdminInicial, leerSesionGraduadoInicial, leerUsuarioGraduadoInicial,
  leerPantallaAdminInicial, leerVistaLoginInicial,
} from '@/aplicacion/lecturaInicial'

// Servicios
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'


function App() {

  // ─── 0. DETECCIÓN DE CONTEXTO (URL) ───
  const [tokenURL, setTokenURL] = useState(leerTokenInvitacion)
  const [qrNfcChallengeURL, setQrNfcChallengeURL] = useState(leerDesafioQrNfc)
  const [esModoPreview, setEsModoPreview] = useState(leerModoPreview)

  // ─── 1. SESIÓN DE ADMINISTRADOR ───
  const [adminActivo, setAdminActivo] = useState(leerSesionAdminInicial)
  const [adminUser, setAdminUser] = useState(leerUsuarioAdminInicial)

  // ─── 2. SESIÓN DE GRADUADO (OTP) ───
  const [graduadoActivo, setGraduadoActivo] = useState(leerSesionGraduadoInicial)
  const [graduadoUsuario, setGraduadoUsuario] = useState(leerUsuarioGraduadoInicial)

  // ─── 3. ESTADO DE NAVEGACIÓN Y DISEÑO ───

  const [pantallaAdmin, setPantallaAdmin] = useState(leerPantallaAdminInicial)

    useEffect(() => {
    if (!adminActivo || !adminUser) return
    if (!puedeAccederVista(adminUser, pantallaAdmin)) {
      setPantallaAdmin(obtenerVistaInicial(adminUser))
    }
  }, [adminActivo, adminUser, pantallaAdmin])



  const [vistaLogin, setVistaLogin] = useState(leerVistaLoginInicial)

  const [ceremoniaActiva, setCeremoniaActiva] = useState(null)
  const {
    menuInicioGlobalAbierto, setMenuInicioGlobalAbierto,
    mostrarModalAcercaDeGlobal, setMostrarModalAcercaDeGlobal,
  } = useMenuGlobal()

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

  const { manejarLoginAdminExitoso, cerrarSesionAdmin } = useSesionAdmin({
    setAdminUser, setAdminActivo,
    setGraduadoActivo, setGraduadoUsuario,
    setPantallaAdmin, setVistaLogin,
  })

  const {
    manejarLoginGraduadoExitoso, cerrarSesionGraduado,
    manejarAceptarInvitacion, manejarRechazarInvitacion, limpiarTodo,
  } = useSesionGraduado({
    esModoPreview, setEsModoPreview,
    graduadoUsuario, setGraduadoUsuario, setGraduadoActivo,
    setAdminActivo, setAdminUser,
    setVistaLogin, setTokenURL,
  })

  useInterceptor401({ adminActivoRef, graduadoActivoRef, cerrarSesionAdmin, cerrarSesionGraduado })

  // Las inscripciones rechazadas o finalizadas conservan acceso de consulta.
  useEffect(() => {
    if (graduadoActivo && graduadoUsuario && !['PENDIENTE', 'ACEPTADO', 'CONFIRMADO', 'RECHAZADO'].includes(graduadoUsuario.estado)) {
      cerrarSesionGraduado()
    }
  }, [graduadoActivo, graduadoUsuario])


  const { errorToken, validandoToken } = useEnlaceInvitacion({
    tokenURL, esModoPreview, setEsModoPreview,
    setAdminActivo, setAdminUser, setGraduadoActivo, setGraduadoUsuario,
    manejarLoginGraduadoExitoso,
  })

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
