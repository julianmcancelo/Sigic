'use client'

import { useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Printer, QrCode } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { useManual } from './ganchos/useManual'
import { IndiceManual } from './componentes/IndiceManual'
import { SeccionManual } from './componentes/SeccionManual'
import { CredencialManual } from './componentes/CredencialManual'
import { PortadaManual } from './componentes/PortadaManual'
import { ResultadosBusqueda } from './componentes/ResultadosBusqueda'

/**
 * Manual de uso para el personal. Se abre dentro del panel (enPanel) o
 * sin iniciar sesión en /manual, con un botón para volver.
 */
export function ManualUsuarioWeb({ onVolver, enPanel = false }) {
  const m = useManual()
  const [mostrarCredencial, setMostrarCredencial] = useState(false)

  const contenido = (
    <div className="space-y-5 rounded-2xl border border-borde bg-superficie p-3.5 text-texto sm:p-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario">
            <BookOpen size={24} aria-hidden="true" />
          </div>
          <div>
            <h1 className="m-0 text-xl font-black text-texto sm:text-2xl">Manual de uso</h1>
            <p className="m-0 text-sm text-apagado">Cómo usar SiGIC, paso a paso, desde la carga de graduados hasta el día del acto.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {!enPanel && onVolver && <Boton variante="secundario" icono={ArrowLeft} onClick={onVolver}>Volver</Boton>}
          <Boton variante="secundario" icono={QrCode} onClick={() => setMostrarCredencial(true)}>Tarjeta con QR</Boton>
          <Boton variante="secundario" icono={Printer} onClick={() => window.print()}>Imprimir tema</Boton>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[16rem_1fr]">
        <aside className="space-y-3 print:hidden lg:sticky lg:top-4 lg:self-start">
          <Buscador valor={m.busqueda} alCambiar={m.setBusqueda} etiqueta="Buscar en el manual" placeholder="Ej.: invitación, QR, butacas" />
          <IndiceManual activa={m.seccion?.id} vistos={m.vistos} alElegir={m.elegir} />
        </aside>

        <main id="manual-contenido" className="min-w-0 scroll-mt-4">
          {m.buscando ? (
            <ResultadosBusqueda busqueda={m.busqueda} resultados={m.resultados} alElegir={m.elegir} alLimpiar={() => m.setBusqueda('')} />
          ) : m.seccion ? (
            <>
              <SeccionManual seccion={m.seccion} numero={m.numero} />
              <nav className="mt-8 flex flex-wrap justify-between gap-2 border-t border-borde pt-4 print:hidden" aria-label="Cambiar de tema">
                {m.anterior ? <Boton variante="secundario" icono={ArrowLeft} onClick={() => m.elegir(m.anterior.id)}>{m.anterior.titulo}</Boton> : <span />}
                {m.siguiente ? (
                  <Boton onClick={() => m.elegir(m.siguiente.id)}>
                    {m.siguiente.titulo} <ArrowRight size={16} aria-hidden="true" />
                  </Boton>
                ) : (
                  <Boton onClick={() => m.elegir(null)}>Volver al inicio del manual</Boton>
                )}
              </nav>
            </>
          ) : (
            <PortadaManual vistos={m.vistos} alElegir={m.elegir} alReiniciar={m.reiniciarAvance} />
          )}
        </main>
      </div>

      {mostrarCredencial && <CredencialManual urlManual={m.urlManual} onCerrar={() => setMostrarCredencial(false)} />}
    </div>
  )

  if (enPanel) return contenido
  return <div className="min-h-dvh bg-fondo p-3 sm:p-6"><div className="mx-auto max-w-6xl">{contenido}</div></div>
}
