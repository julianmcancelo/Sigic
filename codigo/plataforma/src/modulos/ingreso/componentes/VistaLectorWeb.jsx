import { QRCodeSVG } from 'qrcode.react'
import { Smartphone, ShieldCheck, ExternalLink, Activity } from 'lucide-react'
import { VERSION_LECTOR_WEB, enlacePuestoMovil, aforoTotal } from '@/modulos/ingreso/datos/constantes'
import { EditorUrlServidor } from './EditorUrlServidor'

/** QR que abre el puesto de acreditación en cualquier celular, sin instalar nada. */
export function VistaLectorWeb({ servidor, stats, copiado, alCopiar, alVerMonitor }) {
  const enlace = enlacePuestoMovil(servidor.urlServidor)
  return (
    <main className="mx-auto my-6 max-w-4xl space-y-6">
      <div className="relative overflow-hidden rounded-3xl border-2 border-acento/30 bg-superficie p-6 text-center shadow-xl sm:p-10">
        <div className="relative z-10 mx-auto max-w-xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-suave px-4 py-1.5 text-xs font-black tracking-wide text-acento">
            <Smartphone size={15} className="animate-bounce" />
            <span>MODO MÓVIL EXCLUSIVO · SIN INSTALACIÓN</span>
            <span className="rounded-full bg-primario px-2 py-0.5 font-mono text-[9px] text-sobre-primario">{VERSION_LECTOR_WEB}</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black tracking-tight text-texto sm:text-3xl">Escanear para Acreditar desde el Teléfono</h2>
            <p className="text-sm font-medium leading-relaxed text-apagado">
              El puesto de ingreso opera exclusivamente de manera móvil. Abrí la cámara de cualquier celular, apuntá a este código QR y comenzá a acreditar egresados e invitados al instante sin instalar nada.
            </p>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            {/* El QR siempre va sobre blanco para que lo lea cualquier cámara. */}
            <div className="inline-block rounded-3xl border-4 border-slate-900/10 bg-white p-5 shadow-2xl transition-transform duration-300 hover:scale-105">
              <QRCodeSVG value={enlace} size={240} level="H" includeMargin />
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-borde bg-entrada px-3.5 py-1.5 text-xs font-bold text-apagado">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span>Cámara nativa · Sin descargar apps · Compatible Android & iOS</span>
            </div>
          </div>

          <div className="rounded-2xl border border-borde bg-entrada p-4">
            <EditorUrlServidor
              etiqueta="Enlace codificado en el QR:"
              servidor={servidor}
              textoVisible={enlace.replace(/\?.*$/, '')}
              textoCopiable={enlace}
              copiado={copiado === 'enlace-movil'}
              alCopiar={(texto) => alCopiar(texto, 'enlace-movil')}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-apagado">
              <ShieldCheck size={16} className="text-exito" />
              <span>Sesión con token precargado</span>
            </div>
            <div className="flex items-center gap-2">
              <a href={enlace} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl border border-borde bg-entrada px-3.5 py-2 font-bold text-texto-secundario transition hover:bg-pista">
                <ExternalLink size={13} />
                <span>Abrir en esta ventana para probar</span>
              </a>
              <button type="button" onClick={alVerMonitor} className="flex items-center gap-1.5 rounded-xl bg-marca px-3.5 py-2 font-bold text-sobre-marca transition hover:opacity-90 cursor-pointer">
                <Activity size={13} />
                <span>Ver Monitor de Sala ({stats?.presentes || 0})</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <BarraEstado
        texto="Terminal móvil de portería lista para escanear credenciales QR y pases grupales"
        detalle={<span>Aforo acreditado en vivo: <strong className="font-black text-exito">{stats?.presentes || 0}</strong> de {aforoTotal(stats)}</span>}
      />
    </main>
  )
}

/** Barra inferior con un punto verde, un texto y un detalle a la derecha. */
export function BarraEstado({ texto, detalle }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-borde bg-superficie p-4 text-xs shadow-xs">
      <div className="flex items-center gap-3">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
        <span className="font-bold text-texto-secundario">{texto}</span>
      </div>
      <div className="flex items-center gap-4 font-semibold text-apagado">{detalle}</div>
    </div>
  )
}
