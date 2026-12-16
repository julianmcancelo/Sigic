import { Search, X } from 'lucide-react'

/** Campo de búsqueda con lupa y botón para borrar lo escrito. etiqueta: nombre accesible. */
export function Buscador({ id, valor, alCambiar, etiqueta, placeholder, className = '' }) {
  return (
    <div className={`relative w-full ${className}`}>
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tenue" />
      <input
        id={id}
        type="text"
        aria-label={etiqueta || placeholder}
        placeholder={placeholder}
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
        className="w-full rounded-xl border border-borde bg-entrada py-2.5 pl-10 pr-9 text-xs font-semibold text-texto outline-none transition placeholder:text-tenue focus:border-acento focus:ring-2 focus:ring-acento/30"
      />
      {valor && (
        <button type="button" onClick={() => alCambiar('')} aria-label="Borrar búsqueda" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-tenue hover:text-texto cursor-pointer">
          <X size={14} />
        </button>
      )}
    </div>
  )
}
