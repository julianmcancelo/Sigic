import { GraduationCap, Sparkles } from 'lucide-react'

/** Pestañas «Ceremonia en curso» y «Padrón general», con su leyenda. */
export function PestanasPadron({ activa, alCambiar, totalCeremonia, totalGeneral, nombreCeremonia }) {
  return (
    <div className="flex flex-col justify-between gap-3 border-b border-borde pb-3 sm:flex-row sm:items-center">
      <div role="tablist" className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        <Pestana
          activa={activa === 'ceremonia'}
          alTocar={() => alCambiar('ceremonia')}
          icono={<GraduationCap size={15} />}
          texto="Ceremonia en Curso"
          contador={totalCeremonia}
          claseActiva="bg-primario text-sobre-primario shadow-sm"
          claseContadorActivo="bg-white/25 text-sobre-primario"
        />
        <Pestana
          activa={activa === 'general'}
          alTocar={() => alCambiar('general')}
          icono={<Sparkles size={14} className="text-amber-400" />}
          texto="Padrón General"
          contador={totalGeneral}
          claseActiva="bg-marca text-sobre-marca shadow-sm"
          claseContadorActivo="bg-amber-400/20 text-amber-500"
        />
      </div>

      <div className="flex items-center gap-1.5 text-[11px] font-bold text-apagado">
        {activa === 'ceremonia'
          ? <span>Nómina exclusiva de: <strong className="text-acento">{nombreCeremonia || 'Ceremonia activa'}</strong></span>
          : <span>Histórico consolidado de todas las ceremonias para verificación cruzada</span>}
      </div>
    </div>
  )
}

function Pestana({ activa, alTocar, icono, texto, contador, claseActiva, claseContadorActivo }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={activa}
      onClick={alTocar}
      className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black transition-all cursor-pointer sm:gap-2 sm:px-4 ${
        activa ? claseActiva : 'border border-borde bg-superficie text-apagado hover:bg-entrada'
      }`}
    >
      {icono}
      <span>{texto}</span>
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${activa ? claseContadorActivo : 'bg-entrada text-texto-secundario'}`}>{contador}</span>
    </button>
  )
}
