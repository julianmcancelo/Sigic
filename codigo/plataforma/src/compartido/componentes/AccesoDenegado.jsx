'use client'

import React from 'react'

/** Aviso que se muestra cuando el usuario no tiene permiso para entrar a un módulo. */
export function AccesoDenegado({ onVolver }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="text-center p-8 rounded-[32px] bg-white border border-slate-100 shadow-xl max-w-sm">
        <h2 className="text-lg font-black text-red-500 mb-2">Acceso Denegado</h2>
        <p className="text-xs text-slate-500 font-semibold mb-4 leading-relaxed">
          Esta sección está restringida exclusivamente para el personal de soporte técnico autorizado.
        </p>
        <button
          type="button"
          onClick={onVolver}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
        >
          Volver al Inicio
        </button>
      </div>
    </div>
  )
}
