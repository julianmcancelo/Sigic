import { BookOpen, Settings } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** El sistema está en mantenimiento. El engranaje cuenta como logo para los 5 clics. */
export function AvisoMantenimiento({ alTocarLogo, onSeleccionarManual, onSeleccionarAdmin }) {
  return (
    <div className="relative z-10 flex w-full max-w-sm flex-col items-center rounded-tarjeta border border-borde bg-superficie px-8 py-10 text-center shadow-tarjeta animate-fade-in">
      <button type="button" onClick={alTocarLogo} aria-label="Mantenimiento" className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-alerta-suave text-alerta cursor-pointer active:scale-95">
        <Settings size={32} className="animate-[spin_4s_linear_infinite]" />
      </button>
      <h1 className="mb-2 text-xl font-black tracking-tight text-texto">Estamos haciendo mantenimiento</h1>
      <p className="text-sm leading-relaxed text-apagado">El sistema no está disponible por un rato. Probá de nuevo más tarde.</p>
      <div className="mt-6 flex w-full flex-col gap-2 border-t border-borde pt-4">
        {onSeleccionarManual && <Boton variante="suave" anchoCompleto icono={BookOpen} onClick={onSeleccionarManual}>Ver el manual de uso</Boton>}
        {onSeleccionarAdmin && <Boton variante="fantasma" tamano="chico" anchoCompleto onClick={onSeleccionarAdmin}>Ingreso del personal</Boton>}
      </div>
      <p className="mt-4 text-xs text-tenue">Instituto Tecnológico Beltrán</p>
    </div>
  )
}
