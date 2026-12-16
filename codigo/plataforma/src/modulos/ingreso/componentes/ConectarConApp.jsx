import { Download, Copy, Check } from 'lucide-react'
import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'
import { URL_APK_OFICIAL, NOMBRE_ARCHIVO_APK } from '@/compartido/datos/app-porteria'
import { CodigoQr } from './CodigoQr'

/** Los dos pasos para usar la app: bajarla y conectar el celular a esta ceremonia. */
export function ConectarConApp({ urlServidor, copiado, alCopiar }) {
  return (
    <Tarjeta titulo="Conectá tu celular con la app" descripcion="Es lo más cómodo para la puerta: escanea rápido y sigue andando aunque se corte internet.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Paso numero={1} titulo="Bajá la app" texto="Apuntá la cámara del celular a este código, o tocá el botón si estás en el celular. Solo hace falta la primera vez.">
          <CodigoQr valor={URL_APK_OFICIAL} etiqueta="Código para bajar la app" />
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <a
              href={URL_APK_OFICIAL}
              download={NOMBRE_ARCHIVO_APK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-primario px-3.5 text-sm font-bold text-sobre-primario transition hover:brightness-110"
            >
              <Download size={15} aria-hidden="true" /> Bajar la app
            </a>
            <button
              type="button"
              onClick={() => alCopiar(URL_APK_OFICIAL, 'apk')}
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-borde bg-superficie px-3.5 text-sm font-bold text-texto-secundario transition hover:bg-entrada cursor-pointer"
            >
              {copiado === 'apk' ? <Check size={15} className="text-exito" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copiado === 'apk' ? '¡Copiado!' : 'Copiar enlace'}
            </button>
          </div>
          <p className="m-0 text-xs text-apagado">Si el celular pregunta, tocá «Instalar de todas formas».</p>
        </Paso>
        <Paso numero={2} titulo="Escaneá este código con la app" texto="Abrí la app y apuntá al código. El celular queda conectado a esta ceremonia y ya puede empezar a escanear.">
          <CodigoQr valor={`sigic-config:${urlServidor}`} nivel="H" etiqueta="Código para conectar el celular" />
          <p className="m-0 text-xs text-apagado">El celular tiene que estar en el mismo Wi-Fi que esta compu.</p>
        </Paso>
      </div>
    </Tarjeta>
  )
}

function Paso({ numero, titulo, texto, children }) {
  return (
    <div className="flex flex-col gap-3 rounded-tarjeta border border-borde bg-entrada p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primario text-sm font-black text-sobre-primario">{numero}</span>
        <div>
          <h4 className="m-0 text-base font-black text-texto">{titulo}</h4>
          <p className="m-0 mt-0.5 text-sm text-texto-secundario">{texto}</p>
        </div>
      </div>
      <div className="flex flex-col items-center gap-3 sm:items-start">{children}</div>
    </div>
  )
}
