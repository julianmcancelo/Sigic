// Inicialización perezosa de la base: esquema base + tablas e índices adicionales.
// Se ejecuta una sola vez por proceso; si falla, se reintenta en el próximo pedido.
import { consultar } from '@/servidor/base-datos/conexion';
import { inicializarBaseDatos } from '@/servidor/base-datos/esquema';

let inicializacionPromise: Promise<void> | null = null;

async function inicializarTablasAdicionales() {
  try {
    await consultar(`
      INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_en)
      VALUES (
        'mostrar_presentacion_inicial',
        'true',
        'Muestra la presentación institucional durante la carga inicial',
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (clave) DO NOTHING
    `);
    await consultar(`
      CREATE TABLE IF NOT EXISTS ceremonias_usuarios_autorizados (
        ceremonia_id VARCHAR(50) NOT NULL,
        usuario_id VARCHAR(50) NOT NULL,
        PRIMARY KEY (ceremonia_id, usuario_id)
      )
    `);
    await consultar(`
      CREATE TABLE IF NOT EXISTS auditoria_sistema (
        id VARCHAR(50) PRIMARY KEY,
        usuario_id VARCHAR(100),
        usuario_correo VARCHAR(200),
        rol VARCHAR(50),
        accion VARCHAR(100) NOT NULL,
        entidad VARCHAR(100) NOT NULL,
        entidad_id VARCHAR(100),
        detalles JSONB,
        ip VARCHAR(120),
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await consultar('CREATE INDEX IF NOT EXISTS idx_auditoria_entidad_creado ON auditoria_sistema (entidad, creado_en DESC)');
    await consultar('CREATE INDEX IF NOT EXISTS idx_auditoria_usuario ON auditoria_sistema (usuario_id, creado_en DESC)');
    await consultar(`
      CREATE TABLE IF NOT EXISTS dispositivos_moviles (
        dispositivo_id VARCHAR(100) PRIMARY KEY,
        usuario_id VARCHAR(100) NOT NULL,
        marca VARCHAR(100),
        fabricante VARCHAR(120),
        modelo VARCHAR(160),
        nombre_dispositivo VARCHAR(160),
        sistema VARCHAR(80),
        version_sistema VARCHAR(80),
        tipo_dispositivo VARCHAR(40),
        version_app VARCHAR(40),
        es_dispositivo_real SMALLINT DEFAULT 1,
        ip_ultimo_acceso VARCHAR(120),
        agente_usuario VARCHAR(300),
        primera_conexion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ultimo_acceso TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        sesion_activa SMALLINT DEFAULT 1
      )
    `);
    await consultar('CREATE INDEX IF NOT EXISTS dispositivos_moviles_usuario_idx ON dispositivos_moviles (usuario_id)');
    await consultar(`
      CREATE UNIQUE INDEX IF NOT EXISTS egresados_inscripcion_ceremonia_key
      ON egresados (
        ceremonia_id,
        UPPER(COALESCE(legajo, '')),
        UPPER(COALESCE(carrera, '')),
        COALESCE(anio_inscripcion, 0)
      )
    `);
    await consultar('ALTER TABLE otp_historial ALTER COLUMN otp_hash TYPE VARCHAR(64)');
    await consultar('ALTER TABLE otp_historial ALTER COLUMN resultado TYPE VARCHAR(32)');
    await consultar('ALTER TABLE egresados ADD COLUMN IF NOT EXISTS entregador_asiento_id VARCHAR(100)');
    await consultar('ALTER TABLE entregadores ADD COLUMN IF NOT EXISTS asiento_id VARCHAR(100)');
    await consultar("ALTER TABLE egresados ADD COLUMN IF NOT EXISTS formula_juramento VARCHAR(50) DEFAULT 'PATRIA'");
    await consultar('ALTER TABLE egresados ADD COLUMN IF NOT EXISTS comentarios VARCHAR(500)');
    await consultar('ALTER TABLE egresados ADD COLUMN IF NOT EXISTS diploma_entregado BOOLEAN DEFAULT FALSE');
    await consultar('ALTER TABLE egresados ADD COLUMN IF NOT EXISTS menciones VARCHAR(200)');
    await consultar('ALTER TABLE invitados ADD COLUMN IF NOT EXISTS menor_en_brazos BOOLEAN DEFAULT FALSE');
    await consultar('ALTER TABLE ceremonias ADD COLUMN IF NOT EXISTS fecha_limite_confirmacion TIMESTAMP');
    await consultar('ALTER TABLE ceremonias ADD COLUMN IF NOT EXISTS fecha_limite_respuesta TIMESTAMP');
    await consultar('ALTER TABLE ceremonias ADD COLUMN IF NOT EXISTS fecha_limite_grupo TIMESTAMP');
    await consultar('ALTER TABLE ceremonias ADD COLUMN IF NOT EXISTS fecha_cierre_butacas TIMESTAMP');

    // Índices compuestos de alto rendimiento para consultas concurrentes
    await consultar('CREATE INDEX IF NOT EXISTS idx_egresados_ceremonia_estado ON egresados (ceremonia_id, estado)');
    await consultar('CREATE INDEX IF NOT EXISTS idx_invitados_egresado_id ON invitados (egresado_id)');
    await consultar('CREATE INDEX IF NOT EXISTS idx_otp_historial_egresado ON otp_historial (egresado_id)');
    await consultar('CREATE INDEX IF NOT EXISTS idx_entregadores_egresado ON entregadores (egresado_id)');

    // Asignar cualquier egresado huérfano (sin ceremonia_id) a la primera ceremonia activa
    // sólo si nunca tuvo ceremonia asignada (evita reasignar alumnos de otras ceremonias)
    await consultar(`
      UPDATE egresados
      SET ceremonia_id = (SELECT id FROM ceremonias WHERE activa = 1 ORDER BY fecha DESC, id DESC LIMIT 1)
      WHERE ceremonia_id IS NULL AND EXISTS (SELECT 1 FROM ceremonias WHERE activa = 1)
    `).catch(() => {});
  } catch (e) {
    console.error('Error al inicializar tablas e índices adicionales:', e);
  }
}

export async function asegurarInicializacion() {
  if (!inicializacionPromise) {
    inicializacionPromise = (async () => {
      await inicializarBaseDatos();
      await inicializarTablasAdicionales();
    })().catch((err) => {
      inicializacionPromise = null;
      throw err;
    });
  }
  return inicializacionPromise;
}
