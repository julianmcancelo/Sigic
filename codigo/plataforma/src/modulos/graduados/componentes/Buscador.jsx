import { Search, X } from 'lucide-react'

/** Campo de búsqueda con lupa y botón para limpiar. */
export function Buscador({ id, valor, alCambiar, placeholder }) {
  return (
    <div className="relative flex-1">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-tenue" size={16} />
      <input
        id={id}
        type="text"
        placeholder={placeholder}
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
        className="w-full rounded-xl border border-borde bg-entrada py-2.5 pl-10 pr-4 text-xs font-medium text-texto shadow-xs transition placeholder:text-tenue focus:border-acento focus:bg-superficie focus:outline-none focus:ring-2 focus:ring-acento/15 sm:text-sm"
      />
      {valor && (
        <button type="button" onClick={() => alCambiar('')} aria-label="Limpiar búsqueda" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-tenue hover:text-texto cursor-pointer">
          <X size={14} />
        </button>
      )}
    </div>
  )
}
