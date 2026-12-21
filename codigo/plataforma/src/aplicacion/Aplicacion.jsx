/**
 * Aplicacion.jsx - Componente principal (orquestador).
 * Controla todas las sesiones (Admin y Graduado) y decide qué pantalla mostrar
 * basándose en el estado de autenticación, la URL y el flujo de trabajo del graduado.
 * 
 * Flujo del graduado:
 * 1. Inicia sesión → Si estado es PENDIENTE → PantallaAceptacion
 * 2. Si acepta → PanelGraduado (cargar invitados, elegir entregadores)
 * 3. Si rechaza → Inhabilitado, se cierra sesión automáticamente
 */
import React, { useState, useEffect } from 'react'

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
import { useAjustesDeAcceso } from '@/aplicacion/ganchos/useAjustesDeAcceso'
import { CapasGlobales } from '@/aplicacion/vistas/CapasGlobales'
import { VistaSistema, VISTAS_DE_SISTEMA } from '@/aplicacion/vistas/VistaSistema'
import { VistaAcceso } from '@/aplicacion/vistas/VistaAcceso'
import { useModoMantenimiento } from '@/aplicacion/ganchos/useModoMantenimiento'
import { useCapaCargaInicial } from '@/aplicacion/ganchos/useCapaCargaInicial'
import { PantallaCargaInicial } from '@/compartido/componentes/PantallaCargaInicial'

// Importación de Páginas


// Componentes Globales
import { obtenerVistaInicial, puedeAccederVista } from '@/compartido/permisos'
import {
  leerTokenInvitacion, leerDesafioQrNfc, leerModoPreview, leerSesionAdminInicial,
  leerUsuarioAdminInicial, leerSesionGraduadoInicial, leerUsuarioGraduadoInicial,
  leerPantallaAdminInicial, leerVistaLoginInicial,
} from '@/aplicacion/lecturaInicial'

// Servicios
import { obtenerCeremoniaActiva } from '@/cliente/api/ceremonias'


function Aplicacion() {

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
  const {
    yaMostroSplashSesion, setYaMostroSplashSesion,
    setMostrarPresentacionInicial,
    accesoOculto, setAccesoOculto,
    setAccesoDirectoAdmin,
  } = useAjustesDeAcceso()
  const [enMantenimiento, setEnMantenimiento] = useModoMantenimiento()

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

  const capaCarga = useCapaCargaInicial(vista === 'cargando', yaMostroSplashSesion)

  // La animación de entrada va encima de todo y se desvanece sobre la pantalla que sigue.
  const animacionEntrada = capaCarga.visible
    ? <PantallaCargaInicial terminado={capaCarga.terminado} alSalir={capaCarga.alSalir} />
    : null

  // Pantallas que ocupan todo y no llevan menú ni asistente encima.
  if (VISTAS_DE_SISTEMA.includes(vista)) {
    return (
      <>
      {animacionEntrada}
      <VistaSistema
        vista={vista}
        desafioQrNfc={qrNfcChallengeURL}
        adminActivo={adminActivo}
        adminUser={adminUser}
        estadoLicencia={estadoLicenciaSeguridad}
        onCerrarPuente={() => {
          setQrNfcChallengeURL(null)
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, document.title, window.location.pathname)
          }
        }}
        onLoginAdminExitoso={manejarLoginAdminExitoso}
        onLicenciaDesbloqueada={(nuevoEstado) => {
          setEstadoLicenciaSeguridad(nuevoEstado || { bloqueado: false, valida: true })
        }}
        onConfiguracionFinalizada={(res) => {
          setRequiereSetup(false)
          if (res?.usuario && res?.token) {
            manejarLoginAdminExitoso(res.usuario)
            setPantallaAdmin('bienvenida')
            sincronizarEntornoCeremonia()
          } else {
            // Sin token emitido en setup: ir directo al inicio de sesión administrativo para evitar 401.
            setAccesoDirectoAdmin(true)
          }
        }}
      />
      </>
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
    default:
      contenido = (
        <VistaAcceso
          vista={vista}
          enMantenimiento={enMantenimiento}
          accesoOculto={accesoOculto}
          onCambiarVista={setVistaLogin}
          onLoginAdminExitoso={manejarLoginAdminExitoso}
          onLoginGraduadoExitoso={manejarLoginGraduadoExitoso}
        />
      )
  }

  return (
    <>
      {animacionEntrada}
      {contenido}
      <CapasGlobales
        adminActivo={adminActivo}
        adminUser={adminUser}
        ceremoniaActiva={ceremoniaActiva}
        pantalla={pantallaAdmin}
        onNavegar={setPantallaAdmin}
        menuAbierto={menuInicioGlobalAbierto}
        onCambiarMenu={setMenuInicioGlobalAbierto}
        acercaDeAbierto={mostrarModalAcercaDeGlobal}
        onCambiarAcercaDe={setMostrarModalAcercaDeGlobal}
        onCerrarSesion={cerrarSesionAdmin}
      />
    </>
  )
}

export default Aplicacion
