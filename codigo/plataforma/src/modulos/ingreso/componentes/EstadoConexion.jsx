import { RefreshCw, CheckCircle } from 'lucide-react'

/** Banda que indica si la terminal está en línea y si quedan ingresos sin subir. */
export function EstadoConexion({ conexion }) {
  const { enLinea, pendientes, sincronizando, padronLocalListo, sincronizarPendientes } = conexion
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-borde bg-superficie px-4 py-3 text-xs shadow-xs">
      <div className="flex items-center gap-2.5">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${enLinea ? 'bg-emerald-400' : 'animate-pulse bg-amber-400'}`} />
        <span className="font-bold text-texto">
          {enLinea ? 'Terminal conectada · Validación en tiempo real' : 'Modo sin conexión · Validando con padrón local'}
        </span>
        {padronLocalListo && (
          <span className="hidden rounded-md bg-suave px-2.5 py-0.5 text-[10px] font-bold text-acento sm:inline-block">Padrón local listo</span>
        )}
      </div>

      {pendientes > 0 ? (
        <button
          type="button"
          onClick={sincronizarPendientes}
          disabled={sincronizando || !enLinea}
          className="flex items-center gap-1.5 rounded-xl bg-alerta-suave px-3 py-1.5 font-bold text-alerta transition hover:brightness-95 active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw size={13} className={sincronizando ? 'animate-spin' : ''} />
          <span>{sincronizando ? 'Sincronizando...' : `Sincronizar ${pendientes} ingreso(s)`}</span>
        </button>
      ) : (
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-apagado">
          <CheckCircle size={13} className="text-exito" />
          <span>Todos los ingresos sincronizados con la base de datos</span>
        </span>
      )}
    </div>
  )
}
