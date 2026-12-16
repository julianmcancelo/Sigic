import { AlertCircle, CheckCircle2, Clock } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { formatearTiempo } from '@/modulos/acceso/ganchos/useIngresoGraduado'

/** Paso 2: escribir el código que llegó por correo. */
export function PasoCodigo({ s }) {
  const vencido = s.tiempoRestante === 0
  const pocoTiempo = s.tiempoRestante < 60

  return (
    <form onSubmit={s.verificarCodigo} className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="codigo-graduado" className="block text-xs font-bold text-texto-secundario">Código de 6 números</label>
        <input
          id="codigo-graduado"
          autoFocus
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={s.codigo}
          onChange={(e) => s.cambiarCodigo(e.target.value)}
          placeholder="000000"
          disabled={vencido}
          className="w-full rounded-control border border-borde bg-entrada py-4 text-center text-2xl font-black tracking-[0.6em] text-texto outline-none transition placeholder:text-tenue focus:border-acento focus:ring-4 focus:ring-acento/15 disabled:opacity-50"
        />
      </div>

      <p className={`flex items-center justify-center gap-1.5 text-sm ${pocoTiempo ? 'text-peligro' : 'text-apagado'}`}>
        <Clock size={14} /> {vencido ? 'El código venció' : <>El código vence en <strong className="font-mono">{formatearTiempo(s.tiempoRestante)}</strong></>}
      </p>

      {s.mensajeEnvio && !s.error && !vencido && (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-exito-suave p-3 text-sm text-exito">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> {s.mensajeEnvio}
        </p>
      )}
      {vencido && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-peligro-suave p-3 text-sm text-peligro">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> Pedí un código nuevo para seguir.
        </p>
      )}
      {s.error && !vencido && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-peligro-suave p-3 text-sm text-peligro">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> {s.error}
        </p>
      )}

      <div className="space-y-2.5">
        <Boton type="submit" variante="primario" tamano="grande" anchoCompleto cargando={s.cargando} disabled={s.cargando || s.codigo.length !== 6 || vencido}>
          {s.cargando ? 'Verificando…' : 'Entrar a mi panel'}
        </Boton>
        <Boton variante="fantasma" anchoCompleto onClick={s.volverAlPrimerPaso}>Pedir otro código o cambiar el correo/DNI</Boton>
      </div>
    </form>
  )
}
