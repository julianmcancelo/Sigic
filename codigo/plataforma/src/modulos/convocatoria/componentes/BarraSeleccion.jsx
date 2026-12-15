import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Acciones para los graduados marcados. */
export function BarraSeleccion({ cantidad, alInvitar, alRecordar, alLimpiar }) {
  if (!cantidad) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-acento/40 bg-suave p-3">
      <span className="text-sm font-bold text-texto">{cantidad} {cantidad === 1 ? 'graduado marcado' : 'graduados marcados'}</span>
      <div className="flex flex-wrap gap-2">
        <Boton tamano="chico" variante="primario" onClick={alInvitar}>Mandar invitación</Boton>
        <Boton tamano="chico" onClick={alRecordar}>Mandar recordatorio</Boton>
        <Boton tamano="chico" variante="fantasma" onClick={alLimpiar}>Desmarcar</Boton>
      </div>
    </div>
  )
}
