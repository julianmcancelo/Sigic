import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { CheckCheck, Copy, Globe, KeyRound, RefreshCw, Smartphone, Sparkles } from 'lucide-react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { URL_APK_OFICIAL, URL_GITHUB_RELEASES, VERSION_APK } from '@/compartido/datos/app-porteria'
import { useCopiar } from '@/compartido/ganchos/useCopiar'
import { useTokenAcceso } from '../ganchos/useTokenAcceso'

const COLOR_QR = '#0F172A'
const PESTANAS = [
  { id: 'login', texto: 'Pase de Inicio de Sesión', icono: KeyRound },
  { id: 'servidor', texto: 'Configuración Servidor API', icono: Globe },
]

const urlApiInicial = () => (typeof window !== 'undefined' ? `${window.location.origin}/api` : 'https://app.sigic.com.ar/api')

/**
 * Pase QR para la app de portería: inicio de sesión directo de una persona
 * o enlace a la dirección del servidor. Montarlo con key={persona.id}.
 */
export function ModalPaseQr({ persona, alCerrar, alFallar }) {
  const [pestana, setPestana] = useState('login')
  const [urlApi, setUrlApi] = useState(urlApiInicial)
  const [copiado, copiar] = useCopiar()
  const { token, cargando } = useTokenAcceso(persona.id, (mensaje) => { alFallar(mensaje); alCerrar() })

  return (
    <Modal
      abierto
      alCerrar={alCerrar}
      titulo="Enlazar Escáner de Portería"
      descripcion={`Operador: ${persona.nombre} · ${persona.email}`}
      ancho="grande"
      acciones={<Boton variante="primario" onClick={alCerrar}>Listo, Cerrar</Boton>}
    >
      <Pestanas pestanas={PESTANAS} activa={pestana} alCambiar={setPestana} className="mb-6" />

      {pestana === 'login' ? (
        <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
          <CajaQr pie="Pase QR de Operador">
            {cargando ? (
              <div className="flex h-44 w-44 items-center justify-center"><RefreshCw size={28} className="animate-spin text-acento" /></div>
            ) : token ? (
              <QRCodeSVG value={`sigic-login:${token}`} size={175} level="L" fgColor={COLOR_QR} />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center p-4 text-center text-xs font-bold text-peligro">No se pudo generar el token. Reintentar.</div>
            )}
          </CajaQr>
          <div className="space-y-4">
            <div className="rounded-2xl bg-suave p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-texto"><Sparkles size={16} className="shrink-0 text-acento" /> <span>Inicio instantáneo con la cámara</span></div>
              <p className="mt-1.5 text-[11px] font-medium leading-relaxed text-texto-secundario">
                Abrí la app móvil <strong>SiGIC Accesos</strong> y apuntá la cámara a este código para iniciar sesión sin teclear usuario ni contraseña.
              </p>
              <div className="mt-2.5 flex items-center justify-between border-t border-borde pt-2 text-[10px]">
                <span className="font-semibold text-apagado">¿Dispositivo nuevo?</span>
                <div className="flex items-center gap-2">
                  <a href={URL_APK_OFICIAL} target="_blank" rel="noopener noreferrer" download title="Descargar APK oficial desde GitHub Releases"
                    className="inline-flex items-center gap-1 font-bold text-acento hover:underline">
                    <Smartphone size={11} /> Descargar APK v{VERSION_APK}
                  </a>
                  <span className="text-tenue">·</span>
                  <a href={URL_GITHUB_RELEASES} target="_blank" rel="noopener noreferrer" title="Ver release oficial en GitHub" className="font-semibold text-apagado hover:text-texto hover:underline">GitHub</a>
                </div>
              </div>
            </div>
            <div className="space-y-2 rounded-2xl border border-borde bg-entrada p-4">
              <span className="block text-[9px] font-black uppercase tracking-wider text-apagado">Token de sesión segura:</span>
              <div className="flex items-center justify-between gap-2">
                <code className="truncate font-mono text-xs font-bold text-texto">{token ? `${token.slice(0, 24)}...` : 'Generando...'}</code>
                {token && <BotonCopiar copiado={copiado === 'token'} alCopiar={() => copiar(token, 'token')} textoCopiado="Copiado" />}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
          <CajaQr pie="QR de Enlace de Red">
            <QRCodeSVG value={`sigic-config:${urlApi}`} size={175} level="H" fgColor={COLOR_QR} />
          </CajaQr>
          <div className="space-y-4">
            <div className="rounded-2xl bg-alerta-suave p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-texto"><Globe size={16} className="shrink-0 text-alerta" /> <span>Enlace de Servidor API</span></div>
              <p className="mt-1.5 text-[11px] font-medium leading-relaxed text-texto-secundario">
                Si el teléfono opera en una red Wi-Fi local o servidor privado, escaneá este código para enlazar la dirección API en un toque.
              </p>
            </div>
            <div className="space-y-2 rounded-2xl border border-borde bg-entrada p-4">
              <div className="flex items-center justify-between">
                <label htmlFor="url-api-pase" className="text-[9px] font-black uppercase tracking-wider text-apagado">Dirección Base API:</label>
                <BotonCopiar copiado={copiado === 'url'} alCopiar={() => copiar(urlApi, 'url')} textoCopiado="Copiada" />
              </div>
              <input id="url-api-pase" type="text" value={urlApi} onChange={(e) => setUrlApi(e.target.value)}
                className="w-full rounded-xl border border-borde bg-superficie px-3 py-2 font-mono text-xs font-bold text-texto outline-none transition focus:border-acento" />
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

/** El QR siempre va sobre blanco para que la cámara lo lea también en modo oscuro. */
function CajaQr({ pie, children }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-borde bg-entrada p-6">
      <div className="rounded-xl bg-white p-3">{children}</div>
      <span className="mt-3.5 text-[10px] font-black uppercase tracking-[0.16em] text-apagado">{pie}</span>
    </div>
  )
}

function BotonCopiar({ copiado, alCopiar, textoCopiado }) {
  return (
    <button type="button" onClick={alCopiar}
      className="flex shrink-0 items-center gap-1.5 rounded-xl border border-borde bg-superficie px-3 py-1.5 text-[10px] font-bold text-texto-secundario transition hover:bg-entrada active:scale-95 cursor-pointer">
      {copiado ? <CheckCheck size={13} className="text-exito" /> : <Copy size={13} />}
      <span>{copiado ? textoCopiado : 'Copiar'}</span>
    </button>
  )
}
