'use client'
import React from 'react'
import { MarcoAdministrativo } from '@/compartido/marco/MarcoAdministrativo'
import { AccesoDenegado } from '@/compartido/componentes/AccesoDenegado'
import { ID_MODULO_INICIO, obtenerModulo } from '@/modulos/registro'
import { esPorteria } from '@/compartido/permisos'

/**
 * Sesión del personal. Cada sección es un módulo independiente (ver
 * src/modulos/registro.js) y todas, incluida la pantalla inicial, se dibujan
 * dentro del mismo MarcoAdministrativo.
 */
export function VistaAdministrador({
  usuario, ceremoniaActiva, pantalla, onNavegar,
  tema, cuadriculaActiva, marcaAguaActiva,
  onCerrarSesion, onSincronizarCeremonia, onIrAlPortalGraduado,
}) {
  const esRolPorteria = usuario?.rol === 'PORTERIA' || usuario?.rol === 'SEGURIDAD'
  const volverAlInicio = () => onNavegar(ID_MODULO_INICIO)
  const contextoModulo = {
    usuario,
    ceremoniaActiva,
    esRolPorteria,
    navegar: onNavegar,
    volverAlInicio,
    cerrarSesion: onCerrarSesion,
    sincronizarCeremonia: onSincronizarCeremonia,
    irAlPortalGraduado: onIrAlPortalGraduado,
  }

  // El personal de portería y seguridad sólo trabaja en el control de ingreso.
  let moduloActual = obtenerModulo(esRolPorteria ? 'control-ingreso' : pantalla)
  if (moduloActual.disponible && !moduloActual.disponible(contextoModulo)) {
    moduloActual = obtenerModulo(ID_MODULO_INICIO)
  }

  const contenido = moduloActual.permitido && !moduloActual.permitido(usuario)
    ? <AccesoDenegado onVolver={volverAlInicio} />
    : moduloActual.renderizar(contextoModulo)

  return (
    <MarcoAdministrativo
      modulo={moduloActual}
      usuario={usuario}
      ceremoniaActiva={ceremoniaActiva}
      tema={tema}
      cuadriculaActiva={cuadriculaActiva}
      marcaAguaActiva={marcaAguaActiva}
      mostrarCircuito={!esPorteria(usuario)}
      onNavegar={onNavegar}
      onVolverAlInicio={volverAlInicio}
      onCerrarSesion={onCerrarSesion}
    >
      {contenido}
    </MarcoAdministrativo>
  )
}
