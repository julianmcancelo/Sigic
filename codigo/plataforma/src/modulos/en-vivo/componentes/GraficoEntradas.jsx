import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'

/** Cuánta gente entró en cada hora del día. */
export function GraficoEntradas({ datos = [] }) {
  const maximo = Math.max(1, ...datos.map((d) => Number(d.total) || 0))
  const total = datos.reduce((suma, d) => suma + (Number(d.total) || 0), 0)
  const puntos = datos.map((d, i) => `${(i / 23) * 100},${92 - ((Number(d.total) || 0) / maximo) * 72}`).join(' ')
  return (
    <Tarjeta titulo="Entradas por hora" descripcion="Cuánta gente fue entrando a lo largo del día" acciones={<Insignia tono="info">{total} en total</Insignia>}>
      <div className="h-36">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible" role="img" aria-label={`Entradas por hora: ${total} en total`}>
          <path d={`M 0,92 L ${puntos} L 100,92 Z`} fill="var(--sg-acento)" fillOpacity=".15" />
          <line x1="0" x2="100" y1="92" y2="92" stroke="var(--sg-borde)" strokeWidth=".8" />
          <line x1="0" x2="100" y1="56" y2="56" stroke="var(--sg-borde)" strokeWidth=".5" strokeDasharray="2 2" />
          <polyline points={puntos} fill="none" stroke="var(--sg-acento)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="mt-1 flex justify-between text-xs font-bold text-apagado"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>23 h</span></div>
    </Tarjeta>
  )
}
