// Reads an equipment quotation (Excel/CSV table, PDF, Word or text) and lists the priced items:
// name, quantity, unit price and currency. Works offline (table headers and line patterns); nothing is
// applied until the user checks the list. Totals, VAT, freight and discounts are reported, not added as items.

export type Currency = 'OMR' | 'USD' | 'EUR' | 'AED' | 'SAR';
export interface QuoteItem { name: string; qty: number; unitPrice: number; total: number; text: string; tag?: string }
export interface Quotation { items: QuoteItem[]; currency: Currency | null; extras: { label: string; amount: number }[]; statedTotal?: number; supplier?: string }

/** OMR per unit of each currency. AED and SAR are pegged to the USD (3.6725 and 3.75 per USD). */
export function omrPer(c: Currency, usdOmr: number, eurUsd: number): number {
  return c === 'OMR' ? 1 : c === 'USD' ? usdOmr : c === 'EUR' ? eurUsd * usdOmr : c === 'AED' ? usdOmr / 3.6725 : usdOmr / 3.75;
}

const CUR_RE: [RegExp, Currency][] = [
  [/\b(OMR|R\.?O\.?|rials?\s+omani|omani\s+rials?)\b/i, 'OMR'],
  [/\b(USD|US\$|U\.S\.\s*dollars?|dollars?)\b|\$/i, 'USD'],
  [/\b(EUR|euros?)\b|€/i, 'EUR'],
  [/\b(AED|dirhams?)\b/i, 'AED'],
  [/\b(SAR|riyals?\s+saudi|saudi\s+riyals?)\b/i, 'SAR'],
];
export function detectCurrency(s: string): Currency | null {
  let best: { c: Currency; n: number } | null = null;
  for (const [re, c] of CUR_RE) {
    const n = (s.match(new RegExp(re.source, 'gi')) ?? []).length;
    if (n && (!best || n > best.n)) best = { c, n };
  }
  return best?.c ?? null;
}

const num = (s: string): number | null => {
  const m = /-?\d{1,3}(?:[,\s]\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?/.exec(s.replace(/[^\d.,\s-]/g, ' ').trim());
  if (!m) return null;
  const v = Number(m[0].replace(/[,\s]/g, ''));
  return Number.isFinite(v) ? v : null;
};
const EXTRA = /\b(sub-?total|grand total|total|vat|tax|freight|shipping|delivery|insurance|packing|discount|installation|commissioning|training|spares?)\b/i;
const TAG = /\b([A-Z]{1,3}-?\d{2,4}[A-Z]?)\b/;
const EQUIP = /\b(pump|compressor|blower|fan|exchanger|cooler|condenser|reboiler|heater|furnace|boiler|vessel|drum|tank|column|tower|reactor|converter|absorber|scrubber|separator|filter|dryer|drier|kiln|mill|crusher|conveyor|silo|turbine|generator|motor|electrolyser|electrolyzer|evaporator|centrifuge|extruder|mixer|agitator|press|chiller|package|skid|valve|hopper|screen|cyclone|granulator|bagging|packing machine|transformer|panel|crane|feeder|burner|ejector|membrane|unit)\b/i;

/** Structured table: find the header row and its columns. */
function fromRows(rows: string[][]): Quotation {
  const items: QuoteItem[] = [];
  const extras: Quotation['extras'] = [];
  const hi = rows.findIndex((r) => r.some((c) => /^(item|description|equipment|item description|material|particulars|scope)/i.test(c.trim())) && r.some((c) => /(qty|quantity|price|amount|total|rate|cost)/i.test(c)));
  const all = rows.map((r) => r.join(' ')).join('\n');
  let currency = detectCurrency(all);
  if (hi < 0) return { items, currency, extras };
  const head = rows[hi].map((c) => c.toLowerCase());
  const f = (re: RegExp) => head.findIndex((h) => re.test(h));
  const firstOf = (...res: RegExp[]) => { for (const re of res) { const k = f(re); if (k >= 0) return k; } return -1; };
  const cName = firstOf(/^item description/, /^description/, /^equipment/, /^particulars/, /^material/, /^scope/, /^item$/);
  const cTag = f(/^(tag|tag no|item no|no\.?|s\.? ?no)/);
  const cQty = f(/(qty|quantity|nos)/);
  const cUnit = f(/(unit (price|cost|rate)|rate|price\/unit|each|unit price)/);
  const cTot = f(/(total|amount|line total|extended)/);
  const cCur = f(/^(currency|curr)/);
  const hc = detectCurrency(rows[hi].join(' '));
  if (hc) currency = hc;
  for (const r of rows.slice(hi + 1)) {
    const name = (cName >= 0 ? r[cName] : r.find((c) => /[a-z]{3}/i.test(c))) ?? '';
    if (!name.trim()) continue;
    const qty = cQty >= 0 ? num(r[cQty] ?? '') ?? 1 : 1;
    const unit = cUnit >= 0 ? num(r[cUnit] ?? '') : null;
    const tot = cTot >= 0 ? num(r[cTot] ?? '') : null;
    if (cCur >= 0 && r[cCur]) currency = detectCurrency(r[cCur]) ?? currency;
    const line = r.filter(Boolean).join(' | ');
    if (EXTRA.test(name) && !EQUIP.test(name)) {
      const amt = tot ?? unit;
      if (amt) extras.push({ label: name.trim(), amount: amt });
      continue;
    }
    const q = qty > 0 && qty < 10000 ? qty : 1;
    const up = unit ?? (tot !== null ? tot / q : null);
    if (up === null || !(up > 0)) continue;
    items.push({ name: name.trim().slice(0, 90), qty: q, unitPrice: up, total: tot ?? up * q, text: line.slice(0, 220), tag: cTag >= 0 && TAG.test(r[cTag] ?? '') ? r[cTag].trim() : TAG.exec(name)?.[1] });
  }
  const totalRow = extras.find((e) => /grand total|^total/i.test(e.label));
  return { items, currency, extras: extras.filter((e) => e !== totalRow), statedTotal: totalRow?.amount };
}

/** Free text (PDF, Word, e-mail): a priced line has a description and one to three numbers at its end. */
function fromText(text: string): Quotation {
  const items: QuoteItem[] = [];
  const extras: Quotation['extras'] = [];
  const currency = detectCurrency(text);
  const headerSaysUnit = /unit\s*(price|rate|cost)/i.test(text);
  let statedTotal: number | undefined;
  let inTable = false;
  for (const raw of text.split(/\n/)) {
    const line = raw.replace(/\s*\|\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
    if (!line) continue;
    if (/\b(description|item)\b.*\b(qty|quantity)\b|\b(qty|quantity)\b.*\b(price|amount|total)\b/i.test(line)) {
      inTable = true;
      continue;
    }
    // numbers at the end of the line (with optional currency marks)
    const m = /^(.*?[A-Za-z][^]*?)\s+((?:(?:OMR|RO|USD|US\$|\$|EUR|€|AED|SAR)?\s?-?\d[\d,]*(?:\.\d+)?\s*(?:nos?|units?|sets?|pcs|ea)?\s*){1,3})$/i.exec(line);
    if (!m) continue;
    const desc = m[1].replace(/^\s*\d{1,3}[.)]?\s+/, '').trim();
    const nums = (m[2].match(/-?\d[\d,]*(?:\.\d+)?/g) ?? []).map((x) => Number(x.replace(/,/g, ''))).filter((v) => Number.isFinite(v));
    if (!nums.length || desc.length < 3) continue;
    if (EXTRA.test(desc) && !EQUIP.test(desc)) {
      const amt = nums[nums.length - 1];
      if (/grand total|^total\b/i.test(desc) && !/sub/i.test(desc)) statedTotal = amt;
      else if (amt > 0) extras.push({ label: desc.slice(0, 60), amount: amt });
      continue;
    }
    if (!inTable && !EQUIP.test(desc) && !TAG.test(desc)) continue;
    let qty = 1;
    let up: number;
    let total: number;
    if (nums.length >= 3) {
      const [a, b, c] = nums.slice(-3);
      if (Math.abs(a * b - c) <= Math.max(1, c * 0.01)) [qty, up, total] = [a, b, c];
      else [qty, up, total] = [1, c, c];
    } else if (nums.length === 2) {
      const [a, b] = nums;
      if (Number.isInteger(a) && a > 0 && a <= 500 && b > a) {
        qty = a;
        up = headerSaysUnit ? b : b / a;
        total = up * a;
      } else {
        up = b;
        total = b;
      }
    } else {
      up = nums[0];
      total = nums[0];
    }
    if (!(up > 0) || up < 10) continue; // ignore stray small numbers (page numbers, sizes)
    items.push({ name: desc.replace(/\s*[-–:]+\s*$/, '').slice(0, 90), qty, unitPrice: up, total, text: line.slice(0, 220), tag: TAG.exec(desc)?.[1] });
  }
  return { items: items.slice(0, 80), currency, extras: extras.slice(0, 12), statedTotal };
}

export function parseQuotation(input: { rows?: string[][]; text?: string }): Quotation {
  if (input.rows?.length) {
    const q = fromRows(input.rows);
    if (q.items.length) return q;
    return fromText(input.rows.map((r) => r.join(' | ')).join('\n'));
  }
  return fromText(input.text ?? '');
}
