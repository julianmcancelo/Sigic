import { Check, Copy, MessageCircle, Send, Share2 } from 'lucide-react'

/** Desplegable para mandar el enlace del pase a los acompañantes. */
export function CompartirPase({ pase }) {
  const { enlace, copiado, copiarEnlace, mensajeria } = pase
  return (
    <details className="sigic-pase-detalle">
      <summary>Compartir con tus acompañantes</summary>
      <div className="space-y-4 rounded-[26px] border border-borde bg-superficie p-6">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-black text-texto"><Share2 size={15} className="text-exito" /> Compartí tu pase</h3>
          <p className="mt-1 text-xs text-apagado">Mandales este enlace para que tengan el código QR en el celular:</p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-borde bg-entrada p-1.5">
          <input type="text" readOnly value={enlace} aria-label="Enlace del pase" className="w-full truncate bg-transparent px-3 font-mono text-xs text-acento focus:outline-none" />
          <button onClick={copiarEnlace} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primario px-4 py-2.5 text-xs font-black text-sobre-primario transition hover:brightness-110 active:scale-95 cursor-pointer">
            {copiado ? <Check size={14} /> : <Copy size={14} />}
            {copiado ? 'Copiado' : 'Copiar'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a href={mensajeria.whatsapp} target="_blank" rel="noopener noreferrer" className="flex min-w-[150px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#128C7E] px-4 py-3 text-xs font-bold text-white transition hover:brightness-110 active:scale-95">
            <MessageCircle size={16} /> Compartir por WhatsApp
          </a>
          <a href={mensajeria.telegram} target="_blank" rel="noopener noreferrer" className="flex min-w-[150px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#229ED9] px-4 py-3 text-xs font-bold text-white transition hover:brightness-110 active:scale-95">
            <Send size={15} /> Compartir por Telegram
          </a>
        </div>
      </div>
    </details>
  )
}
