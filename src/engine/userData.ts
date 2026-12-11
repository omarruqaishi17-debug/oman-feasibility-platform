// Customer data upload for the Omani economic database: read a filled-in template (CSV / Excel) or any text
// (PDF, Word, notes) and match each value to a database parameter. Nothing is applied until the user ticks it;
// applied values become new "Customer-provided" versions of the datapoints (history kept, revert any time).
import type { DataPoint } from './types';

export interface DataMatch {
  id: string; // row key
  dpId: string | null; // matched datapoint (null = not matched yet)
  value: number; // in the datapoint's unit
  raw: string; // the number as written
  text: string; // the line / row it came from
  how: 'id' | 'label' | 'keywords';
  score: number; // 0..1 match confidence
  note?: string; // conversion applied, e.g. "12 % → 0.12"
  source?: string; // source written in the row (template "source" column)
  url?: string;
  effective?: string;
}

const STOP = new Set(['the', 'of', 'and', 'for', 'in', 'to', 'a', 'an', 'on', 'per', 'by', 'from', 'with', 'or', 'rate', 'price', 'tariff', 'cost', 'estimate', 'yr', 'year', 'omr', 'usd', 'm²', 'm2', 'kwh', 'm³', 'm3', 'fraction', 'other', 'all', 'new', 'latest']);
const SYN: [RegExp, string][] = [
  [/\bcit\b|corporate (income )?tax|company tax|profit tax|income tax/gi, ' corporate income tax '],
  [/\bvat\b|value[- ]added tax/gi, ' vat '],
  [/\belectricity\b|\bpower\b|\bpower tariff\b/gi, ' electricity '],
  [/\bwater\b/gi, ' water '],
  [/\bgas\b|natural gas/gi, ' natural gas '],
  [/\bdiesel\b|\bgasoil\b/gi, ' diesel '],
  [/\bcustoms?\b|import duty|\bduty\b/gi, ' customs duty '],
  [/\binterest\b|\bloan\b|lending/gi, ' interest loan '],
  [/\bland\b|\bplot\b|\blease\b|\brent\b/gi, ' land lease rent '],
  [/\bwithholding\b|\bwht\b/gi, ' withholding tax '],
  [/\bsocial (insurance|security|protection)\b|\bspf\b|\bpasi\b/gi, ' social insurance '],
  [/\bminimum wage\b/gi, ' minimum wage '],
  [/\bexchange rate\b|\bpeg\b/gi, ' exchange rate '],
  [/\binflation\b|\bcpi\b/gi, ' inflation '],
];

export const tokens = (s: string): string[] => {
  let x = ` ${s.toLowerCase()} `;
  for (const [re, rep] of SYN) x = x.replace(re, rep);
  return [...new Set(x.replace(/[^a-z0-9؀-ۿ ]+/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w)).map((w) => w.replace(/(ies)$/, 'y').replace(/s$/, '')))];
};

/** Parse a CSV file with quotes ("a, b"), commas, semicolons or tabs. */
export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0] ?? '';
  const sep = (first.match(/\t/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? '\t' : (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let k = 0; k < text.length; k++) {
    const c = text[k];
    if (q) {
      if (c === '"' && text[k + 1] === '"') { cell += '"'; k++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[k + 1] === '\n') k++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows.map((r) => r.map((x) => x.trim()));
}

const NUM_RE = /(-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?)\s*(%|percent|bz|baisa|baiza)?/i;

/** Convert a written number to the datapoint's unit (percent → fraction, baisa → OMR). */
export function toUnit(raw: string, d: Pick<DataPoint, 'unit' | 'value'>): { value: number; note?: string } | null {
  const m = NUM_RE.exec(raw);
  if (!m) return null;
  let v = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(v)) return null;
  const tag = (m[2] ?? '').toLowerCase();
  const fractional = /fraction/.test(d.unit) || d.unit === '–' && d.value <= 1;
  if (fractional && (tag === '%' || tag === 'percent' || (v > 1 && d.value <= 1))) return { value: v / 100, note: `${v}% → ${v / 100}` };
  if (/^OMR\/(kWh|m³|L)$/.test(d.unit) && (tag.startsWith('b') || (v >= 1 && d.value < 1 && /kWh/.test(d.unit)))) return { value: v / 1000, note: `${v} baisa → ${v / 1000} OMR` };
  return { value: v };
}

/** Best datapoint for a piece of text by keywords (label + id words, with synonyms). */
export function bestMatch(text: string, dps: DataPoint[]): { dp: DataPoint; score: number } | null {
  const tt = new Set(tokens(text));
  if (!tt.size) return null;
  let best: { dp: DataPoint; score: number } | null = null;
  for (const d of dps) {
    const lt = tokens(`${d.label} ${d.id.replace(/[._]/g, ' ')}`);
    if (!lt.length) continue;
    const hit = lt.filter((w) => tt.has(w)).length;
    if (hit < Math.min(2, lt.length)) continue;
    const score = (2 * hit) / (lt.length + tt.size) + hit * 0.01; // F1 of the two word sets; more shared words win ties
    if (!best || score > best.score) best = { dp: d, score };
  }
  return best && best.score >= 0.4 ? { ...best, score: Math.min(1, best.score) } : null;
}

/** Match an uploaded table (header row + rows) or free text to database parameters. */
export function matchUserData(input: { rows?: string[][]; text?: string }, dps: DataPoint[]): DataMatch[] {
  const out: DataMatch[] = [];
  const byId = new Map(dps.map((d) => [d.id.toLowerCase(), d]));
  if (input.rows && input.rows.length) {
    const rows = input.rows;
    const hi = rows.findIndex((r) => r.some((c) => /^(id|parameter id|parameter|label|name|item)$/i.test(c.trim())));
    const head = hi >= 0 ? rows[hi].map((c) => c.toLowerCase().trim()) : [];
    const col = (...names: RegExp[]) => head.findIndex((h) => names.some((n) => n.test(h)));
    const cId = col(/^id$/, /parameter id/);
    const cLabel = col(/^(parameter|label|name|item|description)$/);
    const cYour = col(/your value|new value|my value|custom value|override/);
    const cVal = cYour >= 0 ? cYour : col(/^value$/, /^current value$/);
    const cSrc = col(/^source/);
    const cUrl = col(/^url|link/);
    const cEff = col(/effective/);
    for (const [n, r] of rows.slice(hi + 1).entries()) {
      const rawVal = cVal >= 0 ? r[cVal] ?? '' : r.find((c) => NUM_RE.test(c)) ?? '';
      if (!rawVal || !NUM_RE.test(rawVal)) continue;
      const idTxt = cId >= 0 ? (r[cId] ?? '').trim().toLowerCase() : '';
      let d = idTxt ? byId.get(idTxt) : undefined;
      let how: DataMatch['how'] = 'id';
      let score = 1;
      if (!d) {
        const m = bestMatch(cLabel >= 0 ? r[cLabel] ?? '' : r.filter((c) => !NUM_RE.test(c) || /[a-z]{3}/i.test(c)).join(' '), dps);
        if (m) { d = m.dp; how = 'label'; score = m.score; }
      }
      const conv = d ? toUnit(rawVal, d) : { value: Number(rawVal.replace(/[^\d.-]/g, '')) };
      if (!conv || !Number.isFinite(conv.value)) continue;
      // Template rows the user did not change: skip ("your value" empty or equal to the current value).
      if (d && cYour < 0 && cVal >= 0 && Math.abs(conv.value - d.value) <= 1e-12 * Math.max(1, Math.abs(d.value))) continue;
      const url = cUrl >= 0 ? (r[cUrl] ?? '').trim() : '';
      out.push({ id: `r${n}`, dpId: d?.id ?? null, value: conv.value, raw: rawVal, text: r.filter(Boolean).join(' | ').slice(0, 240), how, score, note: conv.note, source: cSrc >= 0 ? r[cSrc] || undefined : undefined, url: /^https:\/\//.test(url) ? url : undefined, effective: cEff >= 0 ? r[cEff] || undefined : undefined });
    }
    return out.filter((m) => m.dpId === null || Math.abs(m.value - (dps.find((d) => d.id === m.dpId)?.value ?? NaN)) > 1e-12 || m.how !== 'id');
  }
  const lines = (input.text ?? '').split(/\n/).map((l) => l.trim()).filter((l) => l.length > 3 && l.length < 400 && NUM_RE.test(l));
  for (const [n, line] of lines.slice(0, 2000).entries()) {
    const m = bestMatch(line, dps);
    const num = line.replace(/\b(19|20)\d{2}\b/g, ' ').match(NUM_RE); // skip years
    if (!num) continue;
    const conv = m ? toUnit(num[0], m.dp) : { value: Number(num[1].replace(/,/g, '')) };
    if (!conv || !Number.isFinite(conv.value)) continue;
    out.push({ id: `t${n}`, dpId: m?.dp.id ?? null, value: conv.value, raw: num[0].trim(), text: line.slice(0, 240), how: 'keywords', score: m?.score ?? 0, note: conv.note });
  }
  // Keep matched lines (best per datapoint) and up to 30 unmatched ones the user can assign.
  const best = new Map<string, DataMatch>();
  for (const m of out) if (m.dpId && (!best.has(m.dpId) || best.get(m.dpId)!.score < m.score)) best.set(m.dpId, m);
  return [...best.values(), ...out.filter((m) => !m.dpId).slice(0, 30)];
}

/** CSV template of the whole database, to fill in and upload. */
export function templateCsv(dps: DataPoint[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['id', 'parameter', 'category', 'unit', 'current value', 'your value', 'source', 'url', 'effective'];
  const rows = dps.map((d) => [d.id, d.label, d.category, d.unit, d.value, '', '', '', '']);
  return '﻿' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
}
