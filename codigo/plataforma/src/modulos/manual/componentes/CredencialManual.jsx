'use client'

import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { BookOpen, Download, Printer, X } from 'lucide-react'

/**
 * Tarjeta imprimible con un QR que lleva al manual. Es un documento para
 * imprimir, por eso conserva sus colores fijos (fondo blanco).
 */
export function CredencialManual({ urlManual, onCerrar }) {
  const [cantidad, setCantidad] = useState(1)

  useEffect(() => {
    const cerrarConEscape = (evento) => {
      if (evento.key === 'Escape') onCerrar()
    }
    document.addEventListener('keydown', cerrarConEscape)
    return () => document.removeEventListener('keydown', cerrarConEscape)
  }, [onCerrar])

  const abrirSalida = (nombreDocumento) => {
    const tituloAnterior = document.title
    document.title = `${nombreDocumento}_${cantidad}_${cantidad === 1 ? 'copia' : 'copias'}`
    document.body.classList.add('imprimiendo-credencial-manual')
    const restaurarTitulo = () => {
      document.title = tituloAnterior
      document.body.classList.remove('imprimiendo-credencial-manual')
      window.removeEventListener('afterprint', restaurarTitulo)
    }
    window.addEventListener('afterprint', restaurarTitulo)
    window.print()
    setTimeout(restaurarTitulo, 1500)
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-credencial-manual"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onCerrar()
      }}
    >
      <div className="max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-white p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="titulo-credencial-manual" className="text-base font-black text-slate-900">
              Credencial del Manual
            </h2>
            <p className="mt-1 text-xs text-slate-500">Imprimila o guardala como PDF para compartir el acceso.</p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Cerrar credencial"
          >
            <X size={18} />
          </button>
        </div>

        <div className={`credenciales-impresion cantidad-${cantidad}`}>
        {Array.from({ length: cantidad }, (_, indice) => (
        <div className="credencial-hoja-corte relative" key={indice}>
          <div className="linea-corte hidden" aria-hidden="true" />
          <div className="credencial-manual-imprimible relative overflow-hidden rounded-[30px] border-[3px] border-white bg-[#fdfefe] text-[#06194d] shadow-[0_0_0_1px_#b9d6ff,0_24px_60px_rgba(0,62,150,0.22)]">
          {/* Geometrías inspiradas en la portada del manual */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rotate-12 bg-gradient-to-br from-[#0069ff] to-[#003b9c] opacity-95" />
          <div className="pointer-events-none absolute -right-20 top-1 h-44 w-44 rotate-[28deg] bg-[#a9d4ff]/80" />
          <div className="pointer-events-none absolute bottom-0 left-0 h-1.5 w-full bg-gradient-to-r from-[#0069ff] via-[#29ABE2] to-[#003b9c]" />
          <div className="pointer-events-none absolute left-0 top-0 h-full w-1.5 bg-[#0069ff]" />

          <div className="relative px-7 pb-4 pt-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-100 bg-white p-1.5 shadow-sm">
                  <LogoSigic className="h-full w-full" />
                </div>
                <div>
                  <h3 className="text-[28px] font-black leading-none tracking-[0.12em] text-[#06194d]">SiGIC</h3>
                  <p className="mt-1 text-[8px] font-black uppercase tracking-[0.17em] text-[#087fbd]">Guía de uso diario</p>
                </div>
              </div>
              <div className="relative z-10 mt-1 rounded-xl border border-white/40 bg-white/20 p-2 text-white backdrop-blur-sm">
                <BookOpen size={20} />
              </div>
            </div>
            <div className="mt-4 h-px w-[78%] bg-gradient-to-r from-[#0069ff] via-blue-200 to-transparent" />
          </div>

          <div className="relative flex flex-col items-center px-8 pb-6 pt-2 text-center">
            <div className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1">
              <p className="text-[8px] font-black uppercase tracking-[0.25em] text-[#0069ff]">Acceso oficial</p>
            </div>
            <h4 className="mt-3 text-[21px] font-black tracking-tight text-[#06194d]">Manual de Usuario</h4>
            <p className="mt-1 max-w-[250px] text-[10px] leading-relaxed text-slate-500">Escaneá el código QR para consultar el manual digital de SiGIC.</p>

            <div className="mt-5 rounded-[24px] border border-blue-200 bg-white p-2.5 shadow-[0_12px_30px_rgba(0,86,179,0.14)] outline outline-[5px] outline-blue-50">
              <QRCodeSVG
                value={urlManual}
                size={166}
                level="H"
                marginSize={1}
                fgColor="#0f172a"
                bgColor="#ffffff"
                title="Código QR de acceso al Manual SiGIC"
              />
            </div>

            <p className="mt-5 max-w-full break-all rounded-lg bg-slate-50 px-3 py-1.5 font-mono text-[8px] text-slate-500">{urlManual}</p>
          </div>

          <div className="relative mx-6 flex items-center justify-between border-t border-blue-100 px-1 py-4 text-[7.5px] font-black uppercase tracking-[0.16em] text-[#0b3980]">
            <span>Instituto Tecnológico Beltrán</span>
            <span className="text-[#087fbd]">Manual oficial</span>
          </div>
          </div>
        </div>
        ))}
        </div>

        <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#0b3980]">Cantidad de credenciales</p>
              <p className="mt-0.5 text-[10px] text-slate-500">Hasta 4 por hoja A4, sin reducir el tamaño.</p>
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-blue-100 bg-white p-1 shadow-sm" role="group" aria-label="Cantidad de credenciales">
              {[1, 2, 3, 4].map((opcion) => (
                <button
                  type="button"
                  key={opcion}
                  onClick={() => setCantidad(opcion)}
                  aria-pressed={cantidad === opcion}
                  className={`h-8 w-8 rounded-lg text-xs font-black transition ${
                    cantidad === opcion
                      ? 'bg-[#0056b3] text-white shadow-sm'
                      : 'text-slate-500 hover:bg-blue-50 hover:text-[#0056b3]'
                  }`}
                >
                  {opcion}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => abrirSalida('Credencial_Manual_SiGIC')}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#0056b3] px-4 py-3 text-xs font-black uppercase tracking-wider text-white shadow-md transition hover:bg-[#087fbd] active:scale-[0.98]"
          >
            <Download size={16} /> Exportar PDF
          </button>
          <button
            type="button"
            onClick={() => abrirSalida('Credencial_Manual_SiGIC')}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-700 transition hover:border-[#29ABE2]/50 hover:bg-sky-50 hover:text-[#0056b3] active:scale-[0.98]"
          >
            <Printer size={16} /> Imprimir
          </button>
        </div>
        <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-400">
          Para exportar, elegí <strong className="text-slate-500">Guardar como PDF</strong> en la ventana que se abre.
        </p>
      </div>

      <style>{`
        @media screen {
          .credenciales-impresion .credencial-hoja-corte:not(:first-child) {
            display: none;
          }
        }
        @media print {
          html,
          body {
            width: ${cantidad === 1 ? '95mm' : '210mm'} !important;
            height: ${cantidad === 1 ? '150mm' : '297mm'} !important;
            min-width: ${cantidad === 1 ? '95mm' : '210mm'} !important;
            min-height: ${cantidad === 1 ? '150mm' : '297mm'} !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            background: white !important;
          }
          body.imprimiendo-credencial-manual > * {
            height: 0 !important;
            min-height: 0 !important;
            overflow: visible !important;
          }
          body * { visibility: hidden !important; }
          .credenciales-impresion,
          .credenciales-impresion *,
          .credencial-hoja-corte,
          .credencial-hoja-corte *,
          .credencial-manual-imprimible,
          .credencial-manual-imprimible * { visibility: visible !important; }
          .credenciales-impresion {
            position: fixed !important;
            inset: 0 !important;
            width: ${cantidad === 1 ? '95mm' : '210mm'} !important;
            height: ${cantidad === 1 ? '150mm' : '297mm'} !important;
            display: ${cantidad === 1 ? 'block' : 'grid'} !important;
            grid-template-columns: ${cantidad === 1 ? 'none' : 'repeat(2, 89mm)'} !important;
            grid-template-rows: ${cantidad === 1 ? 'none' : 'repeat(2, 144mm)'} !important;
            gap: ${cantidad === 1 ? '0' : '3mm 4mm'} !important;
            padding: ${cantidad === 1 ? '0' : '3mm 14mm'} !important;
            box-sizing: border-box !important;
            overflow: hidden !important;
            background: white !important;
          }
          .credencial-hoja-corte {
            position: relative !important;
            inset: auto !important;
            display: block !important;
            width: ${cantidad === 1 ? '95mm' : '89mm'} !important;
            height: ${cantidad === 1 ? '150mm' : '144mm'} !important;
            min-height: 0 !important;
            box-sizing: border-box !important;
            overflow: hidden !important;
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .credencial-manual-imprimible {
            position: absolute !important;
            inset: ${cantidad === 1 ? '5mm auto auto 5mm' : '2mm auto auto 2mm'} !important;
            width: 85mm !important;
            height: 140mm !important;
            min-height: 0 !important;
            box-sizing: border-box !important;
            border: 0.7mm solid white !important;
            border-radius: 7mm !important;
            box-shadow: 0 0 0 0.3mm #b9d6ff !important;
            transform: none !important;
            overflow: hidden !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .linea-corte {
            display: block !important;
            position: absolute !important;
            inset: ${cantidad === 1 ? '4.25mm' : '1.25mm'} !important;
            border: 0.25mm dashed #64748b !important;
            border-radius: 7.5mm !important;
            z-index: 20 !important;
            pointer-events: none !important;
            box-sizing: border-box !important;
          }
          .linea-corte::before {
            content: 'LÍNEA DE CORTE' !important;
            position: absolute !important;
            top: -3.2mm !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            padding: 0 1.5mm !important;
            background: white !important;
            color: #64748b !important;
            font: 700 6pt/1 sans-serif !important;
            letter-spacing: 0.8pt !important;
            white-space: nowrap !important;
          }
          @page { size: ${cantidad === 1 ? '95mm 150mm' : 'A4 portrait'}; margin: 0; }
        }
      `}</style>
    </div>
  )
}

function LogoSigic({ className = '' }) {
  const [fallo, setFallo] = useState(false)
  if (fallo) {
    return (
      <div className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-[#0069ff] to-[#06194d] font-black text-white ${className}`}>
        <span className="text-lg tracking-tighter">SG</span>
      </div>
    )
  }
  return <img src="/logo.png?v=20260618" alt="Logo oficial de SiGIC" className={`object-contain ${className}`} onError={() => setFallo(true)} />
}
