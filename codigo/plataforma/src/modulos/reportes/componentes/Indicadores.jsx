import { Armchair, DoorOpen, UserCheck } from 'lucide-react'

function Indicador({ icono: Icono, titulo, porcentaje, detalle }) {
  return (
    <div className="rounded-2xl border border-borde bg-fondo p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-texto-secundario">{titulo}</span>
        <Icono size={18} className="text-acento" />
      </div>
      <p className="mt-2 text-3xl font-black text-texto">{porcentaje}%</p>
      <p className="text-xs text-apagado">{detalle}</p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-pista" role="progressbar" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label={titulo}>
        <div className="h-full rounded-full bg-primario transition-all" style={{ width: `${porcentaje}%` }} />
      </div>
    </div>
  )
}

/** Los tres números que importan: confirmaron, tienen butaca y llegaron. */
export function Indicadores({ r }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Indicador icono={UserCheck} titulo="Confirmaron" porcentaje={r.pctConfirmados} detalle={`${r.confirmados} de ${r.graduados} graduados`} />
      <Indicador icono={Armchair} titulo="Tienen butaca" porcentaje={r.pctButaca} detalle={`${r.conButaca} de ${r.graduados} graduados`} />
      <Indicador icono={DoorOpen} titulo="Llegaron" porcentaje={r.pctPresentes} detalle={`${r.presentes} de ${r.invitados} invitados`} />
    </div>
  )
}
