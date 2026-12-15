import React, { useState, useEffect, useMemo } from 'react'
import {
  GraduationCap,
  Calendar,
  Users,
  Send,
  Armchair,
  ScanLine,
  BarChart3,
  Shield,
  Settings,
  HelpCircle,
  MapPin,
  Award,
  Activity,
  QrCode,
  ArrowRight,
  ChevronRight,
  Check,
  Search,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  Clock,
  BookOpen,
  Sliders,
} from 'lucide-react'
import { BASE, cabeceras } from '../../servicios/api'
import { puedeAccederVista, normalizarRol } from '../../lib/permisos'
import { AnimatedThemeToggler } from '../../componentes/AnimatedThemeToggler'

function obtenerSaludo(hora) {
  if (hora < 12) return 'Buenos días'
  if (hora < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

function parsearDiaMes(fechaStr) {
  if (!fechaStr) return { dia: '--', mes: '---' }
  const d = new Date(fechaStr.includes('T') ? fechaStr : `${fechaStr}T12:00:00`)
  if (Number.isNaN(d.getTime())) return { dia: '--', mes: '---' }
  const meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
  return { dia: String(d.getDate()).padStart(2, '0'), mes: meses[d.getMonth()] || '---' }
}

export function PanelInicioAdministrativo({
  usuario,
  ceremoniaActiva,
  stats: statsProp,
  graduados: graduadosProp,
  onNavegar,
  onCerrarSesion,
  onAbrirBuscador,
  mostrarHeader = false,
}) {
  const [ahora, setAhora] = useState(() => new Date())
  const [pasoSeleccionado, setPasoSeleccionado] = useState(0)
  const [mostrarResumen, setMostrarResumen] = useState(false)
  const [modoVista, setModoVista] = useState('tarjetas') // 'tarjetas' | 'lista' | 'compacta'
  const [oscuro, setOscuro] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  )

  useEffect(() => {
    if (typeof document === 'undefined') return
    const syncTema = () => setOscuro(document.documentElement.classList.contains('dark'))
    const obs = new MutationObserver(syncTema)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false)
  const [statsLocal, setStatsLocal] = useState(null)
  const [graduadosLocal, setGraduadosLocal] = useState([])

  const stats = statsProp ?? statsLocal
  const graduados = graduadosProp ?? graduadosLocal

  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!usuario || (statsProp !== undefined && graduadosProp !== undefined)) return
    let activo = true
    const cerQuery = ceremoniaActiva?.id ? `?ceremoniaId=${ceremoniaActiva.id}` : ''
    const opts = { headers: cabeceras(), credentials: 'include' }
    Promise.all([
      fetch(`${BASE}/stats${cerQuery}`, opts),
      fetch(`${BASE}/egresados${cerQuery}`, opts),
    ])
      .then(async ([rSt, rGr]) => {
        if (!activo) return
        if (rSt.status === 401 || rGr.status === 401) {
          onCerrarSesion?.()
          return
        }
        const st = rSt.ok ? await rSt.json().catch(() => null) : null
        const gr = rGr.ok ? await rGr.json().catch(() => []) : []
        if (st) setStatsLocal(st)
        if (Array.isArray(gr)) setGraduadosLocal(gr)
      })
      .catch(() => {})
    return () => { activo = false }
  }, [usuario, ceremoniaActiva?.id, statsProp, graduadosProp, onCerrarSesion])

  const primerNombre = useMemo(() => {
    const n = (usuario?.nombre || 'Organizador').trim()
    return n.split(' ')[0] || 'Organizador'
  }, [usuario])

  const iniciales = useMemo(() => {
    const partes = String(usuario?.nombre || 'SG').trim().split(/\s+/)
    return partes.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'SG'
  }, [usuario])

  const fechaTexto = useMemo(() => {
    try {
      return ahora.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
    } catch {
      return ''
    }
  }, [ahora])

  const horaTexto = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`
  const { dia: diaCer, mes: mesCer } = parsearDiaMes(ceremoniaActiva?.fecha)

  const totalGraduados = stats?.totalGraduados ?? graduados.length ?? 0
  const totalInvitados = stats?.totalInvitados ?? 0
  const presentes = stats?.presentes ?? stats?.ingresos ?? 0
  const ocupacionPct = Math.min(100, Math.round(stats?.porcentajeOcupacion ?? stats?.ocupacion ?? 0))
  const invitadosEnviados = graduados.filter((g) => g.invitacion_enviada || g.estado !== 'PENDIENTE').length
  const conAsiento = graduados.filter((g) => Boolean(g.asiento_id)).length

  const pasos = useMemo(
    () =>
      [
        {
          id: 'gestion-ceremonias',
          name: 'Ceremonia',
          listo: Boolean(ceremoniaActiva?.id),
          st: ceremoniaActiva?.id ? 'Listo' : 'Pendiente',
          kicker: 'PASO 1 DE 5 · CEREMONIA',
          title: ceremoniaActiva?.nombre ? `${ceremoniaActiva.nombre} activa` : 'Definí la ceremonia activa',
          desc: ceremoniaActiva?.nombre
            ? `Fecha: ${ceremoniaActiva.fecha || 'Por definir'} · Lugar: ${ceremoniaActiva.lugar || 'Auditorio Beltrán'}.`
            : 'Creá o activá la ceremonia de colación para habilitar el padrón, invitaciones y mapa de butacas.',
        },
        {
          id: 'gestion-graduados',
          name: 'Graduados',
          listo: totalGraduados > 0,
          st: totalGraduados > 0 ? `${totalGraduados} cargados` : 'Pendiente',
          kicker: 'PASO 2 DE 5 · PADRÓN',
          title: totalGraduados > 0 ? `${totalGraduados} egresados en padrón` : 'Importá el padrón de egresados',
          desc: 'Cargá el listado desde Excel o agregá egresados manualmente con legajo, DNI, carrera y correo.',
        },
        {
          id: 'convocatoria',
          name: 'Invitaciones',
          listo: invitadosEnviados > 0,
          st: invitadosEnviados > 0 ? `${invitadosEnviados} enviadas` : 'Ahora',
          kicker: 'PASO 3 DE 5 · CONVOCATORIA',
          title: 'Enviá las invitaciones digitales',
          desc: 'Cada egresado recibe su enlace directo con código OTP para confirmar asistencia y cargar acompañantes sin contraseñas.',
        },
        {
          id: 'preparacion-ceremonia',
          name: 'Asientos',
          listo: conAsiento > 0,
          st: conAsiento > 0 ? `${conAsiento} asignados` : 'Pendiente',
          kicker: 'PASO 4 DE 5 · ANFITEATRO',
          title: 'Asigná ubicaciones en el auditorio',
          desc: 'Organizá las butacas de egresados, acompañantes y docentes entregadores con control real de aforo.',
        },
        {
          id: 'control-ingreso',
          name: 'Acreditación',
          listo: presentes > 0,
          st: presentes > 0 ? `${presentes} ingresos` : 'Más adelante',
          kicker: 'PASO 5 DE 5 · DÍA DEL ACTO',
          title: 'Control de ingreso QR en puerta',
          desc: 'Escaneá credenciales grupales desde la web o la app móvil de portería para registrar ingresos al instante.',
        },
      ].filter((p) => puedeAccederVista(usuario, p.id)),
    [usuario, ceremoniaActiva, totalGraduados, invitadosEnviados, conAsiento, presentes]
  )

  const listosCount = pasos.filter((p) => p.listo).length
  const progresoPct = pasos.length ? Math.round((listosCount / pasos.length) * 100) : 0
  const pasoActual = pasos[pasoSeleccionado] || pasos[0]

  const gruposSecciones = [
    {
      titulo: 'Antes del acto',
      subtitulo: 'Lo que se prepara en las semanas previas',
      iconoGrupo: Calendar,
      colorGrupo: oscuro ? '#E6E8EB' : '#0E1E45',
      items: [
        { id: 'gestion-ceremonias', titulo: 'Ceremonias', desc: 'Fecha, lugar y datos del acto', icono: Calendar, badge: ceremoniaActiva?.id ? 'Listo' : null, badgeTipo: 'ok' },
        { id: 'gestion-graduados', titulo: 'Graduados', desc: 'Lista de egresados de la ceremonia', icono: GraduationCap, badge: totalGraduados > 0 ? 'Listo' : null, badgeTipo: 'ok' },
        { id: 'gestion-profesores', titulo: 'Profesores y padrinos', desc: 'Quién acompaña a cada graduado', icono: Award, badge: null },
        { id: 'convocatoria', titulo: 'Invitaciones', desc: 'Envío y confirmaciones de asistencia', icono: Send, badge: invitadosEnviados > 0 ? 'Listo' : 'Ahora', badgeTipo: invitadosEnviados > 0 ? 'ok' : 'now' },
        { id: 'preparacion-ceremonia', titulo: 'Asientos', desc: 'Ubicación de graduados e invitados', icono: Armchair, badge: conAsiento > 0 ? 'Listo' : null, badgeTipo: 'ok' },
        { id: 'seleccion-asientos', titulo: 'Plano del auditorio', desc: 'Filas y sectores del lugar', icono: MapPin, badge: null },
      ],
    },
    {
      titulo: 'El día del acto',
      subtitulo: ceremoniaActiva?.fecha ? `Lo que se usa durante la ceremonia (${ceremoniaActiva.fecha})` : 'Lo que se usa durante la ceremonia',
      iconoGrupo: Clock,
      colorGrupo: '#1662D6',
      items: [
        { id: 'control-ingreso', titulo: 'Control de ingreso', desc: 'Escanear los pases en la puerta', icono: ScanLine, badge: 'Más adelante', badgeTipo: 'later' },
        { id: 'gestion-porteria', titulo: 'Personal de puerta', desc: 'Quién controla el ingreso', icono: Shield, badge: null },
        { id: 'estado-ceremonia', titulo: 'Asistencia en vivo', desc: 'Quién llegó y quién falta', icono: Activity, badge: null },
        { id: 'despacho-credenciales', titulo: 'Credenciales QR', desc: 'Emisión y envío de pases grupales', icono: QrCode, badge: null },
      ],
    },
  ]
    .map((g) => ({ ...g, items: g.items.filter((i) => puedeAccederVista(usuario, i.id)) }))
    .filter((g) => g.items.length > 0)

  // Paleta fiel al HTML (claro / oscuro)
  const c = oscuro
    ? {
        bg: '#0B111E',
        surface: '#111A2E',
        border: '#1E2C47',
        text: '#F1F5F9',
        text2: '#CBD5E1',
        muted: '#94A3B8',
        faint: '#64748B',
        soft: 'rgba(22, 98, 214, 0.18)',
        accent: '#60A5FA',
        btn: '#1662D6',
        track: '#1E2C47',
        input: '#0E1729',
        ok: '#4ADE80',
        okBg: 'rgba(22, 163, 74, 0.18)',
      }
    : {
        bg: '#F5F7FA',
        surface: '#FFFFFF',
        border: '#E2E8F0',
        text: '#0E1E45',
        text2: '#2A3756',
        muted: '#5A6680',
        faint: '#8A95A8',
        soft: '#E6F0FD',
        accent: '#1662D6',
        btn: '#1662D6',
        track: '#E8EDF4',
        input: '#F8FAFC',
        ok: '#15803D',
        okBg: '#DCFCE7',
      }

  const renderBadge = (item) => {
    if (!item.badge) return null
    if (item.badgeTipo === 'ok') {
      return (
        <span style={{ fontSize: 12, fontWeight: 800, color: c.ok, background: c.okBg, padding: '3px 10px', borderRadius: 999 }}>
          {item.badge}
        </span>
      )
    }
    if (item.badgeTipo === 'now') {
      return (
        <span style={{ fontSize: 12, fontWeight: 800, color: '#FFFFFF', background: c.btn, padding: '3px 10px', borderRadius: 999 }}>
          {item.badge}
        </span>
      )
    }
    return (
      <span style={{ fontSize: 12, fontWeight: 800, color: c.faint, border: `1px solid ${c.border}`, padding: '2px 10px', borderRadius: 999 }}>
        {item.badge}
      </span>
    )
  }

  return (
    <div style={{ minHeight: '100dvh', background: c.bg, color: c.text, display: 'flex', flexDirection: 'column', transition: 'background-color .25s ease, color .25s ease' }}>
      {mostrarHeader && (
        <header style={{ position: 'sticky', top: 0, zIndex: 30, background: c.surface, borderBottom: `1px solid ${c.border}` }}>
          <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-3.5 flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-3 shrink-0">
              <div style={{ width: 38, height: 38, borderRadius: 10, background: c.soft, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6 }}>
                <img src="/logo.png" alt="SiGIC" className="w-full h-full object-contain" />
              </div>
              <span className="text-xl font-black tracking-tight">SiGIC</span>
            </div>

            {onAbrirBuscador && (
              <button
                type="button"
                onClick={onAbrirBuscador}
                style={{ background: c.input, borderColor: c.border, color: c.muted }}
                className="hidden sm:flex flex-1 max-w-[440px] items-center gap-2.5 h-11 px-3.5 rounded-xl border text-[15px] cursor-pointer hover:opacity-90 transition-opacity"
              >
                <Search size={18} />
                <span>Buscar una sección…</span>
              </button>
            )}

            <div className="ml-auto flex items-center gap-2.5">
              <AnimatedThemeToggler />

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuUsuarioAbierto((v) => !v)}
                  style={{ background: c.surface, borderColor: c.border, color: c.text }}
                  className="flex items-center gap-2.5 h-11 pl-1 pr-3 rounded-full border cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-full bg-[#0E1E45] text-white text-xs font-extrabold flex items-center justify-center">
                    {iniciales}
                  </span>
                  <span className="hidden sm:inline text-[15px] font-extrabold whitespace-nowrap">
                    {usuario?.nombre || 'Organizador'}
                  </span>
                  <ChevronDown size={16} style={{ color: c.muted }} />
                </button>

                {menuUsuarioAbierto && (
                  <div
                    style={{ background: c.surface, borderColor: c.border }}
                    className="absolute right-0 top-13 w-68 rounded-2xl border shadow-2xl p-2 z-40"
                  >
                    <div style={{ borderColor: c.border }} className="flex items-center gap-3 px-3 py-2.5 border-b mb-1.5">
                      <span className="w-10 h-10 rounded-full bg-[#0E1E45] text-white text-sm font-extrabold flex items-center justify-center shrink-0">
                        {iniciales}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold truncate">{usuario?.nombre || 'Organizador'}</p>
                        <p style={{ color: c.muted }} className="text-xs truncate">{normalizarRol(usuario)} · Gestión institucional</p>
                      </div>
                    </div>
                    {puedeAccederVista(usuario, 'ajustes') && (
                      <button
                        type="button"
                        onClick={() => { setMenuUsuarioAbierto(false); onNavegar('ajustes') }}
                        style={{ color: c.text2 }}
                        className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-500/10 cursor-pointer"
                      >
                        <Sliders size={16} />
                        <span>Configuración</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => { setMenuUsuarioAbierto(false); onNavegar('manual-usuario') }}
                      style={{ color: c.text2 }}
                      className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-500/10 cursor-pointer"
                    >
                      <BookOpen size={16} />
                      <span>Ayuda y manual</span>
                    </button>
                    {onCerrarSesion && (
                      <>
                        <div style={{ background: c.border }} className="h-px my-1.5" />
                        <button
                          type="button"
                          onClick={() => { setMenuUsuarioAbierto(false); onCerrarSesion() }}
                          className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <LogOut size={16} />
                          <span>Cerrar sesión</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Contenido Principal */}
      <div className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-8 pt-8 pb-12 space-y-7">
        {/* Saludo */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl sm:text-[38px] font-black leading-tight tracking-tight">
              {obtenerSaludo(ahora.getHours())}, {primerNombre}
            </h1>
            <p style={{ color: c.muted }} className="mt-1.5 text-base sm:text-[17px]">
              {ceremoniaActiva?.nombre ? (
                <>
                  Estás organizando la <strong style={{ color: c.text }}>{ceremoniaActiva.nombre}</strong>
                  {ceremoniaActiva.fecha ? ` · ${ceremoniaActiva.fecha}` : ''}
                  {ceremoniaActiva.lugar ? ` · ${ceremoniaActiva.lugar}` : ''}
                </>
              ) : (
                'Seleccioná o creá una ceremonia para comenzar la organización.'
              )}
            </p>
          </div>
          <span style={{ color: c.muted }} className="text-sm sm:text-[15px] font-bold tabular-nums capitalize">
            {fechaTexto} · {horaTexto} h
          </span>
        </div>

        {/* Preparación de la colación */}
        {pasos.length > 0 && pasoActual && (
          <section style={{ background: c.surface, borderColor: c.border }} className="rounded-[22px] border p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black">Preparación de la colación</h2>
                <p style={{ color: c.muted }} className="text-sm">Tocá un paso para ver qué falta y entrar a esa sección</p>
              </div>
              <div className="flex items-center gap-3 min-w-[220px]">
                <div style={{ background: c.track }} className="flex-1 h-2 rounded-full overflow-hidden">
                  <div style={{ width: `${progresoPct}%`, background: c.btn }} className="h-full rounded-full transition-all duration-500" />
                </div>
                <span style={{ color: c.text2 }} className="text-sm font-extrabold whitespace-nowrap">
                  {listosCount} de {pasos.length} listos
                </span>
              </div>
            </div>

            <div role="tablist" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {pasos.map((p, idx) => {
                const sel = idx === pasoSeleccionado
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={sel}
                    onClick={() => setPasoSeleccionado(idx)}
                    style={{
                      background: sel ? c.soft : c.input,
                      borderColor: sel ? c.btn : c.border,
                      borderWidth: sel ? 2 : 1,
                      color: c.text,
                    }}
                    className="flex flex-col gap-2.5 p-3.5 text-left rounded-[14px] cursor-pointer transition-all"
                  >
                    <span
                      className="h-1 rounded-full w-full"
                      style={{ background: p.listo ? '#16A34A' : sel ? c.btn : c.track }}
                    />
                    <span className="flex items-center gap-2.5">
                      <span
                        className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-black"
                        style={{
                          background: p.listo ? '#16A34A' : sel ? c.btn : 'transparent',
                          color: p.listo || sel ? '#FFFFFF' : c.muted,
                          border: p.listo || sel ? 'none' : `2px solid ${c.border}`,
                        }}
                      >
                        {p.listo ? <Check size={14} strokeWidth={3} /> : idx + 1}
                      </span>
                      <span className="flex flex-col leading-tight min-w-0">
                        <span className="text-[15px] font-extrabold truncate">{p.name}</span>
                        <span className="text-xs font-bold truncate" style={{ color: p.listo ? c.ok : sel ? c.accent : c.muted }}>
                          {p.st}
                        </span>
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="relative overflow-hidden rounded-[18px] bg-[#0E1E45] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-28 -top-36 w-96 h-96 rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(27,161,226,.26) 0%, rgba(27,161,226,0) 65%)' }}
              />
              <div className="relative space-y-1.5 max-w-2xl">
                <span className="text-sm font-extrabold text-[#7FD0F5]">{pasoActual.kicker}</span>
                <h3 className="text-2xl font-black leading-tight">{pasoActual.title}</h3>
                <p className="text-base leading-relaxed text-[#C9D3E6]">{pasoActual.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavegar(pasoActual.id)}
                className="relative shrink-0 inline-flex items-center justify-center gap-2.5 h-[52px] px-6 rounded-[14px] bg-white text-[#0E1E45] text-base font-extrabold hover:bg-[#F0F6FF] transition-colors cursor-pointer"
              >
                <span>Entrar a {pasoActual.name}</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </section>
        )}

        {/* Resumen */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">Resumen</h2>
            <button
              type="button"
              onClick={() => setMostrarResumen((v) => !v)}
              style={{ background: c.surface, borderColor: c.border, color: c.text2 }}
              className="inline-flex items-center gap-2 h-10 px-3.5 rounded-[10px] border text-sm font-bold cursor-pointer"
            >
              <BarChart3 size={17} />
              <span>{mostrarResumen ? 'Ocultar resumen' : 'Ver resumen'}</span>
            </button>
          </div>

          {mostrarResumen && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Graduados', valor: totalGraduados, sub: 'cargados para esta ceremonia', icono: GraduationCap },
                { label: 'Invitados', valor: totalInvitados, sub: 'confirmados por los graduados', icono: Users },
                { label: 'Ya ingresaron', valor: presentes, sub: 'el día del acto', icono: ScanLine },
                { label: 'Asientos ocupados', valor: `${ocupacionPct}%`, sub: 'del auditorio', icono: Armchair },
              ].map((m) => {
                const Icono = m.icono
                return (
                  <div
                    key={m.label}
                    style={{ background: c.surface, borderColor: c.border }}
                    className="rounded-[18px] border p-5 flex items-center gap-4"
                  >
                    <span style={{ background: c.soft, color: c.accent }} className="w-12 h-12 shrink-0 rounded-[14px] flex items-center justify-center">
                      <Icono size={22} />
                    </span>
                    <div className="min-w-0">
                      <p style={{ color: c.text2 }} className="text-sm font-extrabold">{m.label}</p>
                      <p className="text-3xl font-black leading-tight tabular-nums">{m.valor}</p>
                      <p style={{ color: c.muted }} className="text-xs truncate">{m.sub}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Secciones + Aside Derecho */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <section className="flex-1 min-w-0 w-full space-y-6">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="text-xl font-black">Secciones</h2>
              <div style={{ background: c.track }} className="inline-flex p-1 rounded-xl gap-0.5">
                {[
                  { id: 'tarjetas', label: 'Tarjetas' },
                  { id: 'lista', label: 'Lista' },
                  { id: 'compacta', label: 'Íconos' },
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setModoVista(v.id)}
                    style={{
                      background: modoVista === v.id ? c.surface : 'transparent',
                      color: modoVista === v.id ? c.text : c.muted,
                    }}
                    className="h-9 px-3.5 rounded-[9px] text-sm font-extrabold transition-all cursor-pointer"
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            {gruposSecciones.map((grupo) => {
              const IconoGrupo = grupo.iconoGrupo
              return (
                <div key={grupo.titulo} className="space-y-3.5">
                  <div className="flex items-center gap-3">
                    <span
                      style={{ background: grupo.colorGrupo, color: oscuro && grupo.colorGrupo === '#E6E8EB' ? '#0B111E' : '#FFFFFF' }}
                      className="w-9 h-9 shrink-0 rounded-[10px] flex items-center justify-center"
                    >
                      <IconoGrupo size={18} />
                    </span>
                    <div>
                      <h3 className="text-[17px] font-black leading-tight">{grupo.titulo}</h3>
                      <p style={{ color: c.muted }} className="text-sm">{grupo.subtitulo}</p>
                    </div>
                    <span style={{ background: c.border }} className="hidden sm:block flex-1 h-px ml-2" />
                    <span style={{ color: c.faint }} className="hidden sm:inline text-xs font-bold">{grupo.items.length} secciones</span>
                  </div>

                  {modoVista === 'tarjetas' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                      {grupo.items.map((item) => {
                        const Icono = item.icono
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onNavegar(item.id)}
                            style={{ background: c.surface, borderColor: c.border, color: c.text }}
                            className="group text-left rounded-[18px] border p-5 min-h-[178px] flex flex-col justify-between gap-4 hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span style={{ background: c.soft, color: c.accent }} className="w-12 h-12 rounded-[14px] flex items-center justify-center">
                                <Icono size={22} />
                              </span>
                              {renderBadge(item)}
                            </div>
                            <div>
                              <p className="text-[17px] font-extrabold">{item.titulo}</p>
                              <p style={{ color: c.muted }} className="mt-1 text-sm leading-snug">{item.desc}</p>
                            </div>
                            <span style={{ color: c.accent }} className="inline-flex items-center gap-1.5 text-sm font-extrabold group-hover:gap-2.5 transition-all">
                              <span>Entrar</span>
                              <ArrowRight size={15} />
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {modoVista === 'lista' && (
                    <div style={{ background: c.surface, borderColor: c.border }} className="rounded-[18px] border overflow-hidden divide-y" >
                      {grupo.items.map((item) => {
                        const Icono = item.icono
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onNavegar(item.id)}
                            style={{ borderColor: c.border, color: c.text }}
                            className="w-full text-left px-4 py-3.5 min-h-[68px] flex items-center gap-4 hover:bg-blue-500/5 transition-colors cursor-pointer"
                          >
                            <span style={{ background: c.soft, color: c.accent }} className="w-10 h-10 shrink-0 rounded-[11px] flex items-center justify-center">
                              <Icono size={20} />
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-base font-extrabold truncate">{item.titulo}</p>
                              <p style={{ color: c.muted }} className="text-sm truncate">{item.desc}</p>
                            </div>
                            <div className="hidden sm:block">{renderBadge(item)}</div>
                            <span style={{ borderColor: c.border, color: c.accent }} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] border text-sm font-extrabold shrink-0">
                              <span>Abrir</span>
                              <ChevronRight size={15} />
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {modoVista === 'compacta' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {grupo.items.map((item) => {
                        const Icono = item.icono
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onNavegar(item.id)}
                            style={{ background: c.surface, borderColor: c.border, color: c.text }}
                            className="rounded-2xl border p-4 min-h-[120px] flex flex-col items-center justify-center text-center gap-2.5 hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer"
                          >
                            <span style={{ background: c.soft, color: c.accent }} className="w-11 h-11 rounded-full flex items-center justify-center">
                              <Icono size={21} />
                            </span>
                            <span className="text-sm font-extrabold leading-snug">{item.titulo}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </section>

          {/* Aside Derecho */}
          <aside className="w-full lg:w-[310px] shrink-0 space-y-5 lg:pt-14">
            <section style={{ background: c.surface, borderColor: c.border }} className="rounded-[20px] border p-5 space-y-3.5">
              <h2 className="text-base font-black">Próxima ceremonia</h2>
              <button
                type="button"
                onClick={() => puedeAccederVista(usuario, 'gestion-ceremonias') && onNavegar('gestion-ceremonias')}
                className="w-full text-left flex items-center gap-3.5 cursor-pointer"
              >
                <span style={{ background: c.soft }} className="w-[52px] h-[56px] shrink-0 rounded-xl flex flex-col items-center justify-center leading-none">
                  <span className="text-xl font-black">{diaCer}</span>
                  <span style={{ color: c.accent }} className="text-[11px] font-extrabold mt-1">{mesCer}</span>
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-extrabold truncate">
                    {ceremoniaActiva?.nombre || 'Sin ceremonia activa'}
                  </span>
                  <span style={{ color: c.muted }} className="block text-sm truncate">
                    {ceremoniaActiva?.lugar || 'Auditorio Beltrán'}
                  </span>
                </span>
              </button>
            </section>

            <section style={{ background: c.surface, borderColor: c.border }} className="rounded-[20px] border p-5 space-y-2.5">
              <h2 className="text-base font-black">¿Necesitás ayuda?</h2>
              <button
                type="button"
                onClick={() => onNavegar('manual-usuario')}
                style={{ color: c.accent }}
                className="w-full text-left flex items-center gap-2.5 text-[15px] font-bold py-1.5 hover:underline cursor-pointer"
              >
                <BookOpen size={18} />
                <span>Ver el manual paso a paso</span>
              </button>
              {puedeAccederVista(usuario, 'panel-reportes') && (
                <button
                  type="button"
                  onClick={() => onNavegar('panel-reportes')}
                  style={{ color: c.accent }}
                  className="w-full text-left flex items-center gap-2.5 text-[15px] font-bold py-1.5 hover:underline cursor-pointer"
                >
                  <BarChart3 size={18} />
                  <span>Ver reportes y estadísticas</span>
                </button>
              )}
            </section>

            {puedeAccederVista(usuario, 'ajustes') && (
              <button
                type="button"
                onClick={() => onNavegar('ajustes')}
                style={{ background: c.surface, borderColor: c.border, color: c.text2 }}
                className="w-full rounded-2xl border px-5 py-4 flex items-center gap-3 hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer"
              >
                <Sliders size={19} />
                <span className="flex-1 text-left text-[15px] font-bold">Configuración</span>
                <ChevronRight size={18} style={{ color: c.faint }} />
              </button>
            )}
          </aside>
        </div>
      </div>

      {/* Footer */}
      {mostrarHeader && (
        <footer style={{ background: c.surface, borderTop: `1px solid ${c.border}` }}>
          <div style={{ color: c.muted }} className="max-w-[1240px] mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-3 flex-wrap text-sm">
            <span>SiGIC · Instituto Tecnológico Beltrán · Tecnicatura Superior en Analista de Sistemas</span>
            <span>Todo funciona correctamente</span>
          </div>
        </footer>
      )}
    </div>
  )
}
