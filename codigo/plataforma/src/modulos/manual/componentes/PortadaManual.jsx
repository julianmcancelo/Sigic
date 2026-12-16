import { ArrowRight, Check } from 'lucide-react'
import { SECCIONES } from '../datos/secciones'
import { ETAPAS, TAREAS } from '../datos/etapas'

/** Primera pantalla del manual: qué necesitás hacer, los temas por etapa y cuánto llevás leído. */
export function PortadaManual({ vistos, alElegir, alReiniciar }) {
  const total = SECCIONES.length
  const leidos = SECCIONES.filter((s) => vistos.includes(s.id)).length
  const porcentaje = Math.round((leidos / total) * 100)

  return (
    <div className="space-y-8">
      <section aria-labelledby="manual-tareas">
        <h2 id="manual-tareas" className="m-0 text-xl font-black text-texto">¿Qué necesitás hacer?</h2>
        <p className="m-0 mt-1 text-texto-secundario">Elegí lo que tenés que resolver y te llevamos directo a la explicación.</p>
        <ul className="m-0 mt-4 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {TAREAS.map((t) => {
            const Icono = t.icono
            return (
              <li key={t.tema}>
                <button
                  type="button"
                  onClick={() => alElegir(t.tema)}
                  className="flex h-full w-full items-start gap-3 rounded-2xl border border-borde bg-superficie p-4 text-left transition hover:border-[var(--sg-acento)] hover:bg-suave"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-suave text-acento"><Icono size={20} aria-hidden="true" /></span>
                  <span>
                    <span className="block font-black text-texto">{t.titulo}</span>
                    <span className="mt-0.5 block text-sm text-texto-secundario">{t.texto}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="manual-avance" className="rounded-2xl bg-suave p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="manual-avance" className="m-0 text-base font-black text-texto">Tu avance: {leidos} de {total} temas leídos</h2>
          {leidos > 0 && <button type="button" onClick={alReiniciar} className="text-sm font-bold text-acento underline">Empezar de nuevo</button>}
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-pista" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje} aria-label="Avance de lectura del manual">
          <div className="h-full rounded-full bg-primario transition-all" style={{ width: `${porcentaje}%` }} />
        </div>
      </section>

      <section aria-labelledby="manual-etapas" className="space-y-5">
        <h2 id="manual-etapas" className="m-0 text-xl font-black text-texto">Todos los temas, en orden</h2>
        {ETAPAS.map((etapa, n) => (
          <div key={etapa.id}>
            <h3 className="m-0 mb-2 flex items-center gap-2 text-sm font-black uppercase tracking-wide text-apagado">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primario text-xs text-sobre-primario">{n + 1}</span>
              {etapa.titulo}
            </h3>
            <ul className="m-0 list-none divide-y divide-borde overflow-hidden rounded-xl border border-borde p-0">
              {etapa.temas.map((id) => {
                const s = SECCIONES.find((x) => x.id === id)
                if (!s) return null
                return (
                  <li key={id}>
                    <button type="button" onClick={() => alElegir(id)} className="flex w-full items-center gap-3 bg-superficie px-4 py-3 text-left transition hover:bg-suave">
                      <span className="flex-1">
                        <span className="block font-bold text-texto">{s.titulo}</span>
                        <span className="block text-sm text-texto-secundario">{s.resumen}</span>
                      </span>
                      {vistos.includes(id) ? <Check size={16} className="text-exito" aria-label="Ya lo leíste" /> : <ArrowRight size={16} className="text-apagado" aria-hidden="true" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </section>
    </div>
  )
}
