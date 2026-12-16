import { Smartphone, Radio, Activity } from 'lucide-react'
import { VERSION_LECTOR_WEB, aforoTotal } from '@/modulos/ingreso/datos/constantes'

/** Pestañas de la pantalla (lector web, terminales, monitor) y el aforo actual. */
export function PestanasModalidad({ activa, alCambiar, hayTerminales, stats }) {
  return (
    <div className="flex items-center justify-between gap-2 overflow-x-auto border-b border-borde pb-2.5">
      <div role="tablist" className="flex items-center gap-2">
        <Pestana activa={activa === 'respaldo_web'} alTocar={() => alCambiar('respaldo_web')} icono={Smartphone}>
          <span>Lector Móvil Web (Escaneo QR Directo)</span>
          <span className="rounded bg-exito-suave px-1.5 py-0.5 text-[9px] font-black uppercase text-exito">{VERSION_LECTOR_WEB}</span>
        </Pestana>
        <Pestana activa={activa === 'flutter'} alTocar={() => alCambiar('flutter')} icono={Radio}>
          <span>Terminales & APK Flutter</span>
          {hayTerminales && <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />}
        </Pestana>
        <Pestana activa={activa === 'monitor'} alTocar={() => alCambiar('monitor')} icono={Activity}>
          <span>Monitor de Sala & Feed</span>
        </Pestana>
      </div>

      <div className="hidden items-center gap-3 text-xs text-apagado md:flex">
        <span>Aforo presente:</span>
        <span className="rounded-lg bg-exito-suave px-2.5 py-1 font-mono font-black text-exito">
          {stats?.presentes || 0} / {aforoTotal(stats)}
        </span>
      </div>
    </div>
  )
}

function Pestana({ activa, alTocar, icono: Icono, children }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={activa}
      onClick={alTocar}
      className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black transition cursor-pointer ${
        activa ? 'bg-marca text-sobre-marca shadow-xs' : 'border border-borde bg-superficie text-apagado hover:bg-entrada'
      }`}
    >
      <Icono size={15} />
      {children}
    </button>
  )
}
