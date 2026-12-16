import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'

/** Quiénes entraron, agrupados por parentesco con el graduado. */
export function EntradasPorParentesco({ items = [], total }) {
  return (
    <Tarjeta titulo="Quiénes entraron" descripcion="Acompañantes según su parentesco">
      {items.length ? (
        <ul className="m-0 list-none space-y-3 p-0">
          {items.map((it) => (
            <li key={it.relacion}>
              <div className="mb-1 flex justify-between text-sm font-bold text-texto-secundario"><span className="truncate">{it.relacion}</span><span className="text-texto">{it.total}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-pista"><div className="h-full rounded-full bg-acento" style={{ width: `${Math.max(6, (it.total / Math.max(1, total)) * 100)}%` }} /></div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 py-6 text-center text-sm text-apagado">Todavía no entró ningún acompañante.</p>
      )}
    </Tarjeta>
  )
}
