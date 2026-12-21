import { GraduationCap, UserRound } from 'lucide-react'

const OPCIONES = [
  { modo: 'personal', texto: 'Personal', Icono: UserRound },
  { modo: 'graduado', texto: 'Soy egresado', Icono: GraduationCap },
]

/** Selector «Personal | Soy egresado»: cambia el formulario sin salir de la pantalla. */
export function SelectorAcceso({ modo, onCambiar }) {
  const indice = Math.max(0, OPCIONES.findIndex((opcion) => opcion.modo === modo))

  return (
    <div className="acceso-selector relative grid grid-cols-2 rounded-full bg-pista p-1" role="tablist" aria-label="¿Cómo querés ingresar?">
      <span aria-hidden="true" className="acceso-selector-pildora bg-superficie shadow-sm" style={{ transform: `translateX(${indice * 100}%)` }} />
      {OPCIONES.map(({ modo: valor, texto, Icono }) => {
        const activo = valor === modo
        return (
          <button
            key={valor}
            type="button"
            role="tab"
            aria-selected={activo}
            onClick={() => onCambiar(valor)}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs transition-colors cursor-pointer ${activo ? 'font-bold text-texto' : 'font-semibold text-apagado hover:text-texto'}`}
          >
            <Icono size={14} aria-hidden="true" /> {texto}
          </button>
        )
      })}
    </div>
  )
}
