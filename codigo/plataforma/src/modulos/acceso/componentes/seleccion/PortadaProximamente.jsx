import { useState } from 'react'
import { LogIn } from 'lucide-react'
import { VERSION_LABEL } from '@/compartido/version'
import { fraseAlAzar } from '@/modulos/acceso/datos/frasesLogo'

const TEMBLOR = ['', 'animate-temblor-1', 'animate-temblor-2', 'animate-temblor-3', 'animate-temblor-4']

/** Portada pública «Próximamente», con el botón para que ingrese el personal. */
export function PortadaProximamente({ r, posicion, onIngresar, onVerProyecto }) {
  const [frase] = useState(fraseAlAzar)

  return (
    <div className={`relative z-10 flex w-full max-w-2xl flex-col items-center px-6 py-10 text-center animate-fade-in ${r.chasquido ? 'animate-desintegrar pointer-events-none' : ''}`}>
      <div
        onClick={r.tocarLogo}
        title={frase}
        style={{ transform: `perspective(600px) rotateY(${posicion.x * 12}deg) rotateX(${posicion.y * -12}deg)` }}
        className={`group relative mb-8 flex h-20 w-20 cursor-pointer items-center justify-center rounded-2xl border border-borde bg-superficie p-2.5 shadow-tarjeta transition-transform duration-500 ease-out active:scale-95 animate-levitar ${TEMBLOR[r.clics] || ''}`}
      >
        <div className="absolute -inset-3 rounded-3xl bg-acento/20 opacity-40 blur-lg transition-opacity duration-500 group-hover:opacity-100" />
        <img src="/logo.png" alt="SiGIC" className="relative z-10 h-full w-full object-contain" />
      </div>

      <p className="mb-3.5 text-xs font-bold uppercase tracking-[0.2em] text-acento animate-entrar-1">Sistema de Gestión Integral de Ceremonias</p>
      <h1 className="mx-auto max-w-2xl text-4xl font-black leading-[1.1] tracking-tight text-texto sm:text-6xl animate-entrar-2">
        Estamos preparando <br className="hidden sm:inline" /> algo importante.
      </h1>
      <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-apagado sm:text-base animate-entrar-3">
        Muy pronto vas a poder conocer la plataforma completa de SiGIC.
      </p>

      <div className="mt-8 flex items-center justify-center gap-3 animate-entrar-4">
        <button type="button" onClick={onIngresar} className="inline-flex items-center gap-2 rounded-full bg-primario px-6 py-2.5 text-sm font-bold text-sobre-primario shadow-md transition hover:brightness-110 active:scale-95 cursor-pointer">
          <LogIn size={15} /> Ingresar
        </button>
        <span className="inline-flex items-center gap-2 rounded-full border border-borde bg-superficie px-5 py-2.5 text-sm font-bold text-texto-secundario">
          <span className="h-2 w-2 animate-pulse rounded-full bg-acento" /> Próximamente
        </span>
      </div>

      <div className="mt-16 space-y-1 text-center">
        <button type="button" onClick={onVerProyecto} className="text-xs font-semibold text-tenue hover:text-acento cursor-pointer">Instituto Tecnológico Beltrán</button>
        <p className="font-mono text-[10px] text-tenue">{VERSION_LABEL}</p>
      </div>
    </div>
  )
}
