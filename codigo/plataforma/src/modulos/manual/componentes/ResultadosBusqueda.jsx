import { SearchX } from 'lucide-react'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Temas donde aparece lo que se buscó, con el fragmento del texto. */
export function ResultadosBusqueda({ busqueda, resultados, alElegir, alLimpiar }) {
  if (resultados.length === 0) {
    return (
      <EstadoVacio
        icono={SearchX}
        titulo="No encontramos ese tema"
        descripcion="Probá con otra palabra, por ejemplo «invitación» o «butaca»."
        accion={<Boton variante="secundario" onClick={alLimpiar}>Volver al inicio del manual</Boton>}
      />
    )
  }
  return (
    <section aria-live="polite">
      <h2 className="m-0 text-xl font-black text-texto">
        {resultados.length === 1 ? '1 tema habla de' : `${resultados.length} temas hablan de`} «{busqueda}»
      </h2>
      <ul className="m-0 mt-4 list-none space-y-2 p-0">
        {resultados.map(({ seccion, fragmento }) => {
          const Icono = seccion.icono
          return (
            <li key={seccion.id}>
              <button type="button" onClick={() => alElegir(seccion.id)} className="flex w-full items-start gap-3 rounded-xl border border-borde bg-superficie p-4 text-left transition hover:bg-suave">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-suave text-acento"><Icono size={18} aria-hidden="true" /></span>
                <span>
                  <span className="block font-black text-texto">{seccion.titulo}</span>
                  <span className="mt-0.5 block text-sm text-texto-secundario">{fragmento.replace(/\*\*/g, '')}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
