import { QRCodeSVG } from 'qrcode.react'

/** Código QR sobre fondo blanco (en claro y en oscuro) para que lo lea cualquier cámara. */
export function CodigoQr({ valor, tamano = 150, nivel = 'M', etiqueta }) {
  return (
    <div className="inline-block shrink-0 rounded-2xl border border-borde bg-white p-3 shadow-tarjeta">
      <QRCodeSVG value={valor} size={tamano} level={nivel} title={etiqueta} />
    </div>
  )
}
