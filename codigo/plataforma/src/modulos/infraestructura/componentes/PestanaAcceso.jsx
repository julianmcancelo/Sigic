import { SmartphoneNfc, Lock, Unlock, Copy, Smartphone } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'

/** PIN maestro, QR para el celular y bloqueo del sistema. c: lo que devuelve useCentroControl. */
export function PestanaAcceso({ c }) {
  const { acento, codigoTotpInput, ejecutandoAccion, estadoLicencia, handleConmutarBloqueo, setCodigoTotpInput, setMensajeSeguridad, setPestanaActiva, uriQrTotp } = c
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
      <div className="md:col-span-7 bg-superficie rounded-2xl border border-borde p-5 shadow-xs flex flex-col justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-apagado">
            <Smartphone size={12} style={{ color: acento }} /> Android & iOS (Formato Estandar Limpio)
          </span>
          <h3 className="text-sm font-black text-texto mt-0.5">
            Codigo Maestro Fijo (04051990) y QR para Google Authenticator / iOS
          </h3>
          <p className="text-xs text-apagado mt-1 leading-relaxed">
            Se elimino el formato con parentesis que daba error en Google Authenticator. Escanea este nuevo QR para generar codigos de 6 digitos o usa siempre tu codigo maestro <strong>04051990</strong>.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5 bg-fondo rounded-2xl p-4 border border-borde">
          <div className="bg-superficie p-3 rounded-2xl border border-borde shadow-xs shrink-0">
            <QRCodeSVG value={uriQrTotp} size={136} level="M" />
          </div>

          <div className="space-y-2.5 flex-1 text-center sm:text-left">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-apagado block">
                Tu Codigo Maestro Personal (Fijo)
              </span>
              <div className="flex items-center justify-center sm:justify-start gap-2 mt-0.5">
                <code className="text-base font-black font-mono tracking-widest text-texto bg-superficie px-3 py-1 rounded-lg border border-borde">
                  04051990
                </code>
                <span className="text-[10px] font-semibold text-exito bg-exito-suave px-2 py-0.5 rounded-md border border-exito/30">
                  Siempre activo
                </span>
              </div>
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    estadoLicencia?.totpProvisioning?.secreto || 'SIGICJCANCELO2026CYBERSECKEY7777'
                  )
                  setMensajeSeguridad({
                    tipo: 'ok',
                    texto: 'Clave Base32 copiada (SIGICJCANCELO2026CYBERSECKEY7777).',
                  })
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-superficie hover:bg-entrada text-texto-secundario border border-borde text-[11px] font-bold transition cursor-pointer"
              >
                <Copy size={12} /> Copiar Clave Base32
              </button>

              <button
                type="button"
                onClick={() => setPestanaActiva('gafetes-nfc')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-[11px] font-bold transition cursor-pointer"
                style={{ backgroundColor: acento }}
              >
                <SmartphoneNfc size={12} /> Autorizar Celulares con NFC
              </button>
            </div>
          </div>
        </div>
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
            Activa el bloqueo total para verificar la pantalla de proteccion. Desbloquea con tu codigo maestro{' '}
            <code className="font-mono font-bold text-texto-secundario">04051990</code>, con QR o acercando un Tag NFC.
          </p>

          <div className="mt-4">
            <label className="block text-[11px] font-bold text-texto-secundario mb-1.5">
              Codigo Maestro (04051990) o Codigo del Celular:
            </label>
            <input
              type="text"
              maxLength={12}
              value={codigoTotpInput}
              onChange={(e) => setCodigoTotpInput(e.target.value.replace(/\D/g, ''))}
              placeholder="04051990"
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
