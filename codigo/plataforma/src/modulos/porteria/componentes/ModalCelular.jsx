import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { estadoDispositivo, nombreDispositivo } from '../datos/personal'

const fecha = (valor) => (valor ? new Date(valor).toLocaleString('es-AR') : 'Sin datos')

/** Datos de un celular en palabras simples, y opción de desconectarlo. */
export function ModalCelular({ dispositivo: d, alCerrar, alDesconectar, desconectando }) {
  if (!d) return null
  const datos = [
    ['Quién lo usa', d.usuarioNombre ? `${d.usuarioNombre}${d.usuarioEmail ? ` (${d.usuarioEmail})` : ''}` : 'Nadie por ahora'],
    ['Estado', estadoDispositivo(d).texto],
    ['Marca y modelo', [d.fabricante || d.marca, d.modelo].filter(Boolean).join(' ') || 'Sin datos'],
    ['Sistema', `${d.sistema || 'Sin datos'} ${d.versionSistema || ''}`.trim()],
    ['Versión de la app', d.versionApp || 'Sin datos'],
    ['Se conectó por primera vez', fecha(d.primeraConexion)],
    ['Último uso', fecha(d.ultimoAcceso)],
  ]

  return (
    <Modal abierto alCerrar={alCerrar} titulo={nombreDispositivo(d)} ancho="chico"
      acciones={(
        <>
          {Number(d.sesionActiva) === 1 && <Boton variante="peligro" cargando={desconectando} onClick={() => alDesconectar(d.dispositivoId)}>Desconectar este celular</Boton>}
          <Boton variante="primario" onClick={alCerrar}>Listo</Boton>
        </>
      )}>
      <dl className="divide-y divide-borde text-sm">
        {datos.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="flex justify-between gap-4 py-2.5">
            <dt className="text-apagado">{etiqueta}</dt>
            <dd className="text-right font-bold text-texto">{valor}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
