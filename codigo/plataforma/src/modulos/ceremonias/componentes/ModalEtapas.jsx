import { ArrowRight, BarChart3, CheckCircle2, Circle } from 'lucide-react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { ETAPAS, fechaLarga, indiceEtapa, pasosEtapas } from '../datos/ceremonias'

/** Dónde está la ceremonia, qué falta y el paso a la etapa siguiente. */
export function ModalEtapas({ ceremonia: c, avanzando, alCerrar, alNavegar, alAvanzar }) {
  const indice = indiceEtapa(c)
  const siguiente = ETAPAS[indice + 1]
  const { pasos, falta } = pasosEtapas(c)
  const terminada = c.estado_operativo === 'FINALIZADA'

  return (
    <Modal abierto alCerrar={alCerrar} ancho="mediano" titulo={c.nombre} descripcion={`${c.lugar} · ${fechaLarga(c.fecha)}`}
      acciones={(
        <>
          <Boton variante="fantasma" icono={BarChart3} onClick={() => alNavegar('estado-ceremonia')} className="mr-auto">Ver cómo va en vivo</Boton>
          {!terminada && siguiente && (falta
            ? <Boton variante="primario" icono={ArrowRight} onClick={() => alNavegar(falta.destino)}>{falta.accion}</Boton>
            : <Boton variante="primario" cargando={avanzando} onClick={alAvanzar}>Pasar a «{siguiente.nombre}»</Boton>)}
        </>
      )}>
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-bold text-texto">Ahora: {ETAPAS[indice].nombre}</span>
          <span className="text-apagado">Etapa {indice + 1} de {ETAPAS.length}</span>
        </div>
        <div className="flex gap-1" aria-hidden="true">{ETAPAS.map((e, i) => <span key={e.id} className={`h-1.5 flex-1 rounded-full ${i <= indice ? 'bg-acento' : 'bg-pista'}`} />)}</div>
        {falta && <p className="mt-3 rounded-lg bg-alerta-suave p-2.5 text-sm font-bold text-alerta">{falta.texto}</p>}
      </div>
      <ul className="divide-y divide-borde">
        {pasos.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-3">
            <div className="flex items-start gap-2.5">
              {p.listo ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-exito" /> : <Circle size={18} className="mt-0.5 shrink-0 text-tenue" />}
              <div>
                <p className="text-sm font-bold text-texto">{p.titulo}</p>
                <p className="text-xs text-apagado">{p.detalle}</p>
              </div>
            </div>
            {p.destino && <Boton tamano="chico" variante="fantasma" onClick={() => alNavegar(p.destino)}>{p.accion}</Boton>}
          </li>
        ))}
      </ul>
    </Modal>
  )
}
