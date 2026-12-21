import { Check, Lock, Mail } from 'lucide-react'

/** Piezas chicas con las que se arman las escenas de la guía animada. */

const tramo = (p, desde, hasta) => Math.max(0, Math.min(1, (p - desde) / (hasta - desde)))

/** Devuelve el texto escrito hasta el punto del paso en que va la animación. */
export const tipear = (texto, p, desde, hasta) => texto.slice(0, Math.round(tramo(p, desde, hasta) * texto.length))

export function CampoMini({ etiqueta, valor, enfocado, icono = 'correo' }) {
  const Icono = icono === 'clave' ? Lock : Mail
  return (
    <div className="w-[270px] text-left">
      <span className="mb-1 block text-[11px] font-semibold text-texto-secundario">{etiqueta}</span>
      <div className={`flex h-[42px] items-center gap-2 rounded-xl border-[1.5px] bg-superficie px-3 text-[13px] font-medium text-texto transition-colors ${enfocado ? 'border-acento' : 'border-borde'}`}>
        <Icono size={15} className="text-tenue" aria-hidden="true" />
        <span className="truncate">{valor}</span>
        <span className={`h-4 w-[1.5px] bg-acento ${enfocado ? 'acceso-cursor-texto' : 'opacity-0'}`} />
      </div>
    </div>
  )
}

export function BotonMini({ texto, listo = false, apretado = false }) {
  return (
    <span
      className={`flex h-[42px] w-[270px] items-center justify-center gap-2 rounded-xl text-[13px] font-bold transition-all duration-300 ${listo ? 'bg-exito text-sobre-primario' : 'bg-primario text-sobre-primario'}`}
      style={{ transform: apretado ? 'scale(.96)' : 'none' }}
    >
      {texto}
    </span>
  )
}

export function Cursor({ x, y, visible }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" className="acceso-cursor" style={{ left: x, top: y, opacity: visible ? 1 : 0 }}>
      <path d="M4 2l15 9-6.5 1.5L16 20l-3 1.5-3.5-7.5L4 18z" fill="var(--sg-superficie)" stroke="var(--sg-texto)" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

/** Celular con la pantalla bloqueada y una notificación que baja desde arriba. */
export function TelefonoNotificacion({ visible, titulo, children }) {
  return (
    <div className="acceso-telefono">
      <div className="acceso-telefono-pantalla">
        <span className="acceso-telefono-isla" />
        <span className="acceso-telefono-hora">10:24</span>
        <div className="acceso-notificacion" style={{ top: visible ? 96 : -90 }}>
          <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[7px] bg-superficie ring-1 ring-borde">
            <img src="/logo.png" alt="" className="h-[18px] w-[18px] object-contain" />
          </span>
          <span className="min-w-0 text-left">
            <b className="block text-[10px] text-texto">{titulo}</b>
            <span className="text-[10px] leading-snug text-texto-secundario">{children}</span>
          </span>
        </div>
      </div>
    </div>
  )
}

export function CasillasCodigo({ codigo, cuantos, vence }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="text-xs font-semibold text-texto">Código de 6 números</span>
      <div className="flex gap-2">
        {codigo.split('').map((numero, i) => (
          <span
            key={i}
            className={`flex h-[50px] w-10 items-center justify-center rounded-xl border-[1.5px] bg-superficie font-mono text-[22px] font-bold text-texto transition-all duration-300 ${i < cuantos ? 'border-acento' : 'border-borde'}`}
            style={{ transform: i === cuantos - 1 ? 'scale(1.08)' : 'none' }}
          >
            {i < cuantos ? numero : ''}
          </span>
        ))}
      </div>
      <span className="text-xs text-apagado">El código vence en {vence}</span>
    </div>
  )
}

export function TildeQueLate({ tamano = 64 }) {
  return (
    <span className="acceso-pulso flex items-center justify-center rounded-full bg-exito text-sobre-primario" style={{ width: tamano, height: tamano }}>
      <Check size={tamano * 0.45} strokeWidth={3} aria-hidden="true" />
    </span>
  )
}

/** Etiqueta que aparece con un pequeño rebote. */
export function Aparece({ visible, children, className = '' }) {
  return (
    <span className={`acceso-aparece ${className}`} style={{ opacity: visible ? 1 : 0, transform: visible ? 'none' : 'translateY(10px) scale(.9)' }}>
      {children}
    </span>
  )
}
