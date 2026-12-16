import { INVOICE_LOGO } from '@/lib/invoiceLogo';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';

/**
 * The factuur as a real pdf file.
 *
 * Written by hand because an invoice is one font, a few lines and a logo: the
 * pdf built-in Helvetica needs no font file and no package. Two limits follow
 * from that and are handled here: text is WinAnsi (letters outside it, such as
 * the Turkish g-breve, are written without their accent), and widths are only
 * known for the characters in the two tables below.
 */

export interface PdfInvoice {
  invoiceNumber: string;
  issueDate: string;
  orderNumber: string;
  /** When the goods were sent; null while they have not been (§ 14 Abs. 4 Nr. 6 UStG wants the delivery date). */
  deliveryDate: string | null;
  biller: { name: string; website: string; street: string; postcode: string; city: string; kvk: string | null; btw: string | null; email: string | null; phone: string | null };
  client: { name: string; street: string; postcode: string; city: string; kvk?: string | null; btw?: string | null };
  lines: { description: string; quantity: number; unitPrice: number; vatRate: number }[];
  subtotal: number;
  vat: number;
  total: number;
  paidAt: string | null;
  notes: string | null;
}

const de = MARKET.id === 'de';
const MONEY = new Intl.NumberFormat(MARKET.inLanguage, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const euro = (n: number) => (de ? `${MONEY.format(n)} €` : `€ ${MONEY.format(n)}`);
const percent = (n: number) => `${String(n).replace('.', ',')}${de ? ' ' : ''}%`;
const DATE = new Intl.DateTimeFormat(MARKET.inLanguage, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Amsterdam' });
const date = (iso: string) => DATE.format(new Date(iso));

// ---- text ----------------------------------------------------------------

/** WinAnsi codes for the characters that sit outside Latin-1. */
const WIN: Record<string, number> = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, 'Š': 0x8a, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '™': 0x99, 'š': 0x9a, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f };
const PLAIN: Record<string, string> = { 'ı': 'i', 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', '−': '-' };

function winAnsi(text: string): number[] {
  const out: number[] = [];
  for (const ch of text.normalize('NFC').replace(/\s+/g, ' ')) {
    const c = PLAIN[ch] ?? ch;
    const code = c.codePointAt(0)!;
    if ((code >= 0x20 && code < 0x7f) || (code >= 0xa0 && code <= 0xff)) out.push(code);
    else if (WIN[c]) out.push(WIN[c]);
    else {
      const base = c.normalize('NFD').charCodeAt(0);
      out.push(base >= 0x20 && base < 0x7f ? base : 0x3f);
    }
  }
  return out;
}

/** Helvetica advance widths for 0x20-0x7e, in 1/1000 em (Adobe's published metrics). */
const REGULAR = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];

/** Width in points. An accented letter is as wide as its base letter; other characters past ASCII count as 0.6 em, except the two that occur in amounts. */
function width(text: string, size: number, bold: boolean): number {
  const table = bold ? BOLD : REGULAR;
  return (winAnsi(text).reduce((w, c) => w + (c === 0x80 ? 556 : c === 0xa0 ? 278 : table[(c >= 0xc0 ? String.fromCharCode(c).normalize('NFD').charCodeAt(0) : c) - 0x20] ?? 600), 0) * size) / 1000;
}

function wrap(text: string, size: number, bold: boolean, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.trim().split(/\s+/)) {
    let rest = word;
    const next = line ? `${line} ${rest}` : rest;
    if (width(next, size, bold) <= max) { line = next; continue; }
    if (line) lines.push(line);
    // One word wider than the column: break it, so it can never run into the prices.
    while (width(rest, size, bold) > max) {
      let n = rest.length - 1;
      while (n > 1 && width(rest.slice(0, n), size, bold) > max) n--;
      lines.push(rest.slice(0, n));
      rest = rest.slice(n);
    }
    line = rest;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

// ---- page ----------------------------------------------------------------

const W = 595.28; // A4
const H = 841.89;
const M = 48;
const RIGHT = W - M;
const BOTTOM = 70;
const INK = '0.06 0.09 0.16';
const GREY = '0.39 0.45 0.55';
const ACCENT = '0.73 0.22 0.1';

class Canvas {
  pages: string[][] = [[]];
  y = H - M;
  private put(op: string) { this.pages[this.pages.length - 1].push(op); }
  text(x: number, y: number, s: string, o: { size?: number; bold?: boolean; color?: string; right?: boolean } = {}) {
    const { size = 10, bold = false, color = INK, right = false } = o;
    const left = right ? x - width(s, size, bold) : x;
    this.put(`BT ${color} rg /${bold ? 'B' : 'R'} ${size} Tf ${left.toFixed(2)} ${y.toFixed(2)} Td <${Buffer.from(winAnsi(s)).toString('hex')}> Tj ET`);
  }
  rule(y: number, color = '0.9 0.91 0.92', thick = 0.8, from = M) {
    this.put(`${color} RG ${thick} w ${from} ${y.toFixed(2)} m ${RIGHT.toFixed(2)} ${y.toFixed(2)} l S`);
  }
  logo(x: number, y: number, w: number) {
    const h = (w * INVOICE_LOGO.height) / INVOICE_LOGO.width;
    this.put(`q ${w} 0 0 ${h.toFixed(2)} ${x} ${(y - h).toFixed(2)} cm /L Do Q`);
  }
  /** Starts a new page when fewer than `need` points are left. */
  room(need: number): boolean {
    if (this.y - need >= BOTTOM) return false;
    this.pages.push([]);
    this.y = H - M;
    return true;
  }
}

const COL = { qty: 345, price: 425, vat: 465 };
/** Left edge of the labels right of the address; the German ones are longer. */
const FACTS = de ? 300 : 330;

function tableHead(c: Canvas) {
  const o = { size: 8.5, bold: true };
  c.text(M, c.y, t('inv.desc'), o);
  c.text(COL.qty, c.y, t('mail.qty'), { ...o, right: true });
  c.text(COL.price, c.y, t('inv.unit'), { ...o, right: true });
  c.text(COL.vat, c.y, t('inv.vat'), { ...o, right: true });
  c.text(RIGHT, c.y, t('inv.amount'), { ...o, right: true });
  c.rule(c.y - 6, INK, 1.2);
  c.y -= 22;
}

export function invoicePdf(inv: PdfInvoice): Buffer {
  const c = new Canvas();
  const b = inv.biller;

  c.logo(M, c.y, 200);
  c.text(RIGHT, c.y - 10, b.name, { size: 13, bold: true, right: true });
  const details = [
    b.street,
    `${b.postcode} ${b.city}`,
    de ? t('footer.netherlands') : null,
    b.kvk ? `${t('inv.kvk')} ${b.kvk}` : null,
    b.btw ? `${t('inv.vatId')} ${b.btw}` : null,
    b.email,
    b.phone,
    b.website,
  ].filter((s): s is string => Boolean(s));
  details.forEach((s, i) => c.text(RIGHT, c.y - 25 - i * 12.5, s, { size: 9, color: GREY, right: true }));
  c.y -= Math.max(80, 25 + details.length * 12.5) + 28;

  c.text(M, c.y, t('inv.title'), { size: 24, bold: true, color: ACCENT });
  c.y -= 30;

  const top = c.y;
  c.text(M, c.y, t('inv.to'), { size: 9, color: GREY });
  c.y -= 14;
  for (const s of wrap(inv.client.name, 10.5, true, 240)) { c.text(M, c.y, s, { size: 10.5, bold: true }); c.y -= 13.5; }
  for (const s of [...wrap(inv.client.street, 10, false, 240), `${inv.client.postcode} ${inv.client.city}`, ...(inv.client.kvk ? [`${t('inv.kvk')} ${inv.client.kvk}`] : []), ...(inv.client.btw ? [`${t('inv.vatId')} ${inv.client.btw}`] : [])]) { c.text(M, c.y, s); c.y -= 13.5; }

  const facts = [
    [t('inv.number'), inv.invoiceNumber],
    [t('inv.date'), date(inv.issueDate)],
    ...(de || inv.deliveryDate ? [[t('inv.delivery'), inv.deliveryDate ? date(inv.deliveryDate) : t('inv.deliveryLater')]] : []),
    [t('withdraw.orderNumber'), inv.orderNumber],
  ];
  facts.forEach(([k, v], i) => {
    c.text(FACTS, top - i * 15, k, { color: GREY });
    c.text(RIGHT, top - i * 15, v, { bold: i === 0, right: true });
  });
  c.y = Math.min(c.y, top - facts.length * 15) - 26;

  tableHead(c);
  for (const l of inv.lines) {
    const desc = wrap(l.description, 10, false, COL.qty - 45 - M);
    if (c.room(desc.length * 13 + 12)) tableHead(c);
    c.text(COL.qty, c.y, String(l.quantity), { right: true });
    c.text(COL.price, c.y, euro(l.unitPrice), { right: true });
    c.text(COL.vat, c.y, percent(l.vatRate), { right: true });
    c.text(RIGHT, c.y, euro(l.quantity * l.unitPrice), { right: true });
    for (const s of desc) { c.text(M, c.y, s); c.y -= 13; }
    c.rule(c.y + 4);
    c.y -= 11;
  }

  c.room(140);
  c.y -= 8;
  const label = de ? FACTS : COL.qty;
  c.text(label, c.y, t('inv.subtotal')); c.text(RIGHT, c.y, euro(inv.subtotal), { right: true }); c.y -= 16;
  c.text(label, c.y, `${t('inv.vat')} ${percent(inv.lines[0]?.vatRate ?? MARKET.vatRate * 100)}`); c.text(RIGHT, c.y, euro(inv.vat), { right: true }); c.y -= 8;
  c.rule(c.y, INK, 1.2, label); c.y -= 17;
  c.text(label, c.y, t('inv.total'), { size: 12, bold: true }); c.text(RIGHT, c.y, euro(inv.total), { size: 12, bold: true, right: true });
  c.y -= 38;

  c.text(M, c.y, `${inv.paidAt ? `${t('inv.paidOn')} ${date(inv.paidAt)}` : t('inv.paid')}. ${t('inv.nothingDue')}`, { bold: true });
  c.y -= 16;
  if (inv.notes) for (const s of wrap(inv.notes, 8.5, false, W - 2 * M)) { c.text(M, c.y, s, { size: 8.5, color: GREY }); c.y -= 11.5; }

  return assemble(c.pages.map((p) => p.join('\n')), `${t('inv.title')} ${inv.invoiceNumber}`, b);
}

// ---- file ----------------------------------------------------------------

function assemble(pages: string[], title: string, b: PdfInvoice['biller']): Buffer {
  const logo = Buffer.from(INVOICE_LOGO.jpegBase64, 'base64');
  const hex = (s: string) => Buffer.from(winAnsi(s)).toString('hex');
  const footer = [b.name, `${b.street}, ${b.postcode} ${b.city}${de ? `, ${t('footer.netherlands')}` : ''}`, b.kvk ? `${t('inv.kvk')} ${b.kvk}` : null, b.btw ? `${t('inv.vatId')} ${b.btw}` : null].filter(Boolean).join(' · ');
  const objects: Buffer[] = [];
  const add = (s: string, stream?: Buffer) => {
    objects.push(stream ? Buffer.concat([Buffer.from(`${s}\nstream\n`, 'latin1'), stream, Buffer.from('\nendstream', 'latin1')]) : Buffer.from(s, 'latin1'));
    return objects.length;
  };
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;

  add(`<< /Type /Catalog /Pages 2 0 R /Lang (${MARKET.inLanguage}) >>`); // 1
  add(''); // 2, filled in once the page numbers are known
  add(font('Helvetica')); // 3
  add(font('Helvetica-Bold')); // 4
  add(`<< /Type /XObject /Subtype /Image /Width ${INVOICE_LOGO.width} /Height ${INVOICE_LOGO.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.length} >>`, logo); // 5
  const info = add(`<< /Title <${hex(title)}> /Author <${hex(b.name)}> >>`); // 6

  const kids = pages.map((ops, i) => {
    const small = (x: number, s: string) => `BT ${GREY} rg /R 8 Tf ${x.toFixed(2)} 40 Td <${hex(s)}> Tj ET`;
    const number = `${i + 1} / ${pages.length}`;
    const body = Buffer.from([ops, small(M, footer), ...(pages.length > 1 ? [small(RIGHT - width(number, 8, false), number)] : [])].join('\n'), 'latin1');
    const content = add(`<< /Length ${body.length} >>`, body);
    return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /R 3 0 R /B 4 0 R >> /XObject << /L 5 0 R >> >> /Contents ${content} 0 R >>`);
  });
  objects[1] = Buffer.from(`<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] >>`, 'latin1');

  const parts: Buffer[] = [Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', 'latin1')];
  const offsets: number[] = [];
  let at = parts[0].length;
  objects.forEach((o, i) => {
    const full = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`, 'latin1'), o, Buffer.from('\nendobj\n', 'latin1')]);
    offsets.push(at);
    at += full.length;
    parts.push(full);
  });
  const xref = offsets.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('');
  parts.push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${xref}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${at}\n%%EOF\n`, 'latin1'));
  return Buffer.concat(parts);
}
