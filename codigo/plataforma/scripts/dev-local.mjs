// Levanta SiGIC en local SIN Docker ni PostgreSQL instalado.
// Usa PGlite (PostgreSQL en WebAssembly) expuesto por socket en localhost:5432
// y después arranca `next dev` apuntando a esa base.
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(raiz, '.pglite-data');
const port = Number(process.env.PGLITE_PORT || 5432);
const databaseUrl = `postgresql://postgres:postgres@localhost:${port}/postgres?sslmode=disable`;

// 1) .env.local con secretos aleatorios locales (crea o completa SIGIC_SETUP_KEY si falta).
const envFile = path.join(raiz, '.env.local');
if (!existsSync(envFile)) {
  const claveSetup = randomBytes(6).toString('hex').toUpperCase();
  writeFileSync(
    envFile,
    [
      '# Generado automáticamente por scripts/dev-local.mjs (no se sube a Git).',
      `JWT_SECRET="${randomBytes(48).toString('hex')}"`,
      `SIGIC_SETUP_KEY="${claveSetup}"`,
      'NEXT_PUBLIC_APP_URL="http://localhost:3000"',
      '',
    ].join('\n'),
  );
  console.log('[dev-local] Creado .env.local con JWT_SECRET y SIGIC_SETUP_KEY aleatorios.');
  console.log(`[dev-local] Clave de instalación inicial (SIGIC_SETUP_KEY): ${claveSetup}`);
} else {
  const contenido = readFileSync(envFile, 'utf8');
  const match = contenido.match(/^SIGIC_SETUP_KEY="?([^"\r\n]+)"?/m);
  if (match && match[1]) {
    console.log(`[dev-local] Clave de instalación (SIGIC_SETUP_KEY): ${match[1]}`);
  } else {
    const claveSetup = randomBytes(6).toString('hex').toUpperCase();
    appendFileSync(envFile, `\nSIGIC_SETUP_KEY="${claveSetup}"\n`);
    console.log(`[dev-local] Agregada SIGIC_SETUP_KEY a .env.local: ${claveSetup}`);
  }
}

// 2) Base PGlite persistente en .pglite-data
mkdirSync(dataDir, { recursive: true });
console.log('[dev-local] Iniciando PGlite en', dataDir);
const db = await PGlite.create({ dataDir });
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1' });
await server.start();
console.log(`[dev-local] PostgreSQL (PGlite) escuchando en localhost:${port}`);

// 3) Next.js con DATABASE_URL local (tiene prioridad sobre .env.local)
const next = spawn(process.execPath, [path.join(raiz, 'node_modules', 'next', 'dist', 'bin', 'next'), 'dev'], {
  cwd: raiz,
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: databaseUrl, PG_POOL_MAX: '1' },
});

let cerrando = false;
async function apagar(codigo = 0) {
  if (cerrando) return;
  cerrando = true;
  next.kill();
  await server.stop().catch(() => {});
  await db.close().catch(() => {});
  process.exit(codigo);
}
process.on('SIGINT', () => apagar(0));
process.on('SIGTERM', () => apagar(0));
next.on('exit', (code) => apagar(code ?? 0));
