import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

const TONOS = {
  error: { clases: 'bg-peligro-suave text-peligro', icono: AlertCircle, rol: 'alert' },
  advertencia: { clases: 'bg-alerta-suave text-alerta', icono: AlertTriangle, rol: 'status' },
  exito: { clases: 'bg-exito-suave text-exito', icono: CheckCircle2, rol: 'status' },
  info: { clases: 'bg-suave text-acento', icono: Info, rol: 'status' },
}

/** Resultado de la última acción. mensaje: { tipo: 'error' | 'advertencia' | 'exito' | 'info', texto }. */
export function Aviso({ mensaje, alCerrar }) {
  if (!mensaje) return null
  const { clases, icono: Icono, rol } = TONOS[mensaje.tipo] || TONOS.exito
  return (
    <div role={rol} className={`flex items-center justify-between gap-3 rounded-xl p-3 text-xs font-bold ${clases}`}>
      <div className="flex items-center gap-2">
        <Icono size={15} className="shrink-0" />
        <span>{mensaje.texto}</span>
      </div>
      <button type="button" onClick={alCerrar} aria-label="Cerrar aviso" className="rounded-lg p-1 hover:bg-black/5 cursor-pointer"><X size={14} /></button>
    </div>
  )
}
