'use client'
import React from 'react'

/** Pantalla mientras se valida el enlace de invitación (`?token=`), o su error. */
export function VistaInvitacion({ validando, error, onVolver }) {
  if (validando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F0F4F8]">
        <div className="text-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#29ABE2] border-t-transparent mx-auto mb-3" />
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#29ABE2]">Verificando Acceso</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F0F4F8] p-4">
        <div className="max-w-md w-full rounded-[32px] bg-white p-10 text-center shadow-xl border border-red-100/50">
          <h2 className="text-lg font-black text-red-500 mb-2">Acceso denegado</h2>
          <p className="text-xs text-slate-600 font-bold leading-relaxed">{error}</p>
          {error.includes('inasistencia') && (
            <div className="mt-5 pt-4 border-t border-slate-100/80">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Contacto de Soporte</p>
              <a href="mailto:soporte@ibeltran.com.ar" className="text-xs font-black text-[#0EA5E9] hover:underline">
                soporte@ibeltran.com.ar
              </a>
            </div>
          )}
          <button
            onClick={onVolver}
            className="mt-6 w-full py-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-900/10"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    )
  }

  return <div className="flex min-h-screen bg-[#F0F4F8]" />
}
