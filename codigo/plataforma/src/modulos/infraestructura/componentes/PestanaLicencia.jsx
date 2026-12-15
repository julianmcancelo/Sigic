import { KeyRound, FileCheck2, BellRing } from 'lucide-react'

/** Licencia del sistema y alertas de seguridad. c: lo que devuelve useCentroControl. */
export function PestanaLicencia({ c }) {
  const { acento, correoAlertas, ejecutandoAccion, estadoLicencia, handleActivarSerial, handleGuardarAlertas, integridadDatos, nuevoSerialInput, setCorreoAlertas, setNuevoSerialInput } = c
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-superficie rounded-2xl border border-borde p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-texto flex items-center gap-1.5">
              <KeyRound size={14} style={{ color: acento }} /> Certificado Ed25519 Activo
            </span>
            <span className="font-mono text-[11px] font-bold text-apagado bg-entrada px-2 py-0.5 rounded-md">
              {estadoLicencia?.licencia?.serial_id || 'SIGIC-ITB-2026-OFICIAL-001'}
            </span>
          </div>
          <p className="text-xs text-texto-secundario">
            Institucion licenciada:{' '}
            <strong className="text-texto">
              {estadoLicencia?.licencia?.institucion || 'Instituto Tecnologico Beltran'}
            </strong>
          </p>
          <p className="text-[11px] text-apagado">
            Dominios autorizados:{' '}
            <code className="font-mono text-texto-secundario">
              {(estadoLicencia?.licencia?.dominios_autorizados || ['localhost', 'app.sigic.com.ar', '*.vercel.app']).join(', ')}
            </code>
          </p>
          <p className="text-[11px] text-apagado">
            Host actual: <code className="font-mono font-bold text-exito">{estadoLicencia?.dominioDetectado || 'localhost'}</code>
          </p>
        </div>

        <div className="bg-superficie rounded-2xl border border-borde p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-texto flex items-center gap-1.5">
              <FileCheck2 size={14} className="text-exito" /> Auditoria Inmutable SHA-256
            </span>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-exito-suave text-exito border border-exito/30">
              {integridadDatos?.cadenaAuditoria?.integra !== false ? 'CADENA INTEGRA' : 'ALTERADA'}
            </span>
          </div>
          <p className="text-xs text-texto-secundario">
            {integridadDatos?.cadenaAuditoria?.mensaje || 'Cadena criptografica de auditoria verificada sin alteraciones.'}
          </p>
          <p className="text-[11px] text-apagado">
            Registros encadenados: <strong className="text-texto">{integridadDatos?.cadenaAuditoria?.totalAnalizados ?? 0}</strong> ·
            Alertas registradas: <strong className="text-texto">{integridadDatos?.alertasForenses?.length ?? 0}</strong>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form onSubmit={handleActivarSerial} className="bg-superficie rounded-2xl border border-borde p-5 shadow-xs space-y-3">
          <label className="block text-xs font-black text-texto">
            Actualizar Certificado Serial (SIGIC-LIC-v1)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={nuevoSerialInput}
              onChange={(e) => setNuevoSerialInput(e.target.value)}
              placeholder="SIGIC-LIC-v1.eyJzZXJpYWxfaWQiOi..."
              className="flex-1 rounded-xl bg-fondo border border-borde px-3 py-2 font-mono text-xs text-texto outline-none focus:bg-superficie"
            />
            <button
              type="submit"
              disabled={ejecutandoAccion !== null}
              className="px-4 py-2 rounded-xl text-white text-xs font-bold shrink-0 cursor-pointer"
              style={{ backgroundColor: acento }}
            >
              Aplicar
            </button>
          </div>
        </form>

        <form onSubmit={handleGuardarAlertas} className="bg-superficie rounded-2xl border border-borde p-5 shadow-xs space-y-3">
          <label className="block text-xs font-black text-texto flex items-center gap-1.5">
            <BellRing size={13} style={{ color: acento }} /> Correo de Alertas del Autor
          </label>
          <div className="flex gap-2">
            <input
              type="email"
              value={correoAlertas}
              onChange={(e) => setCorreoAlertas(e.target.value)}
              placeholder="correo@institucion.edu.ar"
              className="flex-1 rounded-xl bg-fondo border border-borde px-3 py-2 text-xs text-texto outline-none focus:bg-superficie"
            />
            <button
              type="submit"
              disabled={ejecutandoAccion !== null}
              className="px-4 py-2 rounded-xl bg-primario hover:brightness-110 text-sobre-primario text-xs font-bold shrink-0 cursor-pointer"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
