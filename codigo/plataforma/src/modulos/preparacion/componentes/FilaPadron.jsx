import { AlertTriangle, Armchair, Award, RotateCcw, Users } from 'lucide-react'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { esConfirmado, esPadrino, esRechazado, juraPorDios, juraPorPatria } from '../datos/padron'

const BOTON = 'inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition cursor-pointer active:scale-95'

/** Un graduado del padrón con su butaca, sus acompañantes y qué se puede hacer. */
export function FilaPadron({ graduado: g, acompanantes, alFamiliares, alSubsanar, alAsignar }) {
  const rechazado = esRechazado(g)
  return (
    <tr className="hover:bg-entrada/60">
      <td className="px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="font-bold text-texto">{g.nombre}</p>
          {rechazado ? <Insignia tono="peligro">No asiste</Insignia> : esConfirmado(g) ? <Insignia tono="exito">Confirmado</Insignia> : <Insignia tono="alerta">Sin responder</Insignia>}
        </div>
        <p className="text-[11px] text-tenue">DNI {g.dni}{g.legajo ? ` · Legajo ${g.legajo}` : ''}</p>
      </td>
      <td className="max-w-xs truncate px-3 py-2 text-apagado">{g.carrera || '-'}</td>
      <td className="px-3 py-2">
        {juraPorDios(g) ? <Insignia tono="info">Dios y Patria</Insignia> : juraPorPatria(g) ? <Insignia tono="info">Por la Patria</Insignia> : <span className="text-[11px] italic text-tenue">Sin elegir</span>}
      </td>
      <td className="px-3 py-2">
        {g.asiento_id
          ? <Insignia tono="neutro" icono={Armchair}>{g.asiento_id}</Insignia>
          : <Insignia tono="alerta" icono={AlertTriangle}>Sin butaca</Insignia>}
      </td>
      <td className="px-3 py-2">
        {acompanantes.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {acompanantes.map((inv) => {
              const padrino = esPadrino(inv)
              return (
                <span key={inv.id} title={padrino ? 'Padrino de diploma' : 'Acompañante'}
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${padrino ? 'bg-alerta-suave text-alerta' : 'bg-entrada text-texto-secundario'}`}>
                  {padrino && <Award size={10} className="shrink-0" />}
                  {inv.nombre}{padrino ? ' (Padrino)' : ''}: {inv.asiento_id || 'sin butaca'}
                </span>
              )
            })}
          </div>
        ) : <span className="text-[11px] text-tenue">Ninguno</span>}
      </td>
      <td className="px-3 py-2 text-right">
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button type="button" onClick={alFamiliares} className={`${BOTON} border border-borde bg-superficie text-texto-secundario hover:bg-entrada`} title="Ver y cargar familiares de este graduado">
            <Users size={12} /> Familiares ({acompanantes.length})
          </button>
          {rechazado ? (
            <button type="button" onClick={alSubsanar} className={`${BOTON} bg-peligro-suave text-peligro hover:brightness-95`} title="Marcó que no asiste por error: volver a incluirlo">
              <RotateCcw size={12} /> Volver a incluir
            </button>
          ) : (
            <button type="button" onClick={alAsignar} className={`${BOTON} ${g.asiento_id ? 'border border-borde bg-superficie text-texto-secundario hover:bg-entrada' : 'bg-primario text-sobre-primario hover:brightness-110'}`}>
              <Armchair size={12} /> {g.asiento_id ? 'Cambiar butaca' : 'Asignar butaca'}
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}
