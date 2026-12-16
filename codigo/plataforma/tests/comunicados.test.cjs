// Pruebas de «Enviar un correo» (/enviar) y de las plantillas de correo.
// Base en memoria (PGlite) y envío simulado: nunca se manda un correo de verdad.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { PGlite } = require('@electric-sql/pglite');

// Lo que viene del módulo cargado es de otro «realm»: se compara como datos planos.
const plano = (x) => JSON.parse(JSON.stringify(x));
const igual = (a, b) => assert.deepEqual(plano(a), b);

const SRC = path.join(__dirname, '../src');

/** Carga un .ts de src/ resolviendo el alias @/. `falsos` reemplaza módulos por objetos de prueba. */
function cargar(rel, falsos = {}, cache = new Map()) {
  const archivo = path.join(SRC, rel);
  if (cache.has(archivo)) return cache.get(archivo).exports;
  const compilado = ts.transpileModule(fs.readFileSync(archivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  cache.set(archivo, module);
  const requerir = (nombre) => {
    if (falsos[nombre]) return falsos[nombre];
    if (nombre.startsWith('@/') || nombre.startsWith('.')) {
      const base = nombre.startsWith('@/') ? path.join(SRC, nombre.slice(2)) : path.resolve(path.dirname(archivo), nombre);
      const real = ['.ts', '/index.ts', '.js'].map((e) => base + e).find((f) => fs.existsSync(f));
      return cargar(path.relative(SRC, real), falsos, cache);
    }
    return require(nombre);
  };
  vm.runInNewContext(compilado, { module, exports: module.exports, require: requerir, console, process, setTimeout, clearTimeout, URL, Intl, Date });
  return module.exports;
}

const correo = cargar('compartido/correo/index.ts');
const { elegirDestinatarios, correosPermitidos } = cargar('servidor/comunicados/destinatarios.ts');

const GRADUADOS = [
  { id: 'g1', nombre: 'Sofía García', correo: 'sofia@ejemplo.ar', carrera: 'Sistemas', estado: 'ACEPTADO' },
  { id: 'g2', nombre: 'Tomás Ruiz', correo: 'tomas@ejemplo.ar', carrera: 'Diseño', estado: 'PENDIENTE' },
  { id: 'g3', nombre: 'Lucía Paz', correo: '', carrera: 'Sistemas', estado: 'PENDIENTE' },
  { id: 'g4', nombre: 'Ana Sol', correo: 'ana@ejemplo.ar', carrera: 'Sistemas', estado: 'RECHAZADO' },
  { id: 'g5', nombre: 'Copia de Sofía', correo: 'SOFIA@ejemplo.ar', carrera: 'Sistemas', estado: 'ACEPTADO' },
];
const ACOMPANANTES = [
  { id: 'a1', nombre: 'María López', correo: 'maria@ejemplo.ar', egresado_id: 'g1', carrera: 'Sistemas', estado_graduado: 'ACEPTADO' },
  { id: 'a2', nombre: 'Sin correo', correo: null, egresado_id: 'g1', carrera: 'Sistemas', estado_graduado: 'ACEPTADO' },
  { id: 'a3', nombre: 'De quien no va', correo: 'x@ejemplo.ar', egresado_id: 'g4', carrera: 'Sistemas', estado_graduado: 'RECHAZADO' },
];
const ids = (r) => r.destinatarios.map((d) => d.id);

test('grupos: todos, confirmaron, sin responder, acompañantes y elegidos', () => {
  const todos = elegirDestinatarios(GRADUADOS, ACOMPANANTES, { grupo: 'TODOS' });
  igual(ids(todos), ['g1', 'g2', 'g4']); // g5 repite el correo de g1
  assert.equal(todos.sinCorreo, 1);
  igual(ids(elegirDestinatarios(GRADUADOS, ACOMPANANTES, { grupo: 'CONFIRMARON' })), ['g1']);
  igual(ids(elegirDestinatarios(GRADUADOS, ACOMPANANTES, { grupo: 'SIN_RESPONDER' })), ['g2']);
  const acomp = elegirDestinatarios(GRADUADOS, ACOMPANANTES, { grupo: 'ACOMPANANTES' });
  igual(ids(acomp), ['a1']);
  assert.equal(acomp.destinatarios[0].tipo, 'acompanante');
  igual(ids(elegirDestinatarios(GRADUADOS, ACOMPANANTES, { grupo: 'ELEGIDOS', ids: ['g2', 'g3'] })), ['g2']);
});

test('filtro por carrera', () => {
  igual(ids(elegirDestinatarios(GRADUADOS, ACOMPANANTES, { grupo: 'TODOS', carrera: 'Diseño' })), ['g2']);
  igual(ids(elegirDestinatarios(GRADUADOS, ACOMPANANTES, { grupo: 'TODOS', carrera: 'TODAS' })), ['g1', 'g2', 'g4']);
});

test('correos permitidos para /enviar', () => {
  igual(correosPermitidos(''), []);
  igual(correosPermitidos(' Jota@Ejemplo.ar , otra@ejemplo.ar '), ['jota@ejemplo.ar', 'otra@ejemplo.ar']);
});

test('plantillas: escapan lo que escribe la gente y no traen jerga vieja', () => {
  const html = correo.generarPlantillaComunicado({ nombre: '<b>Sofía</b>', asunto: 'Hola <script>', mensaje: 'Uno\n\n<img src=x onerror=alert(1)> https://ejemplo.ar' });
  assert.ok(!html.includes('<script>') && !html.includes('<img src=x'));
  assert.ok(html.includes('href="https://ejemplo.ar"'));
  const todas = [
    correo.generarPlantillaInvitacion('García, Sofía', 'https://x/?token=1', '', { ceremonia: 'Colación', fecha: '2026-12-18' }),
    correo.generarPlantillaInvitacion('García, Sofía', 'https://x/?token=1', '', { recordatorio: true }),
    correo.generarPlantillaOTP('123456'),
    correo.generarPlantillaInvitacionEquipo({ nombre: 'Laura', email: 'l@x.ar', rol: 'PORTERIA', enlace: 'https://x' }),
    correo.generarPlantillaRecuperacionContrasena('Laura', 'https://x'),
    correo.generarPlantillaCierreInscripcion('Sofía', 'https://x', { ceremonia: 'C' }),
    correo.generarPlantillaCredencialCeremonia({ nombre: 'Sofía', ceremonia: 'C', fecha: '2026-12-18', lugar: 'L', acceso: 'https://x', asiento: 'baja-A-3' }),
    correo.generarPlantillaPrueba(),
  ];
  for (const h of todas) {
    assert.ok(h.startsWith('<!DOCTYPE html>'));
    assert.ok(!/linear-gradient|box-shadow|Convocatoria Oficial|contingencia/i.test(h));
  }
  assert.ok(todas[0].includes('Sofía') && !todas[0].includes('García, Sofía'));
  assert.ok(todas[6].includes('Platea baja · Fila A · Butaca 3'));
});

async function armarRutas({ permitidos = '' } = {}) {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE ceremonias (id VARCHAR(50) PRIMARY KEY, nombre TEXT);
    CREATE TABLE egresados (id TEXT PRIMARY KEY, ceremonia_id VARCHAR(50), nombre TEXT, correo TEXT, carrera TEXT, estado TEXT, estado_flujo TEXT);
    CREATE TABLE invitados (id TEXT PRIMARY KEY, egresado_id TEXT, nombre TEXT, correo TEXT);
    INSERT INTO ceremonias VALUES ('A', 'Colación A'), ('B', 'Colación B');
    INSERT INTO egresados VALUES
      ('g1', 'A', 'Sofía García', 'sofia@ejemplo.ar', 'Sistemas', 'ACEPTADO', NULL),
      ('g2', 'A', 'Tomás Ruiz', 'tomas@ejemplo.ar', 'Diseño', 'PENDIENTE', NULL),
      ('gB', 'B', 'De otra ceremonia', 'otra@ejemplo.ar', 'Sistemas', 'ACEPTADO', NULL);
    INSERT INTO invitados VALUES ('a1', 'g1', 'María López', 'maria@ejemplo.ar');
  `);
  const enviados = [];
  const auditoria = [];
  process.env.ENVIO_MASIVO_PERMITIDOS = permitidos;
  const falsos = {
    'next/server': { NextResponse: { json: (cuerpo, init = {}) => ({ status: init.status || 200, cuerpo }) } },
    '@/servidor/base-datos/conexion': { consultar: (sql, params) => db.query(sql, params) },
    '@/servidor/autenticacion/verificar-sesion': {
      ROLES_GESTION: ['ADMINISTRATIVO'],
      obtenerUsuarioAutenticado: async (req) => req.usuario
        ? { valido: true, datos: { tipo: 'personal', id: 'u1', rol: 'ADMINISTRATIVO', nombre: 'Jota', email: req.usuario } }
        : { valido: false, statusCode: 401, error: 'Sesión requerida.' },
    },
    '@/servidor/auditoria/auditoria': { registrarAuditoria: async (a) => { auditoria.push(a); } },
    '@/servidor/correo/correo': {
      enviarCorreo: async (para, asunto, html) => { enviados.push({ para, asunto, html }); return { ok: true, simulado: true }; },
      generarPlantillaComunicado: correo.generarPlantillaComunicado,
    },
  };
  const { rutasComunicados } = cargar('servidor/api/rutas/comunicados.ts', falsos);
  const llamar = async (metodo, ruta, body, usuario = 'jota@ejemplo.ar') => {
    const r = rutasComunicados.find((x) => x.metodo === metodo && x.coincide({ path: ruta }));
    return r.manejar({ req: { usuario }, path: ruta, slug: ruta.split('/'), headers: {}, body });
  };
  return { llamar, enviados, auditoria };
}

test('sin sesión no entra; con la lista de permitidos sólo entran esos', async () => {
  const { llamar } = await armarRutas({ permitidos: 'jota@ejemplo.ar' });
  assert.equal((await llamar('GET', 'comunicados/permiso', {}, null)).status, 401);
  assert.equal((await llamar('GET', 'comunicados/permiso', {}, 'otro@ejemplo.ar')).status, 403);
  assert.equal((await llamar('GET', 'comunicados/permiso', {}, 'JOTA@ejemplo.ar')).status, 200);
});

test('la lista la arma el servidor, sólo de la ceremonia elegida', async () => {
  const { llamar } = await armarRutas();
  const r = await llamar('POST', 'comunicados/destinatarios', { ceremoniaId: 'A', grupo: 'TODOS' });
  igual(r.cuerpo.destinatarios.map((d) => d.id), ['g1', 'g2']);
  const a = await llamar('POST', 'comunicados/destinatarios', { ceremoniaId: 'A', grupo: 'ACOMPANANTES' });
  igual(a.cuerpo.destinatarios.map((d) => d.id), ['a1']);
  assert.equal((await llamar('POST', 'comunicados/destinatarios', { ceremoniaId: 'A', grupo: 'CUALQUIERA' })).status, 400);
});

test('enviar: usa los correos de la base, rechaza a los de otra ceremonia y audita', async () => {
  const { llamar, enviados, auditoria } = await armarRutas();
  const r = await llamar('POST', 'comunicados/enviar', {
    ceremoniaId: 'A', asunto: 'Cambio de horario', mensaje: 'Empieza a las 19.',
    destinatarios: [{ tipo: 'graduado', id: 'g1', correo: 'trampa@malo.com' }, { tipo: 'acompanante', id: 'a1' }, { tipo: 'graduado', id: 'gB' }],
  });
  assert.equal(r.status, 200);
  igual(enviados.map((e) => e.para), ['sofia@ejemplo.ar', 'maria@ejemplo.ar']);
  assert.ok(enviados[0].html.includes('Hola, Sofía:'));
  igual(r.cuerpo.resultados.map((x) => x.ok), [true, true, false]);
  assert.equal(auditoria[0].accion, 'COMUNICADO_ENVIADO');
  igual(auditoria[0].detalles, { asunto: 'Cambio de horario', enviados: 2, fallidos: 1 });
});

test('enviar: pide asunto y mensaje, y no más de 5 por vez', async () => {
  const { llamar, enviados } = await armarRutas();
  const base = { ceremoniaId: 'A', asunto: 'Hola', mensaje: 'Texto', destinatarios: [{ tipo: 'graduado', id: 'g1' }] };
  assert.equal((await llamar('POST', 'comunicados/enviar', { ...base, asunto: '  ' })).status, 400);
  assert.equal((await llamar('POST', 'comunicados/enviar', { ...base, mensaje: '' })).status, 400);
  const seis = Array.from({ length: 6 }, () => ({ tipo: 'graduado', id: 'g1' }));
  assert.equal((await llamar('POST', 'comunicados/enviar', { ...base, destinatarios: seis })).status, 400);
  assert.equal(enviados.length, 0);
});

test('prueba: se la manda sólo a quien la pide', async () => {
  const { llamar, enviados } = await armarRutas();
  const r = await llamar('POST', 'comunicados/prueba', { asunto: 'Hola', mensaje: 'Texto' });
  assert.equal(r.status, 200);
  igual(enviados.map((e) => e.para), ['jota@ejemplo.ar']);
  assert.ok(enviados[0].asunto.startsWith('[Prueba]'));
});
