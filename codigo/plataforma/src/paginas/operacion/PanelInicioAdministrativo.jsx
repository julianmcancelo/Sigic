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
  Map,
  Award,
  Activity,
  QrCode,
  ArrowRight,
  Check,
  LayoutGrid,
  List,
  Search,
  LogOut,
  ChevronDown,
} from 'lucide-react'
import { BASE, cabeceras } from '../../servicios/api'
import { puedeAccederVista, normalizarRol } from '../../lib/permisos'

function obtenerSaludo(hora) {
  if (hora < 12) return 'Buenos días'
  if (hora < 20) return 'Buenas tardes'
  return 'Buenas noches'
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
  const [mostrarResumen, setMostrarResumen] = useState(true)
  const [modoVista, setModoVista] = useState('tarjetas') // 'tarjetas' | 'lista'
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false)
  const [statsLocal, setStatsLocal] = useState(null)
  const [graduadosLocal, setGraduadosLocal] = useState([])

  const stats = statsProp ?? statsLocal
  const graduados = graduadosProp ?? graduadosLocal

  useEffect(() => {
    if (statsProp !== undefined && graduadosProp !== undefined) return
    let activo = true
    const cerQuery = ceremoniaActiva?.id ? `?ceremoniaId=${ceremoniaActiva.id}` : ''
    Promise.all([
      fetch(`${BASE}/stats${cerQuery}`, { headers: cabeceras() }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`${BASE}/egresados${cerQuery}`, { headers: cabeceras() }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]).then(([st, gr]) => {
      if (!activo) return
      if (st) setStatsLocal(st)
      if (Array.isArray(gr)) setGraduadosLocal(gr)
    })
    return () => { activo = false }
  }, [ceremoniaActiva?.id, statsProp, graduadosProp])

  const iniciales = useMemo(() => {
    const partes = String(usuario?.nombre || 'SG').trim().split(/\s+/)
    return partes.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'SG'
  }, [usuario])

  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const primerNombre = useMemo(() => {
    const n = (usuario?.nombre || 'Organizador').trim()
    return n.split(' ')[0] || 'Organizador'
  }, [usuario])

  const fechaTexto = useMemo(() => {
    try {
      return ahora.toLocaleDateString('es-AR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })
    } catch {
      return ''
    }
  }, [ahora])

  const horaTexto = useMemo(() => {
    const h = String(ahora.getHours()).padStart(2, '0')
    const m = String(ahora.getMinutes()).padStart(2, '0')
    return `${h}:${m}`
  }, [ahora])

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
          st: ceremoniaActiva?.id ? 'Configurada' : 'Pendiente',
          kicker: 'PASO 1 DE 5 · CEREMONIA',
          title: ceremoniaActiva?.nombre
            ? `${ceremoniaActiva.nombre} activa`
            : 'Definí la ceremonia activa',
          desc: ceremoniaActiva?.nombre
            ? `Fecha: ${ceremoniaActiva.fecha || 'Por definir'} · Lugar: ${ceremoniaActiva.lugar || 'Auditorio Beltrán'}. Podés editar fechas límite o cupos cuando lo necesites.`
            : 'Creá o activá la ceremonia de colación para habilitar el padrón, invitaciones y mapa de butacas.',
        },
        {
          id: 'gestion-graduados',
          name: 'Graduados',
          listo: totalGraduados > 0,
          st: totalGraduados > 0 ? `${totalGraduados} cargados` : 'Sin cargar',
          kicker: 'PASO 2 DE 5 · PADRÓN',
          title: totalGraduados > 0 ? `${totalGraduados} egresados en padrón` : 'Importá el padrón de egresados',
          desc: 'Cargá el listado completo desde Excel o agregá egresados manualmente con legajo, DNI, carrera y correo.',
        },
        {
          id: 'convocatoria',
          name: 'Invitaciones',
          listo: invitadosEnviados > 0,
          st: invitadosEnviados > 0 ? `${invitadosEnviados} enviadas` : 'Por enviar',
          kicker: 'PASO 3 DE 5 · CONVOCATORIA',
          title: 'Enviá las invitaciones digitales',
          desc: 'Cada egresado recibe su enlace directo con código OTP para confirmar asistencia y cargar acompañantes sin contraseñas.',
        },
        {
          id: 'preparacion-ceremonia',
          name: 'Butacas',
          listo: conAsiento > 0,
          st: conAsiento > 0 ? `${conAsiento} asignadas` : 'Pendiente',
          kicker: 'PASO 4 DE 5 · ANFITEATRO',
          title: 'Asigná ubicaciones en el auditorio',
          desc: 'Organizá las butacas de egresados, acompañantes y docentes entregadores con control real de aforo.',
        },
        {
          id: 'control-ingreso',
          name: 'Acreditación',
          listo: presentes > 0,
          st: presentes > 0 ? `${presentes} ingresos` : 'Día del acto',
          kicker: 'PASO 5 DE 5 · EN VIVO',
          title: 'Control de acceso QR en puerta',
          desc: 'Escaneá credenciales grupales desde la web o la app móvil de portería para registrar ingresos al instante.',
        },
      ].filter((p) => puedeAccederVista(usuario, p.id)),
    [usuario, ceremoniaActiva, totalGraduados, invitadosEnviados, conAsiento, presentes]
  )

  const listosCount = pasos.filter((p) => p.listo).length
  const progresoPct = Math.round((listosCount / pasos.length) * 100)
  const pasoActual = pasos[pasoSeleccionado] || pasos[0]

  const gruposSecciones = [
    {
      titulo: 'Antes del acto',
      subtitulo: 'Lo que se prepara en las semanas previas',
      items: [
        { id: 'gestion-ceremonias', titulo: 'Ceremonias', desc: 'Fechas, sede, cupos y ceremonia activa.', icono: Calendar },
        { id: 'gestion-graduados', titulo: 'Padrón de Graduados', desc: 'Importación Excel y gestión de nómina.', icono: GraduationCap },
        { id: 'convocatoria', titulo: 'Convocatoria', desc: 'Envío de invitaciones y seguimiento OTP.', icono: Send },
        { id: 'preparacion-ceremonia', titulo: 'Preparación y Butacas', desc: 'Asignación de asientos y entregadores.', icono: Armchair },
        { id: 'seleccion-asientos', titulo: 'Editor de Anfiteatro', desc: 'Diseño de filas, sectores y bloqueos.', icono: Map },
        { id: 'gestion-profesores', titulo: 'Cuerpo Docente', desc: 'Docentes habilitados como entregadores.', icono: Award },
      ],
    },
    {
      titulo: 'El día del acto',
      subtitulo: 'Operación en vivo y control de acceso',
      items: [
        { id: 'control-ingreso', titulo: 'Control de Ingreso', desc: 'Acreditación QR de egresados e invitados.', icono: ScanLine },
        { id: 'estado-ceremonia', titulo: 'Ceremonia en Vivo', desc: 'Monitor de ingresos y estado del auditorio.', icono: Activity },
        { id: 'despacho-credenciales', titulo: 'Credenciales QR', desc: 'Emisión y reenvío de pases grupales.', icono: QrCode },
      ],
    },
    {
      titulo: 'Sistema y control',
      subtitulo: 'Reportes, equipo de portería y ajustes',
      items: [
        { id: 'panel-reportes', titulo: 'Reportes', desc: 'Estadísticas y exportación de listados.', icono: BarChart3 },
        { id: 'gestion-porteria', titulo: 'Seguridad & Portería', desc: 'Cuentas operativas y permisos por acto.', icono: Shield },
        { id: 'ajustes', titulo: 'Configuración', desc: 'Datos institucionales y correo SMTP.', icono: Settings },
        { id: 'manual-usuario', titulo: 'Manual de Ayuda', desc: 'Guía paso a paso para el equipo.', icono: HelpCircle },
      ],
    },
  ]
    .map((g) => ({ ...g, items: g.items.filter((i) => puedeAccederVista(usuario, i.id)) }))
    .filter((g) => g.items.length > 0)

  return (
    <div className={mostrarHeader ? 'min-h-dvh bg-[#F5F7FA] text-[#0E1E45]' : ''}>
      {mostrarHeader && (
        <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-4">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-[10px] bg-[#E6F0FD] flex items-center justify-center p-1.5">
                <img src="/logo.png" alt="SiGIC" className="w-full h-full object-contain" />
              </div>
              <span className="text-lg font-black tracking-tight text-[#0E1E45]">SiGIC</span>
            </div>

            {onAbrirBuscador && (
              <button
                type="button"
                onClick={onAbrirBuscador}
                className="hidden sm:flex flex-1 max-w-[400px] items-center gap-2.5 h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#5A6680] hover:border-[#CBD5E1] transition-colors cursor-pointer"
              >
                <Search size={16} />
                <span>Buscar una sección…</span>
                <span className="ml-auto text-[11px] font-bold text-[#8A95A8] border border-[#E2E8F0] bg-white px-1.5 py-0.5 rounded-md">
                  Ctrl K
                </span>
              </button>
            )}

            <div className="ml-auto relative">
              <button
                type="button"
                onClick={() => setMenuUsuarioAbierto((v) => !v)}
                className="flex items-center gap-2.5 h-10 pl-1.5 pr-3 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-[#0E1E45] text-white text-xs font-extrabold flex items-center justify-center">
                  {iniciales}
                </span>
                <span className="hidden sm:inline text-sm font-extrabold text-[#0E1E45] max-w-[160px] truncate">
                  {usuario?.nombre || 'Organizador'}
                </span>
                <ChevronDown size={15} className="text-[#5A6680]" />
              </button>

              {menuUsuarioAbierto && (
                <div className="absolute right-0 top-12 w-64 bg-white border border-[#E2E8F0] rounded-2xl shadow-xl p-2 z-40">
                  <div className="px-3 py-2.5 border-b border-[#EEF2F6] mb-1">
                    <p className="text-sm font-extrabold text-[#0E1E45] truncate">{usuario?.nombre || 'Organizador'}</p>
                    <p className="text-xs text-[#5A6680] truncate">{normalizarRol(usuario)} · Gestión institucional</p>
                  </div>
                  {puedeAccederVista(usuario, 'ajustes') && (
                    <button
                      type="button"
                      onClick={() => { setMenuUsuarioAbierto(false); onNavegar('ajustes') }}
                      className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-[#2A3756] hover:bg-[#F4F8FE] cursor-pointer"
                    >
                      <Settings size={16} />
                      <span>Configuración</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => { setMenuUsuarioAbierto(false); onNavegar('manual-usuario') }}
                    className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-[#2A3756] hover:bg-[#F4F8FE] cursor-pointer"
                  >
                    <HelpCircle size={16} />
                    <span>Ayuda y manual</span>
                  </button>
                  {onCerrarSesion && (
                    <>
                      <div className="h-px bg-[#EEF2F6] my-1" />
                      <button
                        type="button"
                        onClick={() => { setMenuUsuarioAbierto(false); onCerrarSesion() }}
                        className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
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
        </header>
      )}
      <div className="w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7 text-[#0E1E45]">
      {/* Saludo y ceremonia activa */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-[#0E1E45]">
            {obtenerSaludo(ahora.getHours())}, {primerNombre}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#5A6680]">
            {ceremoniaActiva?.nombre ? (
              <>
                Estás organizando <strong className="text-[#0E1E45]">{ceremoniaActiva.nombre}</strong>
                {ceremoniaActiva.fecha ? ` · ${ceremoniaActiva.fecha}` : ''}
                {ceremoniaActiva.lugar ? ` · ${ceremoniaActiva.lugar}` : ''}
              </>
            ) : (
              'Seleccioná o creá una ceremonia para comenzar la organización.'
            )}
          </p>
        </div>
        <span className="text-xs sm:text-sm font-bold text-[#5A6680] tabular-nums capitalize">
          {fechaTexto} · {horaTexto} h
        </span>
      </div>

      {/* Tarjeta Preparación de la colación */}
      <section className="bg-white border border-[#E2E8F0] rounded-[22px] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#0E1E45]">Preparación de la colación</h2>
            <p className="text-xs sm:text-sm text-[#5A6680]">
              Tocá un paso para ver qué falta y entrar directo a esa sección
            </p>
          </div>
          <div className="flex items-center gap-3 min-w-[210px]">
            <div className="flex-1 h-2 rounded-full bg-[#E8EDF4] overflow-hidden" aria-hidden="true">
              <div
                className="h-full rounded-full bg-[#1662D6] transition-all duration-500"
                style={{ width: `${progresoPct}%` }}
              />
            </div>
            <span className="text-xs sm:text-sm font-extrabold text-[#2A3756] whitespace-nowrap">
              {listosCount} de {pasos.length} listos
            </span>
          </div>
        </div>

        {/* 5 Pasos interactivos */}
        <div role="tablist" aria-label="Pasos de la preparación" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {pasos.map((p, idx) => {
            const seleccionado = idx === pasoSeleccionado
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={seleccionado}
                onClick={() => setPasoSeleccionado(idx)}
                className={`flex flex-col gap-2.5 p-3.5 text-left rounded-[14px] transition-all cursor-pointer ${
                  seleccionado
                    ? 'border-2 border-[#1662D6] bg-[#F0F6FF]'
                    : 'border border-[#E2E8F0] bg-[#FAFBFD] hover:bg-[#F3F6FA]'
                }`}
              >
                <span
                  className="h-1 rounded-full w-full"
                  style={{
                    background: p.listo ? '#16A34A' : seleccionado ? '#1662D6' : '#DCE3EE',
                  }}
                />
                <span className="flex items-center gap-2.5">
                  <span
                    className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-black ${
                      p.listo
                        ? 'bg-[#16A34A] text-white'
                        : seleccionado
                        ? 'bg-[#1662D6] text-white'
                        : 'border-2 border-[#CBD5E1] text-[#5A6680] bg-white'
                    }`}
                  >
                    {p.listo ? <Check size={14} strokeWidth={3} /> : idx + 1}
                  </span>
                  <span className="flex flex-col leading-tight min-w-0">
                    <span className="text-sm font-extrabold text-[#0E1E45] truncate">{p.name}</span>
                    <span
                      className={`text-xs font-bold truncate ${
                        p.listo ? 'text-[#15803D]' : seleccionado ? 'text-[#1662D6]' : 'text-[#5A6680]'
                      }`}
                    >
                      {p.st}
                    </span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* Banner Hero Oscuro del paso seleccionado */}
        <div
          role="tabpanel"
          className="relative overflow-hidden rounded-[18px] bg-[#0E1E45] text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 -top-36 w-96 h-96 rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(27,161,226,.28) 0%, rgba(27,161,226,0) 65%)',
            }}
          />
          <div className="relative space-y-1.5 max-w-2xl">
            <span className="text-xs font-extrabold tracking-wider uppercase text-[#7FD0F5]">
              {pasoActual.kicker}
            </span>
            <h3 className="text-xl sm:text-2xl font-black leading-tight">{pasoActual.title}</h3>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#C9D3E6]">{pasoActual.desc}</p>
          </div>

          <button
            type="button"
            onClick={() => onNavegar(pasoActual.id)}
            className="relative shrink-0 inline-flex items-center justify-center gap-2.5 h-12 px-6 rounded-[14px] bg-white text-[#0E1E45] text-sm sm:text-base font-extrabold hover:bg-[#F0F6FF] transition-colors cursor-pointer"
          >
            <span>Entrar a {pasoActual.name}</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </section>

      {/* Resumen de métricas reales */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-black text-[#0E1E45]">Resumen</h2>
          <button
            type="button"
            onClick={() => setMostrarResumen((v) => !v)}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[10px] border border-[#E2E8F0] bg-white text-xs sm:text-sm font-bold text-[#2A3756] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
          >
            <BarChart3 size={15} />
            <span>{mostrarResumen ? 'Ocultar métricas' : 'Ver métricas'}</span>
          </button>
        </div>

        {mostrarResumen && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Graduados', valor: totalGraduados, sub: 'cargados para esta ceremonia', icono: GraduationCap },
              { label: 'Invitados', valor: totalInvitados, sub: 'confirmados por los graduados', icono: Users },
              { label: 'Ya ingresaron', valor: presentes, sub: 'acreditados el día del acto', icono: ScanLine },
              { label: 'Asientos ocupados', valor: `${ocupacionPct}%`, sub: 'del auditorio', icono: Armchair },
            ].map((m) => {
              const Icono = m.icono
              return (
                <div
                  key={m.label}
                  className="bg-white border border-[#E2E8F0] rounded-[18px] p-5 flex items-center gap-4 shadow-xs"
                >
                  <span className="w-12 h-12 shrink-0 rounded-[14px] bg-[#E6F0FD] text-[#1662D6] flex items-center justify-center">
                    <Icono size={22} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#2A3756]">{m.label}</p>
                    <p className="text-2xl sm:text-3xl font-black text-[#0E1E45] leading-tight tabular-nums">
                      {m.valor}
                    </p>
                    <p className="text-xs text-[#5A6680] truncate">{m.sub}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Secciones agrupadas */}
      <section className="space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-lg sm:text-xl font-black text-[#0E1E45]">Secciones</h2>
          <div className="inline-flex p-1 rounded-xl bg-[#E8EDF4] gap-1">
            <button
              type="button"
              onClick={() => setModoVista('tarjetas')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                modoVista === 'tarjetas' ? 'bg-white text-[#0E1E45] shadow-xs' : 'text-[#5A6680]'
              }`}
            >
              <LayoutGrid size={14} />
              <span>Tarjetas</span>
            </button>
            <button
              type="button"
              onClick={() => setModoVista('lista')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                modoVista === 'lista' ? 'bg-white text-[#0E1E45] shadow-xs' : 'text-[#5A6680]'
              }`}
            >
              <List size={14} />
              <span>Lista</span>
            </button>
          </div>
        </div>

        {gruposSecciones.map((grupo) => (
          <div key={grupo.titulo} className="space-y-3.5">
            <div className="flex items-center gap-3">
              <div>
                <h3 className="text-base font-black text-[#0E1E45]">{grupo.titulo}</h3>
                <p className="text-xs text-[#5A6680]">{grupo.subtitulo}</p>
              </div>
              <span className="flex-1 h-px bg-[#E2E8F0] ml-2" />
              <span className="text-xs font-bold text-[#8A95A8]">{grupo.items.length} secciones</span>
            </div>

            {modoVista === 'tarjetas' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {grupo.items.map((item) => {
                  const Icono = item.icono
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavegar(item.id)}
                      className="group text-left bg-white border border-[#E2E8F0] rounded-[18px] p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5 hover:border-[#BFD7F8] hover:shadow-md transition-all cursor-pointer"
                    >
                      <div className="space-y-3">
                        <span className="w-10 h-10 rounded-xl bg-[#E6F0FD] text-[#1662D6] flex items-center justify-center">
                          <Icono size={20} />
                        </span>
                        <div>
                          <p className="text-[15px] font-extrabold text-[#0E1E45]">{item.titulo}</p>
                          <p className="mt-1 text-xs leading-relaxed text-[#5A6680]">{item.desc}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1662D6] group-hover:gap-2.5 transition-all">
                        <span>Abrir</span>
                        <ArrowRight size={14} />
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="bg-white border border-[#E2E8F0] rounded-[16px] divide-y divide-[#EEF2F6] overflow-hidden">
                {grupo.items.map((item) => {
                  const Icono = item.icono
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavegar(item.id)}
                      className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F4F8FE] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 shrink-0 rounded-lg bg-[#E6F0FD] text-[#1662D6] flex items-center justify-center">
                          <Icono size={17} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#0E1E45] truncate">{item.titulo}</p>
                          <p className="text-xs text-[#5A6680] truncate">{item.desc}</p>
                        </div>
                      </div>
                      <ArrowRight size={16} className="shrink-0 text-[#1662D6]" />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </section>
      </div>
    </div>
  )
}
