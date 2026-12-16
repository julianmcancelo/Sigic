import { ArrowRight, Calendar, CheckCircle2, Circle, Clock, MapPin, Pencil, Trash2, Users } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { ETAPAS, estaActiva, estaTerminada, fechaHora, fechaLarga, indiceEtapa, siguienteAccion, tareas } from '../datos/ceremonias'

/** Una ceremonia: sus datos, qué falta hacer y la acción que sigue. */
export function TarjetaCeremonia({ ceremonia: c, ocupada, alNavegar, alEditar, alEliminar, alActivar, alEtapas, alTerminar }) {
  const activa = estaActiva(c)
  const terminada = estaTerminada(c)
  const indice = indiceEtapa(c)
  const accion = activa && !terminada ? siguienteAccion(c) : null

  return (
    <article className={`flex flex-col justify-between gap-4 rounded-2xl border bg-superficie p-5 ${activa ? 'border-acento ring-1 ring-acento/30' : 'border-borde'}`}>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          {activa ? <Insignia tono="info">En curso</Insignia> : terminada ? <Insignia tono="neutro">Terminada</Insignia> : <Insignia tono="exito">Próxima</Insignia>}
          <div className="flex items-center gap-1">
            <button type="button" onClick={alEditar} aria-label={`Editar ${c.nombre}`} title="Editar datos"
              className="grid h-8 w-8 place-items-center rounded-lg text-apagado hover:bg-entrada hover:text-texto cursor-pointer"><Pencil size={15} /></button>
            {!activa && (
              <button type="button" onClick={alEliminar} aria-label={`Eliminar ${c.nombre}`} title="Eliminar"
                className="grid h-8 w-8 place-items-center rounded-lg text-apagado hover:bg-peligro-suave hover:text-peligro cursor-pointer"><Trash2 size={15} /></button>
            )}
          </div>
        </div>

        <div>
          <h3 className="truncate text-base font-black text-texto" title={c.nombre}>{c.nombre}</h3>
          <ul className="mt-2 space-y-1 text-sm text-apagado">
            <li className="flex items-center gap-2"><Calendar size={14} className="shrink-0 text-acento" /> {fechaLarga(c.fecha)}</li>
            <li className="flex items-center gap-2 truncate"><MapPin size={14} className="shrink-0 text-acento" /> {c.lugar}</li>
            <li className="flex items-center gap-2"><Users size={14} className="shrink-0 text-acento" /> Hasta {c.max_invitados} invitados por graduado</li>
            {c.fecha_limite_confirmacion && <li className="flex items-center gap-2 text-alerta"><Clock size={14} className="shrink-0" /> Confirmar hasta el {fechaHora(c.fecha_limite_confirmacion)}</li>}
          </ul>
        </div>

        {!terminada && (
          <div className="rounded-xl bg-entrada p-3">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold text-texto-secundario">{ETAPAS[indice].nombre}</span>
              <span className="text-tenue">Etapa {indice + 1} de {ETAPAS.length}</span>
            </div>
            <div className="mb-2 flex gap-1" aria-hidden="true">
              {ETAPAS.map((e, i) => <span key={e.id} className={`h-1 flex-1 rounded-full ${i <= indice ? 'bg-acento' : 'bg-pista'}`} />)}
            </div>
            <ul className="space-y-1">
              {tareas(c).map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => alNavegar(t.destino)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-texto-secundario hover:bg-superficie cursor-pointer">
                    <span className="flex items-center gap-1.5">
                      {t.listo ? <CheckCircle2 size={14} className="shrink-0 text-exito" /> : <Circle size={14} className="shrink-0 text-tenue" />} {t.texto}
                    </span>
                    <ArrowRight size={13} className="shrink-0 text-tenue" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {terminada && <p className="text-sm text-apagado">{Number(c.total_egresados || 0)} graduados. Los datos quedan guardados en el archivo.</p>}
      </div>

      <div className="space-y-2 border-t border-borde pt-3">
        {!activa && !terminada && <Boton variante="primario" anchoCompleto cargando={ocupada} onClick={alActivar}>Trabajar con esta ceremonia</Boton>}
        {accion && (
          <Boton id={accion.id} variante="primario" anchoCompleto icono={ArrowRight} onClick={() => alNavegar(accion.destino)}>{accion.texto}</Boton>
        )}
        {activa && !terminada && (
          <div className="grid grid-cols-2 gap-2">
            <Boton tamano="chico" onClick={alEtapas}>Ver etapas</Boton>
            <Boton tamano="chico" variante="peligro" cargando={ocupada} onClick={alTerminar} title="Cuando el acto ya pasó: queda guardada en el archivo">Terminar ceremonia</Boton>
          </div>
        )}
      </div>
    </article>
  )
}
