import { useState } from 'react'
import { ArrowRight, Armchair, Check, LogIn, Mail, QrCode } from 'lucide-react'
import { VERSION_LABEL } from '@/compartido/version'
import { fraseAlAzar } from '@/modulos/acceso/datos/frasesLogo'

const PASOS = [
  { icono: Mail, texto: 'Invitación enviada' },
  { icono: Check, texto: 'Asistencia confirmada' },
  { icono: Armchair, texto: 'Ubicación asignada' },
  { icono: QrCode, texto: 'Acceso con QR' },
]

const TEMBLOR = ['', 'animate-temblor-1', 'animate-temblor-2', 'animate-temblor-3', 'animate-temblor-4']

/** Portada pública «Próximamente», con el botón para que ingrese el personal. */
export function PortadaProximamente({ r, posicion, onIngresar, onConsultarPase, onVerProyecto }) {
  const [frase] = useState(fraseAlAzar)

  return (
    <div className={`relative z-10 flex w-full max-w-3xl flex-col items-center px-6 py-10 text-center animate-fade-in ${r.chasquido ? 'animate-desintegrar pointer-events-none' : ''}`}>
      <div
        onClick={r.tocarLogo}
        title={frase}
        style={{ transform: `perspective(600px) rotateY(${posicion.x * 12}deg) rotateX(${posicion.y * -12}deg)` }}
        className={`group relative mb-8 flex h-20 w-20 cursor-pointer items-center justify-center rounded-2xl border border-borde bg-superficie p-2.5 shadow-tarjeta transition-transform duration-500 ease-out active:scale-95 animate-levitar ${TEMBLOR[r.clics] || ''}`}
      >
        <div className="absolute -inset-3 rounded-3xl bg-acento/20 opacity-40 blur-lg transition-opacity duration-500 group-hover:opacity-100" />
        <img src="/logo.png" alt="SiGIC" className="relative z-10 h-full w-full object-contain" />
      </div>

      <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-borde bg-superficie px-4 py-1.5 text-xs font-bold text-acento animate-entrar-1">
        <span className="h-2 w-2 animate-pulse rounded-full bg-acento" aria-hidden="true" /> Estamos terminando los últimos detalles
      </span>
      <h1 className="mx-auto max-w-2xl text-4xl font-black leading-[1.1] tracking-tight text-texto sm:text-6xl animate-entrar-2">
        El día de tu graduación, <span className="text-acento">sin complicaciones.</span>
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-texto-secundario sm:text-lg animate-entrar-3">
        Invitaciones, confirmaciones, ubicaciones y acceso en puerta, todo desde un mismo lugar. Muy pronto disponible para tu institución.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3 animate-entrar-4">
        <button type="button" onClick={onConsultarPase} className="inline-flex items-center gap-2 rounded-full bg-primario px-6 py-3 text-sm font-bold text-sobre-primario shadow-md transition hover:brightness-110 active:scale-95 cursor-pointer">
          Consultar mi pase <ArrowRight size={15} aria-hidden="true" />
        </button>
        <button type="button" onClick={onIngresar} className="inline-flex items-center gap-2 rounded-full border border-borde bg-superficie px-6 py-3 text-sm font-bold text-texto transition hover:bg-suave active:scale-95 cursor-pointer">
          <LogIn size={15} aria-hidden="true" /> Soy organizador
        </button>
      </div>

      <ol className="m-0 mt-12 grid w-full max-w-3xl list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4 animate-entrar-4">
        {PASOS.map(({ icono: Icono, texto }, i) => (
          <li key={texto} className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm font-bold ${i === PASOS.length - 1 ? 'border-transparent bg-primario text-sobre-primario' : 'border-borde bg-superficie text-texto'}`}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${i === PASOS.length - 1 ? 'bg-white/20' : 'bg-suave text-acento'}`}><Icono size={16} aria-hidden="true" /></span>
            {texto}
          </li>
        ))}
      </ol>

      <div className="mt-16 space-y-1 text-center">
        <button type="button" onClick={onVerProyecto} className="text-xs font-semibold text-tenue hover:text-acento cursor-pointer">Instituto Tecnológico Beltrán</button>
        <p className="font-mono text-[10px] text-tenue">{VERSION_LABEL}</p>
      </div>
    </div>
  )
}
