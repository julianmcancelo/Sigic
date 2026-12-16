/**
 * Control de acceso a la ceremonia activa.
 *
 * Regla única para portería (app móvil, web y escritorio):
 *  - Solo se puede buscar y acreditar gente de la ceremonia ACTIVA.
 *  - Una credencial de otra ceremonia se rechaza (no cambia de evento).
 *  - Un código que no existe se rechaza.
 *  - Sin ceremonia activa no se acredita a nadie.
 *
 * Las funciones reciben la función de consulta para poder probarse con una
 * base en memoria.
 */

/** Una fila tal como la devuelve la base. */
export type Fila = Record<string, unknown>;

export type Consulta = (
  sql: string,
  params?: unknown[]
) => Promise<{ rows: Fila[]; rowCount?: number | null }>;

export interface CeremoniaOperativa {
  id: string;
  nombre: string;
  fecha: string | Date | null;
  lugar: string | null;
}

export type MotivoRechazo = 'SIN_CEREMONIA_ACTIVA' | 'OTRA_CEREMONIA' | 'NO_ENCONTRADA';

export interface CredencialAceptada {
  estado: 'OK';
  tipo: 'individual' | 'grupo';
  ceremonia: CeremoniaOperativa;
  egresado: Fila | null;
  invitado: Fila | null;
  invitadosGrupo: Fila[];
}

export interface CredencialRechazada {
  estado: 'RECHAZADA';
  motivo: MotivoRechazo;
  ceremoniaActiva: CeremoniaOperativa | null;
  ceremoniaCredencial: { id: string; nombre: string; fecha: string | Date | null } | null;
  persona: { nombre: string; tipo: 'egresado' | 'invitado' } | null;
}

export type ResultadoCredencial = CredencialAceptada | CredencialRechazada;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function obtenerCeremoniaOperativa(consulta: Consulta): Promise<CeremoniaOperativa | null> {
  const res = await consulta('SELECT id, nombre, fecha, lugar FROM ceremonias WHERE activa = 1 LIMIT 1');
  const fila = res.rows[0];
  if (!fila) return null;
  return {
    id: String(fila.id),
    nombre: String(fila.nombre ?? ''),
    fecha: (fila.fecha as string | Date | null) ?? null,
    lugar: fila.lugar == null ? null : String(fila.lugar),
  };
}

interface Candidato {
  tipo: 'individual' | 'grupo';
  ceremoniaId: string;
  ceremoniaNombre: string;
  ceremoniaFecha: string | Date | null;
  egresadoId: string;
  fila: Fila;
}

/**
 * Busca la credencial y decide si puede entrar a la ceremonia activa.
 * Orden de búsqueda: id de invitado (QR individual), graduado (token, id,
 * DNI, legajo o Wallet) y por último DNI de invitado. Si el mismo dato
 * aparece en varias ceremonias, gana el de la ceremonia activa.
 */
export async function resolverCredencial(consulta: Consulta, valorRaw: string): Promise<ResultadoCredencial> {
  const valor = String(valorRaw || '').trim();
  const activa = await obtenerCeremoniaOperativa(consulta);

  const candidatos: Candidato[] = [];

  if (valor && UUID.test(valor)) {
    const r = await consulta(
      `SELECT i.*, e.nombre AS "egresadoNombre", e.dni AS "egresadoDni", e.carrera AS "egresadoCarrera",
              e.asiento_id AS "egresadoAsiento",
              c.id AS "ceremoniaId", c.nombre AS "ceremoniaNombre", c.fecha AS "ceremoniaFecha"
         FROM invitados i
         JOIN egresados e ON i.egresado_id = e.id
         JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE i.id::text = $1`,
      [valor]
    );
    for (const fila of r.rows) candidatos.push(aCandidato('individual', fila, fila.egresado_id));
  }

  if (valor) {
    // El LIKE sobre el id de Wallet solo con códigos largos: con un DNI corto
    // podría coincidir con credenciales ajenas.
    const r = await consulta(
      `SELECT e.*, c.id AS "ceremoniaId", c.nombre AS "ceremoniaNombre", c.fecha AS "ceremoniaFecha",
              c.lugar AS "ceremoniaLugar", c.activa AS "ceremoniaActiva"
         FROM egresados e
         JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE UPPER(e.token) = UPPER($1)
           OR e.id::text = $1
           OR e.dni = $1
           OR UPPER(e.legajo) = UPPER($1)
           OR e.google_wallet_object_id = $1
           OR (LENGTH($1) >= 12 AND e.google_wallet_object_id LIKE '%' || $1)
        ORDER BY c.activa DESC, e.creado_en DESC
        LIMIT 20`,
      [valor]
    );
    for (const fila of r.rows) candidatos.push(aCandidato('grupo', fila, fila.id));

    const ri = await consulta(
      `SELECT i.*, e.nombre AS "egresadoNombre", e.dni AS "egresadoDni", e.carrera AS "egresadoCarrera",
              e.asiento_id AS "egresadoAsiento",
              c.id AS "ceremoniaId", c.nombre AS "ceremoniaNombre", c.fecha AS "ceremoniaFecha"
         FROM invitados i
         JOIN egresados e ON i.egresado_id = e.id
         JOIN ceremonias c ON e.ceremonia_id = c.id
        WHERE i.dni = $1
        ORDER BY c.activa DESC
        LIMIT 20`,
      [valor]
    );
    for (const fila of ri.rows) candidatos.push(aCandidato('individual', fila, fila.egresado_id));
  }

  if (!activa) {
    const primero = candidatos[0];
    return {
      estado: 'RECHAZADA',
      motivo: 'SIN_CEREMONIA_ACTIVA',
      ceremoniaActiva: null,
      ceremoniaCredencial: primero ? datosCeremonia(primero) : null,
      persona: primero ? datosPersona(primero) : null,
    };
  }

  const elegido = candidatos.find((c) => c.ceremoniaId === activa.id);
  if (!elegido) {
    const ajeno = candidatos[0];
    return {
      estado: 'RECHAZADA',
      motivo: ajeno ? 'OTRA_CEREMONIA' : 'NO_ENCONTRADA',
      ceremoniaActiva: activa,
      ceremoniaCredencial: ajeno ? datosCeremonia(ajeno) : null,
      persona: ajeno ? datosPersona(ajeno) : null,
    };
  }

  const egresadoRes = elegido.tipo === 'grupo'
    ? { rows: [elegido.fila] }
    : await consulta('SELECT * FROM egresados WHERE id = $1', [elegido.egresadoId]);
  const invitadosRes = await consulta(
    'SELECT * FROM invitados WHERE egresado_id = $1 ORDER BY nombre ASC',
    [elegido.egresadoId]
  );

  return {
    estado: 'OK',
    tipo: elegido.tipo,
    ceremonia: activa,
    egresado: egresadoRes.rows[0] || null,
    invitado: elegido.tipo === 'individual' ? elegido.fila : null,
    invitadosGrupo: invitadosRes.rows,
  };
}

function aCandidato(tipo: 'individual' | 'grupo', fila: Fila, egresadoId: unknown): Candidato {
  return {
    tipo,
    ceremoniaId: String(fila.ceremoniaId ?? fila.ceremonia_id),
    ceremoniaNombre: String(fila.ceremoniaNombre ?? ''),
    ceremoniaFecha: (fila.ceremoniaFecha as string | Date | null) ?? null,
    egresadoId: String(egresadoId),
    fila,
  };
}

function datosCeremonia(c: Candidato) {
  return { id: c.ceremoniaId, nombre: c.ceremoniaNombre, fecha: c.ceremoniaFecha };
}

function datosPersona(c: Candidato) {
  return { nombre: String(c.fila.nombre || ''), tipo: c.tipo === 'grupo' ? 'egresado' as const : 'invitado' as const };
}

/** Texto para la persona que está en la puerta. */
export function mensajeRechazo(r: CredencialRechazada): string {
  switch (r.motivo) {
    case 'SIN_CEREMONIA_ACTIVA':
      return 'No hay una ceremonia activa. Elegí la ceremonia antes de escanear.';
    case 'OTRA_CEREMONIA': {
      const quien = r.persona?.nombre ? `${r.persona.nombre} tiene` : 'Esta credencial es de';
      const cual = r.ceremoniaCredencial?.nombre || 'otra ceremonia';
      return r.persona?.nombre
        ? `${quien} credencial para "${cual}". No puede entrar a esta ceremonia.`
        : `${quien} "${cual}". No puede entrar a esta ceremonia.`;
    }
    default:
      return 'Código desconocido: no corresponde a ninguna credencial de esta ceremonia.';
  }
}

/** Código HTTP de cada rechazo. */
export function estadoHttpRechazo(motivo: MotivoRechazo): number {
  return motivo === 'NO_ENCONTRADA' ? 404 : 409;
}

/**
 * Para acreditar: verifica que el graduado y los invitados sean de la
 * ceremonia activa. Devuelve los ids que NO lo son (vacío = todo bien).
 */
export async function idsFueraDeCeremonia(
  consulta: Consulta,
  ceremoniaId: string,
  datos: { egresadoIds?: string[]; invitadoIds?: string[] }
): Promise<{ egresados: string[]; invitados: string[] }> {
  const egresadoIds = (datos.egresadoIds || []).map(String);
  const invitadoIds = (datos.invitadoIds || []).map(String);
  const fuera = { egresados: [] as string[], invitados: [] as string[] };

  if (egresadoIds.length > 0) {
    const r = await consulta(
      'SELECT id::text AS id FROM egresados WHERE id::text = ANY($1::text[]) AND ceremonia_id::text = $2',
      [egresadoIds, ceremoniaId]
    );
    const dentro = new Set(r.rows.map((f) => String(f.id)));
    fuera.egresados = egresadoIds.filter((id) => !dentro.has(id));
  }

  if (invitadoIds.length > 0) {
    const r = await consulta(
      `SELECT i.id::text AS id
         FROM invitados i
         JOIN egresados e ON i.egresado_id = e.id
        WHERE i.id::text = ANY($1::text[]) AND e.ceremonia_id::text = $2`,
      [invitadoIds, ceremoniaId]
    );
    const dentro = new Set(r.rows.map((f) => String(f.id)));
    fuera.invitados = invitadoIds.filter((id) => !dentro.has(id));
  }

  return fuera;
}

/** Oculta parte de un código para no guardar credenciales completas en el log. */
export function codigoParaLog(codigo: string): string {
  const limpio = String(codigo || '').trim();
  if (limpio.length <= 6) return limpio;
  return `${limpio.slice(0, 3)}…${limpio.slice(-3)} (${limpio.length})`;
}
