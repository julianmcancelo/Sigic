import { Interruptor } from '@/compartido/diseno/componentes/Interruptor'

/** Una opción de prender y apagar con su explicación. */
export function FilaInterruptor({ etiqueta, ayuda, activo, ocupado, alCambiar }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-borde bg-superficie p-4">
      <div className="min-w-0">
        <p className="text-sm font-bold text-texto">{etiqueta}</p>
        {ayuda && <p className="mt-0.5 text-xs text-apagado">{ayuda}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className={`text-xs font-bold ${activo ? 'text-exito' : 'text-apagado'}`}>{activo ? 'Prendido' : 'Apagado'}</span>
        <Interruptor activo={activo} etiqueta={etiqueta} ocupado={ocupado} alCambiar={alCambiar} />
      </div>
    </div>
  )
}
