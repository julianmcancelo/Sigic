import { SmartphoneNfc, Copy, UserCheck } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { EQUIPO_SIGIC_PRESETS } from '../datos/equipo'

/** Llaves NFC para autorizar personas y celulares. c: lo que devuelve useCentroControl. */
export function PestanaGafetes({ c }) {
  const { acento, ejecutandoAccion, esperandoTagFisico, formNfcCorreo, formNfcDias, formNfcPropietario, formNfcRol, handleEmitirGafeteNFC, handleEmitirLoteEquipo, handleGrabarUrlEnChipNFC, handleToggleGafeteNFC, hostBase, integridadDatos, modoUrlNfc, setFormNfcCorreo, setFormNfcDias, setFormNfcPropietario, setFormNfcRol, setMensajeSeguridad, setModoUrlNfc, setUltimoGafeteEmitido, soportaWebNfcDirecto, tema, ultimoGafeteEmitido } = c
  return (
    <div className="space-y-4">
      {/* Selector rapido para el Equipo Oficial SiGIC (Julian, Sol, Alan, Gaby, Mati) + Entorno */}
      <div className="bg-superficie rounded-2xl border border-borde p-5 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-apagado">
              <UserCheck size={12} style={{ color: acento }} /> Equipo Oficial SiGIC · Tecnicatura Superior en Analista de Sistemas
            </span>
            <h3 className="text-sm font-black text-texto mt-0.5">
              Tags NFC del Equipo (Julian, Sol, Alan, Gaby y Mati)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl bg-entrada p-1 border border-borde">
              <button
                type="button"
                onClick={() => setModoUrlNfc('produccion')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  modoUrlNfc === 'produccion'
                    ? 'bg-superficie text-texto shadow-2xs'
                    : 'text-apagado hover:text-texto'
                }`}
              >
                Producción (app.sigic.com.ar)
              </button>
              <button
                type="button"
                onClick={() => setModoUrlNfc('local')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  modoUrlNfc === 'local'
                    ? 'bg-superficie text-texto shadow-2xs'
                    : 'text-apagado hover:text-texto'
                }`}
              >
                Red Local ({hostBase.replace(/^https?:\/\//, '')})
              </button>
            </div>

            <button
              type="button"
              onClick={handleEmitirLoteEquipo}
              disabled={ejecutandoAccion !== null}
              className="px-3 py-1.5 rounded-xl text-white text-[11px] font-bold transition cursor-pointer shadow-xs"
              style={{ backgroundColor: acento }}
            >
              Sincronizar los 5 Tags
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {EQUIPO_SIGIC_PRESETS.map((miembro) => {
            const gafeteGuardado = integridadDatos?.gafetesNfc?.find(
              (g) => g.uid_llave === miembro.uidLlave || g.correo === miembro.correo
            )
            const seleccionado = formNfcCorreo === miembro.correo
            return (
              <div
                key={miembro.uidLlave}
                className={`rounded-xl border p-3 transition flex flex-col justify-between gap-2 ${
                  seleccionado
                    ? 'bg-suave border-sky-300'
                    : 'bg-fondo border-borde hover:bg-entrada'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-xs font-black px-2 py-0.5 rounded-md text-white"
                      style={{ backgroundColor: acento }}
                    >
                      {miembro.apodo}
                    </span>
                    <span className="font-mono text-[9.5px] font-bold text-apagado">
                      {miembro.uidLlave.replace('NFC-EQUIPO-', '')}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-texto mt-1.5 truncate">
                    {miembro.propietario}
                  </p>
                  <p className="text-[10.5px] text-apagado truncate">{miembro.correo}</p>
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setFormNfcPropietario(miembro.propietario)
                      setFormNfcCorreo(miembro.correo)
                      setFormNfcRol(miembro.rol)
                      setFormNfcDias(1095)
                      if (gafeteGuardado) {
                        setUltimoGafeteEmitido(gafeteGuardado)
                      }
                    }}
                    className="flex-1 py-1.5 px-2 rounded-lg bg-superficie hover:bg-entrada text-texto-secundario border border-borde text-[10.5px] font-bold transition cursor-pointer"
                  >
                    Seleccionar
                  </button>
                  {gafeteGuardado && (
                    <button
                      type="button"
                      onClick={() => {
                        setUltimoGafeteEmitido(gafeteGuardado)
                        navigator.clipboard?.writeText(gafeteGuardado.url_nfc)
                        setMensajeSeguridad({
                          tipo: 'ok',
                          texto: `Tag NFC de ${miembro.apodo} (${miembro.propietario}) copiado y listo en vista previa.`,
                        })
                      }}
                      className="py-1.5 px-2 rounded-lg text-white text-[10.5px] font-bold transition cursor-pointer"
                      style={{ backgroundColor: acento }}
                      title="Copiar enlace NFC y mostrar QR"
                    >
                      QR / URL
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Formulario para emitir un Tag NFC que autoriza celulares / personas */}
        <form
          onSubmit={handleEmitirGafeteNFC}
          className="md:col-span-6 bg-superficie rounded-2xl border border-borde p-5 shadow-xs space-y-3.5"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-apagado">
              <SmartphoneNfc size={12} style={{ color: acento }} /> Llave de Proximidad Ed25519
            </span>
            <h3 className="text-sm font-black text-texto mt-0.5">
              Crear Tag NFC para Autorizar Celulares o Personas
            </h3>
            <p className="text-xs text-apagado mt-1 leading-relaxed">
              Genera un enlace firmado con tu clave privada Ed25519 para grabarlo en un llavero o tarjeta NFC.{' '}
              <strong>Al apoyar cualquier celular Android o iPhone sobre el Tag NFC</strong>, el telefono abrira SiGIC, desbloqueara el sistema e iniciara sesion automaticamente con la persona autorizada.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-texto-secundario mb-1">
                Persona o Dispositivo a Autorizar
              </label>
              <input
                type="text"
                required
                value={formNfcPropietario}
                onChange={(e) => setFormNfcPropietario(e.target.value)}
                placeholder="Ej: Cancelo Julian / Operador"
                className="w-full rounded-xl bg-fondo border border-borde px-3 py-2 text-xs font-semibold text-texto outline-none focus:bg-superficie"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-texto-secundario mb-1">
                Correo de la Cuenta
              </label>
              <input
                type="email"
                required
                value={formNfcCorreo}
                onChange={(e) => setFormNfcCorreo(e.target.value)}
                placeholder="correo@institucion.edu.ar"
                className="w-full rounded-xl bg-fondo border border-borde px-3 py-2 text-xs font-semibold text-texto outline-none focus:bg-superficie"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-texto-secundario mb-1">
                Rol que Otorga el Tag NFC
              </label>
              <select
                value={formNfcRol}
                onChange={(e) => setFormNfcRol(e.target.value)}
                className="w-full rounded-xl bg-fondo border border-borde px-3 py-2 text-xs font-semibold text-texto outline-none focus:bg-superficie"
              >
                <option value="SUPER_ADMIN">Super Admin (Control Total)</option>
                <option value="ADMINISTRATIVO">Administrativo (Gestion Ceremonia)</option>
                <option value="PORTERIA">Porteria (Solo Escaner Acreditacion)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-texto-secundario mb-1">
                Validez del Tag (Dias)
              </label>
              <input
                type="number"
                min={1}
                max={1825}
                value={formNfcDias}
                onChange={(e) => setFormNfcDias(e.target.value)}
                className="w-full rounded-xl bg-fondo border border-borde px-3 py-2 text-xs font-semibold text-texto outline-none focus:bg-superficie"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="submit"
              disabled={ejecutandoAccion !== null}
              className="flex-1 py-2.5 px-4 rounded-xl text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              style={{ backgroundColor: acento }}
            >
              <SmartphoneNfc size={14} />
              <span>
                {esperandoTagFisico
                  ? 'Acerca tu tarjeta NFC ahora...'
                  : soportaWebNfcDirecto
                    ? 'Generar y Grabar en Tag NFC Ahora'
                    : 'Generar Llave NFC y Copiar'}
              </span>
            </button>
          </div>
          {esperandoTagFisico && (
            <div className="rounded-xl bg-suave border border-acento/30 px-3 py-2 text-[11px] font-bold text-acento flex items-center justify-between">
              <span>Esperando tarjeta o llavero NFC: apoyalo detras del dispositivo para grabarlo...</span>
            </div>
          )}
        </form>

        {/* Panel Derecho: Gafete Recien Emitido o Maestro */}
        <div className="md:col-span-6 bg-superficie rounded-2xl border border-borde p-5 shadow-xs flex flex-col justify-between gap-4">
          {ultimoGafeteEmitido ? (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-exito bg-exito-suave px-2.5 py-0.5 rounded-full border border-exito/30">
                    Tag Listo: {ultimoGafeteEmitido.uid_llave}
                  </span>
                  <span className="text-[10px] font-bold text-apagado">
                    Rol: {ultimoGafeteEmitido.rol}
                  </span>
                </div>
                <h4 className="text-sm font-black text-texto mt-2">
                  Gafete NFC de {ultimoGafeteEmitido.propietario}
                </h4>
                <p className="text-[11px] text-apagado mt-0.5">
                  Graba este enlace en tu chip NFC (como registro URL) o escanea el QR con el celular que quieras dejar autorizado ahora mismo:
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4 bg-fondo rounded-2xl p-3.5 border border-borde">
                <div className="bg-superficie p-2.5 rounded-xl border border-borde shrink-0">
                  <QRCodeSVG value={ultimoGafeteEmitido.url_nfc} size={112} level="L" />
                </div>
                <div className="space-y-2 flex-1 min-w-0 w-full">
                  <input
                    type="text"
                    readOnly
                    value={ultimoGafeteEmitido.url_nfc}
                    className="w-full rounded-lg bg-superficie border border-borde px-2.5 py-1.5 font-mono text-[10px] text-texto-secundario"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleGrabarUrlEnChipNFC(ultimoGafeteEmitido.url_nfc)}
                      className="flex-1 py-2 px-3 rounded-xl text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{ backgroundColor: acento }}
                    >
                      <SmartphoneNfc size={13} /> Grabar en Tag NFC
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(ultimoGafeteEmitido.url_nfc)
                        setMensajeSeguridad({
                          tipo: 'ok',
                          texto: 'Enlace NFC copiado. Pegalo como registro URL en NFC Tools para grabar tu tarjeta.',
                        })
                      }}
                      className="py-2 px-3 rounded-xl bg-superficie hover:bg-entrada text-texto-secundario border border-borde text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy size={12} /> Copiar URL
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-4 space-y-2">
              <div
                className="h-11 w-11 rounded-2xl flex items-center justify-center"
                style={{ backgroundColor: tema.colorAcentoLight, color: acento }}
              >
                <UserCheck size={20} />
              </div>
              <h4 className="text-xs font-black text-texto">
                ¿Como funciona la autorizacion con NFC en iPhone y Android?
              </h4>
              <p className="text-[11px] text-apagado max-w-sm leading-relaxed">
                1. Completa los datos a la izquierda y presiona <strong>Generar Llave NFC</strong>.<br />
                2. Graba el enlace generado como <strong>URL</strong> en tu llavero o tarjeta NFC.<br />
                3. Cuando cualquier celular autorizado apoye la tarjeta NFC, el telefono abre SiGIC y entra directo sin pedir claves. Si alguien pierde la tarjeta, la revocas abajo con 1 clic.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Lista de Gafetes / Tags NFC Emitidos con boton de Revocar */}
      <div className="bg-superficie rounded-2xl border border-borde p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black text-texto">
            Tags NFC y Personas Autorizadas ({integridadDatos?.gafetesNfc?.length || 0})
          </h4>
          <span className="text-[10px] text-apagado">
            Puedes desactivar cualquier Tag NFC en tiempo real
          </span>
        </div>

        {!integridadDatos?.gafetesNfc || integridadDatos.gafetesNfc.length === 0 ? (
          <p className="text-xs text-apagado py-3 text-center">
            Aun no has emitido gafetes NFC personalizados. Usa el formulario superior para crear el primero.
          </p>
        ) : (
          <div className="divide-y divide-borde">
            {integridadDatos.gafetesNfc.map((g) => (
              <div key={g.uid_llave} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-texto">{g.propietario}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-entrada text-texto-secundario">
                      {g.uid_llave}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-suave text-acento">
                      {g.rol}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        g.activo ? 'bg-exito-suave text-exito' : 'bg-peligro-suave text-peligro'
                      }`}
                    >
                      {g.activo ? 'Autorizado' : 'Revocado'}
                    </span>
                  </div>
                  <p className="text-[11px] text-apagado mt-0.5">
                    {g.correo} · Usos en celulares: <strong>{g.dispositivos_vinculados || 0}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUltimoGafeteEmitido(g)}
                    className="px-3 py-1.5 rounded-lg bg-entrada hover:bg-suave text-texto-secundario text-[11px] font-bold cursor-pointer"
                  >
                    Ver QR / URL
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleGafeteNFC(g.uid_llave, !g.activo)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      g.activo
                        ? 'bg-peligro-suave hover:bg-rose-100 text-peligro'
                        : 'bg-exito-suave hover:bg-emerald-100 text-exito'
                    }`}
                  >
                    {g.activo ? 'Revocar Tag' : 'Reactivar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
