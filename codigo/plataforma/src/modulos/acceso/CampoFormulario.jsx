import { useState } from 'react'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'

/** Campo de texto de las pantallas de ingreso, con ver/ocultar contraseña y mensaje de error. */
export function CampoFormulario({
  etiqueta,
  tipo = 'text',
  nombre,
  valor,
  placeholder,
  mensajeError,
  onChange,
  icono: Icono,
  mostrarEtiqueta = false,
  reservarError = false,
  onKeyDown,
  onKeyUp,
  onBlur,
  autoComplete,
}) {
  const [mostrarClave, setMostrarClave] = useState(false)
  const tieneError = Boolean(mensajeError)
  const esPassword = tipo === 'password'
  const tipoEfectivo = esPassword ? (mostrarClave ? 'text' : 'password') : tipo

  return (
    <div className="block text-left">
      {mostrarEtiqueta ? (
        <label htmlFor={nombre} className="block mb-1.5 text-xs font-bold text-texto-secundario">
          {etiqueta}
        </label>
      ) : null}
      
      <div className="group relative">
        {Icono ? (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-tenue group-focus-within:text-acento transition-colors">
            <Icono size={17} aria-hidden="true" />
          </div>
        ) : null}

        <input
          id={nombre}
          className={`w-full rounded-xl border px-4 py-3 text-sm text-texto outline-none transition-all duration-200 placeholder:text-tenue ${
            tieneError
              ? 'border-peligro bg-peligro-suave focus:ring-4 focus:ring-peligro/15'
              : 'border-borde bg-entrada hover:border-acento/40 focus:border-acento focus:bg-superficie focus:ring-4 focus:ring-acento/15'
          } ${esPassword ? 'pr-11' : ''} ${Icono ? 'pl-11' : ''}`}
          type={tipoEfectivo}
          name={nombre}
          value={valor}
          placeholder={placeholder || etiqueta}
          onChange={onChange}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onBlur={onBlur}
          autoComplete={autoComplete}
          aria-invalid={tieneError}
        />

        {esPassword ? (
          <button
            type="button"
            tabIndex={-1}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-tenue hover:text-texto hover:bg-suave transition-all cursor-pointer"
            onClick={() => setMostrarClave((v) => !v)}
            title={mostrarClave ? 'Ocultar contraseña' : 'Ver contraseña'}
            aria-label={mostrarClave ? 'Ocultar contraseña' : 'Ver contraseña'}
          >
            {mostrarClave ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : null}
      </div>

      {reservarError ? (
        <div className={`flex items-center gap-1.5 mt-1.5 min-h-[18px] text-xs font-semibold text-peligro transition-opacity duration-200 ${tieneError ? 'opacity-100' : 'opacity-0'}`} aria-live="polite">
          {tieneError ? <><AlertCircle size={12} className="shrink-0" /> <span>{mensajeError}</span></> : null}
        </div>
      ) : tieneError ? (
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-peligro-suave px-3 py-2 text-peligro animate-in fade-in slide-in-from-top-1 duration-200">
          <AlertCircle size={14} className="shrink-0" />
          <span className="text-xs font-bold">{mensajeError}</span>
        </div>
      ) : null}
    </div>
  )
}
