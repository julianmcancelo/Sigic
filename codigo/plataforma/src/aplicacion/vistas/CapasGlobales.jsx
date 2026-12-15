'use client'
import React from 'react'
import { Info } from 'lucide-react'
import { ModalAcercaDe } from '@/compartido/componentes/ModalAcercaDe'
import { MenuInicio } from '@/compartido/componentes/MenuInicio'
import { SugerenciaFlotantePaso } from '@/compartido/componentes/SugerenciaFlotantePaso'
import { MODULOS_DEL_MENU } from '@/modulos/registro'
import { esPorteria } from '@/compartido/permisos'

/**
 * Lo que se dibuja encima de cualquier pantalla del personal: el asistente
 * flotante entre pasos, el menú de SiGIC (Ctrl K) y el modal «Acerca de».
 */
export function CapasGlobales({
  adminActivo, adminUser, ceremoniaActiva,
  pantalla, onNavegar,
  menuAbierto, onCambiarMenu,
  acercaDeAbierto, onCambiarAcercaDe,
  onCerrarSesion,
}) {
  return (
    <>
      {/* Asistente flotante entre pasos administrativos */}
      {adminActivo && !esPorteria(adminUser) && pantalla && pantalla !== 'bienvenida' && (
        <SugerenciaFlotantePaso vistaActual={pantalla} onNavegar={onNavegar} />
      )}

      {/* Menú de SiGIC para toda la plataforma */}
      {adminActivo && menuAbierto && (
        <MenuInicio
          esModal={true}
          aplicaciones={[
            ...MODULOS_DEL_MENU.map((modulo) => ({ id: modulo.id, titulo: modulo.tituloCorto, icono: modulo.icono, color: modulo.color })),
            { id: 'acerca-de', titulo: 'Acerca de SiGIC', icono: Info, color: 'bg-indigo-600' },
          ]}
          usuario={adminUser}
          ceremonia={ceremoniaActiva}
          onAbrir={(id) => {
            onCambiarMenu(false)
            if (id === 'acerca-de') {
              onCambiarAcercaDe(true)
            } else {
              onNavegar(id)
            }
          }}
          onCerrar={() => onCambiarMenu(false)}
          onCerrarSesion={onCerrarSesion}
        />
      )}

      {acercaDeAbierto && (
        <ModalAcercaDe
          abierto={acercaDeAbierto}
          onCerrar={() => onCambiarAcercaDe(false)}
          onAbrirManual={() => {
            onCambiarAcercaDe(false)
            onNavegar('manual-usuario')
          }}
        />
      )}
    </>
  )
}
