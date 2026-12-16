import { Copy, Check, ExternalLink } from 'lucide-react'
import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'
import { enlacePuestoMovil } from '../datos/constantes'
import { CodigoQr } from './CodigoQr'

/** Plan B: escanear con cualquier celular desde el navegador, sin bajar nada. */
export function SinInstalar({ urlServidor, copiado, alCopiar }) {
  const enlace = enlacePuestoMovil(urlServidor)
  return (
    <Tarjeta titulo="¿No te anda la app? Escaneá sin instalar nada" descripcion="Sirve con cualquier celular, Android o iPhone.">
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <CodigoQr valor={enlace} tamano={160} nivel="H" etiqueta="Código para escanear sin instalar nada" />
        <div className="space-y-3 text-center sm:text-left">
          <p className="m-0 text-sm text-texto-secundario">
            Abrí la cámara del celular y apuntá a este código. Se abre una página para escanear las entradas, sin bajar nada.
          </p>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <button
              type="button"
              onClick={() => alCopiar(enlace, 'enlace-movil')}
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-borde bg-superficie px-3.5 text-sm font-bold text-texto-secundario transition hover:bg-entrada cursor-pointer"
            >
              {copiado === 'enlace-movil' ? <Check size={15} className="text-exito" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copiado === 'enlace-movil' ? '¡Copiado!' : 'Copiar enlace'}
            </button>
            <a
              href={enlace}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-borde bg-superficie px-3.5 text-sm font-bold text-texto-secundario transition hover:bg-entrada"
            >
              <ExternalLink size={15} aria-hidden="true" /> Probar en esta compu
            </a>
          </div>
        </div>
      </div>
    </Tarjeta>
  )
}
