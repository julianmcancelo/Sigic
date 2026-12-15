import { Smartphone } from 'lucide-react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { VERSION_APK_COMPLETA } from '@/compartido/datos/app-porteria'

const fecha = (valor) => (valor ? new Date(valor).toLocaleString('es-AR') : 'No disponible')

/** Telemetría de un celular y cierre remoto de su sesión. */
export function ModalDiagnosticoDispositivo({ dispositivo, alCerrar, alCerrarSesion, cerrandoSesion }) {
  if (!dispositivo) return null
  const d = dispositivo
  const datos = [
    ['Fabricante / Marca', d.fabricante || d.marca || 'No informado'],
    ['Modelo', d.modelo || 'No informado'],
    ['Sistema operativo', `${d.sistema || 'Desconocido'} ${d.versionSistema || ''}`.trim()],
    ['Versión de SiGIC', d.versionApp || VERSION_APK_COMPLETA],
    ['Dirección IP', d.ipUltimoAcceso || 'No disponible'],
    ['Primera conexión', fecha(d.primeraConexion)],
    ['Último contacto', fecha(d.ultimoAcceso)],
    ['Estado de Sesión', d.sesionActiva === 1 ? 'Activa' : 'Cerrada'],
  ]

  return (
    <Modal
      abierto
      alCerrar={alCerrar}
      titulo={d.nombreDispositivo || d.marca || 'Móvil'}
      descripcion={`${d.usuarioNombre || ''} · ${d.usuarioEmail || ''}`}
      ancho="chico"
      acciones={(
        <>
          {d.sesionActiva === 1 && (
            <Boton variante="peligro" cargando={cerrandoSesion} onClick={() => alCerrarSesion(d.dispositivoId)}>Cerrar Sesión Remota</Boton>
          )}
          <Boton variante="primario" onClick={alCerrar}>Cerrar</Boton>
        </>
      )}
    >
      <p className="mb-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-acento">
        <Smartphone size={14} /> Diagnóstico de Terminal
      </p>
      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        {datos.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="rounded-2xl border border-borde bg-entrada p-3">
            <span className="block text-[9px] font-black uppercase tracking-wider text-apagado">{etiqueta}</span>
            <strong className="mt-1 block break-words text-xs font-bold text-texto">{valor}</strong>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-suave p-3.5">
        <span className="block text-[9px] font-black uppercase tracking-wider text-acento">ID de Telemetría Única</span>
        <code className="mt-1 block break-all font-mono text-[11px] font-bold text-texto">{d.dispositivoId}</code>
      </div>
    </Modal>
  )
}
