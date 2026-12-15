import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Download, RefreshCw } from 'lucide-react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CLASES_CONTROL } from '@/compartido/diseno/componentes/CampoTexto'
import { URL_APK_OFICIAL } from '@/compartido/datos/app-porteria'
import { useTokenAcceso } from '../ganchos/useTokenAcceso'

const COLOR_QR = '#0F172A'
const urlServidorInicial = () => (typeof window !== 'undefined' ? `${window.location.origin}/api` : 'https://app.sigic.com.ar/api')

/**
 * Código para que una persona entre a la app de portería sin escribir su
 * contraseña. Montarlo con key={persona.id}.
 */
export function ModalConectarCelular({ persona, alCerrar, alFallar }) {
  const { token, cargando } = useTokenAcceso(persona.id, (mensaje) => { alFallar(mensaje); alCerrar() })
  const [urlServidor, setUrlServidor] = useState(urlServidorInicial)

  return (
    <Modal abierto alCerrar={alCerrar} titulo={`Conectar el celular de ${persona.nombre}`} ancho="mediano"
      acciones={<Boton variante="primario" onClick={alCerrar}>Listo</Boton>}>
      <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
        <div className="flex justify-center rounded-2xl border border-borde bg-entrada p-5">
          {/* El código siempre va sobre blanco para que la cámara lo lea también en modo oscuro. */}
          <div className="rounded-xl bg-white p-3">
            {cargando ? (
              <div className="flex h-44 w-44 items-center justify-center"><RefreshCw size={28} className="animate-spin text-slate-400" /></div>
            ) : token ? (
              <QRCodeSVG value={`sigic-login:${token}`} size={176} level="L" fgColor={COLOR_QR} />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center p-4 text-center text-xs font-bold text-red-600">No se pudo preparar el código. Cerrá y probá de nuevo.</div>
            )}
          </div>
        </div>
        <ol className="space-y-3 text-sm text-texto-secundario">
          <Paso numero={1}>
            Instalá la app de portería en el celular.
            <a href={URL_APK_OFICIAL} target="_blank" rel="noopener noreferrer" download className="mt-1 flex items-center gap-1 font-bold text-acento hover:underline">
              <Download size={14} /> Descargar la app
            </a>
          </Paso>
          <Paso numero={2}>Abrí la app y entrá al escáner.</Paso>
          <Paso numero={3}>Apuntá la cámara a este código. Entra directo, sin escribir contraseña.</Paso>
          <li className="rounded-lg bg-alerta-suave p-2.5 text-xs font-bold text-alerta">Este código es sólo para {persona.nombre}. No lo compartas.</li>
        </ol>
      </div>

      <details className="mt-6 rounded-xl border border-borde p-3 text-xs text-apagado">
        <summary className="cursor-pointer font-bold">Para soporte técnico: el celular no encuentra el servidor</summary>
        <div className="mt-3 grid grid-cols-1 items-center gap-4 sm:grid-cols-[auto_1fr]">
          <div className="justify-self-center rounded-xl bg-white p-2"><QRCodeSVG value={`sigic-config:${urlServidor}`} size={120} level="H" fgColor={COLOR_QR} /></div>
          <div className="space-y-1.5">
            <p>Si el celular está en otra red, escaneá este código desde la app para indicarle la dirección del sistema.</p>
            <label htmlFor="url-servidor" className="block font-bold text-texto-secundario">Dirección</label>
            <input id="url-servidor" value={urlServidor} onChange={(e) => setUrlServidor(e.target.value)} className={`${CLASES_CONTROL} font-mono text-xs`} />
          </div>
        </div>
      </details>
    </Modal>
  )
}

function Paso({ numero, children }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-suave text-xs font-black text-acento">{numero}</span>
      <span>{children}</span>
    </li>
  )
}
