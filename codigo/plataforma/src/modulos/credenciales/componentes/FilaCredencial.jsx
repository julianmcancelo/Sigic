import { Armchair, Eye, Mail, Users } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { estadoCredencial, tieneCredencial } from '../datos/credenciales'

/** Un graduado con su butaca, acompañantes, estado de la credencial y acciones. */
export function FilaCredencial({ graduado: g, pases, enviando, alVer, alEnviar }) {
  const estado = estadoCredencial(g)
  return (
    <li className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-texto">{g.nombre} <Insignia tono={estado.tono}>{estado.texto}</Insignia></p>
        <p className="text-xs text-apagado">DNI {g.dni || '—'} · {g.correo || 'sin correo'}{g.carrera ? ` · ${g.carrera}` : ''}</p>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-texto-secundario">
          <span className="inline-flex items-center gap-1"><Armchair size={12} /> {g.asiento_id ? `Butaca ${g.asiento_id}` : 'Sin butaca'}</span>
          <span className="inline-flex items-center gap-1"><Users size={12} /> {pases === 0 ? 'Viene solo' : pases === 1 ? '1 acompañante' : `${pases} acompañantes`}</span>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 self-end md:self-center">
        <Boton tamano="chico" variante="fantasma" icono={Eye} onClick={alVer}>Ver credencial</Boton>
        <Boton tamano="chico" icono={Mail} cargando={enviando} disabled={!g.correo} onClick={alEnviar}
          title={!g.correo ? 'No tiene correo cargado' : !g.asiento_id ? 'Todavía no tiene butaca: la credencial sale sin ubicación' : undefined}>
          {tieneCredencial(g) ? 'Reenviar' : 'Enviar'}
        </Boton>
      </div>
    </li>
  )
}
