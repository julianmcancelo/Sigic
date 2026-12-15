import { useState } from 'react'
import { Server, Wifi, AlertTriangle } from 'lucide-react'

/**
 * Muestra la dirección que va en un QR y permite cambiarla: a mano o tocando
 * una de las IPs que detectó el servidor. textoVisible/textoCopiable permiten
 * mostrar algo distinto de la URL de la API (por ejemplo el enlace del puesto).
 */
export function EditorUrlServidor({
  etiqueta, servidor, textoVisible, textoCopiable, copiado, alCopiar, mostrarAvisoLocalhost = false,
}) {
  const [editando, setEditando] = useState(false)
  const { urlServidor, setUrlServidor, ipsSugeridas, usarOrigenActual, ipRecomendada } = servidor
  const esLocalhost = urlServidor.includes('localhost')

  return (
    <div className="space-y-2.5 text-left">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-bold text-apagado">
          <Server size={14} className="text-acento" />
          <span>{etiqueta}</span>
        </span>
        <button type="button" onClick={() => setEditando(!editando)} className="text-xs font-bold text-acento underline cursor-pointer">
          {editando ? 'Cerrar edición' : 'Cambiar IP / Host de red'}
        </button>
      </div>

      {editando ? (
        <div className="flex gap-2">
          <input
            type="text"
            value={urlServidor}
            onChange={(e) => setUrlServidor(e.target.value)}
            placeholder="http://192.168.0.90:3000/api"
            aria-label="URL del servidor"
            className="flex-1 rounded-xl border border-acento bg-entrada px-3.5 py-2.5 font-mono text-xs text-texto outline-none"
          />
          <button type="button" onClick={() => setEditando(false)} className="rounded-xl bg-primario px-4 py-2.5 text-xs font-black text-sobre-primario cursor-pointer">
            Listo
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => alCopiar(textoCopiable ?? urlServidor)}
          title="Tocar para copiar"
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-borde bg-superficie px-3.5 py-2.5 font-mono text-xs font-bold text-texto-secundario transition hover:border-acento cursor-pointer"
        >
          <span className="truncate">{textoVisible ?? urlServidor}</span>
          <span className="ml-2 shrink-0 font-sans text-[11px] font-black uppercase text-acento">{copiado ? '¡Copiado!' : 'Copiar'}</span>
        </button>
      )}

      {ipsSugeridas.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-tenue">IPs detectadas en esta computadora (tocá para usar):</span>
          <div className="flex flex-wrap gap-1.5">
            {ipsSugeridas.map(({ ip, url, recomendada }) => (
              <Chip key={ip} activo={urlServidor === url} alTocar={() => setUrlServidor(url)}>
                <Wifi size={11} className={recomendada ? 'text-exito' : 'text-tenue'} />
                <span>{ip}</span>
                {recomendada && <span className="rounded bg-exito-suave px-1 font-sans text-[9px] text-exito">Wi-Fi</span>}
              </Chip>
            ))}
            <Chip activo={esLocalhost} alTocar={usarOrigenActual}>localhost</Chip>
          </div>
        </div>
      )}

      {mostrarAvisoLocalhost && esLocalhost && (
        <div className="flex items-start gap-2.5 rounded-xl bg-alerta-suave p-3 text-[11px] font-medium text-alerta">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <div>
            <strong>Aviso sobre «localhost»:</strong> el celular no podrá conectarse si el QR tiene <code>localhost</code> (intentaría conectarse a sí mismo). Elegí una de las IPs detectadas (por ejemplo <code>{ipRecomendada || '192.168.0.90'}</code>) para que conecte por Wi-Fi.
          </div>
        </div>
      )}
    </div>
  )
}

function Chip({ activo, alTocar, children }) {
  return (
    <button
      type="button"
      onClick={alTocar}
      aria-pressed={activo}
      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition cursor-pointer ${
        activo ? 'border-acento bg-suave text-acento' : 'border-borde bg-entrada text-texto-secundario hover:border-acento/50'
      }`}
    >
      {children}
    </button>
  )
}
