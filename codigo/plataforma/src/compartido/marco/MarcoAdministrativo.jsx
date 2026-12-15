'use client'

import React from 'react'
import { EncabezadoGlobal } from '@/compartido/componentes/EncabezadoGlobal'
import { CircuitoOperativoPasosCompacto } from '@/compartido/componentes/CircuitoOperativoPasosCompacto'
import { useModoOscuro } from '@/compartido/ganchos/useModoOscuro'

/**
 * Marco visual común a todas las pantallas del área administrativa,
 * incluida la pantalla inicial (Panel de Control).
 *
 * Aporta el fondo según el tema elegido, la cuadrícula y la marca de agua
 * opcionales, el encabezado global, el circuito operativo y el pie institucional,
 * para que todos los módulos compartan la misma estética y el mismo comportamiento.
 */
export function MarcoAdministrativo({
  modulo,
  usuario,
  ceremoniaActiva,
  tema,
  cuadriculaActiva = true,
  marcaAguaActiva = true,
  mostrarCircuito = true,
  onNavegar,
  onVolverAlInicio,
  onCerrarSesion,
  children,
}) {
  const esInicio = modulo?.esInicio === true
  const temaClaro = tema?.tipo === 'claro'

  return (
    <div
      className="relative min-h-screen flex flex-col transition-colors duration-500 overflow-x-hidden font-sans"
      style={{ backgroundColor: temaClaro ? '#F8FAFC' : '#0B1320' }}
    >
      {/* Degradado dinámico según el tema elegido */}
      <div
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-700"
        style={{
          background: temaClaro
            ? `radial-gradient(ellipse at top, ${tema.colores[0]}40, #F8FAFC 70%)`
            : `radial-gradient(ellipse at top, ${tema.colores[1]}55, ${tema.colores[0]} 70%)`,
          opacity: 0.95,
        }}
      />

      {/* Cuadrícula tecnológica opcional */}
      {cuadriculaActiva && (
        <div
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500"
          style={{
            backgroundImage: `linear-gradient(${tema.colorPrincipal}18 1px, transparent 1px), linear-gradient(90deg, ${tema.colorPrincipal}18 1px, transparent 1px)`,
            backgroundSize: '36px 36px',
            maskImage: 'linear-gradient(to bottom, black, transparent 90%)',
          }}
        />
      )}

      {/* Marca de agua institucional opcional */}
      {marcaAguaActiva && (
        <div className="sigic-watermark" aria-hidden="true" style={{ opacity: 0.05 }}>
          <img src="/logo-oficial.png" alt="" />
          <span>SIGIC</span>
          <small>Sistema Integral de Gestión Institucional</small>
        </div>
      )}

      <div className="relative z-10 flex flex-col flex-1">
        <EncabezadoGlobal
          titulo={modulo?.titulo || 'Módulo del Sistema'}
          usuario={usuario}
          onVolver={esInicio ? null : onVolverAlInicio}
          onCerrarSesion={onCerrarSesion}
          onNavegar={onNavegar}
        />

        <main className="flex-1 w-full max-w-7xl mx-auto px-2.5 sm:px-6 py-4 sm:py-8 space-y-4">
          {/* Circuito operativo guiado, visible en todos los módulos menos el inicio (que ya lo muestra en detalle) */}
          {mostrarCircuito && !esInicio && (
            <CircuitoOperativoPasosCompacto
              ceremonia={ceremoniaActiva}
              vistaActual={modulo?.id}
              onNavegar={onNavegar}
            />
          )}

          {modulo?.sinTarjeta ? (
            children
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-3.5 sm:p-6 backdrop-blur-xs">
              {children}
            </div>
          )}
        </main>

        <PieInstitucional />
      </div>
    </div>
  )
}

/** Pie institucional con los mismos colores que el encabezado global. */
function PieInstitucional() {
  const oscuro = useModoOscuro()
  return (
    <footer
      className="border-t"
      style={{
        background: oscuro ? '#111A2E' : '#FFFFFF',
        borderColor: oscuro ? '#1E2C47' : '#E2E8F0',
        color: oscuro ? '#94A3B8' : '#5A6680',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 text-sm">
        SiGIC · Instituto Tecnológico Beltrán · Tecnicatura Superior en Analista de Sistemas
      </div>
    </footer>
  )
}
