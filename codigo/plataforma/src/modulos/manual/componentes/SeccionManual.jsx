import { Fragment } from 'react'
import { AlertTriangle, Info } from 'lucide-react'
import { ImagenManual } from './ImagenManual'

/** Convierte **texto** en negrita. */
function TextoConNegrita({ texto }) {
  return String(texto).split(/(\*\*[^*]+\*\*)/g).map((parte, i) =>
    parte.startsWith('**') && parte.endsWith('**')
      ? <strong key={i} className="font-bold text-texto">{parte.slice(2, -2)}</strong>
      : <Fragment key={i}>{parte}</Fragment>
  )
}

function Subtitulo({ children }) {
  return children ? <h3 className="mb-2 text-base font-black text-texto">{children}</h3> : null
}

const BLOQUES = {
  parrafo: ({ texto }) => (
    <p className="m-0 text-base leading-relaxed text-texto-secundario"><TextoConNegrita texto={texto} /></p>
  ),

  pasos: ({ titulo, items }) => (
    <div>
      <Subtitulo>{titulo}</Subtitulo>
      <ol className="m-0 list-none space-y-2 p-0">
        {items.map((texto, i) => (
          <li key={i} className="flex gap-3 text-base leading-relaxed text-texto-secundario">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primario text-sm font-black text-sobre-primario">{i + 1}</span>
            <span className="pt-0.5"><TextoConNegrita texto={texto} /></span>
          </li>
        ))}
      </ol>
    </div>
  ),

  lista: ({ titulo, items }) => (
    <div>
      <Subtitulo>{titulo}</Subtitulo>
      <dl className="m-0 divide-y divide-borde rounded-xl border border-borde">
        {items.map((it) => (
          <div key={it.titulo} className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
            <dt className="font-bold text-texto">{it.titulo}</dt>
            <dd className="m-0 text-texto-secundario">{it.texto}</dd>
          </div>
        ))}
      </dl>
    </div>
  ),

  aviso: ({ tono, titulo, texto }) => {
    const alerta = tono === 'alerta'
    const Icono = alerta ? AlertTriangle : Info
    return (
      <div className={`flex gap-3 rounded-xl p-4 ${alerta ? 'bg-alerta-suave' : 'bg-suave'}`} role="note">
        <Icono size={20} className={`mt-0.5 shrink-0 ${alerta ? 'text-alerta' : 'text-acento'}`} aria-hidden="true" />
        <div>
          <p className="m-0 font-bold text-texto">{titulo}</p>
          <p className="m-0 mt-1 text-texto-secundario"><TextoConNegrita texto={texto} /></p>
        </div>
      </div>
    )
  },

  imagenes: ({ items }) => (
    <div className={`grid gap-4 ${items.length > 1 ? 'sm:grid-cols-2' : ''}`}>
      {items.map((it) => <ImagenManual key={it.titulo} {...it} />)}
    </div>
  ),

  colores: ({ items }) => (
    <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
      {items.map((it) => (
        <li key={it.nombre} className="flex items-start gap-3 rounded-xl border border-borde p-3">
          <span className={`mt-0.5 h-6 w-6 shrink-0 rounded-md ${it.clase}`} aria-hidden="true" />
          <span>
            <span className="block font-bold text-texto">{it.nombre}</span>
            <span className="text-sm text-texto-secundario">{it.texto}</span>
          </span>
        </li>
      ))}
    </ul>
  ),

  preguntas: ({ items }) => (
    <div className="space-y-2">
      {items.map((it) => (
        <details key={it.pregunta} className="group rounded-xl border border-borde bg-superficie">
          <summary className="cursor-pointer list-none px-4 py-3 font-bold text-texto marker:hidden">
            <span className="mr-2 inline-block text-acento transition group-open:rotate-90" aria-hidden="true">›</span>
            {it.pregunta}
          </summary>
          <p className="m-0 px-4 pb-4 text-texto-secundario">{it.respuesta}</p>
        </details>
      ))}
    </div>
  ),

  equipo: ({ integrantes, pie }) => (
    <div className="rounded-xl border border-borde p-4">
      <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
        {integrantes.map((n) => (
          <li key={n} className="rounded-lg bg-fondo px-3 py-2 font-bold text-texto">{n}</li>
        ))}
      </ul>
      <p className="m-0 mt-3 text-sm text-apagado">{pie}</p>
    </div>
  ),
}

/** Un tema del manual: título, resumen y sus bloques. */
export function SeccionManual({ seccion, numero }) {
  const Icono = seccion.icono
  return (
    <article aria-labelledby={`tema-${seccion.id}`} className="space-y-5">
      <header className="flex items-start gap-3 border-b border-borde pb-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-suave text-acento">
          <Icono size={22} aria-hidden="true" />
        </div>
        <div>
          <p className="m-0 text-sm font-bold text-apagado">Tema {numero}</p>
          <h2 id={`tema-${seccion.id}`} className="m-0 text-xl font-black text-texto">{seccion.titulo}</h2>
          <p className="m-0 mt-1 text-texto-secundario">{seccion.resumen}</p>
        </div>
      </header>
      {seccion.bloques.map((bloque, i) => {
        const Bloque = BLOQUES[bloque.tipo]
        return Bloque ? <Bloque key={i} {...bloque} /> : null
      })}
    </article>
  )
}
