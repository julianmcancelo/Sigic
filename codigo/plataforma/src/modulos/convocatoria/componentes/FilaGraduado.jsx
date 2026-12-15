import { Copy, ExternalLink, MessageCircle, MoreHorizontal, Pencil, RotateCcw, Send, UserCheck, Users } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { confirmo, estadoInvitacion, noAsiste } from '../datos/convocatoria'

/** Un graduado: datos, estado de la invitación, la acción principal y el resto en «Más». */
export function FilaGraduado({ graduado: g, marcado, ocupado, copiado, alMarcar, alInvitar, alConfirmar, alCorreo, alWhatsApp, alCopiar, alVerPortal, alFamiliares }) {
  const estado = estadoInvitacion(g)
  const rechazado = noAsiste(g)

  return (
    <li className={`flex flex-col gap-3 p-4 md:flex-row md:items-center ${marcado ? 'bg-suave/60' : ''}`}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <input type="checkbox" checked={marcado} onChange={alMarcar} aria-label={`Marcar a ${g.nombre}`} className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--sg-acento)]" />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-texto">
            {g.nombre} <Insignia tono={estado.tono}>{estado.texto}</Insignia>
          </p>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-apagado">
            <span>DNI {g.dni}</span>
            {g.carrera && <span>· {g.carrera}</span>}
            <span>· {g.asiento_id ? `Butaca ${g.asiento_id}` : 'Sin butaca'}</span>
          </p>
          {g.correo ? (
            <button type="button" onClick={alCorreo} className="mt-0.5 inline-flex items-center gap-1 text-xs text-texto-secundario hover:text-acento cursor-pointer" title="Corregir correo">
              {g.correo} <Pencil size={11} />
            </button>
          ) : (
            <button type="button" onClick={alCorreo} className="mt-0.5 text-xs font-bold text-peligro hover:underline cursor-pointer">Falta el correo: cargarlo</button>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 self-end md:self-center">
        {g.correo && !confirmo(g) && !rechazado && (
          <Boton tamano="chico" icono={Send} cargando={ocupado} onClick={alInvitar}>{g.invitacion_enviada ? 'Reenviar' : 'Invitar'}</Boton>
        )}
        {rechazado ? (
          <Boton tamano="chico" variante="peligro" icono={RotateCcw} disabled={ocupado} onClick={alConfirmar} title="Dijo que no asiste por error: volver a incluirlo">Volver a incluir</Boton>
        ) : !confirmo(g) && (
          <Boton tamano="chico" variante="suave" icono={UserCheck} disabled={ocupado} onClick={alConfirmar} title="Confirmó por teléfono o en persona">Confirmar asistencia</Boton>
        )}
        <details className="relative">
          <summary aria-label={`Más opciones de ${g.nombre}`} className="grid h-8 w-8 cursor-pointer list-none place-items-center rounded-control border border-borde text-apagado hover:bg-entrada [&::-webkit-details-marker]:hidden">
            <MoreHorizontal size={16} />
          </summary>
          <div className="absolute right-0 z-20 mt-1 w-60 rounded-xl border border-borde bg-superficie p-1 shadow-xl" onClick={(e) => { if (e.target.closest('button')) e.currentTarget.parentElement.open = false }}>
            {g.correo && confirmo(g) && <Opcion icono={Send} onClick={alInvitar}>Reenviar invitación</Opcion>}
            <Opcion icono={MessageCircle} onClick={alWhatsApp}>Mandar por WhatsApp</Opcion>
            <Opcion icono={Copy} onClick={alCopiar}>{copiado ? 'Enlace copiado' : 'Copiar su enlace'}</Opcion>
            <Opcion icono={ExternalLink} onClick={alVerPortal}>Ver lo que ve el graduado</Opcion>
            <Opcion icono={Users} onClick={alFamiliares}>Cargar acompañantes</Opcion>
            <Opcion icono={Pencil} onClick={alCorreo}>{g.correo ? 'Corregir correo' : 'Cargar correo'}</Opcion>
          </div>
        </details>
      </div>
    </li>
  )
}

function Opcion({ icono: Icono, onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-texto-secundario hover:bg-entrada cursor-pointer">
      <Icono size={15} className="shrink-0 text-apagado" /> {children}
    </button>
  )
}
