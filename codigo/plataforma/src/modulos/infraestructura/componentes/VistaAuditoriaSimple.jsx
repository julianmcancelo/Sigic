import { Activity, Search, RefreshCw, Download, ShieldCheck, Hash, ChevronDown, ChevronRight, ChevronLeft, AlertTriangle, Maximize2, X } from 'lucide-react'
import { InspectorJson } from './InspectorJson'
import { BotonCopiar } from './BotonCopiar'
import { FILTROS_ACCION, generarNarrativaHumana, formatearTiempoRelativo, obtenerConfigCategoria } from '../datos/auditoria'

/** Lista corta de movimientos en palabras. a: lo que devuelve useAuditoria. */
export function VistaAuditoriaSimple({ a }) {
  const { autoActualizar, busqueda, cargando, cargarDatos, error, eventosPorPagina, exportarCSV, filaExpandida, filtroAccion, indiceInicio, integridad, paginaActual, registros, registrosFiltrados, registrosPaginados, setBusqueda, setFilaExpandida, setFiltroAccion, setPaginaActual, toggleModoMinimalista, totalPaginas } = a
  return (
        <div className="space-y-3">
          {/* Header Minimalista: Micro-Pill de Integridad + Controles limpios */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-superficie/80 backdrop-blur-xs px-4 py-2.5 rounded-2xl border border-borde shadow-xs">
            {/* Micro-Pill sutil de Estado */}
            <div className="flex items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-exito-suave text-exito border border-exito/30 font-medium text-[11px]">
                <ShieldCheck size={12} className="text-exito shrink-0" />
                <span className="font-semibold">
                  {integridad?.integra !== false ? 'Cadena íntegra SHA-256' : 'Alerta de integridad'}
                </span>
                <span className="text-emerald-400">·</span>
                <span>{registrosFiltrados.length} eventos</span>
                <span className="text-emerald-400">·</span>
                <span className="inline-flex items-center gap-1">
                  <span
                    className={`inline-block w-1.5 h-1.5 rounded-full ${
                      autoActualizar ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  {autoActualizar ? 'en vivo' : 'pausado'}
                </span>
              </div>

              {cargando && (
                <span className="text-[11px] text-apagado flex items-center gap-1">
                  <RefreshCw size={11} className="animate-spin text-sky-500" />
                  Sincronizando...
                </span>
              )}
            </div>

            {/* Acciones de la barra minimalista */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={cargarDatos}
                disabled={cargando}
                className="p-1.5 rounded-xl text-apagado hover:text-texto hover:bg-entrada transition cursor-pointer disabled:opacity-40"
                title="Refrescar auditoría"
              >
                <RefreshCw size={14} className={cargando ? 'animate-spin text-sky-500' : ''} />
              </button>

              <button
                type="button"
                onClick={exportarCSV}
                disabled={registrosFiltrados.length === 0}
                className="p-1.5 rounded-xl text-apagado hover:text-texto hover:bg-entrada transition cursor-pointer disabled:opacity-40"
                title="Descargar reporte forense CSV"
              >
                <Download size={14} />
              </button>

              <div className="h-4 w-px bg-pista" />

              {/* Botón para volver a vista Forense Completa */}
              <button
                type="button"
                onClick={() => toggleModoMinimalista(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-entrada hover:bg-slate-200 text-texto-secundario text-xs font-semibold transition cursor-pointer active:scale-95 shadow-2xs"
                title="Cambiar a la vista analítica detallada con tablas, métricas y timeline"
              >
                <Maximize2 size={12} className="text-texto-secundario" />
                <span>Vista Forense Completa</span>
              </button>
            </div>
          </div>

          {/* Barra de Filtros Minimalista: Search bar fluida + Select discreto de acción */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-apagado" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Filtrar movimientos (ej: egresado, IP, login, butaca, #hash)..."
                className="w-full pl-9 pr-8 py-2 bg-superficie border border-borde rounded-xl text-xs text-texto placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 shadow-2xs transition"
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-apagado hover:text-slate-600 p-0.5"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <select
              value={filtroAccion}
              onChange={(e) => setFiltroAccion(e.target.value)}
              className="bg-superficie border border-borde text-texto-secundario text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/20 cursor-pointer hover:border-acento shadow-2xs transition max-w-[200px] truncate"
            >
              {FILTROS_ACCION.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {/* Feed Minimalista estilo Linear / GitHub Activity */}
          <div className="bg-superficie rounded-2xl border border-borde shadow-xs overflow-hidden">
            {cargando && registros.length === 0 ? (
              <div className="py-14 text-center space-y-2">
                <RefreshCw size={22} className="animate-spin text-apagado mx-auto" />
                <p className="text-xs text-apagado font-medium">Cargando eventos de auditoría...</p>
              </div>
            ) : error ? (
              <div className="py-10 text-center space-y-2">
                <AlertTriangle size={22} className="text-rose-500 mx-auto" />
                <p className="text-xs text-peligro font-medium">{error}</p>
                <button
                  type="button"
                  onClick={cargarDatos}
                  className="text-xs font-semibold text-acento hover:underline"
                >
                  Reintentar
                </button>
              </div>
            ) : registrosFiltrados.length === 0 ? (
              <div className="py-14 text-center space-y-1.5">
                <Activity size={24} className="text-tenue mx-auto" />
                <p className="text-xs text-texto-secundario font-semibold">Sin eventos coincidentes</p>
                <p className="text-[11px] text-apagado">Modificá el término de búsqueda o el filtro de acción.</p>
              </div>
            ) : (
              <div className="divide-y divide-borde">
                {registrosPaginados.map((r) => {
                  const expandido = filaExpandida === r.id
                  const tiempo = formatearTiempoRelativo(r.creado_en)
                  const narrativa = generarNarrativaHumana(r.accion, r.entidad, r.detalles, r)
                  const config = obtenerConfigCategoria(r.accion, r.entidad)
                  const IconoCat = config.icono
                  const usuarioNombre = r.usuario_correo ? r.usuario_correo.split('@')[0] : 'Sistema'

                  return (
                    <div
                      key={r.id}
                      className={`transition-colors duration-150 ${
                        expandido ? 'bg-fondo' : 'hover:bg-entrada'
                      }`}
                    >
                      {/* Línea Principal del Evento */}
                      <div
                        onClick={() => setFilaExpandida(expandido ? null : r.id)}
                        className="px-4 py-3 flex items-center justify-between gap-3 cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {/* Icono Plano Sutil */}
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-transform duration-150 group-hover:scale-105 ${config.colorBadge}`}
                          >
                            <IconoCat size={13} />
                          </div>

                          {/* Contenido Narrativo: Qué pasó + Quién lo hizo */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <span className="text-xs text-texto font-medium leading-relaxed">
                                {narrativa}
                              </span>
                              <span className="text-[11px] text-apagado font-normal">
                                por{' '}
                                <span className="text-texto-secundario font-medium" title={r.usuario_correo || 'Sistema'}>
                                  {usuarioNombre}
                                </span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Metadatos alineados a la derecha: Micro-píldora y Tiempo relativo */}
                        <div className="flex items-center gap-2.5 shrink-0">
                          {/* Micro-píldora con hash o acción */}
                          {r.hash_integridad ? (
                            <span
                              className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] text-apagado bg-entrada hover:bg-slate-200/80 px-2 py-0.5 rounded-md transition"
                              title={`SHA-256: ${r.hash_integridad}`}
                            >
                              <Hash size={9} className="text-apagado" />
                              {r.hash_integridad.slice(0, 7)}
                            </span>
                          ) : (
                            <span className="hidden sm:inline-block font-mono text-[10px] text-apagado bg-entrada px-1.5 py-0.5 rounded">
                              {r.accion.slice(0, 12)}
                            </span>
                          )}

                          {/* Tiempo Relativo */}
                          <span
                            className="text-[11px] font-mono text-apagado whitespace-nowrap min-w-[75px] text-right"
                            title={tiempo.exacto}
                          >
                            {tiempo.relativo}
                          </span>

                          <div className="text-tenue group-hover:text-slate-600 transition-colors">
                            {expandido ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </div>
                        </div>
                      </div>

                      {/* Panel Desplegable Sutil con Detalle Técnico */}
                      {expandido && (
                        <div className="px-4 pb-4 pt-1">
                          <div className="p-3.5 bg-superficie rounded-xl border border-borde shadow-2xs space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-borde text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-bold text-texto-secundario bg-entrada px-2 py-0.5 rounded">
                                  {r.accion}
                                </span>
                                <span className="text-[11px] text-apagado">
                                  Entidad: <strong className="text-texto-secundario">{r.entidad}</strong>
                                  {r.entidad_id ? ` #${r.entidad_id}` : ''}
                                </span>
                                {r.ip && (
                                  <span className="text-[11px] text-apagado font-mono">· IP {r.ip}</span>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {r.hash_integridad && (
                                  <BotonCopiar texto={r.hash_integridad} label="Copiar Hash" size={10} />
                                )}
                                <BotonCopiar
                                  texto={
                                    typeof r.detalles === 'object'
                                      ? JSON.stringify(r.detalles, null, 2)
                                      : String(r.detalles || '')
                                  }
                                  label="Copiar JSON"
                                  size={10}
                                />
                              </div>
                            </div>

                            {/* Inspector JSON compacto */}
                            <InspectorJson datos={r.detalles} />
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Paginación Sutil en Modo Minimalista */}
            {!cargando && registrosFiltrados.length > 0 && (
              <div className="px-4 py-2.5 bg-fondo border-t border-borde flex items-center justify-between text-xs text-apagado">
                <span className="text-[11px]">
                  Mostrando {indiceInicio + 1}–{Math.min(indiceInicio + eventosPorPagina, registrosFiltrados.length)} de{' '}
                  {registrosFiltrados.length}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPaginaActual((p) => Math.max(p - 1, 1))}
                    disabled={paginaActual === 1}
                    className="p-1 rounded-md hover:bg-slate-200 text-texto-secundario disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                    title="Página anterior"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-2 text-[11px] font-mono font-medium text-texto-secundario">
                    {paginaActual} / {totalPaginas}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPaginaActual((p) => Math.min(p + 1, totalPaginas))}
                    disabled={paginaActual === totalPaginas}
                    className="p-1 rounded-md hover:bg-slate-200 text-texto-secundario disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                    title="Página siguiente"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Pie Institucional Minimalista */}
          <div className="flex items-center justify-between text-[11px] text-apagado px-1 pt-1">
            <span>SiGIC · Custodia Inmutable</span>
            <span>Tecnicatura Superior en Analista de Sistemas</span>
          </div>
        </div>
  )
}
