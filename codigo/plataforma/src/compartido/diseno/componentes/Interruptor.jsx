/** Interruptor de encendido y apagado. etiqueta: nombre accesible. */
export function Interruptor({ activo, alCambiar, etiqueta, deshabilitado = false, ocupado = false }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} disabled={deshabilitado || ocupado} onClick={alCambiar}
      className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 cursor-pointer ${activo ? 'bg-exito' : 'bg-pista'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${activo ? 'left-[22px]' : 'left-0.5'} ${ocupado ? 'animate-pulse' : ''}`} />
    </button>
  )
}
