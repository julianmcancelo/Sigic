import { Check } from 'lucide-react'

// Posición, demora y color de cada papelito (fijos para que no cambien entre renders).
const PAPELITOS = Array.from({ length: 28 }, (_, i) => ({
  izquierda: (i * 37) % 100,
  demora: (i % 7) * 0.12,
  duracion: 2.2 + (i % 5) * 0.35,
  giro: (i % 2 ? 1 : -1) * (180 + (i % 4) * 90),
  color: ['var(--sg-primario)', 'var(--sg-exito)', 'var(--sg-alerta)', 'var(--sg-acento)'][i % 4],
  ancho: 6 + (i % 3) * 2,
}))

/** Titular del pase: tilde que aparece, papelitos que caen una vez y los datos del acto. */
export function FestejoPase({ nombre, nombreCeremonia, textoFecha, lugar }) {
  const primerNombre = String(nombre || '').trim().split(/\s+/)[0] || 'graduado'
  return (
    <section className="pase-festejo relative flex flex-col items-center gap-4 px-4 pb-2 pt-8 text-center sm:pt-12">
      <div className="pase-papelitos" aria-hidden="true">
        {PAPELITOS.map((p, i) => (
          <span
            key={i}
            style={{
              left: `${p.izquierda}%`,
              width: p.ancho,
              background: p.color,
              animationDelay: `${p.demora}s`,
              animationDuration: `${p.duracion}s`,
              '--giro': `${p.giro}deg`,
            }}
          />
        ))}
      </div>

      <span className="pase-tilde" aria-hidden="true">
        <Check size={34} strokeWidth={3} />
      </span>
      <span className="portal-entra inline-flex items-center gap-1.5 rounded-full bg-exito-suave px-3 py-1 text-xs font-bold text-exito">
        Inscripción confirmada
      </span>
      <h1 className="portal-entra portal-entra-2 m-0 max-w-3xl text-3xl font-extrabold leading-[1.05] tracking-[-0.03em] text-texto sm:text-5xl lg:text-[56px]">
        ¡Listo, {primerNombre}! Tu lugar está confirmado.
      </h1>
      <p className="portal-entra portal-entra-3 m-0 max-w-2xl text-sm text-apagado sm:text-base">
        {nombreCeremonia} · {textoFecha} · {lugar}
      </p>
    </section>
  )
}
