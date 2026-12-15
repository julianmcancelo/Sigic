import { Selector } from '@/compartido/diseno/componentes/Selector'

/** Lista de temas: al costado en computadora, un selector en el celular. */
export function IndiceManual({ secciones, activa, alElegir }) {
  return (
    <nav aria-label="Temas del manual">
      <div className="lg:hidden">
        <Selector
          etiqueta="Tema"
          value={activa}
          onChange={(e) => alElegir(e.target.value)}
          opciones={secciones.map((s, i) => ({ valor: s.id, texto: `${i + 1}. ${s.titulo}` }))}
        />
      </div>
      <ol className="m-0 hidden list-none space-y-1 p-0 lg:block">
        {secciones.map((s) => {
          const Icono = s.icono
          const esActiva = s.id === activa
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => alElegir(s.id)}
                aria-current={esActiva ? 'page' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-left text-sm font-bold transition ${
                  esActiva ? 'bg-primario text-sobre-primario' : 'text-texto-secundario hover:bg-pista hover:text-texto'
                }`}
              >
                <Icono size={16} className="shrink-0" aria-hidden="true" />
                <span>{s.titulo}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
