import { Fragment, useState } from 'react'
import { AlertTriangle, Check, Clock, Info } from 'lucide-react'
import { ImagenManual } from './ImagenManual'
import { textoDeSeccion } from '../datos/secciones'
import { minutosDeLectura } from '../datos/etapas'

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

/** Lista para tildar mientras se prepara algo. No se guarda: vale para esta visita. */
function ChecklistManual({ titulo, items }) {
  const [hechos, setHechos] = useState([])
  const alternar = (i) => setHechos((h) => (h.includes(i) ? h.filter((x) => x !== i) : [...h, i]))
  return (
    <div className="rounded-xl border border-borde p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="m-0 text-base font-black text-texto">{titulo}</h3>
        <span className="text-sm font-bold text-apagado">{hechos.length} de {items.length}</span>
      </div>
      <ul className="m-0 list-none space-y-1 p-0">
        {items.map((texto, i) => {
          const hecho = hechos.includes(i)
          return (
            <li key={i}>
              <button type="button" role="checkbox" aria-checked={hecho} onClick={() => alternar(i)} className="flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-suave">
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${hecho ? 'border-transparent bg-exito text-white' : 'border-borde bg-superficie'}`}>
                  {hecho && <Check size={13} aria-hidden="true" />}
                </span>
                <span className={hecho ? 'text-apagado line-through' : 'text-texto-secundario'}><TextoConNegrita texto={texto} /></span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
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

  checklist: ({ titulo, items }) => <ChecklistManual titulo={titulo} items={items} />,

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
  const minutos = minutosDeLectura(textoDeSeccion(seccion))
  return (
    <article aria-labelledby={`tema-${seccion.id}`} className="space-y-5">
      <header className="flex items-start gap-3 border-b border-borde pb-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-suave text-acento">
          <Icono size={22} aria-hidden="true" />
        </div>
        <div>
          <p className="m-0 flex items-center gap-2 text-sm font-bold text-apagado">Tema {numero}<span aria-hidden="true">·</span><Clock size={13} aria-hidden="true" />{minutos} min de lectura</p>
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
