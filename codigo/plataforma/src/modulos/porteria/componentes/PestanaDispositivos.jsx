import { ChevronRight, RefreshCw, Smartphone } from 'lucide-react'
import { URL_APK_OFICIAL, VERSION_APK } from '@/compartido/datos/app-porteria'
import { filtrarDispositivos } from '../datos/personal'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'

/** Estado visible de un celular según si está en línea y si tiene sesión abierta. */
export function estadoDispositivo(d) {
  if (d.enLinea) return { texto: 'En Línea', clases: 'bg-exito-suave text-exito' }
  if (Number(d.sesionActiva) === 1) return { texto: 'Standby', clases: 'bg-alerta-suave text-alerta' }
  return { texto: 'Sesión Cerrada', clases: 'bg-pista text-apagado' }
}

/** Pestaña «Dispositivos Móviles»: celulares con la app de portería y su estado. */
export function PestanaDispositivos({ dispositivos, busqueda, alBuscar }) {
  const visibles = filtrarDispositivos(dispositivos.dispositivos, busqueda)

  return (
    <div className="overflow-hidden rounded-3xl border border-borde bg-superficie">
      <div className="flex flex-col justify-between gap-3 border-b border-borde bg-fondo p-4 sm:flex-row sm:items-center sm:p-5">
        <div>
          <h2 className="text-base font-black text-texto">Flota de Escáneres Móviles</h2>
          <p className="mt-0.5 text-xs font-semibold text-apagado">Dispositivos Android / iOS que ejecutan la app SiGIC Accesos.</p>
        </div>
        <div className="flex items-center gap-2">
          <a href={URL_APK_OFICIAL} target="_blank" rel="noopener noreferrer" download title="Descargar APK oficial desde GitHub Releases para nuevos dispositivos"
            className="inline-flex items-center gap-1.5 rounded-full bg-suave px-3 py-1 text-xs font-bold text-acento transition hover:brightness-95">
            <Smartphone size={13} /> <span>Descargar APK v{VERSION_APK}</span>
          </a>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-exito-suave px-3 py-1 text-xs font-black text-exito">
            <span className="h-2 w-2 animate-pulse rounded-full bg-current" /> {dispositivos.enLinea} en línea ahora
          </span>
        </div>
      </div>

      <div className="border-b border-borde p-4 sm:p-5">
        <Buscador valor={busqueda} alCambiar={alBuscar} etiqueta="Buscar dispositivos" placeholder="Buscar por terminal, marca o nombre del operador…" className="max-w-md" />
      </div>

      {dispositivos.cargando ? (
        <div className="flex flex-col items-center justify-center py-20">
          <RefreshCw className="mb-3 animate-spin text-acento" size={32} />
          <p className="text-xs font-bold text-texto-secundario">Sincronizando estado de terminales...</p>
        </div>
      ) : !visibles.length ? (
        <div className="mx-auto max-w-sm px-4 py-16 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-borde bg-entrada text-tenue"><Smartphone size={24} /></div>
          <h3 className="text-sm font-black text-texto">{busqueda ? 'No encontramos ese dispositivo' : 'Aún no hay terminales enlazadas'}</h3>
          <p className="mt-1 text-xs text-apagado">
            {busqueda ? 'Probá con otro nombre de equipo o persona.' : 'Los teléfonos aparecerán aquí automáticamente al iniciar sesión en SiGIC Accesos.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2">
          {visibles.map((d) => {
            const estado = estadoDispositivo(d)
            return (
              <article key={d.dispositivoId} className="flex items-center justify-between gap-3 rounded-2xl border border-borde bg-superficie p-4 transition-all hover:border-acento/40">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${d.enLinea ? 'bg-exito-suave text-exito' : 'bg-entrada text-tenue'}`}>
                    <Smartphone size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <strong className="truncate text-xs font-black text-texto">{d.nombreDispositivo || d.modelo || d.marca || 'Terminal Móvil'}</strong>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${estado.clases}`}>{estado.texto}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-apagado">
                      Operador: <strong className="text-texto-secundario">{d.usuarioNombre || 'Sin asignar'}</strong> · {d.sistema || 'Android / iOS'}
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => dispositivos.setSeleccionado(d)} title="Ver telemetría y diagnóstico" aria-label="Ver diagnóstico"
                  className="shrink-0 rounded-xl border border-borde p-2.5 text-apagado transition hover:bg-entrada hover:text-texto active:scale-95 cursor-pointer">
                  <ChevronRight size={17} />
                </button>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
