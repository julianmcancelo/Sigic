import { AlertCircle, ArrowRight, IdCard, Mail } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { ListaInscripciones } from '@/modulos/acceso/componentes/graduado/ListaInscripciones'
import { formatearTiempo } from '@/modulos/acceso/ganchos/useIngresoGraduado'

const OPCIONES = [
  { id: 'correo', texto: 'Con mi correo', Icono: Mail },
  { id: 'dni', texto: 'Con mi DNI', Icono: IdCard },
]

function textoBoton(s) {
  if (s.cargando) return 'Enviando el código…'
  if (s.tiempoReintento > 0) return `Esperá ${formatearTiempo(s.tiempoReintento)}`
  if (s.inscripciones.length > 0) return s.inscripcionSeleccionada ? 'Continuar' : 'Elegí una ceremonia'
  return 'Mandarme el código'
}

/** Paso 1: el graduado se identifica con correo o DNI y pide el código. */
export function PasoIdentificacion({ s }) {
  const esCorreo = s.tipoAcceso === 'correo'
  const deshabilitado = s.cargando || !s.identificadorValido || s.tiempoReintento > 0 || (s.inscripciones.length > 0 && !s.inscripcionSeleccionada)

  return (
    <form onSubmit={s.pedirCodigo} className="space-y-5">
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-borde bg-pista p-1" role="tablist" aria-label="Cómo querés ingresar">
        {OPCIONES.map(({ id, texto, Icono }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={s.tipoAcceso === id}
            onClick={() => s.cambiarTipoAcceso(id)}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition cursor-pointer ${s.tipoAcceso === id ? 'bg-superficie text-acento shadow-sm' : 'text-apagado hover:text-texto'}`}
          >
            <Icono size={16} /> {texto}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="identificador-graduado" className="block text-xs font-bold text-texto-secundario">
          {esCorreo ? 'Correo con el que te inscribiste' : 'Número de DNI'}
        </label>
        <div className={`group relative rounded-control border bg-entrada transition focus-within:border-acento focus-within:ring-4 focus-within:ring-acento/15 ${s.error ? 'border-peligro' : 'border-borde'}`}>
          <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-tenue group-focus-within:text-acento">
            {esCorreo ? <Mail size={18} /> : <IdCard size={18} />}
          </span>
          <input
            id="identificador-graduado"
            type={esCorreo ? 'email' : 'text'}
            inputMode={esCorreo ? 'email' : 'numeric'}
            autoComplete={esCorreo ? 'email' : 'off'}
            value={s.identificador}
            onChange={s.cambiarIdentificador}
            placeholder={esCorreo ? 'nombre@correo.com' : 'Ej.: 40123456'}
            className="w-full rounded-control bg-transparent py-3.5 pl-11 pr-4 text-base font-semibold text-texto outline-none placeholder:font-normal placeholder:text-tenue md:text-sm"
          />
        </div>
        <p className="text-xs text-apagado">{esCorreo ? 'Te mandamos un código de 6 números a ese correo.' : 'Sólo números, sin puntos ni espacios.'}</p>
      </div>

      {s.inscripciones.length > 0 && (
        <ListaInscripciones inscripciones={s.inscripciones} seleccionada={s.inscripcionSeleccionada} alElegir={s.elegirInscripcion} />
      )}

      {s.error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-peligro-suave p-3.5 text-sm text-peligro">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">{s.error}</p>
            {s.tiempoReintento > 0 && <p className="mt-1 text-xs">Vas a poder pedirlo de nuevo en {formatearTiempo(s.tiempoReintento)}.</p>}
          </div>
        </div>
      )}

      <Boton type="submit" variante="primario" tamano="grande" anchoCompleto disabled={deshabilitado} cargando={s.cargando}>
        {textoBoton(s)} {!s.cargando && <ArrowRight size={16} />}
      </Boton>
    </form>
  )
}
