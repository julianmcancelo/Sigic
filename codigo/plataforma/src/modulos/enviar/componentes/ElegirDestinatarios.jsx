import { Users } from 'lucide-react'
import { Selector } from '@/compartido/diseno/componentes/Selector'
import { GRUPOS } from '../datos/enviar'
import { ElegirAMano } from './ElegirAMano'
import { ResumenDestinatarios } from './ResumenDestinatarios'

/** Paso 1: ceremonia, grupo y carrera (o elegir a mano). */
export function ElegirDestinatarios({ datos }) {
  const { ceremonias, ceremoniaId, setCeremoniaId, grupo, setGrupo, carrera, setCarrera, carreras } = datos
  return (
    <section aria-labelledby="titulo-quienes" className="space-y-4 rounded-tarjeta border border-borde bg-superficie p-5 sm:p-6">
      <h2 id="titulo-quienes" className="flex items-center gap-2 text-base font-black text-texto">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-suave text-sm text-acento">1</span> ¿A quién se lo mandás?
      </h2>

      {ceremonias.length > 1 && (
        <Selector etiqueta="Ceremonia" value={ceremoniaId} onChange={(e) => setCeremoniaId(e.target.value)}
          opciones={ceremonias.map((c) => ({ valor: String(c.id), texto: c.nombre }))} />
      )}

      <fieldset className="space-y-2">
        <legend className="sr-only">Grupo</legend>
        {GRUPOS.map((g) => (
          <label key={g.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${grupo === g.id ? 'border-acento bg-suave' : 'border-borde hover:bg-entrada'}`}>
            <input type="radio" name="grupo" value={g.id} checked={grupo === g.id} onChange={() => setGrupo(g.id)} className="mt-1 h-4 w-4 accent-[var(--sg-acento)]" />
            <span>
              <span className="block text-sm font-bold text-texto">{g.titulo}</span>
              <span className="block text-xs text-apagado">{g.detalle}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {grupo !== 'ELEGIDOS' && carreras.length > 1 && (
        <Selector etiqueta="Carrera" value={carrera} onChange={(e) => setCarrera(e.target.value)}
          opciones={[{ valor: 'TODAS', texto: 'Todas las carreras' }, ...carreras]} />
      )}

      {grupo === 'ELEGIDOS' && <ElegirAMano datos={datos} />}

      <ResumenDestinatarios destinatarios={datos.destinatarios} icono={Users} />
    </section>
  )
}
