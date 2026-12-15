import { ArrowRight, Printer, QrCode } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Título, imprimir la lista y pasar al ingreso. */
export function EncabezadoCredenciales({ ceremonia, alImprimir, alSiguiente }) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-borde pb-5 lg:flex-row lg:items-center">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md"><QrCode size={22} /></div>
        <div>
          <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Credenciales</h1>
          <p className="mt-0.5 text-sm text-apagado">
            Cada graduado recibe por correo su credencial con QR para entrar{ceremonia ? <> · <strong className="text-texto-secundario">{ceremonia.nombre}</strong></> : ''}.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Boton icono={Printer} variante="fantasma" onClick={alImprimir}>Imprimir lista</Boton>
        {alSiguiente && <Boton id="btn-continuar-porteria" onClick={alSiguiente}>Siguiente: ingreso <ArrowRight size={16} /></Boton>}
      </div>
    </header>
  )
}
