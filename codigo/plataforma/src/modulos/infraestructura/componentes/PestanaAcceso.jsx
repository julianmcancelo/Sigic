import { SmartphoneNfc, Lock, Unlock, Copy, Smartphone } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'

/** QR para el celular y bloqueo del sistema. c: lo que devuelve useCentroControl. */
export function PestanaAcceso({ c }) {
  const { acento, codigoTotpInput, ejecutandoAccion, estadoLicencia, handleConmutarBloqueo, setCodigoTotpInput, setMensajeSeguridad, setPestanaActiva, uriQrTotp } = c
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
      <div className="md:col-span-7 bg-superficie rounded-2xl border border-borde p-5 shadow-xs flex flex-col justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-apagado">
            <Smartphone size={12} style={{ color: acento }} /> Android e iOS
          </span>
          <h3 className="text-sm font-black text-texto mt-0.5">
            Código del celular (Google Authenticator / Contraseñas de iOS)
          </h3>
          <p className="text-xs text-apagado mt-1 leading-relaxed">
            Escaneá el QR con la app del celular para generar códigos de 6 dígitos. Sólo las cuentas de dueño ven este QR.
          </p>
        </div>

        {uriQrTotp ? (
          <div className="flex flex-col sm:flex-row items-center gap-5 bg-fondo rounded-2xl p-4 border border-borde">
            <div className="bg-white p-3 rounded-2xl border border-borde shadow-xs shrink-0">
              <QRCodeSVG value={uriQrTotp} size={136} level="M" />
            </div>

            <div className="space-y-2.5 flex-1 text-center sm:text-left">
              <p className="text-xs text-texto-secundario">
                Si no podés escanear, copiá la clave y cargala a mano en la app.
              </p>
              <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(estadoLicencia?.totpProvisioning?.secreto || '')
                    setMensajeSeguridad({ tipo: 'ok', texto: 'Clave copiada. Pegala en la app del celular.' })
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-superficie hover:bg-entrada text-texto-secundario border border-borde text-[11px] font-bold transition cursor-pointer"
                >
                  <Copy size={12} /> Copiar clave
                </button>

                <button
                  type="button"
                  onClick={() => setPestanaActiva('gafetes-nfc')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-[11px] font-bold transition cursor-pointer"
                  style={{ backgroundColor: acento }}
                >
                  <SmartphoneNfc size={12} /> Autorizar celulares con NFC
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="bg-fondo rounded-2xl p-4 border border-borde text-xs text-texto-secundario">
            Esta cuenta no tiene acceso al código del celular.
          </p>
        )}
      </div>

      <div className="md:col-span-5 bg-superficie rounded-2xl border border-borde p-5 shadow-xs flex flex-col justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-apagado">
            <Lock size={12} style={{ color: acento }} /> Escudo de Ejecucion
          </span>
          <h3 className="text-sm font-black text-texto mt-0.5">
            Prueba de Bloqueo y Desbloqueo Instantaneo
          </h3>
          <p className="text-xs text-apagado mt-1 leading-relaxed">
            Activá el bloqueo total para verificar la pantalla de protección. Se desbloquea con el código del celular, con QR o acercando un Tag NFC.
          </p>

          <div className="mt-4">
            <label className="block text-[11px] font-bold text-texto-secundario mb-1.5">
              Código del celular:
            </label>
            <input
              type="text"
              maxLength={12}
              value={codigoTotpInput}
              onChange={(e) => setCodigoTotpInput(e.target.value.replace(/\D/g, ''))}
              placeholder="6 dígitos"
              className="w-full rounded-xl bg-fondo border border-borde focus:bg-superficie px-3.5 py-2.5 text-center font-mono text-sm font-bold tracking-widest text-texto outline-none transition"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => handleConmutarBloqueo(true)}
            disabled={ejecutandoAccion !== null}
            className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Lock size={14} /> Bloquear Sistema
          </button>
          <button
            type="button"
            onClick={() => handleConmutarBloqueo(false)}
            disabled={ejecutandoAccion !== null}
            className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Unlock size={14} /> Desbloquear
          </button>
        </div>
      </div>
    </div>
  )
}
