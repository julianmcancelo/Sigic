'use client'
import React from 'react'
import { ManualUsuarioWeb } from '@/modulos/manual/ManualUsuarioWeb'
import { AsistenteConfiguracionInicial } from '@/modulos/configuracion-inicial/AsistenteConfiguracionInicial'
import { PantallaCargaInicial } from '@/compartido/componentes/PantallaCargaInicial'
import PantallaBloqueoLicencia from '@/compartido/componentes/PantallaBloqueoLicencia'
import PantallaPuenteQrNfcMovil from '@/compartido/componentes/PantallaPuenteQrNfcMovil'

/** Vistas que ocupan toda la pantalla y no llevan menú ni asistente encima. */
export const VISTAS_DE_SISTEMA = [
  'manual-directo', 'puente-qr-nfc', 'licencia-bloqueada', 'cargando', 'configuracion-inicial',
]

export function VistaSistema({
  vista, desafioQrNfc, adminActivo, adminUser, estadoLicencia, yaMostroSplash,
  onCerrarPuente, onLoginAdminExitoso, onLicenciaDesbloqueada, onConfiguracionFinalizada,
}) {
  switch (vista) {
    case 'manual-directo':
      return <ManualUsuarioWeb onVolver={() => { window.location.href = '/' }} />

    // El celular escanea el QR de una PC para autorizarla con la tarjeta NFC.
    case 'puente-qr-nfc':
      return (
        <PantallaPuenteQrNfcMovil
          challengeId={desafioQrNfc}
          adminActivo={adminActivo}
          adminUser={adminUser}
          onFinalizado={onCerrarPuente}
        />
      )

    // Licencia bloqueada o dominio no autorizado.
    case 'licencia-bloqueada':
      return (
        <PantallaBloqueoLicencia
          estadoLicencia={estadoLicencia}
          onLoginExitoso={(usuario) => onLoginAdminExitoso(usuario)}
          onDesbloqueado={onLicenciaDesbloqueada}
        />
      )

    // Cargando el estado inicial. Si ya vio la pantalla de carga en esta sesión
    // del navegador (por ejemplo tocó F5), no se vuelve a mostrar completa.
    case 'cargando':
      return yaMostroSplash ? null : <PantallaCargaInicial />

    // Sistema virgen: requiere el asistente de configuración.
    case 'configuracion-inicial':
      return <AsistenteConfiguracionInicial onFinalizado={onConfiguracionFinalizada} />

    default:
      return null
  }
}
