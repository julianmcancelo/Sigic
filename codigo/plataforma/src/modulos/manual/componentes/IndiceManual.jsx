import { Check, Home } from 'lucide-react'
import { Selector } from '@/compartido/diseno/componentes/Selector'
import { SECCIONES } from '../datos/secciones'
import { ETAPAS } from '../datos/etapas'

const PORTADA = '__portada__'

/** Lista de temas por etapa: al costado en computadora, un selector en el celular. */
export function IndiceManual({ activa, vistos, alElegir }) {
  const opciones = [{ valor: PORTADA, texto: 'Inicio del manual' }, ...SECCIONES.map((s, i) => ({ valor: s.id, texto: `${i + 1}. ${s.titulo}` }))]
  const claseBoton = (esActiva) =>
    `flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-left text-sm font-bold transition ${
      esActiva ? 'bg-primario text-sobre-primario' : 'text-texto-secundario hover:bg-pista hover:text-texto'
    }`

  return (
    <nav aria-label="Temas del manual">
      <div className="lg:hidden">
        <Selector
          etiqueta="Tema"
          value={activa || PORTADA}
          onChange={(e) => alElegir(e.target.value === PORTADA ? null : e.target.value)}
          opciones={opciones}
        />
      </div>
      <div className="hidden space-y-4 lg:block">
        <button type="button" onClick={() => alElegir(null)} aria-current={!activa ? 'page' : undefined} className={claseBoton(!activa)}>
          <Home size={16} className="shrink-0" aria-hidden="true" />
          <span>Inicio del manual</span>
        </button>
        {ETAPAS.map((etapa) => (
          <div key={etapa.id}>
            <p className="m-0 mb-1 px-3 text-xs font-black uppercase tracking-wide text-apagado">{etapa.titulo}</p>
            <ul className="m-0 list-none space-y-0.5 p-0">
              {etapa.temas.map((id) => {
                const s = SECCIONES.find((x) => x.id === id)
                if (!s) return null
                const Icono = s.icono
                const esActiva = s.id === activa
                return (
                  <li key={s.id}>
                    <button type="button" onClick={() => alElegir(s.id)} aria-current={esActiva ? 'page' : undefined} className={claseBoton(esActiva)}>
                      <Icono size={16} className="shrink-0" aria-hidden="true" />
                      <span className="flex-1">{s.titulo}</span>
                      {vistos.includes(s.id) && !esActiva && <Check size={14} className="shrink-0 text-exito" aria-label="Ya lo leíste" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  )
}
