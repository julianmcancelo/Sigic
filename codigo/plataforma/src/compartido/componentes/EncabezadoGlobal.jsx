'use client'

import React, { useState, useMemo } from 'react'
import { ArrowLeft, Search, ChevronDown, LogOut, Settings, BookOpen } from 'lucide-react'
import { SelectorTemaAnimado } from '@/compartido/componentes/SelectorTemaAnimado'
import { normalizarRol, puedeAccederVista } from '@/compartido/permisos'
import { COLORES } from '@/compartido/diseno/tokens'

export function EncabezadoGlobal({
  titulo = 'Panel de Control',
  usuario = null,
  onVolver = null,
  onCerrarSesion = null,
  onNavegar = null,
}) {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const iniciales = useMemo(() => {
    const partes = String(usuario?.nombre || 'SG').trim().split(/\s+/)
    return partes.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'SG'
  }, [usuario])

  const abrirBuscador = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
  }


  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 40, background: COLORES.superficie, borderBottom: `1px solid ${COLORES.borde}` }}>
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-3 flex items-center gap-3 sm:gap-4 flex-wrap">
        {/* Marca + Volver */}
        <div className="flex items-center gap-3 shrink-0">
          {onVolver && (
            <button
              type="button"
              onClick={onVolver}
              style={{ borderColor: COLORES.borde, color: COLORES.textoSecundario, background: COLORES.superficie }}
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border text-sm font-bold hover:opacity-85 transition-opacity cursor-pointer"
              title="Volver al inicio"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Inicio</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onVolver?.()}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div style={{ width: 38, height: 38, borderRadius: 10, background: COLORES.suave, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6 }}>
              <img src="/logo.png" alt="SiGIC" className="w-full h-full object-contain" />
            </div>
            <span style={{ color: COLORES.texto }} className="text-xl font-black tracking-tight">SiGIC</span>
          </button>

          {titulo && titulo !== 'Panel de Control' && (
            <span style={{ color: COLORES.apagado, borderColor: COLORES.borde }} className="hidden md:inline-flex items-center pl-3 border-l text-sm font-bold whitespace-nowrap">
              {titulo}
            </span>
          )}
        </div>

        {/* Buscador Ctrl+K */}
        <button
          type="button"
          onClick={abrirBuscador}
          style={{ background: COLORES.entrada, borderColor: COLORES.borde, color: COLORES.apagado }}
          className="hidden lg:flex flex-1 max-w-[360px] items-center gap-2.5 h-10 px-3.5 rounded-xl border text-sm cursor-pointer hover:opacity-90 transition-opacity"
        >
          <Search size={16} />
          <span>Buscar una sección…</span>
          <span style={{ borderColor: COLORES.borde, background: COLORES.superficie }} className="ml-auto text-[11px] font-bold px-1.5 py-0.5 rounded-md border">
            Ctrl K
          </span>
        </button>

        {/* Controles derechos */}
        <div className="ml-auto flex items-center gap-3">
          <SelectorTemaAnimado />

          {usuario && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuAbierto((v) => !v)}
                style={{ background: COLORES.superficie, borderColor: COLORES.borde, color: COLORES.texto }}
                className="flex items-center gap-2.5 h-11 pl-1.5 pr-3.5 rounded-full border cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-[#0E1E45] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  {iniciales}
                </span>
                <span className="hidden sm:inline text-sm font-extrabold whitespace-nowrap">
                  {usuario?.nombre || 'Organizador'}
                </span>
                <ChevronDown size={15} style={{ color: COLORES.apagado }} />
              </button>

              {menuAbierto && (
                <div
                  style={{ background: COLORES.superficie, borderColor: COLORES.borde, color: COLORES.texto }}
                  className="absolute right-0 top-13 min-w-[260px] rounded-2xl border shadow-2xl p-2 z-50"
                >
                  <div style={{ borderColor: COLORES.borde }} className="px-3 py-2.5 border-b mb-1.5">
                    <p className="text-sm font-extrabold whitespace-nowrap">{usuario?.nombre || 'Organizador'}</p>
                    <p style={{ color: COLORES.apagado }} className="text-xs whitespace-nowrap">
                      {normalizarRol(usuario)} · Gestión institucional
                    </p>
                  </div>

                  {onNavegar && puedeAccederVista(usuario, 'ajustes') && (
                    <button
                      type="button"
                      onClick={() => { setMenuAbierto(false); onNavegar('ajustes') }}
                      style={{ color: COLORES.textoSecundario }}
                      className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold hover:bg-blue-500/10 cursor-pointer"
                    >
                      <Settings size={16} />
                      <span>Configuración</span>
                    </button>
                  )}

                  {onNavegar && (
                    <button
                      type="button"
                      onClick={() => { setMenuAbierto(false); onNavegar('manual-usuario') }}
                      style={{ color: COLORES.textoSecundario }}
                      className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold hover:bg-blue-500/10 cursor-pointer"
                    >
                      <BookOpen size={16} />
                      <span>Ayuda y manual</span>
                    </button>
                  )}

                  {onCerrarSesion && (
                    <>
                      <div style={{ background: COLORES.borde }} className="h-px my-1.5" />
                      <button
                        type="button"
                        onClick={() => { setMenuAbierto(false); onCerrarSesion() }}
                        className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <LogOut size={16} />
                        <span>Cerrar sesión</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
