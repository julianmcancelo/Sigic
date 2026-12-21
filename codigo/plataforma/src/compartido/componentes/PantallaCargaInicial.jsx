import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import '@/compartido/componentes/pantalla-carga.css'

const ETAPAS = [
  { nombre: 'Conexión', mensaje: 'Conectando con la base institucional…' },
  { nombre: 'Padrón', mensaje: 'Verificando certificados y padrón…' },
  { nombre: 'Auditorio', mensaje: 'Sincronizando auditorio y butacas…' },
  { nombre: 'Listo', mensaje: 'Sistema listo para comenzar' },
]

const TIC = 40
// Mientras el sistema sigue cargando, el anillo no pasa de acá.
const TOPE_ESPERANDO = 96
const PAUSA_TILDE = 380
const DURACION_SALIDA = 600
const RADIO = 92
const CIRCUNFERENCIA = 2 * Math.PI * RADIO

/**
 * Animación de entrada a la plataforma: anillo con porcentaje y etapas.
 * Cuando `terminado` pasa a true completa el anillo, muestra el tilde, se agranda
 * y se desvanece dejando ver la pantalla de abajo; al final llama a `alSalir`.
 */
export function PantallaCargaInicial({ terminado = false, alSalir }) {
  const [porcentaje, setPorcentaje] = useState(0)
  const [saliendo, setSaliendo] = useState(false)

  useEffect(() => {
    if (porcentaje >= 100) return undefined
    const tope = terminado ? 100 : TOPE_ESPERANDO
    if (porcentaje >= tope) return undefined
    const reloj = window.setTimeout(() => {
      // Esperando, se acerca al tope cada vez más despacio; al terminar, completa rápido.
      setPorcentaje((p) => Math.min(tope, p + (terminado ? 6 : Math.max(0.3, (tope - p) * 0.06))))
    }, TIC)
    return () => window.clearTimeout(reloj)
  }, [porcentaje, terminado])

  const completo = porcentaje >= 100

  useEffect(() => {
    if (!completo) return undefined
    const aSalir = window.setTimeout(() => setSaliendo(true), PAUSA_TILDE)
    const aCerrar = window.setTimeout(() => alSalir?.(), PAUSA_TILDE + DURACION_SALIDA)
    return () => { window.clearTimeout(aSalir); window.clearTimeout(aCerrar) }
  }, [completo, alSalir])

  const etapaActiva = completo ? 3 : Math.min(2, Math.floor(porcentaje / 33))
  const etapa = ETAPAS[etapaActiva]

  return (
    <div className={`carga-inicial${saliendo ? ' carga-inicial-saliendo' : ''}`} aria-busy={!completo}>
      <header className="carga-inicial-encabezado">
        <b>SiGIC</b>
        <span>Instituto Tecnológico Beltrán</span>
      </header>

      <main className="carga-inicial-centro" role="status" aria-live="polite" aria-label={etapa.mensaje}>
        <div className="carga-inicial-anillo">
          <svg width="216" height="216" viewBox="0 0 216 216" aria-hidden="true">
            <circle cx="108" cy="108" r={RADIO} className="carga-inicial-pista" />
            <circle
              cx="108"
              cy="108"
              r={RADIO}
              className={`carga-inicial-avance${completo ? ' carga-inicial-avance-completo' : ''}`}
              strokeDasharray={CIRCUNFERENCIA}
              strokeDashoffset={CIRCUNFERENCIA * (1 - porcentaje / 100)}
            />
          </svg>
          <div className="carga-inicial-medio">
            {completo ? (
              <span className="carga-inicial-tilde"><Check size={44} strokeWidth={3} aria-hidden="true" /></span>
            ) : (
              <>
                <img src="/logo.png" alt="" className="carga-inicial-logo" />
                <span className="carga-inicial-porcentaje">{Math.round(porcentaje)}%</span>
              </>
            )}
          </div>
        </div>

        <p key={etapa.nombre} className="carga-inicial-mensaje">{etapa.mensaje}</p>

        <ol className="carga-inicial-etapas" aria-hidden="true">
          {ETAPAS.map((item, i) => {
            const estado = i < etapaActiva || completo ? 'hecha' : i === etapaActiva ? 'activa' : 'pendiente'
            return (
              <li key={item.nombre} className={`carga-inicial-etapa carga-inicial-etapa-${estado}`}>
                <span className="carga-inicial-punto" />
                {item.nombre}
              </li>
            )
          })}
        </ol>
      </main>
    </div>
  )
}
