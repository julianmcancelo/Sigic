import { AlertCircle, CheckCircle2, X } from 'lucide-react'

/** Mensajes de error y éxito de la pantalla, cada uno con su botón para cerrar. */
export function Avisos({ avisos }) {
  return (
    <>
      {avisos.error && <Aviso tono="peligro" icono={AlertCircle} texto={avisos.error} alCerrar={avisos.cerrarError} />}
      {avisos.exito && <Aviso tono="exito" icono={CheckCircle2} texto={avisos.exito} alCerrar={avisos.cerrarExito} />}
    </>
  )
}

function Aviso({ tono, icono: Icono, texto, alCerrar }) {
  const clases = tono === 'peligro' ? 'bg-peligro-suave text-peligro' : 'bg-exito-suave text-exito'
  return (
    <div role={tono === 'peligro' ? 'alert' : 'status'} className={`flex items-center justify-between gap-3 rounded-2xl p-4 text-xs font-bold ${clases}`}>
      <div className="flex items-center gap-2.5">
        <Icono size={18} className="shrink-0" />
        <span>{texto}</span>
      </div>
      <button type="button" onClick={alCerrar} aria-label="Cerrar aviso" className="rounded-lg p-1 hover:bg-black/5 cursor-pointer"><X size={15} /></button>
    </div>
  )
}
