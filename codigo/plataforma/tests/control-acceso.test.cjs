// Pruebas del control de acceso por ceremonia activa.
// Usa una base PostgreSQL en memoria (PGlite): no toca datos reales.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { PGlite } = require('@electric-sql/pglite');

function cargar(nombre) {
  const archivo = path.join(__dirname, '../src', nombre);
  const source = fs.readFileSync(archivo, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(compiled, { module, exports: module.exports, require, console });
  return module.exports;
}

const acceso = cargar('servidor/acreditacion/control-acceso.ts');

const IDS = {
  egrA: '11111111-1111-4111-8111-111111111111',
  egrB: '22222222-2222-4222-8222-222222222222',
  invA: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  invB: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  egrRepA: '33333333-3333-4333-8333-333333333333',
  egrRepB: '44444444-4444-4444-8444-444444444444',
};

async function base({ activa = 'A' } = {}) {
  const db = new PGlite();
  await db.exec(`
    CREATE TABLE ceremonias (id VARCHAR(50) PRIMARY KEY, nombre TEXT, fecha TIMESTAMP, lugar TEXT, activa INTEGER DEFAULT 0);
    CREATE TABLE egresados (
      id UUID PRIMARY KEY, ceremonia_id VARCHAR(50) REFERENCES ceremonias(id), nombre TEXT,
      token VARCHAR(10) UNIQUE, legajo VARCHAR(50), dni VARCHAR(20), carrera TEXT, asiento_id VARCHAR(30),
      google_wallet_object_id TEXT, presente BOOLEAN DEFAULT FALSE, fecha_presente TIMESTAMP,
      creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE invitados (
      id UUID PRIMARY KEY, egresado_id UUID REFERENCES egresados(id), nombre TEXT, dni VARCHAR(20),
      relacion TEXT, presente BOOLEAN DEFAULT FALSE, fecha_presente TIMESTAMP);
    INSERT INTO ceremonias VALUES
      ('A', 'Colación Sistemas', '2026-12-18 19:00', 'Aula Magna', ${activa === 'A' ? 1 : 0}),
      ('B', 'Colación Enfermería', '2026-12-19 18:30', 'Aula Magna', ${activa === 'B' ? 1 : 0});
    INSERT INTO egresados (id, ceremonia_id, nombre, token, legajo, dni) VALUES
      ('${IDS.egrA}', 'A', 'Martina Rossi', 'TOKA01', 'L-100', '40111111'),
      ('${IDS.egrB}', 'B', 'Pedro Gómez', 'TOKB01', 'L-200', '40222222'),
      ('${IDS.egrRepA}', 'A', 'Ana Repetida', 'TOKA02', 'L-300', '40999999'),
      ('${IDS.egrRepB}', 'B', 'Ana Repetida', 'TOKB02', 'L-301', '40999999');
    INSERT INTO invitados (id, egresado_id, nombre, dni, relacion) VALUES
      ('${IDS.invA}', '${IDS.egrA}', 'Carlos Rossi', '30111111', 'Padre'),
      ('${IDS.invB}', '${IDS.egrB}', 'Laura Gómez', '30222222', 'Madre');
  `);
  const consulta = (sql, params = []) => db.query(sql, params);
  return { db, consulta };
}

test('Acepta el QR del graduado de la ceremonia activa', async () => {
  const { consulta } = await base();
  const r = await acceso.resolverCredencial(consulta, 'toka01');
  assert.equal(r.estado, 'OK');
  assert.equal(r.tipo, 'grupo');
  assert.equal(r.egresado.nombre, 'Martina Rossi');
  assert.equal(r.invitadosGrupo.length, 1);
  assert.equal(r.ceremonia.id, 'A');
});

test('Acepta el QR individual de un invitado de la ceremonia activa', async () => {
  const { consulta } = await base();
  const r = await acceso.resolverCredencial(consulta, IDS.invA);
  assert.equal(r.estado, 'OK');
  assert.equal(r.tipo, 'individual');
  assert.equal(r.invitado.nombre, 'Carlos Rossi');
  assert.equal(r.egresado.nombre, 'Martina Rossi');
});

test('Rechaza el QR de un graduado de OTRA ceremonia y no cambia la activa', async () => {
  const { consulta } = await base();
  const r = await acceso.resolverCredencial(consulta, 'TOKB01');
  assert.equal(r.estado, 'RECHAZADA');
  assert.equal(r.motivo, 'OTRA_CEREMONIA');
  assert.equal(r.ceremoniaCredencial.nombre, 'Colación Enfermería');
  assert.equal(r.ceremoniaActiva.nombre, 'Colación Sistemas');
  assert.equal(r.persona.nombre, 'Pedro Gómez');
  assert.match(acceso.mensajeRechazo(r), /Colación Enfermería/);
  assert.equal(acceso.estadoHttpRechazo(r.motivo), 409);
  const activa = await consulta('SELECT id FROM ceremonias WHERE activa = 1');
  assert.deepEqual(activa.rows.map((f) => f.id), ['A']);
});

test('Rechaza el QR individual de un invitado de otra ceremonia', async () => {
  const { consulta } = await base();
  const r = await acceso.resolverCredencial(consulta, IDS.invB);
  assert.equal(r.estado, 'RECHAZADA');
  assert.equal(r.motivo, 'OTRA_CEREMONIA');
  assert.equal(r.persona.tipo, 'invitado');
});

test('Rechaza DNI y legajo de otra ceremonia', async () => {
  const { consulta } = await base();
  assert.equal((await acceso.resolverCredencial(consulta, '40222222')).motivo, 'OTRA_CEREMONIA');
  assert.equal((await acceso.resolverCredencial(consulta, 'l-200')).motivo, 'OTRA_CEREMONIA');
  assert.equal((await acceso.resolverCredencial(consulta, '30222222')).motivo, 'OTRA_CEREMONIA');
});

test('Si el mismo DNI está en dos ceremonias, toma el de la activa', async () => {
  const { consulta } = await base();
  const r = await acceso.resolverCredencial(consulta, '40999999');
  assert.equal(r.estado, 'OK');
  assert.equal(r.egresado.id, IDS.egrRepA);
  const { consulta: consultaB } = await base({ activa: 'B' });
  const rB = await acceso.resolverCredencial(consultaB, '40999999');
  assert.equal(rB.estado, 'OK');
  assert.equal(rB.egresado.id, IDS.egrRepB);
});

test('Rechaza un código desconocido con 404', async () => {
  const { consulta } = await base();
  for (const codigo of ['ZZZ999', '99999999', '', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc']) {
    const r = await acceso.resolverCredencial(consulta, codigo);
    assert.equal(r.estado, 'RECHAZADA', codigo);
    assert.equal(r.motivo, 'NO_ENCONTRADA', codigo);
    assert.equal(acceso.estadoHttpRechazo(r.motivo), 404);
  }
});

test('Sin ceremonia activa no acepta a nadie', async () => {
  const { consulta } = await base({ activa: null });
  const r = await acceso.resolverCredencial(consulta, 'TOKA01');
  assert.equal(r.estado, 'RECHAZADA');
  assert.equal(r.motivo, 'SIN_CEREMONIA_ACTIVA');
});

test('Para acreditar, detecta ids que no son de la ceremonia activa', async () => {
  const { consulta } = await base();
  const ok = await acceso.idsFueraDeCeremonia(consulta, 'A', { egresadoIds: [IDS.egrA], invitadoIds: [IDS.invA] });
  assert.deepEqual(JSON.parse(JSON.stringify(ok)), { egresados: [], invitados: [] });
  const mal = await acceso.idsFueraDeCeremonia(consulta, 'A', {
    egresadoIds: [IDS.egrB],
    invitadoIds: [IDS.invA, IDS.invB, 'no-existe'],
  });
  assert.deepEqual([...mal.egresados], [IDS.egrB]);
  assert.deepEqual([...mal.invitados], [IDS.invB, 'no-existe']);
});

test('El log no guarda el código completo', () => {
  assert.equal(acceso.codigoParaLog('TOKA01XYZ'), 'TOK…XYZ (9)');
  assert.equal(acceso.codigoParaLog('ABC'), 'ABC');
});
