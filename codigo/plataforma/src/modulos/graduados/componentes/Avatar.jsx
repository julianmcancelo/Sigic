/** Inicial del graduado en un cuadrado de color. tamano: chico | mediano | grande. */
const TAMANOS = {
  chico: 'h-8 w-8 rounded-xl text-xs',
  mediano: 'h-9 w-9 rounded-xl text-xs',
  grande: 'h-11 w-11 rounded-2xl text-sm shadow-xs',
}

export function Avatar({ nombre, tamano = 'mediano', color = 'bg-gradient-to-tr from-sky-500 to-indigo-600' }) {
  return (
    <div className={`grid shrink-0 place-items-center font-black text-white ${TAMANOS[tamano]} ${color}`}>
      {nombre?.charAt(0)?.toUpperCase() || '?'}
    </div>
  )
}
