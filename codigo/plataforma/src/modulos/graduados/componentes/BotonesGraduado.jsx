import { Edit3, Armchair } from 'lucide-react'
import { esRechazado } from '@/modulos/graduados/datos/estados'

/** Botones principales de un graduado: Editar y, si aceptó, Butacas. */
export function BotonesGraduado({ graduado, alEditar, alAsignar, compacto = false }) {
  const tamano = compacto ? 'rounded-lg px-2.5 py-1' : 'rounded-xl px-3 py-1.5'
  return (
    <>
      <button type="button" onClick={() => alEditar(graduado)} className={`inline-flex items-center gap-1.5 bg-marca text-xs font-bold text-sobre-marca transition hover:opacity-90 cursor-pointer ${tamano}`}>
        {!compacto && <Edit3 size={12} />} Editar
      </button>
      {!esRechazado(graduado) && graduado.estado === 'ACEPTADO' && (
        <button type="button" onClick={() => alAsignar(graduado)} className={`inline-flex items-center gap-1.5 bg-indigo-600 text-xs font-bold text-white transition hover:bg-indigo-500 cursor-pointer ${tamano}`}>
          {!compacto && <Armchair size={12} />} Butacas
        </button>
      )}
    </>
  )
}
