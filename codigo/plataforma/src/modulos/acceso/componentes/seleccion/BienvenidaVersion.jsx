'use client'

import { createPortal } from 'react-dom'
import { RotateCcw, Sparkles } from 'lucide-react'
import { BIENVENIDA, NOVEDADES } from '@/modulos/acceso/datos/novedadesVersion'

const COLORES_CONFETI = ['var(--sg-acento)', 'var(--color-primario)', 'var(--color-exito)', 'var(--color-alerta)', '#f3a6b7']

/** Papelitos con valores fijos (sin azar) para que se vean siempre igual. */
const PAPELITOS = Array.from({ length: 36 }, (_, i) => ({
  izquierda: (i * 37) % 100,
  retraso: (i % 9) * 0.12,
  duracion: 2.6 + (i % 5) * 0.35,
  deriva: ((i % 7) - 3) * 22,
  giro: 360 + (i % 4) * 180,
  color: COLORES_CONFETI[i % COLORES_CONFETI.length],
  redondo: i % 3 === 0,
}))

/** Lluvia de papelitos que cae una sola vez, por encima de la pantalla y sin tapar los clics. */
function Confeti() {
  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="sg-confeti" aria-hidden="true">
      {PAPELITOS.map((p, i) => (
        <span
          key={i}
          className={`sg-papelito ${p.redondo ? 'sg-papelito-redondo' : ''}`}
          style={{ left: `${p.izquierda}%`, background: p.color, animationDelay: `${p.retraso}s`, animationDuration: `${p.duracion}s`, '--deriva': `${p.deriva}px`, '--giro': `${p.giro}deg` }}
        />
      ))}
    </div>,
    document.body,
  )
}

/** Parte de arriba de la bienvenida: chapita, saludo, título que entra palabra por palabra e introducción. */
export function EncabezadoBienvenida({ conConfeti }) {
  return (
    <section aria-labelledby="sg-bienvenida-titulo" className="flex flex-col items-center">
      {conConfeti && <Confeti />}
      <span className="sg-bienvenida-entrar mb-4 inline-flex items-center gap-2 rounded-full border border-borde bg-exito-suave px-4 py-1.5 text-xs font-bold text-exito" style={{ animationDelay: '0.05s' }}>
        <Sparkles size={14} aria-hidden="true" /> {BIENVENIDA.chapita}
      </span>
      <p className="sg-bienvenida-entrar mb-2 text-sm font-bold text-acento sm:text-base" style={{ animationDelay: '0.2s' }}>{BIENVENIDA.saludo}</p>
      <h1 id="sg-bienvenida-titulo" className="mx-auto max-w-4xl text-4xl font-black leading-[1.1] tracking-tight text-texto sm:text-6xl">
        {BIENVENIDA.titulo.map((palabra, i) => (
          <span key={i} className="sg-palabra" style={{ animationDelay: `${0.35 + i * 0.12}s` }}>{palabra} </span>
        ))}
        <span className="sg-palabra sg-brillo" style={{ animationDelay: `${0.35 + BIENVENIDA.titulo.length * 0.12}s` }}>{BIENVENIDA.tituloDestacado}</span>
      </h1>
      <p className="sg-bienvenida-entrar mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-texto-secundario sm:text-lg" style={{ animationDelay: '1s' }}>
        {BIENVENIDA.intro}
      </p>
    </section>
  )
}

/** Tarjetas con lo que trae la versión 1.0, que entran una por una, más el cierre y el enlace para repetir. */
export function NovedadesVersion({ alRepetir }) {
  return (
    <div className="mt-10 w-full max-w-4xl">
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 text-left sm:grid-cols-2 lg:grid-cols-3">
        {NOVEDADES.map(({ icono: Icono, titulo, texto }, i) => (
          <li key={titulo} className="sg-novedad flex gap-3 rounded-2xl border border-borde bg-superficie p-4 shadow-tarjeta sm:block transition hover:-translate-y-0.5 hover:border-acento/40" style={{ animationDelay: `${1.3 + i * 0.15}s` }}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-suave text-acento"><Icono size={20} aria-hidden="true" /></span>
            <div className="sm:mt-3">
              <h2 className="m-0 text-sm font-black text-texto sm:text-base">{titulo}</h2>
              <p className="m-0 mt-1 text-sm leading-relaxed text-texto-secundario">{texto}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="sg-bienvenida-entrar mx-auto mt-8 max-w-xl text-sm font-semibold text-texto" style={{ animationDelay: `${1.4 + NOVEDADES.length * 0.15}s` }}>{BIENVENIDA.cierre}</p>
      {alRepetir && (
        <button type="button" onClick={alRepetir} className="sg-bienvenida-entrar mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-apagado transition hover:bg-suave hover:text-acento cursor-pointer" style={{ animationDelay: `${1.6 + NOVEDADES.length * 0.15}s` }}>
          <RotateCcw size={13} aria-hidden="true" /> {BIENVENIDA.repetir}
        </button>
      )}
    </div>
  )
}
