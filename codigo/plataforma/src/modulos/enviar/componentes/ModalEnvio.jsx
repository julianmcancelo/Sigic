import { CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { personas } from '../datos/enviar'

/** Avance del envío: barra, cuántos salieron y quiénes fallaron. */
export function ModalEnvio({ envio, alTerminar }) {
  const { estado, total, enviados, fallidos } = envio
  if (!estado) return null
  const hechos = enviados + fallidos.length
  const porcentaje = total ? Math.min(100, Math.round((hechos / total) * 100)) : 0
  const enCurso = estado === 'enviando'
  const titulo = enCurso ? 'Enviando…' : estado === 'frenado' ? 'Envío frenado' : fallidos.length ? 'Terminó, con algunos problemas' : '¡Listo, salieron todos!'
  const acciones = enCurso
    ? <Boton onClick={envio.frenar}>Frenar</Boton>
    : <>
        {fallidos.length > 0 && <Boton variante="suave" onClick={envio.reintentar}>Reintentar {fallidos.length}</Boton>}
        <Boton variante="primario" onClick={() => { envio.cerrar(); alTerminar?.() }}>Cerrar</Boton>
      </>
  return (
    <Modal abierto titulo={titulo} alCerrar={enCurso ? undefined : () => { envio.cerrar(); alTerminar?.() }} acciones={acciones}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          {enCurso ? <Loader2 size={22} className="animate-spin text-acento" /> : fallidos.length ? <AlertTriangle size={22} className="text-alerta" /> : <CheckCircle2 size={22} className="text-exito" />}
          <p className="text-sm font-bold text-texto">Salieron {enviados} de {personas(total)}.</p>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-pista" role="progressbar" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label="Avance del envío">
          <div className="h-full rounded-full bg-primario transition-all" style={{ width: `${porcentaje}%` }} />
        </div>
        {estado === 'frenado' && <p className="text-sm text-apagado">Frenaste el envío. A los que faltaban no les llegó nada.</p>}
        {fallidos.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-bold text-alerta">No les llegó a {personas(fallidos.length)}:</p>
            <ul className="max-h-48 divide-y divide-borde overflow-y-auto rounded-xl border border-borde">
              {fallidos.map((f, i) => (
                <li key={`${f.tipo}-${f.id}-${i}`} className="flex justify-between gap-3 px-3 py-2 text-sm">
                  <span className="truncate font-semibold text-texto">{f.nombre || 'Sin nombre'}</span>
                  <span className="shrink-0 text-xs text-apagado">{f.motivo}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  )
}
