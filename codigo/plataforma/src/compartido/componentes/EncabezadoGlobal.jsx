'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { ArrowLeft, Search, ChevronDown, LogOut, Settings, BookOpen } from 'lucide-react'
import { SelectorTemaAnimado } from '@/compartido/componentes/SelectorTemaAnimado'
import { normalizarRol, puedeAccederVista } from '@/compartido/permisos'

export function EncabezadoGlobal({
  titulo = 'Panel de Control',
  usuario = null,
  onVolver = null,
  onCerrarSesion = null,
  onNavegar = null,
}) {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [oscuro, setOscuro] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  )

  useEffect(() => {
    if (typeof document === 'undefined') return
    const sync = () => setOscuro(document.documentElement.classList.contains('dark'))
    const obs = new MutationObserver(sync)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])

  const iniciales = useMemo(() => {
    const partes = String(usuario?.nombre || 'SG').trim().split(/\s+/)
    return partes.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'SG'
  }, [usuario])

  const abrirBuscador = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
  }

  const c = oscuro
    ? {
        surface: '#111A2E',
        border: '#1E2C47',
        text: '#F1F5F9',
        text2: '#CBD5E1',
        muted: '#94A3B8',
        soft: 'rgba(22, 98, 214, 0.18)',
        input: '#0E1729',
      }
    : {
        surface: '#FFFFFF',
        border: '#E2E8F0',
        text: '#0E1E45',
        text2: '#2A3756',
        muted: '#5A6680',
        soft: '#E6F0FD',
        input: '#F8FAFC',
      }

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 40, background: c.surface, borderBottom: `1px solid ${c.border}` }}>
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-3 flex items-center gap-3 sm:gap-4 flex-wrap">
        {/* Marca + Volver */}
        <div className="flex items-center gap-3 shrink-0">
          {onVolver && (
            <button
              type="button"
              onClick={onVolver}
              style={{ borderColor: c.border, color: c.text2, background: c.surface }}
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
            <div style={{ width: 38, height: 38, borderRadius: 10, background: c.soft, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6 }}>
              <img src="/logo.png" alt="SiGIC" className="w-full h-full object-contain" />
            </div>
            <span style={{ color: c.text }} className="text-xl font-black tracking-tight">SiGIC</span>
          </button>

          {titulo && titulo !== 'Panel de Control' && (
            <span style={{ color: c.muted, borderColor: c.border }} className="hidden md:inline-flex items-center pl-3 border-l text-sm font-bold whitespace-nowrap">
              {titulo}
            </span>
          )}
        </div>

        {/* Buscador Ctrl+K */}
        <button
          type="button"
          onClick={abrirBuscador}
          style={{ background: c.input, borderColor: c.border, color: c.muted }}
          className="hidden lg:flex flex-1 max-w-[360px] items-center gap-2.5 h-10 px-3.5 rounded-xl border text-sm cursor-pointer hover:opacity-90 transition-opacity"
        >
          <Search size={16} />
          <span>Buscar una sección…</span>
          <span style={{ borderColor: c.border, background: c.surface }} className="ml-auto text-[11px] font-bold px-1.5 py-0.5 rounded-md border">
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
                style={{ background: c.surface, borderColor: c.border, color: c.text }}
                className="flex items-center gap-2.5 h-11 pl-1.5 pr-3.5 rounded-full border cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-[#0E1E45] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  {iniciales}
                </span>
                <span className="hidden sm:inline text-sm font-extrabold whitespace-nowrap">
                  {usuario?.nombre || 'Organizador'}
                </span>
                <ChevronDown size={15} style={{ color: c.muted }} />
              </button>

              {menuAbierto && (
                <div
                  style={{ background: c.surface, borderColor: c.border, color: c.text }}
                  className="absolute right-0 top-13 min-w-[260px] rounded-2xl border shadow-2xl p-2 z-50"
                >
                  <div style={{ borderColor: c.border }} className="px-3 py-2.5 border-b mb-1.5">
                    <p className="text-sm font-extrabold whitespace-nowrap">{usuario?.nombre || 'Organizador'}</p>
                    <p style={{ color: c.muted }} className="text-xs whitespace-nowrap">
                      {normalizarRol(usuario)} · Gestión institucional
                    </p>
                  </div>

                  {onNavegar && puedeAccederVista(usuario, 'ajustes') && (
                    <button
                      type="button"
                      onClick={() => { setMenuAbierto(false); onNavegar('ajustes') }}
                      style={{ color: c.text2 }}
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
                      style={{ color: c.text2 }}
                      className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold hover:bg-blue-500/10 cursor-pointer"
                    >
                      <BookOpen size={16} />
                      <span>Ayuda y manual</span>
                    </button>
                  )}

                  {onCerrarSesion && (
                    <>
                      <div style={{ background: c.border }} className="h-px my-1.5" />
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
