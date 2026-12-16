'use client'

import { useState } from 'react'
import { Monitor, Smartphone } from 'lucide-react'

/**
 * Muestra un correo (HTML completo) tal como llega, dentro de un marco aislado.
 * Se puede ver en ancho de compu o de celular.
 */
export function VistaCorreo({ html, titulo = 'Vista previa del correo', alto = 640 }) {
  const [celular, setCelular] = useState(false)
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-apagado">{titulo}</p>
        <div role="group" aria-label="Tamaño de la vista previa" className="flex rounded-control border border-borde bg-entrada p-0.5">
          {[[false, Monitor, 'Compu'], [true, Smartphone, 'Celular']].map(([valor, Icono, texto]) => (
            <button key={texto} type="button" onClick={() => setCelular(valor)} aria-pressed={celular === valor}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${celular === valor ? 'bg-superficie text-texto shadow-sm' : 'text-apagado hover:text-texto'}`}>
              <Icono size={14} aria-hidden="true" /> {texto}
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-center overflow-hidden rounded-2xl border border-borde bg-fondo">
        <iframe title={titulo} srcDoc={html} sandbox="allow-popups allow-popups-to-escape-sandbox"
          className="block border-0 bg-white transition-[width]" style={{ width: celular ? 390 : '100%', height: alto }} />
      </div>
    </div>
  )
}
