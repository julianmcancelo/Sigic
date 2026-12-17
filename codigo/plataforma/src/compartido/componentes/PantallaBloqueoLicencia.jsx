'use client'

import React, { useState } from 'react'
import { KeyRound, Smartphone, SmartphoneNfc, ShieldCheck, Lock, Unlock, TriangleAlert, QrCode, RefreshCw } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { usarDesbloqueo } from './bloqueo-licencia/usarDesbloqueo'
import './bloqueo-licencia/bloqueo-licencia.css'

const PESTANAS = [
  { id: 'codigo', texto: 'Mi código', icono: Smartphone },
  { id: 'tarjeta', texto: 'Mi tarjeta', icono: SmartphoneNfc },
  { id: 'licencia', texto: 'Licencia', icono: KeyRound },
]

const CLASE_CAMPO = 'w-full rounded-control border border-borde bg-entrada px-3 text-texto outline-none focus:border-acento focus:ring-2 focus:ring-acento/30'

function Exito({ quien }) {
  return (
    <div className="bl-vista flex flex-col items-center gap-3 px-6 py-12 text-center" role="status">
      <div className="relative h-24 w-24">
        <span className="bl-exito-aro absolute inset-0 rounded-full border-4 border-exito" />
        <svg viewBox="0 0 96 96" className="relative h-24 w-24" fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <circle className="bl-exito-circulo stroke-exito" cx="48" cy="48" r="25" />
          <path className="bl-exito-tilde stroke-exito" d="M37 49l8 8 15-17" />
        </svg>
      </div>
      <h2 className="text-lg font-black text-texto">{quien ? `¡Hola, ${quien}!` : '¡Listo, todo en orden!'}</h2>
      <p className="text-sm text-apagado">Estamos abriendo la plataforma…</p>
      <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-pista">
        <div className="bl-progreso h-full w-full rounded-full bg-exito" />
      </div>
    </div>
  )
}

function PasoCodigo({ r, verificando }) {
  const [codigo, setCodigo] = useState('')
  return (
    <form className="bl-vista space-y-4" onSubmit={(e) => { e.preventDefault(); r.desbloquearConCodigo(codigo) }}>
      <div className="text-center">
        <label htmlFor="bl-codigo" className="block text-sm font-bold text-texto">Escribí tu código</label>
        <p className="mt-0.5 text-xs text-apagado">Tu código personal, o los 6 números de la app de tu celular.</p>
      </div>
      <input
        id="bl-codigo" type="password" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={12}
        value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} placeholder="••••••"
        className={`${CLASE_CAMPO} h-14 text-center font-mono text-2xl font-bold tracking-[0.4em] ${r.error ? 'bl-sacudida border-peligro' : ''}`}
      />
      <Boton type="submit" variante="primario" tamano="grande" anchoCompleto icono={Unlock} cargando={verificando}>
        {verificando ? 'Verificando…' : 'Entrar'}
      </Boton>
    </form>
  )
}

function PasoTarjeta({ r, verificando }) {
  const [enlace, setEnlace] = useState('')
  return (
    <div className="bl-vista space-y-4">
      {r.desafioQr?.urlMovil && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-borde bg-entrada p-4 text-center">
          <div className="rounded-xl bg-white p-2.5"><QRCodeSVG value={r.desafioQr.urlMovil} size={136} level="M" /></div>
          <p className="max-w-[260px] text-xs text-apagado">
            Escaneá este QR con tu celular y apoyá tu tarjeta. Esta pantalla se abre sola.
          </p>
        </div>
      )}
      <Boton variante="secundario" tamano="grande" anchoCompleto icono={SmartphoneNfc} onClick={r.leerTarjetaEnEsteEquipo} disabled={r.leyendoNfc || verificando}>
        {r.leyendoNfc ? 'Acercá tu tarjeta…' : 'Leer mi tarjeta en este equipo'}
      </Boton>
      <form className="space-y-2 border-t border-borde pt-3" onSubmit={(e) => { e.preventDefault(); r.desbloquearConTarjeta(enlace) }}>
        <label htmlFor="bl-enlace" className="block text-xs font-bold text-apagado">¿Tenés el enlace de tu tarjeta? Pegalo acá</label>
        <div className="flex gap-2">
          <input id="bl-enlace" value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="https://…/?nfc=…" className={`${CLASE_CAMPO} h-10 flex-1 text-xs`} />
          <Boton type="submit" variante="primario" cargando={verificando} disabled={!enlace.trim()}>Entrar</Boton>
        </div>
      </form>
    </div>
  )
}

function PasoLicencia({ r, verificando }) {
  const [serial, setSerial] = useState('')
  return (
    <form className="bl-vista space-y-3" onSubmit={(e) => { e.preventDefault(); r.activarLicencia(serial) }}>
      {r.problemaLicencia && (
        <div role="alert" className="flex gap-2.5 rounded-xl bg-alerta-suave p-3 text-alerta">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-black">{r.problemaLicencia.titulo}</p>
            <p className="mt-0.5 text-xs font-semibold leading-snug">{r.problemaLicencia.texto}</p>
          </div>
        </div>
      )}
      <label htmlFor="bl-serial" className="block text-sm font-bold text-texto">Pegá la licencia</label>
      <textarea id="bl-serial" rows={3} value={serial} onChange={(e) => setSerial(e.target.value)} placeholder="SIGIC-LIC-v1.…" className={`${CLASE_CAMPO} p-3 font-mono text-xs`} />
      <Boton type="submit" variante="primario" tamano="grande" anchoCompleto icono={ShieldCheck} cargando={verificando} disabled={!serial.trim()}>
        {verificando ? 'Revisando…' : 'Activar licencia'}
      </Boton>
    </form>
  )
}

/** Pantalla que se muestra cuando la plataforma está bloqueada o sin licencia válida. */
export default function PantallaBloqueoLicencia({ estadoLicencia, onDesbloqueado, onLoginExitoso }) {
  const r = usarDesbloqueo({ onDesbloqueado, onLoginExitoso })
  const verificando = r.fase === 'verificando'
  const esBloqueoRemoto = Boolean(estadoLicencia?.bloqueoRemotoExterno)

  if (esBloqueoRemoto) {
    return (
      <main className="bl-fondo flex min-h-screen w-full items-center justify-center bg-fondo p-4 sm:p-6">
        <div className="bl-tarjeta w-full max-w-md overflow-hidden rounded-3xl border border-borde bg-superficie shadow-2xl">
          <header className="space-y-2.5 px-6 pb-5 pt-8 text-center">
            <div className="bl-escudo mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-alerta-suave text-alerta shadow-sm">
              <TriangleAlert size={26} aria-hidden="true" />
            </div>
            <h1 className="text-xl font-black tracking-tight text-texto">
              {estadoLicencia?.tituloRemoto || 'Sistema en pausa'}
            </h1>
            <p className="text-sm leading-relaxed text-apagado">
              {estadoLicencia?.mensaje || 'Esta instalación fue deshabilitada temporalmente por el administrador.'}
            </p>
          </header>

          <div className="px-6 pb-6">
            <Boton
              variante="primario"
              tamano="grande"
              anchoCompleto
              icono={RefreshCw}
              onClick={() => window.location.reload()}
            >
              Volver a comprobar
            </Boton>
          </div>

          <footer className="flex items-center justify-between border-t border-borde bg-entrada px-6 py-3 text-[11px] text-tenue">
            <span className="inline-flex items-center gap-1"><QrCode size={11} aria-hidden="true" /> {estadoLicencia?.dominioDetectado || 'localhost'}</span>
            <span>Estado remoto · sigic.com.ar</span>
          </footer>
        </div>
      </main>
    )
  }

  return (
    <main className="bl-fondo flex min-h-screen w-full items-center justify-center bg-fondo p-4 sm:p-6">
      <div className="bl-tarjeta w-full max-w-md overflow-hidden rounded-3xl border border-borde bg-superficie shadow-2xl">
        {r.fase === 'listo' ? <Exito quien={r.quien} /> : (
          <>
            <header className="space-y-2 px-6 pb-4 pt-7 text-center">
              <div className="bl-escudo mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md">
                <Lock size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl font-black tracking-tight text-texto">Antes de entrar</h1>
              <p className="text-sm text-apagado">Confirmá que sos vos para abrir SiGIC.</p>
            </header>

            <div className="flex justify-center px-6">
              <Pestanas pestanas={PESTANAS} activa={r.metodo} alCambiar={r.elegirMetodo} className="w-full justify-center" />
            </div>

            <div className="space-y-4 p-6">
              {r.metodo === 'codigo' && <PasoCodigo r={r} verificando={verificando} />}
              {r.metodo === 'tarjeta' && <PasoTarjeta r={r} verificando={verificando} />}
              {r.metodo === 'licencia' && <PasoLicencia r={r} verificando={verificando} />}
              {r.error && <Aviso mensaje={{ tipo: 'error', texto: r.error }} alCerrar={() => r.elegirMetodo(r.metodo)} />}
            </div>

            <footer className="flex items-center justify-between border-t border-borde bg-entrada px-6 py-3 text-[11px] text-tenue">
              <span className="inline-flex items-center gap-1"><QrCode size={11} aria-hidden="true" /> {estadoLicencia?.dominioDetectado || 'localhost'}</span>
              <span>Acceso protegido</span>
            </footer>
          </>
        )}
      </div>
    </main>
  )
}
