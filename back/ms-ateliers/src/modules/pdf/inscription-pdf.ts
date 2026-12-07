import { createWriteStream, existsSync, renameSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';

const inFlightPdfs = new Map<string, Promise<void>>();

export async function waitForPdf(filePath: string): Promise<void> {
  const pending = inFlightPdfs.get(filePath);
  if (pending) {
    try {
      await pending;
    } catch {
      // ignore; caller will check existsSync / regenerate
    }
  }
}

const LOGO_PATH = join(process.cwd(), 'assets', 'dose-dart-logo.jpeg');

const COLORS = {
  pageBg: '#f7f9f6',
  teal: '#2d7f83',
  tealDark: '#18363b',
  gold: '#e3a425',
  goldLight: '#f2c75f',
  muted: '#495d62',
  card: '#ffffff',
  line: '#d8e3e4',
};

export type InscriptionPdfKind = 'event' | 'workshop' | 'activity';

export type InscriptionPdfRecord = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  parentName?: string;
  address?: string;
  age?: number | string;
  gender?: string;
  placeCount?: number;
  notes?: string;
  status?: string;
  createdAt?: string | Date;
};

/** Texte lisible dans le PDF : pas d’emoji ni de symboles décoratifs. */
export function sanitizePdfText(value: string | number | null | undefined): string {
  return String(value ?? '')
    .normalize('NFC')
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
    .replace(/[^\p{L}\p{N}\p{M}\s.,'\-@+():/]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function displayValue(value: string | number | null | undefined, fallback: string): string {
  const cleaned = sanitizePdfText(value);
  return cleaned || fallback;
}

function formatDate(value?: string | Date): string {
  if (!value) return 'Non renseignée';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return displayValue(String(value), 'Non renseignée');
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function genderLabel(value?: string): string {
  const key = String(value ?? '').trim().toLowerCase();
  if (key === 'female' || key === 'fille' || key === 'f') {
    return 'Fille';
  }
  if (key === 'male' || key === 'garçon' || key === 'garcon' || key === 'm') {
    return 'Garçon';
  }
  return 'Non renseigné';
}

function kindLabel(kind: InscriptionPdfKind): string {
  if (kind === 'event') return 'Événement';
  if (kind === 'activity') return 'Activité';
  return 'Atelier';
}

type PdfDoc = InstanceType<typeof PDFDocument>;

function drawLogoBadge(doc: PdfDoc, x: number, y: number, size: number): boolean {
  if (!existsSync(LOGO_PATH)) {
    return false;
  }

  doc.roundedRect(x, y, size, size, 12).fill(COLORS.card);

  const pad = 2;
  doc.image(LOGO_PATH, x + pad, y + pad, {
    fit: [size - pad * 2, size - pad * 2],
    align: 'center',
    valign: 'center',
  });

  return true;
}

function drawInfoRow(
  doc: PdfDoc,
  y: number,
  label: string,
  value: string,
): number {
  const left = 56;
  const labelWidth = 148;
  const valueLeft = left + labelWidth;
  const pageRight = 539;

  doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORS.teal).text(label, left, y, {
    width: labelWidth,
  });
  doc.font('Helvetica').fontSize(11).fillColor(COLORS.tealDark).text(value, valueLeft, y, {
    width: pageRight - valueLeft,
  });

  return y + 26;
}

export function writeInscriptionConfirmationPdf(
  filePath: string,
  kind: InscriptionPdfKind,
  activityTitle: string,
  record: InscriptionPdfRecord,
): Promise<void> {
  const existing = inFlightPdfs.get(filePath);
  if (existing) {
    return existing;
  }

  const tmpPath = `${filePath}.${Date.now()}.tmp`;
  const task = new Promise<void>((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 0 });
    const stream = createWriteStream(tmpPath);

    const cleanup = () => {
      try {
        if (existsSync(tmpPath)) {
          unlinkSync(tmpPath);
        }
      } catch {
        // ignore cleanup error
      }
    };

    stream.on('finish', () => {
      try {
        renameSync(tmpPath, filePath);
        resolve();
      } catch (err) {
        cleanup();
        reject(err);
      }
    });
    stream.on('error', (err) => {
      cleanup();
      reject(err);
    });
    doc.on('error', (err) => {
      cleanup();
      reject(err);
    });

    doc.pipe(stream);

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;

    doc.rect(0, 0, pageWidth, pageHeight).fill(COLORS.pageBg);

    doc.rect(0, 0, pageWidth, 118).fill(COLORS.teal);
    doc.rect(0, 108, pageWidth, 10).fill(COLORS.goldLight);

    const hasLogo = drawLogoBadge(doc, 40, 15, 88);
    const brandLeft = hasLogo ? 148 : 48;

    doc.font('Helvetica-Bold').fontSize(28).fillColor('#ffffff').text('Dose d’art', brandLeft, 38);
    doc.font('Helvetica').fontSize(11).fillColor('#e8f4f4').text('Espace culturel', brandLeft, 74);

    const cardTop = 140;
    const cardHeight = 520;
    doc.roundedRect(40, cardTop, pageWidth - 80, cardHeight, 14).fill(COLORS.card);
    doc
      .roundedRect(40, cardTop, pageWidth - 80, cardHeight, 14)
      .lineWidth(1)
      .strokeColor(COLORS.line)
      .stroke();

    doc.roundedRect(56, cardTop + 18, pageWidth - 112, 46, 8).fill(COLORS.goldLight);
    doc
      .font('Helvetica-Bold')
      .fontSize(16)
      .fillColor(COLORS.tealDark)
      .text('Confirmation d’inscription', 68, cardTop + 32);

    const kindText = kindLabel(kind);
    const fullName = [record.firstName, record.lastName].filter(Boolean).join(' ').trim();
    const gender = genderLabel(record.gender);
    const title = displayValue(activityTitle, 'Non renseigné');
    const name = displayValue(fullName, 'Non renseigné');
    const phone = displayValue(record.phone, 'Non renseigné');
    const parent = displayValue(record.parentName, 'Non renseigné');
    const address = displayValue(record.address, 'Non renseignée');
    const age = displayValue(record.age, 'Non renseigné');
    const date = formatDate(record.createdAt);

    let y = cardTop + 82;
    y = drawInfoRow(doc, y, kindText, title);
    y = drawInfoRow(doc, y, 'Nom du participant', name);
    y = drawInfoRow(doc, y, 'Téléphone', phone);
    if (parent !== 'Non renseigné') {
      y = drawInfoRow(doc, y, 'Nom du parent', parent);
    }
    if (kind === 'workshop') {
      y = drawInfoRow(doc, y, 'Adresse', address);
    }
    y = drawInfoRow(doc, y, 'Âge', age);
    y = drawInfoRow(doc, y, 'Genre', gender);

    if (kind === 'event' && record.placeCount != null) {
      const places = displayValue(record.placeCount, '1');
      y = drawInfoRow(doc, y, 'Nombre de places', places);
    }

    y = drawInfoRow(doc, y, 'Date', date);

    const footerTop = cardTop + cardHeight + 18;
    doc.roundedRect(40, footerTop, pageWidth - 80, 68, 12).fill('#e8f2f2');

    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor(COLORS.teal)
      .text('Merci pour votre inscription.', 56, footerTop + 14);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor(COLORS.muted)
      .text('Présentez ce document à l’accueil lors de votre arrivée.', 56, footerTop + 34);

    doc.end();
  }).finally(() => {
    inFlightPdfs.delete(filePath);
  });

  inFlightPdfs.set(filePath, task);
  return task;
}
