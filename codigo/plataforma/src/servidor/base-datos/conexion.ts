import { Pool, QueryResult, QueryResultRow, types } from 'pg';

// Configuración de parsers de tipo para pg (PostgreSQL)
// El OID 1114 representa el tipo TIMESTAMP sin zona horaria en PostgreSQL.
// Forzamos a interpretarlo siempre como UTC, ya que los guardamos con toISOString().
types.setTypeParser(1114, function (stringValue: string | null) {
  if (!stringValue) return null;
  const formateado =
    stringValue.replace(' ', 'T') +
    (stringValue.includes('Z') || stringValue.includes('+') ? '' : 'Z');
  return new Date(formateado);
});

const PGLITE_URL_LOCAL =
  'postgresql://postgres:postgres@127.0.0.1:5432/postgres?sslmode=disable';

let pool: Pool;

if (!global.pgPool) {
  const esVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  const sslInseguro = process.env.DB_SSL_INSECURE === '1';

  const rawUrl =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    (esVercel ? '' : PGLITE_URL_LOCAL);

  const esBaseLocal =
    !esVercel &&
    (rawUrl.includes('localhost') ||
      rawUrl.includes('127.0.0.1') ||
      rawUrl.includes('sigic-db'));

  // En producción (Vercel/Neon), normalizamos sslmode=require a verify-full para evitar warnings de pg v9.
  const connectionString =
    !esBaseLocal && rawUrl.includes('sslmode=require')
      ? rawUrl.replace('sslmode=require', 'sslmode=verify-full')
      : rawUrl;

  // En PGlite local usamos 1 conexión para evitar ECONNRESET; en Neon/Vercel usamos pool completo (20).
  const maxConexiones = Number(process.env.PG_POOL_MAX) || (esBaseLocal ? 1 : 20);

  global.pgPool = new Pool({
    connectionString,
    max: maxConexiones,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    allowExitOnIdle: true,
    ssl: esBaseLocal
      ? false
      : {
          rejectUnauthorized: !sslInseguro,
        },
  });
}

pool = global.pgPool;

/**
 * Orquestador principal de consultas SQL para PostgreSQL (Neon en Vercel / PGlite en local)
 */
export async function consultar<T extends QueryResultRow = any>(
  text: string,
  params: any[] = []
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}

export { pool };

// Declaración global para evitar múltiples instancias del Pool en desarrollo de Next.js (Fast Refresh)
declare global {
  var pgPool: Pool | undefined;
}
