import { BookOpen, Calendar, Clock, GraduationCap, MapPin } from 'lucide-react'
import { textoPlazo } from '@/modulos/portal-graduado/datos/participacion'

function Fila({ icono: Icono, etiqueta, valor }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-suave text-acento"><Icono size={16} /></div>
      <div>
        <p className="text-xs font-bold text-apagado">{etiqueta}</p>
        <p className="text-sm font-extrabold text-texto">{valor}</p>
      </div>
    </div>
  )
}

/** Carrera, ceremonia, fecha, lugar y plazo para responder. */
export function DetallesInvitacion({ graduado, plazo }) {
  const fecha = graduado.ceremonia_fecha
    ? new Date(graduado.ceremonia_fecha).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Fecha a confirmar'
  return (
    <div className="mb-6 space-y-4 rounded-2xl border border-borde bg-entrada p-5 text-left">
      {graduado.carrera && <Fila icono={BookOpen} etiqueta="Carrera" valor={graduado.carrera} />}
      <Fila icono={GraduationCap} etiqueta="Ceremonia" valor={graduado.ceremonia_nombre || 'Ceremonia de colación'} />
      <Fila icono={Calendar} etiqueta="Fecha" valor={fecha} />
      <Fila icono={MapPin} etiqueta="Lugar" valor={graduado.ceremonia_lugar || 'Sede Beltrán'} />
      {plazo.fechaLimite && (
        <div className={`flex items-center gap-3 rounded-xl p-3 ${plazo.vencido ? 'bg-peligro-suave text-peligro' : 'bg-alerta-suave text-alerta'}`}>
          <Clock size={18} className="shrink-0" />
          <div>
            <p className="text-xs font-bold">{plazo.vencido ? 'Ya cerró el plazo para responder en línea' : 'Tenés tiempo para responder'}</p>
            <p className="mt-0.5 text-xs">{textoPlazo(plazo)}</p>
          </div>
        </div>
      )}
    </div>
  )
}
