import { Check, Copy, MessageCircle, Send } from 'lucide-react'

/** Compartir el enlace del pase con los acompañantes. WhatsApp y Telegram llevan el color de cada marca. */
export function CompartirPase({ pase }) {
  const { enlace, copiado, copiarEnlace, mensajeria } = pase
  return (
    <section className="portal-tarjeta flex flex-col gap-4 p-5 sm:p-6" aria-labelledby="pase-compartir">
      <div>
        <h2 id="pase-compartir" className="m-0 text-lg font-bold tracking-tight text-texto">Compartilo con tu grupo</h2>
        <p className="m-0 mt-1 text-xs text-apagado">Mandales este enlace para que tengan el código QR en el celular.</p>
      </div>

      <div className="flex items-center gap-2 rounded-full border border-borde bg-entrada p-1.5 pl-4">
        <input type="text" readOnly value={enlace} aria-label="Enlace del pase" className="min-w-0 flex-1 truncate bg-transparent font-mono text-xs text-acento focus:outline-none" />
        <button type="button" onClick={copiarEnlace} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-sobre-primario transition-colors duration-300 hover:brightness-110 active:scale-95 cursor-pointer ${copiado ? 'bg-exito' : 'bg-primario'}`}>
          {copiado ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copiado ? 'Copiado' : 'Copiar'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <a href={mensajeria.whatsapp} target="_blank" rel="noopener noreferrer" className="pase-whatsapp inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition hover:brightness-110 active:scale-95">
          <MessageCircle size={15} aria-hidden="true" /> WhatsApp
        </a>
        <a href={mensajeria.telegram} target="_blank" rel="noopener noreferrer" className="pase-telegram inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition hover:brightness-110 active:scale-95">
          <Send size={14} aria-hidden="true" /> Telegram
        </a>
      </div>
    </section>
  )
}
