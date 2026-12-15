/** Barra mientras se envían varias credenciales. */
export function ProgresoEnvio({ progreso }) {
  if (!progreso) return null
  const pct = Math.round((progreso.actual / progreso.total) * 100)
  return (
    <div role="status" className="space-y-2 rounded-2xl border border-borde bg-suave p-4">
      <div className="flex justify-between gap-2 text-sm">
        <span className="text-texto-secundario">Enviando a <strong className="text-texto">{progreso.nombre}</strong>…</span>
        <span className="font-bold text-texto">{progreso.actual} de {progreso.total}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-pista"><div className="h-full rounded-full bg-primario transition-all" style={{ width: `${pct}%` }} /></div>
      <p className="text-xs text-apagado">No cierres esta pantalla hasta que termine.</p>
    </div>
  )
}
