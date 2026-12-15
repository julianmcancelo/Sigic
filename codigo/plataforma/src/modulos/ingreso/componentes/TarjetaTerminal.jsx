import { Smartphone, Trash2 } from 'lucide-react'
import { VERSION_APK_COMPLETA } from '@/modulos/ingreso/datos/constantes'

/** Un celular de portería vinculado, con su estado y el botón para desvincularlo. */
export function TarjetaTerminal({ dispositivo, desvinculando, alDesvincular }) {
  const enLinea = Boolean(dispositivo.enLinea)
  return (
    <div className="flex flex-col justify-between space-y-3 rounded-xl border border-borde bg-entrada p-4 transition hover:border-acento/40">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-suave text-acento">
              <Smartphone size={18} />
            </div>
            <div className="min-w-0">
              <h4 className="truncate text-xs font-black text-texto">{dispositivo.nombreDispositivo || dispositivo.modelo || 'Terminal Android'}</h4>
              <p className="truncate text-[11px] text-apagado">{dispositivo.usuarioNombre || dispositivo.usuarioEmail || 'Operador de Portería'}</p>
            </div>
          </div>
          <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${enLinea ? 'bg-exito-suave text-exito' : 'bg-pista text-apagado'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${enLinea ? 'animate-pulse bg-current' : 'bg-current opacity-60'}`} />
            {enLinea ? 'En línea' : 'Inactivo'}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-2 border-t border-borde pt-2 text-[11px]">
          <Dato titulo="Sistema">
            {dispositivo.sistema || 'Android'} {dispositivo.versionSistema ? `(${dispositivo.versionSistema.slice(0, 10)})` : ''}
          </Dato>
          <Dato titulo="Versión App" mono>{dispositivo.versionApp || VERSION_APK_COMPLETA}</Dato>
          <Dato titulo="IP registrada" mono className="col-span-2">{dispositivo.ipUltimoAcceso || '—'}</Dato>
        </dl>
      </div>

      <div className="flex items-center justify-between border-t border-borde pt-2">
        <span className="text-[10px] text-apagado">
          Último ping: {dispositivo.ultimoAcceso ? new Date(dispositivo.ultimoAcceso).toLocaleTimeString() : 'Reciente'}
        </span>
        <button type="button" onClick={alDesvincular} disabled={desvinculando} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-peligro transition hover:bg-peligro-suave disabled:opacity-50 cursor-pointer">
          <Trash2 size={12} />
          <span>{desvinculando ? 'Desvinculando...' : 'Desvincular'}</span>
        </button>
      </div>
    </div>
  )
}

function Dato({ titulo, mono = false, className = '', children }) {
  return (
    <div className={className}>
      <dt className="text-apagado">{titulo}:</dt>
      <dd className={`truncate font-semibold text-texto-secundario ${mono ? 'font-mono' : ''}`}>{children}</dd>
    </div>
  )
}
