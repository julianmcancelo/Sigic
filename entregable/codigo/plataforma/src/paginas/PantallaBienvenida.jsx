'use client'

import React from 'react'
import { PanelInicioAdministrativo } from './operacion/PanelInicioAdministrativo'

export function PantallaBienvenida({
  usuario,
  ceremoniaActiva,
  onCerrarSesion,
  onNavegar,
  onAbrirMenuInicio,
}) {
  return (
    <PanelInicioAdministrativo
      usuario={usuario}
      ceremoniaActiva={ceremoniaActiva}
      onCerrarSesion={onCerrarSesion}
      onNavegar={onNavegar}
      onAbrirBuscador={onAbrirMenuInicio}
      mostrarHeader={true}
    />
  )
}
