import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';

let clienteResend: Resend | null = null;

function obtenerClienteResend() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('RESEND_API_KEY no está configurada.');
  if (!clienteResend) clienteResend = new Resend(apiKey);
  return clienteResend;
}

function obtenerTransporteSMTP() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user && pass ? { user, pass } : undefined,
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production' && process.env.SMTP_REJECT_UNAUTHORIZED !== 'false',
    },
  });
}

export type CorreoBuzon = {
  id: string;
  destinatario: string;
  asunto: string;
  cuerpoHTML: string;
  adjuntosCount: number;
  proveedor: string;
  fecha: string;
};

// Buzón virtual global en memoria para guardar el historial de despachos
const buzonVirtualGlobal: CorreoBuzon[] = [];

export function registrarEnBuzon(
  destinatario: string,
  asunto: string,
  cuerpoHTML: string,
  adjuntosCount: number,
  proveedor: string,
  id: string
) {
  const item: CorreoBuzon = {
    id,
    destinatario,
    asunto,
    cuerpoHTML,
    adjuntosCount,
    proveedor,
    fecha: new Date().toISOString(),
  };
  buzonVirtualGlobal.unshift(item);
  if (buzonVirtualGlobal.length > 50) buzonVirtualGlobal.pop();
}

export function obtenerBuzonVirtual(): CorreoBuzon[] {
  return [...buzonVirtualGlobal];
}

export function limpiarBuzonVirtual(): void {
  buzonVirtualGlobal.length = 0;
}

type ArchivoAdjunto = { filename: string; content: Buffer; contentType?: string };
const REMITENTE_PREDETERMINADO = 'SiGIC Beltrán <no-responder@notificaciones.sigic.com.ar>';

export function normalizarRemitente(valor?: string) {
  const limpio = String(valor || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .replace(/[\r\n]/g, ' ')
    .trim();
  const correo = limpio.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]?.toLowerCase();
  if (!correo) return REMITENTE_PREDETERMINADO;

  const nombreCrudo = limpio.includes('<') ? limpio.slice(0, limpio.indexOf('<')) : '';
  const nombre = nombreCrudo.replace(/["'<>]/g, '').trim() || 'SiGIC Beltrán';
  return `${nombre} <${correo}>`;
}


export async function enviarCorreo(destinatario: string, asunto: string, cuerpoHTML: string, adjuntos: ArchivoAdjunto[] = []) {
  const remitente = normalizarRemitente(process.env.EMAIL_FROM || process.env.SMTP_FROM);

  // 1. Intentar con Resend si está disponible
  if (process.env.RESEND_API_KEY) {
    try {
      const { data, error } = await obtenerClienteResend().emails.send({
        from: remitente,
        to: [destinatario],
        subject: asunto,
        html: cuerpoHTML,
        attachments: adjuntos,
      });

      if (!error && data?.id) {
        console.log(`[EMAIL] Correo enviado vía Resend a [${destinatario}]`);
        registrarEnBuzon(destinatario, asunto, cuerpoHTML, adjuntos.length, 'resend', data.id);
        return { ok: true, proveedor: 'resend', id: data.id };
      }
      console.warn('[EMAIL] Resend retornó error:', error?.message);
    } catch (e: any) {
      console.warn('[EMAIL] Excepción al enviar por Resend:', e?.message || e);
    }
  }

  // 2. Intentar con SMTP institucional
  const transportador = obtenerTransporteSMTP();
  if (transportador) {
    try {
      const info = await transportador.sendMail({
        from: remitente,
        to: destinatario,
        subject: asunto,
        html: cuerpoHTML,
        attachments: adjuntos.map(a => ({
          filename: a.filename,
          content: a.content,
          contentType: a.contentType,
        })),
      });

      console.log(`[EMAIL] Correo enviado vía SMTP a [${destinatario}] (ID: ${info.messageId})`);
      registrarEnBuzon(destinatario, asunto, cuerpoHTML, adjuntos.length, 'smtp', info.messageId);
      return { ok: true, proveedor: 'smtp', id: info.messageId };
    } catch (e: any) {
      console.warn('[EMAIL] Excepción al enviar por SMTP:', e?.message || e);
    }
  }

  // 3. Fallback inteligente: Buzón Virtual / Simulador Offline
  // Permite operar en entornos sin salida a internet o sin proveedor configurado
  const simId = 'buzon-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
  console.log(`[EMAIL-BUZÓN] Registrado en Buzón Virtual para [${destinatario}] (${asunto})`);
  registrarEnBuzon(destinatario, asunto, cuerpoHTML, adjuntos.length, 'buzon_virtual', simId);

  return {
    ok: true,
    proveedor: 'buzon_virtual',
    id: simId,
    simulado: true,
    mensaje: 'Correo procesado y registrado en el Buzón Virtual de SiGIC.'
  };
}

// Las plantillas viven en `compartido/correo/` (las usa también la vista previa
// del navegador). Se re-exportan acá con los nombres de siempre.
export {
  generarPlantillaInvitacion,
  asuntoInvitacion,
  generarPlantillaOTP,
  ASUNTO_CODIGO,
  generarPlantillaInvitacionEquipo,
  ASUNTO_EQUIPO,
  generarPlantillaRecuperacionContrasena,
  ASUNTO_RECUPERAR,
  generarPlantillaCierreInscripcion,
  asuntoInscripcion,
  generarPlantillaCredencialCeremonia,
  asuntoCredencial,
  generarPlantillaPrueba,
  ASUNTO_PRUEBA,
  generarPlantillaAlertaLicencia,
  asuntoAlertaLicencia,
  generarPlantillaComunicado,
} from '@/compartido/correo';
export type { DetalleCierreInscripcion, AcompananteCredencial, ParametrosCredencialCeremonia } from '@/compartido/correo';

function formatearFechaLegible(fechaStr: string) {
  if (!fechaStr) return 'Fecha a confirmar';
  try {
    const limpia = fechaStr.includes('T') ? fechaStr : `${fechaStr.trim()}T12:00:00`;
    const d = new Date(limpia);
    if (!isNaN(d.getTime())) {
      return new Intl.DateTimeFormat('es-AR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(d);
    }
  } catch {}
  return fechaStr;
}


/** Credencial PDF ejecutiva oficial de colación para presentar en portería o imprimir. */
/** Credencial PDF ejecutiva oficial con credencial principal y credenciales individuales desglosadas por familiar/padrino */
export async function generarPdfCredencial({
  nombre,
  ceremonia,
  fecha,
  lugar,
  asiento,
  acompanantes,
  invitadosDetallados,
  padrinosDocentes,
  acceso,
}: {
  nombre: string;
  ceremonia: string;
  fecha: string;
  lugar: string;
  asiento?: string | null;
  acompanantes: string[];
  invitadosDetallados?: Array<{
    nombre: string;
    asiento?: string | null;
    esPadrino?: boolean;
    ordenPadrino?: number | null;
    relacion?: string | null;
  }>;
  padrinosDocentes?: string[];
  acceso: string;
}) {
  const qrDataUrl = await QRCode.toDataURL(acceso, {
    width: 400,
    margin: 1,
    color: { dark: '#002038', light: '#ffffff' },
    errorCorrectionLevel: 'H'
  });
  const qrPrincipal = Buffer.from(qrDataUrl.split(',')[1], 'base64');
  const fechaTexto = formatearFechaLegible(fecha);

  // Buscar logo recortado o logo oficial
  let logoBuffer: Buffer | null = null;
  try {
    const posiblesRutas = [
      path.join(process.cwd(), 'codigo', 'plataforma', 'public', 'logo-escudo-recortado.png'),
      path.join(process.cwd(), 'public', 'logo-escudo-recortado.png'),
      path.join(process.cwd(), 'codigo', 'plataforma', 'public', 'logo-oficial.png'),
      path.join(process.cwd(), 'public', 'logo-oficial.png'),
    ];
    for (const r of posiblesRutas) {
      if (fs.existsSync(/*turbopackIgnore: true*/ r)) {
        logoBuffer = fs.readFileSync(/*turbopackIgnore: true*/ r);
        break;
      }
    }
  } catch (err) {}

  // Estructurar nómina completa de integrantes
  type Integrante = {
    nombre: string;
    rol: string;
    tipo: 'PADRINO_DOCENTE' | 'PADRINO_DIPLOMA' | 'FAMILIAR' | 'ACOMPANANTE';
    asiento: string;
    esPadrino: boolean;
  };

  const integrantes: Integrante[] = [];

  if (invitadosDetallados && Array.isArray(invitadosDetallados) && invitadosDetallados.length > 0) {
    invitadosDetallados.forEach((inv) => {
      let rol = 'Acompañante';
      let tipo: Integrante['tipo'] = 'ACOMPANANTE';

      if (inv.esPadrino) {
        rol = inv.ordenPadrino ? `Padrino/Madrina de Diploma (${inv.ordenPadrino}°) · Estrado` : 'Padrino/Madrina de Diploma · Estrado';
        tipo = 'PADRINO_DIPLOMA';
      } else if (inv.relacion) {
        rol = `Familiar (${inv.relacion})`;
        tipo = 'FAMILIAR';
      }

      integrantes.push({
        nombre: inv.nombre,
        rol,
        tipo,
        asiento: inv.asiento ? `Butaca ${inv.asiento}` : 'Ubicación General',
        esPadrino: Boolean(inv.esPadrino),
      });
    });
  } else if (acompanantes && Array.isArray(acompanantes)) {
    acompanantes.forEach((str) => {
      const esPad = str.toLowerCase().includes('padrino') || str.toLowerCase().includes('madrina');
      integrantes.push({
        nombre: str.split('·')[0].split('(')[0].trim(),
        rol: esPad ? 'Padrino/Madrina de Diploma' : 'Acompañante',
        tipo: esPad ? 'PADRINO_DIPLOMA' : 'ACOMPANANTE',
        asiento: str.includes('Butaca') ? str.split('Butaca')[1].split('(')[0].trim() : 'Ubicación General',
        esPadrino: esPad,
      });
    });
  }

  // Agregar padrinos docentes
  if (padrinosDocentes && Array.isArray(padrinosDocentes)) {
    padrinosDocentes.forEach((docente) => {
      integrantes.push({
        nombre: docente.startsWith('Prof.') ? docente : `Prof. ${docente}`,
        rol: 'Padrino Docente Institucional · Estrado',
        tipo: 'PADRINO_DOCENTE',
        asiento: 'Estrado Oficial Beltrán',
        esPadrino: true,
      });
    });
  }

  // Familiares y padrinos de diploma cargados por el egresado que requieren su credencial/QR individual
  // (Los docentes institucionales solo figuran a título informativo en la nómina oficial de la página 1)
  const familiaresConCredencial = integrantes.filter(it => it.tipo !== 'PADRINO_DOCENTE');

  // Pre-generar QR individuales para cada familiar/invitado cargado
  const qrsFamiliares: Buffer[] = [];
  for (let i = 0; i < familiaresConCredencial.length; i++) {
    const intItem = familiaresConCredencial[i];
    const urlIndividual = `${acceso}&invitado=${encodeURIComponent(intItem.nombre)}&asiento=${encodeURIComponent(intItem.asiento)}`;
    try {
      const dataUrl = await QRCode.toDataURL(urlIndividual, {
        width: 280,
        margin: 1,
        color: { dark: '#002038', light: '#ffffff' },
        errorCorrectionLevel: 'M',
      });
      qrsFamiliares.push(Buffer.from(dataUrl.split(',')[1], 'base64'));
    } catch {
      qrsFamiliares.push(qrPrincipal);
    }
  }

  return new Promise<Buffer>((resolve, reject) => {
    // Hoja A4 estándar: 595.28 x 841.89 puntos
    const doc = new PDFDocument({ size: 'A4', margin: 0 });
    const partes: Buffer[] = [];
    doc.on('data', (parte) => partes.push(parte));
    doc.on('end', () => resolve(Buffer.concat(partes)));
    doc.on('error', reject);

    // ==========================================
    // PÁGINA 1: CREDENCIAL PRINCIPAL Y PASE GRUPAL
    // ==========================================
    doc.rect(0, 0, 595, 842).fill('#f8fafc');

    // Header Azul Beltrán
    doc.rect(0, 0, 595, 118).fill('#002038');
    doc.rect(0, 115, 595, 3).fill('#0284c7');
    doc.circle(535, 18, 75).fillOpacity(0.08).fill('#38bdf8');
    doc.circle(580, 95, 55).fillOpacity(0.06).fill('#0284c7');
    doc.fillOpacity(1.0);

    // Caja blanca destacada para el Escudo Oficial Beltrán
    const logoX = 36;
    const logoY = 16;
    const logoBoxW = 78;
    const logoBoxH = 84;
    doc.roundedRect(logoX, logoY, logoBoxW, logoBoxH, 10).fill('#ffffff');
    doc.roundedRect(logoX, logoY, logoBoxW, logoBoxH, 10).lineWidth(1.5).strokeColor('#38bdf8').stroke();

    if (logoBuffer) {
      try {
        doc.image(logoBuffer, logoX + 11, logoY + 6, { width: 56, height: 72 });
      } catch (e) {}
    }

    // Textos institucionales del encabezado
    const tx = 126;
    doc.fillColor('#38bdf8').font('Helvetica-Bold').fontSize(9.5).text('INSTITUTO TECNOLÓGICO BELTRÁN', tx, 25, { characterSpacing: 1.1 });
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(16.5).text('CREDENCIAL DIGITAL OFICIAL & PASE GRUPAL', tx, 39);
    doc.fillColor('#94a3b8').font('Helvetica-Bold').fontSize(9).text('TECNICATURA SUPERIOR EN ANALISTA DE SISTEMAS', tx, 61, { characterSpacing: 0.6 });

    // Badge de Validación Institucional
    doc.roundedRect(tx, 76, 220, 20, 5).fill('#084370');
    doc.roundedRect(tx, 76, 220, 20, 5).lineWidth(1).strokeColor('#0284c7').stroke();
    doc.fillColor('#e0f2fe').font('Helvetica-Bold').fontSize(8).text('HABILITACIÓN OFICIAL · PASE GRUPAL AUTORIZADO', tx + 12, 82, { characterSpacing: 0.6 });

    // Tarjeta del Egresado Titular y QR Principal (y: 132 a 352)
    doc.roundedRect(36, 132, 523, 222, 12).fill('#ffffff');
    doc.roundedRect(36, 132, 523, 222, 12).lineWidth(1).strokeColor('#e2e8f0').stroke();

    // Columna Izquierda: Datos del Egresado
    doc.fillColor('#0284c7').font('Helvetica-Bold').fontSize(9).text('EGRESADO / A TITULAR DE CEREMONIA', 56, 150, { characterSpacing: 1 });
    doc.fillColor('#002038').font('Helvetica-Bold').fontSize(22).text(nombre, 56, 166, { width: 300 });

    const yInfo = 216;
    doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(8.5).text('CEREMONIA:', 56, yInfo);
    doc.fillColor('#0f172a').font('Helvetica').fontSize(9).text(ceremonia, 132, yInfo, { width: 224 });

    doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(8.5).text('FECHA Y HORA:', 56, yInfo + 25);
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9).text(fechaTexto || 'Fecha a confirmar', 132, yInfo + 25);

    doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(8.5).text('SEDE Y LUGAR:', 56, yInfo + 50);
    doc.fillColor('#0f172a').font('Helvetica').fontSize(9).text(lugar || 'Instituto Tecnológico Beltrán (Av. Belgrano 1191)', 132, yInfo + 50, { width: 224 });

    doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(8.5).text('CONVOCATORIA:', 56, yInfo + 82);
    doc.fillColor('#b45309').font('Helvetica-Bold').fontSize(8.5).text('Presentarse 45 min antes para acreditación en portería', 132, yInfo + 82);

    // Columna Derecha: QR Principal
    const qrX = 380;
    const qrY = 148;
    const qrW = 160;
    const qrH = 190;
    doc.roundedRect(qrX, qrY, qrW, qrH, 10).fill('#f8fafc');
    doc.roundedRect(qrX, qrY, qrW, qrH, 10).lineWidth(1).strokeColor('#cbd5e1').stroke();

    doc.image(qrPrincipal, qrX + 18, qrY + 12, { width: 124, height: 124 });

    doc.roundedRect(qrX + 12, qrY + 142, 136, 20, 5).fill('#002038');
    doc.fillColor('#38bdf8').font('Helvetica-Bold').fontSize(7.5).text('ESCANEAR EN PORTERÍA', qrX + 12, qrY + 148, { width: 136, align: 'center', characterSpacing: 0.5 });

    const tokenSeguridad = acceso.length > 26 ? acceso.slice(-18).toUpperCase() : acceso;
    doc.fillColor('#64748b').font('Helvetica').fontSize(6.5).text('COD: ' + tokenSeguridad, qrX + 10, qrY + 168, { width: 140, align: 'center' });

    // Tarjeta Butaca Asignada Egresado (y: 366 a 442)
    doc.roundedRect(36, 366, 523, 76, 10).fill('#f0f9ff');
    doc.roundedRect(36, 366, 523, 76, 10).lineWidth(1.2).strokeColor('#7dd3fc').stroke();

    doc.fillColor('#0284c7').font('Helvetica-Bold').fontSize(8.5).text('UBICACIÓN ASIGNADA DEL EGRESADO EN ANFITEATRO', 56, 378, { characterSpacing: 0.8 });
    const textoButacaEgresado = asiento ? `Butaca ${asiento}` : 'Ubicación General Reservada';
    doc.fillColor('#002038').font('Helvetica-Bold').fontSize(22).text(textoButacaEgresado, 56, 393);
    doc.fillColor('#334155').font('Helvetica').fontSize(8.5).text(
      asiento
        ? 'Sector Egresados Beltrán. Butaca numerada y nominada exclusivamente a tu nombre.'
        : 'Sector Egresados Beltrán. Tu butaca se confirmará en el portal o al ingresar en portería.',
      56,
      422
    );

    // Módulo de Padrinos y Acompañantes Detallados (y: 454 a 705)
    doc.roundedRect(36, 454, 523, 252, 10).fill('#ffffff');
    doc.roundedRect(36, 454, 523, 252, 10).lineWidth(1).strokeColor('#e2e8f0').stroke();

    doc.fillColor('#002038').font('Helvetica-Bold').fontSize(11).text('INTEGRANTES DEL GRUPO, PADRINOS DE DIPLOMA Y ACOMPAÑANTES', 56, 470);
    doc.fillColor('#64748b').font('Helvetica').fontSize(8.5).text('Detalle formal de personas autorizadas a ingresar y sus butacas asignadas:', 56, 485);
    doc.moveTo(56, 500).lineTo(539, 500).lineWidth(0.8).strokeColor('#e2e8f0').stroke();

    if (integrantes.length > 0) {
      let yFila = 510;
      integrantes.slice(0, 6).forEach((item, idx) => {
        const bgFila = item.esPadrino ? '#fefce8' : (idx % 2 === 0 ? '#f8fafc' : '#ffffff');
        const borderFila = item.esPadrino ? '#fef08a' : '#e2e8f0';

        doc.roundedRect(54, yFila - 2, 487, 28, 6).fill(bgFila);
        doc.roundedRect(54, yFila - 2, 487, 28, 6).lineWidth(0.8).strokeColor(borderFila).stroke();

        // Badge numérico
        doc.roundedRect(62, yFila + 2, 20, 20, 4).fill(item.esPadrino ? '#ca8a04' : '#0284c7');
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5).text(String(idx + 1), 62, yFila + 6, { width: 20, align: 'center' });

        // Nombre
        doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9.5).text(item.nombre, 90, yFila + 3, { width: 175 });

        // Rol con badge
        if (item.tipo === 'PADRINO_DIPLOMA') {
          doc.roundedRect(268, yFila + 2, 142, 20, 4).fill('#fef3c7');
          doc.fillColor('#854d0e').font('Helvetica-Bold').fontSize(7.5).text(item.rol, 272, yFila + 7, { width: 134, align: 'center' });
        } else if (item.tipo === 'PADRINO_DOCENTE') {
          doc.roundedRect(268, yFila + 2, 142, 20, 4).fill('#e0e7ff');
          doc.fillColor('#3730a3').font('Helvetica-Bold').fontSize(7.5).text(item.rol, 272, yFila + 7, { width: 134, align: 'center' });
        } else {
          doc.fillColor('#475569').font('Helvetica').fontSize(8.5).text(item.rol, 272, yFila + 7, { width: 138 });
        }

        // Asiento
        doc.roundedRect(418, yFila + 2, 115, 20, 4).fill('#002038');
        doc.fillColor('#38bdf8').font('Helvetica-Bold').fontSize(8).text(item.asiento, 418, yFila + 7, { width: 115, align: 'center' });

        yFila += 32;
      });
    } else {
      doc.fillColor('#64748b').font('Helvetica-Oblique').fontSize(9).text('Sin acompañantes ni padrinos registrados en este grupo.', 56, 520);
    }

    // Pie de Seguridad de Página 1 (y: 718 a 808)
    doc.roundedRect(36, 718, 523, 90, 8).fill('#f1f5f9');
    doc.roundedRect(36, 718, 523, 90, 8).lineWidth(1).strokeColor('#cbd5e1').stroke();

    doc.fillColor('#002038').font('Helvetica-Bold').fontSize(8.5).text('AVISO DE SEGURIDAD, PROTOCOLO Y VALIDEZ INSTITUCIONAL', 54, 729, { characterSpacing: 0.6 });
    doc.fillColor('#475569').font('Helvetica').fontSize(7.5).text(
      'Este documento oficial habilita el ingreso del egresado titular y de cada acompañante registrado.\n' +
      'En la siguiente hoja encontrará las CREDENCIALES INDIVIDUALES DESGLOSADAS para cada miembro de la familia o padrino.\n' +
      'Instituto Tecnológico Beltrán · Av. Manuel Belgrano 1191, Avellaneda · Sede Central · www.ibeltran.com.ar',
      54,
      744,
      { width: 487, lineGap: 3 }
    );

    // =========================================================================
    // PÁGINA 2+: TARJETAS / CREDENCIALES INDIVIDUALES DE FAMILIARES Y PADRINOS
    // =========================================================================
    if (familiaresConCredencial.length > 0) {
      const porPagina = 4;
      for (let p = 0; p < familiaresConCredencial.length; p += porPagina) {
        doc.addPage({ size: 'A4', margin: 0 });
        doc.rect(0, 0, 595, 842).fill('#f8fafc');

        // Header secundario superior
        doc.rect(0, 0, 595, 80).fill('#002038');
        doc.rect(0, 78, 595, 2).fill('#0284c7');

        // Escudo en header secundario
        doc.roundedRect(36, 12, 54, 56, 6).fill('#ffffff');
        if (logoBuffer) {
          try {
            doc.image(logoBuffer, 44, 16, { width: 38, height: 48 });
          } catch {}
        }

        doc.fillColor('#38bdf8').font('Helvetica-Bold').fontSize(8.5).text('INSTITUTO TECNOLÓGICO BELTRÁN', 102, 18, { characterSpacing: 1 });
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(14).text('PASE INDIVIDUAL DE ACCESO · FAMILIARES Y PADRINOS', 102, 31);
        doc.fillColor('#cbd5e1').font('Helvetica').fontSize(8).text(`Egresado Titular: ${nombre} · ${ceremonia}`, 102, 50, { width: 440 });

        // Grilla de 4 tarjetas individuales (exclusivas para familiares y acompañantes cargados)
        const grupo = familiaresConCredencial.slice(p, p + porPagina);
        const cardW = 252;
        const cardH = 320;
        const startX = 36;
        const startY = 96;
        const gapX = 19;
        const gapY = 18;

        grupo.forEach((persona, gIdx) => {
          const col = gIdx % 2;
          const row = Math.floor(gIdx / 2);
          const cX = startX + col * (cardW + gapX);
          const cY = startY + row * (cardH + gapY);

          // Fondo tarjeta
          doc.roundedRect(cX, cY, cardW, cardH, 10).fill('#ffffff');
          doc.roundedRect(cX, cY, cardW, cardH, 10).lineWidth(persona.esPadrino ? 1.5 : 1).strokeColor(persona.esPadrino ? '#ca8a04' : '#cbd5e1').stroke();

          // Header de la tarjeta individual
          const bgCardHeader = persona.esPadrino ? '#002038' : '#084370';
          doc.roundedRect(cX, cY, cardW, 46, 10).fill(bgCardHeader);
          doc.rect(cX, cY + 36, cardW, 10).fill(bgCardHeader);
          doc.rect(cX, cY + 44, cardW, 2).fill(persona.esPadrino ? '#eab308' : '#0284c7');

          doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10).text(
            persona.esPadrino ? 'PADRINO DE DIPLOMA' : 'PASE DE ACOMPAÑANTE',
            cX + 12,
            cY + 10,
            { characterSpacing: 0.5 }
          );
          doc.fillColor('#94a3b8').font('Helvetica').fontSize(7.5).text('INSTITUTO TECNOLÓGICO BELTRÁN', cX + 12, cY + 25);

          // Nombre del integrante
          doc.fillColor('#002038').font('Helvetica-Bold').fontSize(13).text(persona.nombre, cX + 12, cY + 56, { width: cardW - 24 });

          // Rol o parentesco
          doc.roundedRect(cX + 12, cY + 76, cardW - 24, 20, 4).fill(persona.esPadrino ? '#fef3c7' : '#f1f5f9');
          doc.fillColor(persona.esPadrino ? '#854d0e' : '#0369a1').font('Helvetica-Bold').fontSize(8).text(
            persona.rol,
            cX + 16,
            cY + 81,
            { width: cardW - 32, align: 'center' }
          );

          // Código QR Individual
          const qrIndiv = qrsFamiliares[p + gIdx] || qrPrincipal;
          const qrIndW = 105;
          doc.roundedRect(cX + (cardW - qrIndW) / 2, cY + 104, qrIndW, qrIndW, 8).fill('#f8fafc');
          doc.roundedRect(cX + (cardW - qrIndW) / 2, cY + 104, qrIndW, qrIndW, 8).lineWidth(1).strokeColor('#e2e8f0').stroke();
          doc.image(qrIndiv, cX + (cardW - qrIndW) / 2 + 5, cY + 109, { width: 95, height: 95 });

          // Ubicación en la tarjeta
          doc.roundedRect(cX + 12, cY + 218, cardW - 24, 42, 6).fill('#f0f9ff');
          doc.roundedRect(cX + 12, cY + 218, cardW - 24, 42, 6).lineWidth(1).strokeColor('#7dd3fc').stroke();
          doc.fillColor('#0284c7').font('Helvetica-Bold').fontSize(7).text('UBICACIÓN ASIGNADA EN SALA', cX + 18, cY + 224, { characterSpacing: 0.5 });
          doc.fillColor('#002038').font('Helvetica-Bold').fontSize(14).text(persona.asiento, cX + 18, cY + 236);

          // Microtextos de pie de tarjeta
          doc.fillColor('#64748b').font('Helvetica').fontSize(6.5).text(`Egresado: ${nombre}`, cX + 12, cY + 268, { width: cardW - 24 });
          doc.fillColor('#64748b').font('Helvetica').fontSize(6.5).text(`Fecha: ${fechaTexto || 'Colación 2026'}`, cX + 12, cY + 279, { width: cardW - 24 });
          doc.fillColor('#94a3b8').font('Helvetica-Bold').fontSize(6.5).text('PRESENTAR AL INGRESAR EN PORTERÍA', cX + 12, cY + 296, { width: cardW - 24, align: 'center' });
        });

        // Footer inferior de la página de credenciales individuales
        doc.roundedRect(36, 764, 523, 48, 6).fill('#ffffff');
        doc.roundedRect(36, 764, 523, 48, 6).lineWidth(1).strokeColor('#e2e8f0').stroke();
        doc.fillColor('#64748b').font('Helvetica').fontSize(7).text(
          'Cada pase individual puede ser recortado o exhibido directamente desde el celular por el familiar o padrino correspondiente.\n' +
          'SiGIC · Sistema de Gestión Institucional de Colaciones · Instituto Tecnológico Beltrán',
          50,
          776,
          { width: 495, align: 'center', lineGap: 3 }
        );
      }
    }

    doc.end();
  });
}
