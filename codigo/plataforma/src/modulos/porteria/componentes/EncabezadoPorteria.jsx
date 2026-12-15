import { ArrowLeft, ShieldCheck, Eye, RefreshCw, Smartphone, UserPlus } from 'lucide-react'
import { URL_APK_OFICIAL, VERSION_APK } from '@/compartido/datos/app-porteria'

const CLASE_BOTON = 'inline-flex items-center gap-1.5 rounded-xl border border-borde bg-superficie px-3 py-2 text-xs font-bold text-texto-secundario transition hover:bg-entrada active:scale-95 disabled:opacity-50 cursor-pointer'

/** Título de la pantalla y sus acciones generales. */
export function EncabezadoPorteria({ onVolver, mostrarMetricas, alAlternarMetricas, cargando, alActualizar, alNuevo }) {
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-borde pb-5 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3.5">
        {onVolver && (
          <button type="button" onClick={onVolver} aria-label="Volver al panel" className={`${CLASE_BOTON} p-2.5`}>
            <ArrowLeft size={18} />
          </button>
        )}
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md">
          <ShieldCheck size={24} />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Seguridad y Accesos Móviles</h1>
            <span className="rounded-md bg-suave px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-acento">Control Institucional</span>
          </div>
          <p className="mt-0.5 text-xs font-semibold text-apagado">
            Gestión de personal de portería, asignación de permisos por ceremonia y terminales móviles conectadas.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
        <button type="button" onClick={alAlternarMetricas} aria-pressed={mostrarMetricas} title={mostrarMetricas ? 'Ocultar tarjetas de métricas' : 'Mostrar tarjetas de métricas'} className={CLASE_BOTON}>
          <Eye size={14} className={mostrarMetricas ? 'text-apagado' : 'text-acento'} />
          <span className="hidden sm:inline">{mostrarMetricas ? 'Ocultar Métricas' : 'Ver Métricas'}</span>
        </button>
        <button type="button" onClick={alActualizar} disabled={cargando} className={CLASE_BOTON}>
          <RefreshCw size={15} className={cargando ? 'animate-spin text-acento' : 'text-apagado'} />
          <span>Actualizar</span>
        </button>
        <a href={URL_APK_OFICIAL} target="_blank" rel="noopener noreferrer" download title={`Descargar instalador APK oficial v${VERSION_APK} desde GitHub Releases`}
          className="inline-flex items-center gap-2 rounded-xl bg-primario px-3.5 py-2 text-xs font-bold text-sobre-primario shadow-xs transition hover:brightness-110 active:scale-95">
          <Smartphone size={15} />
          <span className="hidden sm:inline">Descargar APK v{VERSION_APK}</span>
          <span className="sm:hidden">APK</span>
        </a>
        <button type="button" onClick={alNuevo} className="inline-flex items-center gap-2 rounded-xl bg-marca px-4 py-2 text-xs font-bold text-sobre-marca shadow-xs transition hover:opacity-90 active:scale-95 cursor-pointer">
          <UserPlus size={15} /> <span>Nuevo Personal</span>
        </button>
      </div>
    </div>
  )
}
