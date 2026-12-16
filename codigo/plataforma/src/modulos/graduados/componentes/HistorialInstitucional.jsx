/** Participaciones de la persona buscada en otras ceremonias. */
export function HistorialInstitucional({ personas, buscando }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-acento/20 bg-suave">
      <div className="flex items-center justify-between gap-3 border-b border-acento/15 bg-superficie/80 px-4 py-2.5">
        <div>
          <p className="text-xs font-black uppercase tracking-wider text-acento">Historial institucional</p>
          <p className="text-xs text-apagado">Participaciones anteriores en otras ceremonias.</p>
        </div>
        <span className="rounded-full bg-suave px-2.5 py-1 text-xs font-black text-acento">
          {buscando ? 'Buscando...' : `${personas.length} persona${personas.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {!buscando && personas.length > 0 && (
        <div className="divide-y divide-acento/10">
          {personas.map((persona) => (
            <div key={persona.clave} className="flex flex-col gap-1.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-texto">{persona.nombre}</p>
                <p className="text-xs font-medium text-apagado">{persona.dni ? `DNI ${persona.dni}` : persona.correo || 'Sin identificador'}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {persona.participaciones.map((p) => (
                  <span key={p.id} className={`rounded-lg px-2 py-1 text-xs font-bold ${p.ceremonia_activa ? 'bg-exito-suave text-exito' : 'bg-superficie text-apagado ring-1 ring-borde'}`}>
                    {p.ceremonia_nombre || 'Ceremonia'}
                    {p.ceremonia_fecha ? ` · ${new Date(`${p.ceremonia_fecha}T12:00:00`).toLocaleDateString('es-AR')}` : ''}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!buscando && personas.length === 0 && (
        <p className="px-4 py-3 text-xs font-medium text-apagado">No hay participaciones históricas para esta búsqueda.</p>
      )}
    </section>
  )
}
