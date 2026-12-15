'use client'
import React from 'react'
import { PaginaInicioSesion } from '@/modulos/acceso/PaginaInicioSesion'
import { InicioSesionGraduado } from '@/modulos/acceso/InicioSesionGraduado'
import { PantallaSeleccionAcceso } from '@/modulos/acceso/PantallaSeleccionAcceso'
import { ManualUsuarioWeb } from '@/modulos/manual/ManualUsuarioWeb'
import { PortalInstitucionalBeltran } from '@/modulos/portal-institucional/PortalInstitucionalBeltran'

/**
 * Pantallas para quien todavía no inició sesión: acceso del personal, ingreso
 * del graduado, manual, portal institucional y la pantalla de inicio.
 * `onCambiarVista` recibe el nombre de la pantalla de acceso (o `null` para volver al inicio).
 */
export function VistaAcceso({
  vista, enMantenimiento, accesoOculto,
  onCambiarVista, onLoginAdminExitoso, onLoginGraduadoExitoso,
}) {
  const host = typeof window !== 'undefined' ? window.location.hostname : ''
  const esHostApp = host === 'app.sigic.com.ar'
  const esHostGraduados = host === 'graduados.sigic.com.ar'

  switch (vista) {
    case 'acceso-personal':
      return (
        <PaginaInicioSesion
          onInicioSesionExitoso={onLoginAdminExitoso}
          onVolver={() => onCambiarVista(null)}
          onIrAEgresado={() => esHostApp ? window.location.assign('https://graduados.sigic.com.ar') : onCambiarVista('graduado')}
          onIrAManual={() => onCambiarVista('manual')}
        />
      )
    case 'acceso-graduado':
      return (
        <InicioSesionGraduado
          onLoginExitoso={onLoginGraduadoExitoso}
          onVolver={() => esHostGraduados ? window.location.assign('https://sigic.com.ar') : onCambiarVista(null)}
        />
      )
    case 'manual':
      return <ManualUsuarioWeb onVolver={() => onCambiarVista(null)} />
    case 'portal-institucional':
      return (
        <PortalInstitucionalBeltran
          onIrAEgresado={() => onCambiarVista('graduado')}
          onIrAAdmin={() => onCambiarVista('admin')}
          onIrAManual={() => onCambiarVista('manual')}
          onVolver={() => onCambiarVista(null)}
        />
      )
    default:
      return (
        <PantallaSeleccionAcceso
          enMantenimiento={enMantenimiento}
          accesoOculto={accesoOculto}
          onSeleccionarAdmin={() => onCambiarVista('admin')}
          onSeleccionarEgresado={() => onCambiarVista('graduado')}
          onSeleccionarManual={() => onCambiarVista('manual')}
          onSeleccionarLanding={() => onCambiarVista('landing')}
          onLoginAdminExitoso={onLoginAdminExitoso}
          onLoginGraduadoExitoso={onLoginGraduadoExitoso}
        />
      )
  }
}
