import { QRCodeSVG } from 'qrcode.react'
import { Smartphone, Activity, CheckCircle, CheckCheck, Copy, ExternalLink, Wifi, Radio, RefreshCw } from 'lucide-react'
import { URL_APK_OFICIAL, URL_APK_ESPEJO, URL_GITHUB_RELEASES, NOMBRE_ARCHIVO_APK, VERSION_APK, VERSION_APK_COMPLETA, TAMANO_APK } from '@/compartido/datos/app-porteria'
import { aforoTotal } from '@/modulos/ingreso/datos/constantes'
import { EditorUrlServidor } from './EditorUrlServidor'
import { TarjetaTerminal } from './TarjetaTerminal'
import { BarraEstado } from './VistaLectorWeb'

const CARACTERISTICAS_APK = [
  'Compilado para Android 7.0 a 15 (ARM64 / ARM32 / x86_64)',
  'Parches transparentes OTA con Shorebird CodePush',
  'Sincronización bidireccional y validación offline',
]

/** Pestaña de la app Flutter: instalar el APK, vincular celulares y ver los vinculados. */
export function VistaTerminales({ servidor, terminales, stats, copiado, alCopiar, alAbrirLectorWeb }) {
  const { estadoPrueba, latencia, probarConexion, urlServidor } = servidor
  return (
    <main className="mx-auto my-6 max-w-6xl space-y-7">
      <div className="flex flex-col justify-between gap-6 rounded-3xl border border-borde bg-superficie p-6 shadow-xs sm:p-7 md:flex-row md:items-center">
        <div className="max-w-2xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-suave px-3 py-1 text-xs font-black tracking-wide text-acento">
              <Smartphone size={14} /> SiGIC Accesos · Portería Oficial v{VERSION_APK} (Build 10)
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-exito-suave px-2.5 py-1 text-[11px] font-bold text-exito">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" /> Cámara 60 FPS · Parches Shorebird OTA · Modo Offline
            </span>
          </div>
          <h2 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Control de Acreditación Móvil en Puerta</h2>
          <p className="text-xs font-medium leading-relaxed text-apagado sm:text-sm">
            Terminales de mano para personal operativo, seguridad y administración. Escaneo ultrarrápido de credenciales QR, validación instantánea de butacas oficiales y sincronización automática bidireccional.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-nowrap">
          <EnlaceApk />
          <button
            type="button"
            onClick={probarConexion}
            disabled={estadoPrueba === 'probando'}
            title="Verifica que el servidor sea alcanzable por los teléfonos"
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition active:scale-95 cursor-pointer ${
              estadoPrueba === 'ok' ? 'bg-exito-suave text-exito' : estadoPrueba === 'error' ? 'bg-peligro-suave text-peligro' : 'border border-borde bg-entrada text-texto-secundario hover:bg-pista'
            }`}
          >
            <Activity size={15} className={estadoPrueba === 'probando' ? 'animate-spin text-acento' : ''} />
            <span>
              {estadoPrueba === 'probando' ? 'Probando...' : estadoPrueba === 'ok' ? `En línea (${latencia}ms)` : estadoPrueba === 'error' ? 'Fallo de ping' : 'Probar conexión'}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Paso numero={1} titulo="Instalar Aplicación Portería" subtitulo="Android APK Oficial · Tecnicatura Superior en Analista de Sistemas"
          insignia={<span className="rounded-lg bg-entrada px-2.5 py-1 font-mono text-[11px] font-bold text-acento">v{VERSION_APK_COMPLETA} · {TAMANO_APK}</span>}>
          <CajaQr valor={URL_APK_OFICIAL} nivel="M">
            <p className="text-xs font-semibold leading-snug text-texto-secundario">Apuntá la cámara nativa de cualquier Android a este código para iniciar la descarga directa.</p>
            <ul className="space-y-1 text-[11px] text-apagado">
              {CARACTERISTICAS_APK.map((texto) => (
                <li key={texto} className="flex items-center justify-center gap-1.5 sm:justify-start">
                  <CheckCircle size={13} className="shrink-0 text-exito" /> <span>{texto}</span>
                </li>
              ))}
            </ul>
          </CajaQr>
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <EnlaceApk grande />
              <button type="button" onClick={() => alCopiar(URL_APK_OFICIAL, 'apk')} className="flex items-center justify-center gap-2 rounded-xl border border-borde bg-entrada px-4 py-3 text-xs font-bold text-texto-secundario transition hover:bg-pista active:scale-95 cursor-pointer">
                {copiado === 'apk' ? <CheckCheck size={15} className="text-exito" /> : <Copy size={15} />}
                <span>{copiado === 'apk' ? 'Enlace Copiado' : 'Copiar Enlace'}</span>
              </button>
            </div>
            <div className="flex items-center justify-between pt-1 text-[11px] text-apagado">
              <a href={URL_GITHUB_RELEASES} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-acento hover:underline">
                <ExternalLink size={12} /> Ver release oficial en GitHub
              </a>
              <a href={URL_APK_ESPEJO} download title="Descargar desde el espejo local de la plataforma" className="hover:text-texto hover:underline">Mirror institucional</a>
            </div>
            <p className="text-center text-[10px] text-apagado">
              ¿Descarga bloqueada? Al abrir el APK seleccioná <em>«Instalar de todas formas»</em> o permití orígenes desconocidos.
            </p>
          </div>
        </Paso>

        <Paso numero={2} titulo="Vincular Celular a la Ceremonia" subtitulo="Escaneá desde la App Móvil SiGIC"
          insignia={<span className="flex items-center gap-1.5 rounded-lg bg-exito-suave px-2.5 py-1 font-mono text-[11px] font-bold text-exito"><Wifi size={12} />{urlServidor.includes('localhost') ? 'Localhost' : 'Red Local Wi-Fi'}</span>}>
          <CajaQr valor={`sigic-config:${urlServidor}`} nivel="H">
            <p className="text-xs font-semibold leading-snug text-texto-secundario">Abrí la app en el celular y apuntá su escáner a este QR para conectarse inmediatamente.</p>
            <p className="text-[11px] leading-relaxed text-apagado">El celular y esta PC deben estar en la misma red Wi-Fi o punto de acceso compartido.</p>
          </CajaQr>
          <EditorUrlServidor
            etiqueta="Host API destino:"
            servidor={servidor}
            copiado={copiado === 'servidor'}
            alCopiar={(texto) => alCopiar(texto, 'servidor')}
            mostrarAvisoLocalhost
          />
        </Paso>
      </div>

      <ListaTerminales terminales={terminales} />

      <BarraEstado
        texto={terminales.dispositivos.length > 0
          ? `${terminales.dispositivos.length} terminal(es) móvil(es) sincronizada(s) con la ceremonia activa`
          : 'Sistema a la espera de conexiones móviles en puerta'}
        detalle={(
          <>
            <span>Ingresados al momento: <strong className="font-black text-exito">{stats?.presentes || 0}</strong> de {aforoTotal(stats)}</span>
            <span>·</span>
            <button type="button" onClick={alAbrirLectorWeb} className="text-xs font-bold text-acento underline cursor-pointer">Abrir puesto de mesa web</button>
          </>
        )}
      />
    </main>
  )
}

function EnlaceApk({ grande = false }) {
  return (
    <a
      href={URL_APK_OFICIAL}
      target="_blank"
      rel="noopener noreferrer"
      download={NOMBRE_ARCHIVO_APK}
      title={`Descargar APK oficial v${VERSION_APK} directamente desde GitHub Releases`}
      className={`flex items-center justify-center gap-2 rounded-xl bg-primario px-4 text-xs font-black text-sobre-primario shadow-xs transition hover:brightness-110 active:scale-95 ${grande ? 'py-3' : 'py-2.5'}`}
    >
      <Smartphone size={15} /> <span>Descargar APK v{VERSION_APK}</span>
    </a>
  )
}

function Paso({ numero, titulo, subtitulo, insignia, children }) {
  return (
    <section className="flex flex-col justify-between space-y-5 rounded-2xl border border-borde bg-superficie p-5 shadow-xs sm:p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-suave text-xs font-black text-acento">{numero}</span>
            <div>
              <h3 className="text-sm font-black text-texto">{titulo}</h3>
              <p className="text-[11px] text-apagado">{subtitulo}</p>
            </div>
          </div>
          {insignia}
        </div>
        {children}
      </div>
    </section>
  )
}

function CajaQr({ valor, nivel, children }) {
  return (
    <div className="flex flex-col items-center gap-5 rounded-xl border border-borde bg-entrada p-4 sm:flex-row">
      {/* El QR siempre va sobre blanco para que lo lea cualquier cámara. */}
      <div className="shrink-0 rounded-2xl bg-white p-3 shadow-xl">
        <QRCodeSVG value={valor} size={135} level={nivel} />
      </div>
      <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-left">{children}</div>
    </div>
  )
}

function ListaTerminales({ terminales }) {
  const { dispositivos, cargando, desvinculandoId, cargar, desvincular } = terminales
  return (
    <section className="space-y-4 rounded-2xl border border-borde bg-superficie p-5 shadow-xs sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-borde pb-3 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Radio size={18} className="animate-pulse text-exito" />
            <h3 className="text-sm font-black text-texto">Terminales Móviles de Portería</h3>
            <span className="rounded-full bg-entrada px-2 py-0.5 text-xs font-bold text-texto-secundario">{dispositivos.length} vinculada(s)</span>
          </div>
          <p className="text-xs font-medium text-apagado">Dispositivos autorizados que actualmente pueden acreditar invitados y graduados en los accesos.</p>
        </div>
        <button type="button" onClick={cargar} disabled={cargando} className="flex items-center gap-1.5 self-start rounded-xl border border-borde bg-entrada px-3 py-1.5 text-xs font-bold text-texto-secundario transition hover:bg-pista active:scale-95 cursor-pointer">
          <RefreshCw size={13} className={cargando ? 'animate-spin' : ''} /> <span>Refrescar</span>
        </button>
      </div>

      {dispositivos.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-borde bg-entrada py-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-suave text-acento"><Smartphone size={24} /></div>
          <div className="mx-auto max-w-sm space-y-1">
            <h4 className="text-sm font-bold text-texto">Ningún celular conectado todavía</h4>
            <p className="text-xs text-apagado">Instalá la app en el teléfono de portería y escaneá el código QR del <strong>Paso 2</strong> para que aparezca aquí en tiempo real.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {dispositivos.map((dispositivo, i) => (
            <TarjetaTerminal
              key={dispositivo.dispositivoId || `sin-id-${i}`}
              dispositivo={dispositivo}
              desvinculando={desvinculandoId === dispositivo.dispositivoId}
              alDesvincular={() => desvincular(dispositivo.dispositivoId)}
            />
          ))}
        </div>
      )}
    </section>
  )
}
