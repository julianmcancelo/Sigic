import { AlertTriangle, KeyRound, LockKeyhole, Mail } from 'lucide-react'
import { EJEMPLO } from '@/modulos/acceso/datos/guiasAcceso'
import {
  Aparece, BotonMini, CampoMini, CasillasCodigo, Cursor, TelefonoNotificacion, TildeQueLate, tipear,
} from '@/modulos/acceso/componentes/guia/PiezasGuia'

/*
 * Escenas de la guía animada. Cada una recibe `p`, cuánto avanzó el paso (0 a 1),
 * y dibuja ese momento. Son ilustraciones: no tocan la API ni el formulario real.
 */

const puntos = (cuantos) => '•'.repeat(cuantos)
const entre = (p, desde, hasta) => p >= desde && p < hasta

/* ---------- Personal del Instituto ---------- */

function PersonalCorreo({ p }) {
  return (
    <>
      <CampoMini etiqueta="Correo" valor={tipear(EJEMPLO.correoPersonal, p, 0.12, 0.75)} enfocado={p > 0.08} />
      <Cursor x={'58%'} y={p < 0.1 ? 190 : 150} visible={p < 0.2} />
    </>
  )
}

function PersonalClave({ p }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <CampoMini etiqueta="Contraseña" icono="clave" valor={puntos(Math.round(Math.min(1, p / 0.6) * 9))} enfocado />
      <Aparece visible={p > 0.62} className="flex items-center gap-1.5 rounded-lg bg-alerta-suave px-2.5 py-1.5 text-[11px] font-semibold text-alerta">
        <AlertTriangle size={12} aria-hidden="true" /> Bloq Mayús está activado
      </Aparece>
    </div>
  )
}

function PersonalIngresar({ p }) {
  const texto = p < 0.4 ? 'Ingresar' : p < 0.7 ? 'Ingresando…' : '✓ Listo'
  return (
    <>
      <BotonMini texto={texto} listo={p >= 0.7} apretado={entre(p, 0.32, 0.42)} />
      <Cursor x={p < 0.3 ? '78%' : '56%'} y={p < 0.3 ? 200 : 132} visible={p < 0.5} />
    </>
  )
}

function PersonalPanel({ p }) {
  return (
    <div className="w-[300px] rounded-2xl border border-borde bg-superficie p-4 text-left shadow-sm">
      <span className="block text-[11px] font-semibold text-apagado">Buenos días</span>
      <b className="mb-3 block text-[15px] text-texto">Circuito de la colación</b>
      <div className="flex flex-col gap-1.5">
        {EJEMPLO.pasosColacion.map((paso, i) => (
          <Aparece key={paso} visible={p > 0.08 + i * 0.12} className="flex items-center gap-2 text-[12px] font-medium text-texto-secundario">
            <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${i === 0 ? 'bg-primario text-sobre-primario' : 'bg-suave text-acento'}`}>{i + 1}</span>
            {paso}
          </Aparece>
        ))}
      </div>
    </div>
  )
}

/* ---------- Graduados ---------- */

function GraduadoCorreo({ p }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <CampoMini etiqueta="Correo o DNI" valor={tipear(EJEMPLO.correoGraduado, p, 0.08, 0.6)} enfocado={p < 0.7} />
      <BotonMini texto={p < 0.8 ? 'Enviarme el código' : 'Enviando…'} apretado={entre(p, 0.72, 0.8)} />
    </div>
  )
}

function GraduadoNotificacion({ p }) {
  return (
    <TelefonoNotificacion visible={p > 0.18} titulo="SiGIC · Tu código">
      Tu código es <b className="font-mono">{EJEMPLO.codigo.slice(0, 3)} {EJEMPLO.codigo.slice(3)}</b>. Vence en 10 minutos.
    </TelefonoNotificacion>
  )
}

function GraduadoCodigo({ p }) {
  const cuantos = Math.round(Math.max(0, Math.min(1, (p - 0.1) / 0.6)) * 6)
  return <CasillasCodigo codigo={EJEMPLO.codigo} cuantos={cuantos} vence={p < 0.5 ? '9:58' : '9:57'} />
}

function GraduadoAdentro({ p }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <TildeQueLate tamano={52} />
      <b className="text-lg text-texto">Hola, {EJEMPLO.nombreGraduado}</b>
      <div className="flex flex-wrap justify-center gap-2">
        {EJEMPLO.extrasGraduado.map((extra, i) => (
          <Aparece key={extra} visible={p > 0.2 + i * 0.15} className="rounded-full border border-borde bg-superficie px-3 py-1 text-[11px] font-semibold text-texto-secundario">
            {extra}
          </Aparece>
        ))}
      </div>
    </div>
  )
}

/* ---------- Contraseña nueva ---------- */

function RestablecerOlvide({ p }) {
  return (
    <>
      <div className="flex w-[270px] flex-col gap-2">
        <CampoMini etiqueta="Contraseña" icono="clave" valor="" enfocado={false} />
        <span className={`self-end text-[12px] font-semibold transition-colors ${p > 0.45 ? 'text-acento underline' : 'text-apagado'}`}>¿Olvidaste tu contraseña?</span>
      </div>
      <Cursor x={p < 0.3 ? '30%' : '66%'} y={p < 0.3 ? 210 : 158} visible={p < 0.85} />
    </>
  )
}

function RestablecerEnlace({ p }) {
  return (
    <div className="acceso-aparece w-[290px] rounded-2xl border border-borde bg-superficie p-4 text-left shadow-sm" style={{ opacity: p > 0.08 ? 1 : 0, transform: p > 0.08 ? 'none' : 'translateY(12px)' }}>
      <span className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-apagado"><Mail size={13} aria-hidden="true" /> Bandeja de entrada · ahora</span>
      <b className="block text-[14px] text-texto">Creá tu contraseña nueva</b>
      <span className="mb-3 block text-[12px] text-apagado">El enlace sirve una sola vez.</span>
      <Aparece visible={p > 0.4} className="inline-flex items-center gap-1.5 rounded-lg bg-primario px-3 py-2 text-[12px] font-bold text-sobre-primario">
        <KeyRound size={13} aria-hidden="true" /> Crear contraseña nueva
      </Aparece>
    </div>
  )
}

const NIVELES_EJEMPLO = [
  { texto: 'Muy débil', clase: 'bg-peligro', barras: 1 },
  { texto: 'Débil', clase: 'bg-alerta', barras: 2 },
  { texto: 'Buena', clase: 'bg-acento', barras: 3 },
  { texto: 'Muy buena', clase: 'bg-exito', barras: 4 },
]

function RestablecerNueva({ p }) {
  const largo = Math.round(Math.min(1, p / 0.75) * 12)
  const nivel = NIVELES_EJEMPLO[Math.min(3, Math.floor(largo / 3.2))]
  return (
    <div className="flex w-[270px] flex-col gap-2">
      <CampoMini etiqueta="Contraseña nueva" icono="clave" valor={puntos(largo)} enfocado />
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${largo > 0 && n <= nivel.barras ? nivel.clase : 'bg-pista'}`} />
        ))}
      </div>
      <span className="text-left text-[11px] font-semibold text-apagado">{largo > 0 ? nivel.texto : ' '}</span>
    </div>
  )
}

function RestablecerListo() {
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="acceso-pulso flex h-[60px] w-[60px] items-center justify-center rounded-2xl bg-exito-suave text-exito">
        <LockKeyhole size={28} aria-hidden="true" />
      </span>
      <b className="text-[15px] text-texto">Contraseña guardada</b>
      <span className="text-[12px] text-apagado">Ya podés ingresar con la nueva.</span>
    </div>
  )
}

export const ESCENAS = {
  personal: [PersonalCorreo, PersonalClave, PersonalIngresar, PersonalPanel],
  graduado: [GraduadoCorreo, GraduadoNotificacion, GraduadoCodigo, GraduadoAdentro],
  restablecer: [RestablecerOlvide, RestablecerEnlace, RestablecerNueva, RestablecerListo],
}
