import { esRechazado, siguientePaso } from '@/modulos/graduados/datos/estados'
import { Avatar } from './Avatar'
import { InsigniaEstado } from './InsigniaEstado'
import { Acompanantes } from './Acompanantes'
import { BotonesGraduado } from './BotonesGraduado'
import { MenuAccionesGraduado } from './MenuAccionesGraduado'

const COLUMNAS = ['Alumno', 'Documento & Contacto', 'Carrera', 'Estado del Flujo', 'Acompañantes']

/**
 * Vista en lista del padrón: una fila por graduado.
 * acciones: { editar, asignar, verificar, enlace, credencial, eliminar }.
 */
export function TablaGraduados({ graduados, invitadosDe, acciones, verificando }) {
  return (
    <div className="rounded-2xl border border-borde bg-superficie shadow-xs">
      <div className="min-h-[300px] overflow-x-auto pb-12">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-borde bg-entrada text-[10px] font-bold uppercase tracking-wider text-apagado">
            <tr>
              {COLUMNAS.map((titulo) => <th key={titulo} className="px-4 py-3">{titulo}</th>)}
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {graduados.map((graduado) => (
              <tr key={graduado.id} className="transition-colors hover:bg-entrada">
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar nombre={graduado.nombre} color={esRechazado(graduado) ? 'bg-rose-500' : undefined} />
                    <div>
                      <p className="text-sm font-bold text-texto">{graduado.nombre}</p>
                      <p className="text-[11px] text-apagado">{siguientePaso(graduado)}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-mono font-medium text-texto-secundario">DNI {graduado.dni}</p>
                  <p className="font-mono text-[11px] text-apagado">{graduado.correo || 'Sin correo'}</p>
                </td>
                <td className="px-4 py-3.5 font-medium text-texto-secundario">{graduado.carrera || '—'}</td>
                <td className="px-4 py-3.5"><InsigniaEstado graduado={graduado} /></td>
                <td className="px-4 py-3.5">
                  <Acompanantes invitados={invitadosDe(graduado.id)} vacio={<span className="text-tenue">—</span>} />
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <BotonesGraduado graduado={graduado} alEditar={acciones.editar} alAsignar={acciones.asignar} compacto />
                    <MenuAccionesGraduado graduado={graduado} acciones={acciones} verificando={verificando} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
