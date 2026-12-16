import { ChevronDown, Activity, ExternalLink } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { URL_GITHUB_RELEASES } from '@/compartido/datos/app-porteria'
import { EditorUrlServidor } from './EditorUrlServidor'

/**
 * Lo técnico, cerrado por defecto: la dirección que llevan los códigos, la
 * prueba de conexión, otras descargas de la app y los datos de cada celular.
 * Sólo hace falta si algo no conecta.
 */
export function OpcionesAvanzadas({ app, servidor, dispositivos, copiado, alCopiar }) {
  const { estadoPrueba, latencia, probarConexion } = servidor
  const textoPrueba = {
    probando: 'Probando...',
    ok: `Conecta bien (${latencia} ms)`,
    error: 'No conecta',
  }[estadoPrueba] || 'Probar conexión'
  return (
    <details className="group rounded-tarjeta border border-borde bg-superficie text-texto shadow-tarjeta">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-bold text-texto-secundario sm:px-6 [&::-webkit-details-marker]:hidden">
        <span>
          Opciones avanzadas
          <span className="ml-2 font-normal text-apagado">Para soporte, si un celular no conecta</span>
        </span>
        <ChevronDown size={18} className="shrink-0 transition group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-5 border-t border-borde px-5 py-5 sm:px-6">
        <section className="space-y-3">
          <EditorUrlServidor
            etiqueta="Dirección del servidor (va dentro de los códigos)"
            servidor={servidor}
            copiado={copiado === 'servidor'}
            alCopiar={(texto) => alCopiar(texto, 'servidor')}
            mostrarAvisoLocalhost
          />
          <Boton
            tamano="chico"
            icono={Activity}
            cargando={estadoPrueba === 'probando'}
            onClick={probarConexion}
            className={estadoPrueba === 'ok' ? 'text-exito' : estadoPrueba === 'error' ? 'text-peligro' : ''}
          >
            {textoPrueba}
          </Boton>
        </section>

        <section className="space-y-1.5 text-sm">
          <h4 className="m-0 font-bold text-texto">App de portería</h4>
          <p className="m-0 text-apagado">
            {app.version
              ? `Última versión publicada: ${app.version}${app.tamano ? ` · ${app.tamano}` : ''}${app.fecha ? ` · ${new Date(app.fecha).toLocaleDateString('es-AR')}` : ''}`
              : 'El código de descarga siempre lleva a la última versión publicada.'}
          </p>
          <p className="m-0 break-all font-mono text-xs text-apagado">{app.url}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <a href={URL_GITHUB_RELEASES} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-acento hover:underline">
              <ExternalLink size={13} aria-hidden="true" /> Ver todas las versiones
            </a>
          </div>
        </section>

        {dispositivos.length > 0 && (
          <section className="space-y-2 text-sm">
            <h4 className="m-0 font-bold text-texto">Datos de cada celular</h4>
            <div className="overflow-x-auto rounded-control border border-borde">
              <table className="w-full text-left text-xs">
                <thead className="bg-entrada text-apagado">
                  <tr>
                    <th className="px-3 py-2 font-bold">Celular</th>
                    <th className="px-3 py-2 font-bold">Sistema</th>
                    <th className="px-3 py-2 font-bold">Versión de la app</th>
                    <th className="px-3 py-2 font-bold">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {dispositivos.map((d, i) => (
                    <tr key={d.dispositivoId || i} className="border-t border-borde text-texto-secundario">
                      <td className="px-3 py-2">{d.nombreDispositivo || d.modelo || '—'}</td>
                      <td className="px-3 py-2">{d.sistema || 'Android'} {d.versionSistema ? d.versionSistema.slice(0, 10) : ''}</td>
                      <td className="px-3 py-2 font-mono">{d.versionApp || '—'}</td>
                      <td className="px-3 py-2 font-mono">{d.ipUltimoAcceso || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </details>
  )
}
