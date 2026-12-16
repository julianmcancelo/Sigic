import { Users, Award } from 'lucide-react'

/** Cantidad de acompañantes y aviso de padrino. Si no hay, muestra «vacio». */
export function Acompanantes({ invitados, vacio = null }) {
  if (invitados.length === 0) return vacio
  const tienePadrino = invitados.some((i) => i.es_padrino || i.esPadrino)
  return (
    <div className="flex items-center gap-1.5 text-xs font-semibold text-texto-secundario">
      <Users size={13} className="text-tenue" />
      <span>{invitados.length} acomp.</span>
      {tienePadrino && (
        <span title="Incluye padrino designado" className="inline-flex items-center gap-1 rounded border border-peligro/30 bg-peligro-suave px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-peligro">
          <Award size={10} /> Padrino
        </span>
      )}
    </div>
  )
}
