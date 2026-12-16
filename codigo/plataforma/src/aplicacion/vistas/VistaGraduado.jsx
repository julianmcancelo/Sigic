'use client'
import React from 'react'
import { PanelGraduado } from '@/modulos/portal-graduado/PanelGraduado'
import { HistorialGraduado } from '@/modulos/portal-graduado/HistorialGraduado'
import { PantallaAceptacion } from '@/modulos/portal-graduado/PantallaAceptacion'

/**
 * Sesión del graduado: aceptación de la invitación, panel completo o consulta
 * histórica. Si el personal la abre en modo vista previa, se agrega una franja arriba.
 */
export function VistaGraduado({
  graduado, esModoPreview,
  onAceptar, onRechazar, onCerrarSesion, onCambiarCeremonia,
}) {
  const ceremoniaActiva = graduado.ceremonia_activa === true || graduado.ceremonia_activa === 1
  let contenido

  if (graduado.estado === 'PENDIENTE' && ceremoniaActiva) {
    contenido = <PantallaAceptacion graduado={graduado} onAceptar={onAceptar} onRechazar={onRechazar} />
  } else if ((graduado.estado === 'ACEPTADO' || graduado.estado === 'CONFIRMADO') && ceremoniaActiva) {
    contenido = <PanelGraduado key={graduado.id} graduadoSesion={graduado} onCerrarSesion={onCerrarSesion} />
  } else {
    // Rechazadas y ceremonias anteriores: consulta histórica protegida.
    contenido = (
      <HistorialGraduado
        graduado={graduado}
        onCerrarSesion={onCerrarSesion}
        onRevertirRechazo={onAceptar}
        onCambiarCeremonia={onCambiarCeremonia}
      />
    )
  }

  if (!esModoPreview) return contenido

  return (
    <div className="min-h-screen flex flex-col bg-[#F0F4F8]">
      <div className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-md text-white px-4 sm:px-6 py-2.5 flex items-center justify-between border-b border-sky-500/40 shadow-lg">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-sky-400 animate-pulse" />
          <span className="bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border border-sky-500/30 shrink-0">
            Vista Previa Admin
          </span>
          <span className="text-slate-400 text-xs font-bold hidden sm:inline">|</span>
          <span className="text-xs font-bold text-slate-200 truncate">
            Visualizando portal de {graduado.nombre} {graduado.dni ? `(${graduado.dni})` : ''}
          </span>
        </div>
        <button
          type="button"
          onClick={onCerrarSesion}
          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-600 text-white text-[11px] font-bold transition-all cursor-pointer border border-white/10 shrink-0 ml-3"
        >
          Cerrar Vista Previa
        </button>
      </div>
      <div className="flex-1">{contenido}</div>
    </div>
  )
}
