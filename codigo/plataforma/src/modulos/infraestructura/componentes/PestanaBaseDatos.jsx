import { Database, Server, Download, Trash2, Mail, ExternalLink } from 'lucide-react'
import { VERSION_LABEL } from '@/compartido/version'

/** Estado de la base de datos, respaldo y reinicio. c: lo que devuelve useCentroControl. */
export function PestanaBaseDatos({ c }) {
  const { acento, apiLatency, dbStatus, ejecutandoAccion, handleExportarDB, handleResetearSistema, hostBase, metricas } = c
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-superficie border border-borde rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <Server size={16} style={{ color: acento }} />
            <span className="text-[10px] font-bold text-exito bg-exito-suave px-2 py-0.5 rounded-md">
              Online ({apiLatency > 0 ? `${apiLatency}ms` : '...'})
            </span>
          </div>
          <p className="text-xs font-black text-texto truncate">{hostBase.replace(/^https?:\/\//, '')}</p>
          <p className="text-[10px] text-apagado mt-0.5">{VERSION_LABEL}</p>
        </div>

        <div className="bg-superficie border border-borde rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <Database size={16} style={{ color: acento }} />
            <span className="text-[10px] font-bold text-exito bg-exito-suave px-2 py-0.5 rounded-md">
              {dbStatus === 'conectado' ? 'Conectado' : 'Error'}
            </span>
          </div>
          <p className="text-xs font-black text-texto">PostgreSQL</p>
          <div className="flex items-center justify-between mt-0.5">
            <p className="text-[10px] text-apagado">
              Graduados: {metricas.egresados} · Invitados: {metricas.invitados}
            </p>
            <a
              href="/esquema/index.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-bold hover:underline inline-flex items-center gap-1"
              style={{ color: acento }}
            >
              DER <ExternalLink size={10} />
            </a>
          </div>
        </div>

        <div className="bg-superficie border border-borde rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <Mail size={16} style={{ color: acento }} />
            <span className="text-[10px] font-bold text-acento bg-suave px-2 py-0.5 rounded-md">SMTP Listo</span>
          </div>
          <p className="text-xs font-black text-texto">Despacho de Correos</p>
          <p className="text-[10px] text-apagado mt-0.5">Invitaciones OTP y alertas</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-superficie border border-borde rounded-2xl p-5 shadow-xs flex items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-black text-texto">Respaldar Base de Datos (JSON)</h3>
            <p className="text-[11px] text-apagado mt-0.5">
              Descarga una copia completa de graduados, invitados y ceremonias.
            </p>
          </div>
          <button
            onClick={handleExportarDB}
            disabled={ejecutandoAccion !== null}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shrink-0 cursor-pointer"
          >
            <Download size={14} /> Exportar
          </button>
        </div>

        <div className="bg-superficie border border-borde rounded-2xl p-5 shadow-xs flex items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-black text-texto">Reiniciar Sistema (Reset)</h3>
            <p className="text-[11px] text-apagado mt-0.5">
              Limpia las tablas operativas y reinicia el asistente de configuracion.
            </p>
          </div>
          <button
            onClick={handleResetearSistema}
            disabled={ejecutandoAccion !== null}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shrink-0 cursor-pointer"
          >
            <Trash2 size={14} /> Formatear
          </button>
        </div>
      </div>
    </div>
  )
}
