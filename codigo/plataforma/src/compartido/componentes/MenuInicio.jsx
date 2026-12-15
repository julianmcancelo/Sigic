'use client'

import React, { forwardRef, useEffect, useRef, useState } from 'react'
import { Search, X, CalendarDays, LogOut, ChevronRight, LayoutGrid } from 'lucide-react'
import { puedeAccederVista, normalizarRol } from '@/compartido/permisos'

const DESCRIPCIONES = {
  bienvenida: ['Panel Principal', 'Resumen y circuito guiado', 'inicio home dashboard'],
  'gestion-ceremonias': ['Ceremonias', 'Fechas, lugar y datos del acto', 'crear evento'],
  'gestion-graduados': ['Graduados', 'Padrón e importación Excel', 'alumnos egresados'],
  convocatoria: ['Invitaciones', 'Envío y confirmaciones OTP', 'correo email'],
  'preparacion-ceremonia': ['Asientos', 'Ubicación de graduados e invitados', 'butacas'],
  'seleccion-asientos': ['Plano del auditorio', 'Filas y sectores del lugar', 'anfiteatro mapa'],
  'despacho-credenciales': ['Credenciales QR', 'Emisión y envío de pases grupales', 'pases'],
  'control-ingreso': ['Control de ingreso', 'Escanear pases en puerta', 'qr porteria escaner'],
  'estado-ceremonia': ['Asistencia en vivo', 'Quién llegó y quién falta', 'vivo proyeccion'],
  'panel-reportes': ['Reportes', 'Estadísticas y exportación', 'informes'],
  'gestion-profesores': ['Profesores y padrinos', 'Docentes entregadores', 'docentes'],
  'gestion-porteria': ['Personal de puerta', 'Cuentas y permisos de portería', 'seguridad usuarios'],
  ajustes: ['Configuración', 'Datos institucionales y correo', 'preferencias'],
  'manual-usuario': ['Manual de ayuda', 'Guía paso a paso', 'soporte'],
  'centro-control': ['Centro de control', 'Infraestructura y auditoría', 'sistema'],
  'acerca-de': ['Acerca de', 'Instituto Tecnológico Beltrán', 'version'],
  'actualizar-sigic': ['Actualizar', 'Buscar actualizaciones', 'update'],
}

const CATEGORIAS = [
  { id: 'todos', label: 'Todo' },
  {
    id: 'antes',
    label: 'Antes del acto',
    apps: ['gestion-ceremonias', 'gestion-graduados', 'gestion-profesores', 'convocatoria', 'preparacion-ceremonia', 'seleccion-asientos'],
  },
  {
    id: 'acto',
    label: 'El día del acto',
    apps: ['control-ingreso', 'gestion-porteria', 'estado-ceremonia', 'despacho-credenciales'],
  },
  {
    id: 'sistema',
    label: 'Sistema',
    apps: ['panel-reportes', 'ajustes', 'centro-control', 'manual-usuario', 'acerca-de', 'actualizar-sigic'],
  },
]

const normalizar = (v) =>
  String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export const MenuInicio = forwardRef(function MenuInicio(
  {
    aplicaciones = [],
    usuario,
    ceremonia,
    onAbrir,
    onCerrar,
    onCerrarSesion,
    esModal = false,
  },
  ref
) {
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('todos')
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onCerrar?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCerrar])

  const disponibles = aplicaciones.filter((app) => {
    if (app.id === 'acerca-de' || app.id === 'actualizar-sigic') return true
    return puedeAccederVista(usuario, app.id)
  })

  const termino = normalizar(busqueda.trim())
  const lista = disponibles.filter((app) => {
    const meta = DESCRIPCIONES[app.id] || [app.titulo, '', '']
    if (termino) {
      return normalizar(`${app.titulo} ${meta.join(' ')}`).includes(termino)
    }
    if (categoria !== 'todos') {
      const cat = CATEGORIAS.find((c) => c.id === categoria)
      return cat?.apps?.includes(app.id)
    }
    return true
  })

  const iniciales =
    String(usuario?.nombre || 'SG')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'SG'

  const panel = (
    <div
      ref={ref}
      role="dialog"
      aria-label="Menú de secciones SiGIC"
      className="w-full max-w-[680px] bg-white border border-[#E2E8F0] rounded-[22px] shadow-2xl overflow-hidden text-[#0E1E45] flex flex-col max-h-[82vh]"
    >
      {/* Buscador */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-[#EEF2F6]">
        <Search size={19} className="text-[#1662D6] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar una sección… (ej. graduados, asientos, QR)"
          className="flex-1 bg-transparent text-[15px] font-semibold text-[#0E1E45] placeholder:text-[#8A95A8] outline-none"
        />
        {busqueda && (
          <button
            type="button"
            onClick={() => setBusqueda('')}
            className="p-1 rounded-lg text-[#8A95A8] hover:text-[#0E1E45] hover:bg-[#F3F6FA] cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
        {onCerrar && (
          <button
            type="button"
            onClick={onCerrar}
            className="text-xs font-bold text-[#5A6680] border border-[#E2E8F0] px-2.5 py-1 rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
          >
            ESC
          </button>
        )}
      </div>

      {/* Categorías */}
      {!termino && (
        <div className="flex items-center gap-1.5 px-5 py-2.5 bg-[#FAFBFD] border-b border-[#EEF2F6] overflow-x-auto">
          {CATEGORIAS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoria(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
                categoria === cat.id
                  ? 'bg-[#0E1E45] text-white'
                  : 'text-[#5A6680] hover:bg-[#E8EDF4]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* Ceremonia activa */}
      {ceremonia && !termino && (
        <div className="mx-5 mt-3.5 px-4 py-2.5 rounded-xl bg-[#F0F6FF] border border-[#D6E6FD] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#0E1E45] min-w-0">
            <CalendarDays size={15} className="text-[#1662D6] shrink-0" />
            <span className="truncate">
              Ceremonia activa: <strong>{ceremonia.nombre}</strong>
            </span>
          </div>
          {puedeAccederVista(usuario, 'gestion-ceremonias') && (
            <button
              type="button"
              onClick={() => {
                onAbrir?.('gestion-ceremonias')
                onCerrar?.()
              }}
              className="text-xs font-extrabold text-[#1662D6] hover:underline shrink-0 cursor-pointer"
            >
              Cambiar
            </button>
          )}
        </div>
      )}

      {/* Grilla de secciones */}
      <div className="flex-1 overflow-y-auto p-5">
        {lista.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {lista.map((app) => {
              const Icono = app.icono || LayoutGrid
              const meta = DESCRIPCIONES[app.id] || [app.titulo, 'Abrir módulo']
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    onAbrir?.(app.id)
                    onCerrar?.()
                  }}
                  className="group text-left p-3.5 rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#BFD7F8] hover:bg-[#F7FAFF] flex items-center gap-3.5 transition-all cursor-pointer"
                >
                  <span className="w-10 h-10 shrink-0 rounded-xl bg-[#E6F0FD] text-[#1662D6] flex items-center justify-center">
                    <Icono size={19} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-extrabold text-[#0E1E45] truncate">
                      {meta[0] || app.titulo}
                    </span>
                    <span className="block text-xs text-[#5A6680] truncate">{meta[1]}</span>
                  </span>
                  <ChevronRight
                    size={16}
                    className="text-[#8A95A8] group-hover:text-[#1662D6] group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </button>
              )
            })}
          </div>
        ) : (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-bold text-[#5A6680]">No se encontraron secciones para «{busqueda}»</p>
            <button
              type="button"
              onClick={() => setBusqueda('')}
              className="text-xs font-extrabold text-[#1662D6] hover:underline cursor-pointer"
            >
              Limpiar búsqueda
            </button>
          </div>
        )}
      </div>

      {/* Footer de usuario */}
      <div className="px-5 py-3 bg-[#FAFBFD] border-t border-[#EEF2F6] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-full bg-[#0E1E45] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
            {iniciales}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-xs font-extrabold text-[#0E1E45] truncate">{usuario?.nombre || 'Usuario'}</p>
            <p className="text-[11px] font-semibold text-[#5A6680] truncate">{normalizarRol(usuario)}</p>
          </div>
        </div>
        {onCerrarSesion && (
          <button
            type="button"
            onClick={() => {
              onCerrar?.()
              onCerrarSesion()
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut size={14} />
            <span>Cerrar sesión</span>
          </button>
        )}
      </div>
    </div>
  )

  if (esModal) {
    return (
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onCerrar?.()
        }}
        className="fixed inset-0 z-50 bg-[#0E1E45]/40 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
      >
        {panel}
      </div>
    )
  }

  return panel
})
