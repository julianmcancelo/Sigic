import { Fragment } from 'react'
import { Activity, Search, RefreshCw, Download, ShieldCheck, ShieldAlert, Clock, User, Globe, Database, Hash, ChevronDown, ChevronRight, ChevronLeft, ChevronsLeft, ChevronsRight, AlertTriangle, Sparkles, Terminal, ListFilter, Minimize2 } from 'lucide-react'
import { InspectorJson } from './InspectorJson'
import { BotonCopiar } from './BotonCopiar'
import { renderBadgeAccion } from './InsigniaAccion'
import { FILTROS_ACCION, FILTROS_ENTIDAD, generarNarrativaHumana, formatearTiempoRelativo, obtenerConfigCategoria } from '../datos/auditoria'

/** Tabla o línea de tiempo con todos los datos de cada movimiento. a: lo que devuelve useAuditoria. */
export function VistaAuditoriaDetallada({ a }) {
  const { autoActualizar, busqueda, cargando, cargarDatos, densidad, error, eventosPorPagina, exportarCSV, filaExpandida, filtroAccion, filtroEntidad, indiceInicio, integridad, modoVisualizacion, paginaActual, registros, registrosFiltrados, registrosPaginados, setAutoActualizar, setBusqueda, setDensidad, setEventosPorPagina, setFilaExpandida, setFiltroAccion, setFiltroEntidad, setModoVisualizacion, setPaginaActual, setTipoVista, tipoVista, toggleModoMinimalista, totalPaginas } = a
  return (
        <>
          {/* Barra Superior de Custodia Criptográfica SHA-256 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Eslabones Verificados */}
            <div className="bg-superficie rounded-2xl border border-borde p-4 shadow-xs flex items-center justify-between relative overflow-hidden">
              <div className="space-y-0.5 z-10">
                <span className="text-[10px] font-black uppercase tracking-wider text-apagado flex items-center gap-1">
                  <ShieldCheck size={12} className="text-emerald-500" />
                  Cadena Criptográfica Inmutable
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-texto">
                    {integridad?.integra !== false ? 'Eslabones Verificados' : 'Alerta: Cadena Alterada'}
                  </span>
                  {integridad?.integra !== false ? (
                    <ShieldCheck size={16} className="text-exito" />
                  ) : (
                    <ShieldAlert size={16} className="text-peligro" />
                  )}
                </div>
                <p className="text-[10.5px] text-apagado font-medium">
                  Eventos en bloque:{' '}
                  <strong className="text-texto">{integridad?.totalAnalizados ?? registros.length}</strong>
                  <span className="text-apagado ml-1">· Hash SHA-256</span>
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-exito-suave text-exito border border-exito/30 flex flex-col items-center justify-center font-mono font-bold text-xs shadow-xs z-10">
                <Hash size={13} className="text-exito mb-0.5" />
                <span className="text-[9px] leading-none">256b</span>
              </div>
              <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 opacity-5 pointer-events-none">
                <ShieldCheck size={80} />
              </div>
            </div>

            {/* Total Eventos */}
            <div className="bg-superficie rounded-2xl border border-borde p-4 shadow-xs flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-apagado">Eventos en Bitácora</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-black text-texto">{registrosFiltrados.length}</span>
                  <span className="text-xs text-apagado font-bold">de {registros.length} recuperados</span>
                </div>
                <p className="text-[10.5px] text-apagado font-medium">Registrados inmutablemente en Neon PostgreSQL</p>
              </div>
              <div className="h-11 w-11 rounded-xl bg-suave text-acento border border-acento/30 flex items-center justify-center shadow-xs">
                <Activity size={20} />
              </div>
            </div>

            {/* Monitoreo en Vivo */}
            <div className="bg-superficie rounded-2xl border border-borde p-4 shadow-xs flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-apagado">Custodia en Vivo</span>
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span
                      className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        autoActualizar ? 'bg-emerald-400' : 'bg-slate-300'
                      }`}
                    ></span>
                    <span
                      className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                        autoActualizar ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    ></span>
                  </span>
                  <span className="text-xs font-bold text-texto-secundario">
                    {autoActualizar ? 'Actualización cada 15s' : 'Monitoreo en Pausa'}
                  </span>
                </div>
                <p className="text-[10.5px] text-apagado font-medium">Autoridad Forense: Julián Cancelo</p>
              </div>
              <button
                type="button"
            onClick={() => setAutoActualizar(!autoActualizar)}
            className="text-xs font-bold px-3 py-1.5 rounded-xl border border-borde text-texto-secundario hover:bg-entrada transition cursor-pointer shadow-xs active:scale-95"
          >
            {autoActualizar ? 'Pausar' : 'Reanudar'}
          </button>
        </div>
      </div>

      {/* 2. Barra de Herramientas y Controles Visuales (Estándar Impeccable) */}
      <div className="bg-superficie rounded-2xl border border-borde p-4 shadow-xs space-y-3">
        {/* Fila 1: Búsqueda y Filtros Principales */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Buscador reactivo */}
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-apagado" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por usuario, IP, DNI, narrativa en español o detalles..."
              className="w-full pl-9 pr-14 py-2 bg-fondo border border-borde rounded-xl text-xs text-texto placeholder-slate-400 focus:bg-superficie focus:outline-none focus:ring-2 focus:ring-sky-500/20 transition"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-apagado hover:text-slate-600 font-bold bg-pista hover:bg-slate-200 px-1.5 py-0.5 rounded cursor-pointer transition"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Selectores de Categoría y Acción */}
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={filtroAccion}
              onChange={(e) => setFiltroAccion(e.target.value)}
              className="bg-fondo border border-borde text-texto-secundario text-xs rounded-xl px-3 py-2 font-medium focus:bg-superficie outline-none cursor-pointer hover:bg-entrada transition"
            >
              {FILTROS_ACCION.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>

            <select
              value={filtroEntidad}
              onChange={(e) => setFiltroEntidad(e.target.value)}
              className="bg-fondo border border-borde text-texto-secundario text-xs rounded-xl px-3 py-2 font-medium focus:bg-superficie outline-none cursor-pointer hover:bg-entrada transition"
            >
              {FILTROS_ENTIDAD.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={cargarDatos}
              disabled={cargando}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-borde text-texto-secundario text-xs font-bold hover:bg-entrada transition cursor-pointer disabled:opacity-50"
              title="Refrescar auditoría ahora"
            >
              <RefreshCw size={12} className={cargando ? 'animate-spin text-sky-500' : ''} />
              <span className="hidden sm:inline">Refrescar</span>
            </button>

            <button
              type="button"
              onClick={exportarCSV}
              disabled={registrosFiltrados.length === 0}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
              title="Descargar reporte forense en CSV con UTF-8 BOM"
            >
              <Download size={12} />
              <span>Exportar CSV</span>
            </button>

            {/* Switch a Modo Minimalista */}
            <button
              type="button"
              onClick={() => toggleModoMinimalista(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-suave hover:bg-sky-100 text-acento border border-acento/30 text-xs font-bold transition cursor-pointer active:scale-95 shadow-2xs"
              title="Cambiar a la vista minimalista limpia y libre de ruido visual"
            >
              <Minimize2 size={13} className="text-acento" />
              <span>Vista Minimalista</span>
            </button>
          </div>
        </div>

        {/* Fila 2: Selectores Ergonómicos (Narrativa, Densidad, Tipo de Vista) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-borde text-xs text-texto-secundario">
          <div className="flex items-center gap-3 flex-wrap">
            {/* 1. Selector de Modo: Resumen Inteligente vs Forense Técnico */}
            <div className="flex items-center p-0.5 bg-entrada rounded-xl border border-borde">
              <button
                type="button"
                onClick={() => setModoVisualizacion('resumen')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  modoVisualizacion === 'resumen'
                    ? 'bg-superficie text-acento shadow-xs'
                    : 'text-texto-secundario hover:text-texto'
                }`}
                title="Narrativa en lenguaje natural claro y conciso"
              >
                <Sparkles size={12} className={modoVisualizacion === 'resumen' ? 'text-sky-500' : 'text-apagado'} />
                <span>Resumen Inteligente</span>
              </button>
              <button
                type="button"
                onClick={() => setModoVisualizacion('forense')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  modoVisualizacion === 'forense'
                    ? 'bg-superficie text-texto shadow-xs'
                    : 'text-texto-secundario hover:text-texto'
                }`}
                title="Modo técnico con códigos de acción en mayúsculas y entidades"
              >
                <Terminal size={12} className={modoVisualizacion === 'forense' ? 'text-texto' : 'text-apagado'} />
                <span>Forense Técnico</span>
              </button>
            </div>

            {/* 2. Selector de Vista: Tabla Detallada vs Timeline */}
            <div className="flex items-center p-0.5 bg-entrada rounded-xl border border-borde">
              <button
                type="button"
                onClick={() => setTipoVista('tabla')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tipoVista === 'tabla' ? 'bg-superficie text-texto shadow-xs' : 'text-texto-secundario hover:text-texto'
                }`}
              >
                <ListFilter size={12} />
                <span>Tabla Detallada</span>
              </button>
              <button
                type="button"
                onClick={() => setTipoVista('timeline')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tipoVista === 'timeline'
                    ? 'bg-superficie text-texto shadow-xs'
                    : 'text-texto-secundario hover:text-texto'
                }`}
              >
                <Clock size={12} />
                <span>Línea de Tiempo</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* 3. Selector de Densidad: Cómoda vs Compacta */}
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-apagado">
              <span>Densidad:</span>
              <div className="flex items-center p-0.5 bg-entrada rounded-lg border border-borde">
                <button
                  type="button"
                  onClick={() => setDensidad('comoda')}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition ${
                    densidad === 'comoda' ? 'bg-superficie text-texto shadow-xs' : 'text-apagado'
                  }`}
                >
                  Cómoda
                </button>
                <button
                  type="button"
                  onClick={() => setDensidad('compacta')}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition ${
                    densidad === 'compacta' ? 'bg-superficie text-texto shadow-xs' : 'text-apagado'
                  }`}
                >
                  Compacta
                </button>
              </div>
            </div>

            {/* Selector de Eventos por página */}
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-apagado">
              <span>Mostrar:</span>
              <select
                value={eventosPorPagina}
                onChange={(e) => setEventosPorPagina(Number(e.target.value))}
                className="bg-entrada border border-borde rounded-lg px-2 py-0.5 text-xs text-texto-secundario font-bold outline-none cursor-pointer"
              >
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Contenedor Principal: Tabla o Timeline */}
      <div className="bg-superficie rounded-2xl border border-borde shadow-xs overflow-hidden">
        {cargando && registros.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <RefreshCw size={26} className="animate-spin text-sky-500 mx-auto" />
            <p className="text-xs text-texto-secundario font-bold">Cargando bitácora de auditoría inmutable...</p>
            <p className="text-[11px] text-apagado">Verificando firmas SHA-256 en cadena con PostgreSQL</p>
          </div>
        ) : error ? (
          <div className="p-10 text-center space-y-2">
            <AlertTriangle size={26} className="text-rose-500 mx-auto" />
            <p className="text-xs text-peligro font-bold">{error}</p>
            <button
              type="button"
              onClick={cargarDatos}
              className="text-xs font-bold text-acento hover:underline cursor-pointer"
            >
              Reintentar carga
            </button>
          </div>
        ) : registrosFiltrados.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Activity size={28} className="text-tenue mx-auto" />
            <p className="text-xs text-texto-secundario font-bold">No se encontraron movimientos con los filtros aplicados</p>
            <p className="text-[11px] text-apagado max-w-md mx-auto">
              Probá modificando el criterio de búsqueda o seleccionando «Todas las acciones» para auditar eventos
              anteriores.
            </p>
          </div>
        ) : tipoVista === 'tabla' ? (
          /* ======================================================== */
          /* VISTA A: TABLA DETALLADA CON ACORDEÓN EXPANDIBLE         */
          /* ======================================================== */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-fondo border-b border-borde text-[10.5px] font-black uppercase tracking-wider text-apagado select-none">
                  <th className="py-3 px-3 w-8"></th>
                  <th className="py-3 px-3">Momento / Fecha</th>
                  <th className="py-3 px-3">Operador / Usuario</th>
                  <th className="py-3 px-3">
                    {modoVisualizacion === 'resumen' ? 'Descripción del Movimiento' : 'Acción Forense'}
                  </th>
                  {modoVisualizacion === 'forense' && <th className="py-3 px-3">Entidad</th>}
                  <th className="py-3 px-3">IP Origen</th>
                  <th className="py-3 px-3 text-right">Eslabón SHA-256</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borde text-xs">
                {registrosPaginados.map((r) => {
                  const expandido = filaExpandida === r.id
                  const tiempo = formatearTiempoRelativo(r.creado_en)
                  const narrativa = generarNarrativaHumana(r.accion, r.entidad, r.detalles, r)
                  const config = obtenerConfigCategoria(r.accion, r.entidad)
                  const IconoCat = config.icono
                  const paddingY = densidad === 'compacta' ? 'py-1.5' : 'py-3'

                  return (
                    <Fragment key={r.id}>
                      <tr
                        onClick={() => setFilaExpandida(expandido ? null : r.id)}
                        className={`hover:bg-entrada transition-colors cursor-pointer group ${
                          expandido ? 'bg-suave' : ''
                        }`}
                      >
                        {/* Flecha Acordeón */}
                        <td className={`${paddingY} px-3 text-apagado group-hover:text-texto`}>
                          {expandido ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </td>

                        {/* Fecha & Tiempo Relativo */}
                        <td className={`${paddingY} px-3 whitespace-nowrap`}>
                          <div className="flex flex-col" title={`Exacto: ${tiempo.exacto}\nISO: ${tiempo.iso || '-'}`}>
                            <span className="font-bold text-texto-secundario text-xs flex items-center gap-1">
                              <Clock size={11} className="text-apagado" />
                              {tiempo.relativo}
                            </span>
                            <span className="text-[10px] font-mono text-apagado">{tiempo.exacto}</span>
                          </div>
                        </td>

                        {/* Operador / Usuario */}
                        <td className={`${paddingY} px-3`}>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-entrada border border-borde flex items-center justify-center shrink-0 text-texto-secundario">
                              <User size={12} />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="font-semibold text-texto leading-tight truncate max-w-[170px]">
                                {r.usuario_correo || 'Sistema / Tarea Automática'}
                              </span>
                              {r.rol && (
                                <span className="text-[9.5px] font-bold text-apagado uppercase tracking-wider">
                                  {r.rol}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Acción / Narrativa Humana */}
                        <td className={`${paddingY} px-3`}>
                          {modoVisualizacion === 'resumen' ? (
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border ${config.colorBadge}`}
                              >
                                <IconoCat size={13} />
                              </div>
                              <span className="font-medium text-texto text-xs">{narrativa}</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">{renderBadgeAccion(r.accion, r.entidad)}</div>
                          )}
                        </td>

                        {/* Entidad (solo visible en modo forense) */}
                        {modoVisualizacion === 'forense' && (
                          <td className={`${paddingY} px-3 whitespace-nowrap`}>
                            <span className="font-mono text-[11px] text-texto-secundario font-semibold bg-entrada border border-borde px-2 py-0.5 rounded-md">
                              {r.entidad}
                              {r.entidad_id ? ` #${r.entidad_id}` : ''}
                            </span>
                          </td>
                        )}

                        {/* IP Origen */}
                        <td className={`${paddingY} px-3 font-mono text-[11px] text-apagado whitespace-nowrap`}>
                          <span className="flex items-center gap-1">
                            <Globe size={11} className="text-apagado" />
                            {r.ip || '-'}
                          </span>
                        </td>

                        {/* Hash SHA-256 */}
                        <td className={`${paddingY} px-3 text-right whitespace-nowrap`}>
                          {r.hash_integridad ? (
                            <span
                              className="font-mono text-[10px] bg-exito-suave text-exito border border-exito/30 px-2 py-0.5 rounded-md font-bold inline-flex items-center gap-1"
                              title={`SHA-256 Completo: ${r.hash_integridad}`}
                            >
                              <Hash size={10} className="text-exito" />
                              {r.hash_integridad.slice(0, 8)}…
                            </span>
                          ) : (
                            <span className="text-[10px] text-tenue font-mono italic">legacy</span>
                          )}
                        </td>
                      </tr>

                      {/* Acordeón Expandido con Inspector JSON y Copiado Rápido */}
                      {expandido && (
                        <tr className="bg-fondo border-b border-borde">
                          <td colSpan={modoVisualizacion === 'forense' ? 7 : 6} className="p-4 sm:p-5">
                            <div className="space-y-3 bg-superficie p-4 rounded-xl border border-borde shadow-xs">
                              {/* Fila de Encabezado del Detalle */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-borde">
                                <div className="flex items-center gap-2">
                                  <div
                                    className={`w-7 h-7 rounded-lg flex items-center justify-center border ${config.colorBadge}`}
                                  >
                                    <IconoCat size={14} />
                                  </div>
                                  <div>
                                    <div className="font-bold text-texto text-xs flex items-center gap-2">
                                      <span>{narrativa}</span>
                                      <span className="text-[10.5px] font-mono text-apagado font-normal">
                                        ({r.accion})
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-apagado">
                                      Entidad: <span className="font-semibold text-texto-secundario">{r.entidad}</span>
                                      {r.entidad_id && (
                                        <>
                                          {' '}
                                          · ID: <span className="font-mono text-texto-secundario">{r.entidad_id}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <BotonCopiar
                                    texto={
                                      typeof r.detalles === 'object'
                                        ? JSON.stringify(r.detalles, null, 2)
                                        : String(r.detalles || '')
                                    }
                                    label="Copiar JSON"
                                  />
                                </div>
                              </div>

                              {/* Grilla: Criptografía a la izquierda, Inspector JSON a la derecha */}
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                                {/* Columna Izquierda: Eslabones y Metadatos */}
                                <div className="lg:col-span-5 space-y-2.5">
                                  <div className="p-3 bg-fondo rounded-xl border border-borde space-y-2 text-xs">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-black uppercase tracking-wider text-apagado flex items-center gap-1">
                                        <Hash size={11} /> Identificador Único (UUID)
                                      </span>
                                      <BotonCopiar texto={r.id} label="Copiar" size={10} />
                                    </div>
                                    <div className="font-mono text-[11px] text-texto break-all select-all font-bold">
                                      {r.id}
                                    </div>
                                  </div>

                                  <div className="p-3 bg-fondo rounded-xl border border-borde space-y-2 text-xs">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-black uppercase tracking-wider text-apagado flex items-center gap-1">
                                        <ShieldCheck size={11} className="text-exito" /> Hash Custodia SHA-256
                                      </span>
                                      {r.hash_integridad && (
                                        <BotonCopiar texto={r.hash_integridad} label="Copiar Hash" size={10} />
                                      )}
                                    </div>
                                    <div className="font-mono text-[10.5px] text-exito break-all select-all font-bold bg-exito-suave p-1.5 rounded border border-exito/30">
                                      {r.hash_integridad || 'Sin hash criptográfico'}
                                    </div>
                                  </div>

                                  <div className="p-3 bg-fondo rounded-xl border border-borde space-y-1.5 text-xs font-mono text-[11px]">
                                    <div className="flex justify-between items-center text-texto-secundario">
                                      <span className="text-apagado">Hash Previo:</span>
                                      <span className="text-[10px] truncate max-w-[140px] font-semibold">
                                        {r.hash_previo || 'GENESIS_SIGIC'}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center text-texto-secundario">
                                      <span className="text-apagado">IP de Origen:</span>
                                      <div className="flex items-center gap-1">
                                        <span className="font-bold text-texto-secundario">{r.ip || '-'}</span>
                                        {r.ip && <BotonCopiar texto={r.ip} label="Copiar" size={9} />}
                                      </div>
                                    </div>
                                    <div className="flex justify-between items-center text-texto-secundario">
                                      <span className="text-apagado">Marca Temporal ISO:</span>
                                      <span className="text-[10px] text-apagado">{tiempo.iso}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Columna Derecha: Inspector JSON */}
                                <div className="lg:col-span-7 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-apagado flex items-center gap-1">
                                      <Database size={11} /> Carga Útil del Movimiento (Payload JSON)
                                    </span>
                                    <span className="text-[10px] text-apagado font-mono">
                                      {typeof r.detalles === 'object' && r.detalles !== null
                                        ? `${Object.keys(r.detalles).length} atributos`
                                        : 'raw'}
                                    </span>
                                  </div>
                                  <InspectorJson datos={r.detalles} />
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* ======================================================== */
          /* VISTA B: LÍNEA DE TIEMPO VERTICAL (TIMELINE FORENSE)     */
          /* ======================================================== */
          <div className="p-5 md:p-6 space-y-6">
            <div className="relative pl-6 md:pl-8 space-y-6 before:absolute before:left-2.5 md:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
              {registrosPaginados.map((r) => {
                const expandido = filaExpandida === r.id
                const tiempo = formatearTiempoRelativo(r.creado_en)
                const narrativa = generarNarrativaHumana(r.accion, r.entidad, r.detalles, r)
                const config = obtenerConfigCategoria(r.accion, r.entidad)
                const IconoCat = config.icono

                return (
                  <div key={r.id} className="relative group">
                    {/* Nodo iluminado por color de categoría */}
                    <div
                      className={`absolute -left-6 md:-left-8 top-1.5 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center text-white shadow-sm transition-transform duration-150 group-hover:scale-110 ${config.colorPunto}`}
                    >
                      <span className="w-1.5 h-1.5 bg-superficie rounded-full"></span>
                    </div>

                    {/* Tarjeta de Evento */}
                    <div
                      onClick={() => setFilaExpandida(expandido ? null : r.id)}
                      className={`p-3.5 md:p-4 rounded-xl border transition-all cursor-pointer ${
                        expandido
                          ? 'bg-suave border-sky-300 shadow-xs ring-1 ring-sky-400/20'
                          : 'bg-superficie border-borde hover:border-acento hover:shadow-xs'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 ${config.colorBadge}`}
                          >
                            <IconoCat size={14} />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-texto leading-tight">
                              {modoVisualizacion === 'resumen' ? narrativa : r.accion}
                            </p>
                            <p className="text-[10.5px] text-apagado flex items-center gap-2 mt-0.5">
                              <span>
                                Por: <strong className="text-texto-secundario">{r.usuario_correo || 'Sistema'}</strong>
                              </span>
                              <span>·</span>
                              <span>IP: {r.ip || '-'}</span>
                              <span>·</span>
                              <span className="font-mono text-apagado">{r.entidad}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start md:self-center">
                          <span className="text-[11px] font-bold text-apagado flex items-center gap-1 font-mono">
                            <Clock size={11} className="text-apagado" />
                            {tiempo.relativo}
                          </span>
                          {r.hash_integridad && (
                            <span className="text-[10px] font-mono bg-exito-suave text-exito border border-exito/30 px-1.5 py-0.5 rounded font-bold">
                              #{r.hash_integridad.slice(0, 6)}
                            </span>
                          )}
                          <div className="text-apagado">
                            {expandido ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </div>
                        </div>
                      </div>

                      {/* Detalles en acordeón dentro del timeline */}
                      {expandido && (
                        <div className="mt-4 pt-3 border-t border-borde space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div className="space-y-1.5 bg-fondo p-3 rounded-xl border border-borde">
                              <span className="text-[10px] font-black uppercase tracking-wider text-apagado">
                                Identificadores Criptográficos
                              </span>
                              <div className="space-y-1 font-mono text-[11px]">
                                <div className="flex justify-between items-center">
                                  <span className="text-apagado">UUID:</span>
                                  <div className="flex items-center gap-1">
                                    <span className="font-bold text-texto truncate max-w-[160px]">{r.id}</span>
                                    <BotonCopiar texto={r.id} label="Copiar" size={9} />
                                  </div>
                                </div>
                                <div className="flex justify-between items-center">
                                  <span className="text-apagado">SHA-256:</span>
                                  <div className="flex items-center gap-1">
                                    <span className="font-bold text-exito truncate max-w-[160px]">
                                      {r.hash_integridad || 'Sin hash'}
                                    </span>
                                    {r.hash_integridad && (
                                      <BotonCopiar texto={r.hash_integridad} label="Copiar" size={9} />
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase tracking-wider text-apagado">
                                  Detalles JSON
                                </span>
                                <BotonCopiar
                                  texto={
                                    typeof r.detalles === 'object'
                                      ? JSON.stringify(r.detalles, null, 2)
                                      : String(r.detalles || '')
                                  }
                                  label="Copiar JSON"
                                  size={9}
                                />
                              </div>
                              <InspectorJson datos={r.detalles} />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 4. Barra de Paginación Fluida */}
        {!cargando && registrosFiltrados.length > 0 && (
          <div className="bg-fondo border-t border-borde px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-apagado font-medium text-[11px]">
              Mostrando eventos <strong className="text-texto">{indiceInicio + 1}</strong> a{' '}
              <strong className="text-texto">
                {Math.min(indiceInicio + eventosPorPagina, registrosFiltrados.length)}
              </strong>{' '}
              de <strong className="text-texto">{registrosFiltrados.length}</strong> filtrados (Página{' '}
              <strong className="text-texto">{paginaActual}</strong> de{' '}
              <strong className="text-texto">{totalPaginas}</strong>)
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaginaActual(1)}
                disabled={paginaActual === 1}
                className="p-1.5 rounded-lg border border-borde text-texto-secundario hover:bg-superficie disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                title="Primera página"
              >
                <ChevronsLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => setPaginaActual((p) => Math.max(p - 1, 1))}
                disabled={paginaActual === 1}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-borde text-texto-secundario font-bold hover:bg-superficie disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                title="Página anterior"
              >
                <ChevronLeft size={14} />
                <span>Anterior</span>
              </button>

              <span className="px-3 py-1 font-mono font-bold text-texto-secundario bg-superficie border border-borde rounded-lg">
                {paginaActual} / {totalPaginas}
              </span>

              <button
                type="button"
                onClick={() => setPaginaActual((p) => Math.min(p + 1, totalPaginas))}
                disabled={paginaActual === totalPaginas}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-borde text-texto-secundario font-bold hover:bg-superficie disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                title="Página siguiente"
              >
                <span>Siguiente</span>
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => setPaginaActual(totalPaginas)}
                disabled={paginaActual === totalPaginas}
                className="p-1.5 rounded-lg border border-borde text-texto-secundario hover:bg-superficie disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                title="Última página"
              >
                <ChevronsRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Pie Institucional de Custodia */}
      <div className="flex flex-col sm:flex-row items-center justify-between text-[11px] text-apagado font-medium px-2 py-1 gap-2 border-t border-borde">
        <span className="flex items-center gap-1.5">
          <ShieldCheck size={13} className="text-emerald-500" />
          <span>Sistema de Auditoría Forense Criptográfica · SiGIC</span>
        </span>
        <span className="font-semibold text-apagado">Tecnicatura Superior en Analista de Sistemas</span>
      </div>
    </>
  )
}
