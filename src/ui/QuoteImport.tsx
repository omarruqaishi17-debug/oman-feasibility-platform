// "Upload an equipment quotation": the priced items are read from the file, shown for checking (name, qty,
// unit price, currency), and added to – or replace – the project's equipment list in one click.
import { useEffect, useRef, useState } from 'react';
import { aiStatus } from '../ai/client';
import { extractWithAi, readDocument } from '../ai/docExtract';
import { parseQuotation, omrPer, type Currency, type Quotation } from '../ai/quotation';
import { readRows } from '../ai/readTable';
import { val } from '../data/db';
import { EQUIPMENT_TYPES, guessType } from '../engine/equipment';
import type { EquipmentItem } from '../engine/builder';
import { full } from '../lib/format';
import { useProject } from '../state';
import { Note } from './components';

const ACCEPT = '.pdf,.xlsx,.xlsm,.csv,.tsv,.docx,.txt,.md';
const CURRENCIES: Currency[] = ['OMR', 'USD', 'EUR', 'AED', 'SAR'];

interface Row { use: boolean; name: string; qty: number; unitPrice: number; imported: boolean; text: string }

export function QuoteImport({ onDone }: { onDone?: () => void }) {
  const { spec, analysis, update } = useProject();
  const [file, setFile] = useState('');
  const [q, setQ] = useState<Quotation | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [cur, setCur] = useState<Currency>('USD');
  const [mode, setMode] = useState<'add' | 'replace'>('replace');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [drag, setDrag] = useState(false);
  const [live, setLive] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    aiStatus().then((s) => setLive(s.mode !== 'offline'));
  }, []);
  const usd = val('fx.usd_omr');
  const eur = val('fx.eur_usd');
  const k = omrPer(cur, usd, eur);
  const hasOwn = !!spec.equipmentEdit?.length && spec.equipmentEdit.some((x) => !/^(Equal split|Estimate:|Demo estimate:)/.test(x.basis ?? ''));

  const onFile = async (f?: File | null) => {
    if (!f) return;
    setErr('');
    setQ(null);
    setBusy(`Reading ${f.name}…`);
    try {
      let res = parseQuotation(await readRows(f));
      if (!res.items.length && live) {
        setBusy('No table found – the AI is reading the quotation…');
        const doc = await readDocument(f);
        const i = analysis.result.inputs;
        const ex = await extractWithAi(doc, { unit: i.unit, productName: i.productName, operatingDays: 330, usdOmr: usd, eurUsd: eur, rawMaterials: [] });
        res = { items: ex.equipment.map((e) => ({ name: e.name, qty: e.qty, unitPrice: e.unitCost, total: e.unitCost * e.qty, text: e.snippet })), currency: 'OMR', extras: [] };
      }
      setFile(f.name);
      setQ(res);
      setCur(res.currency ?? 'USD');
      setRows(res.items.map((it) => ({ use: true, name: it.tag && !it.name.includes(it.tag) ? `${it.tag} ${it.name}` : it.name, qty: it.qty, unitPrice: it.unitPrice, imported: (res.currency ?? 'USD') !== 'OMR', text: it.text })));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy('');
    }
  };
  const edit = (j: number, p: Partial<Row>) => setRows((rs) => rs.map((r, x) => (x === j ? { ...r, ...p } : r)));
  const chosen = rows.filter((r) => r.use && r.qty > 0 && r.unitPrice > 0);
  const totalOmr = chosen.reduce((s, r) => s + r.qty * r.unitPrice * k, 0);
  const listed = q?.statedTotal ? q.statedTotal : null;

  const apply = () => {
    const items: EquipmentItem[] = chosen.map((r) => ({
      name: r.name,
      qty: Math.round(r.qty),
      unitCost: Math.round(r.unitPrice * k),
      imported: r.imported,
      n: EQUIPMENT_TYPES[guessType(r.name)].n,
      basis: `Quotation “${file}”: ${cur} ${full(r.unitPrice, r.unitPrice < 100 ? 2 : 0)} each${cur !== 'OMR' ? ` × ${k.toFixed(4)} OMR/${cur}` : ''}`,
    }));
    update((s) => {
      const keep = mode === 'add' ? (s.equipmentEdit ?? []).filter((x) => !/^(Equal split|Estimate:|Demo estimate:)/.test(x.basis ?? '')) : [];
      const overrides = { ...s.overrides };
      delete overrides.equipmentCost;
      delete overrides.importedEquipmentShare;
      return { ...s, overrides, equipmentEdit: [...keep, ...items], equipmentEditCapacity: analysis.result.inputs.capacity };
    });
    setQ(null);
    setRows([]);
    onDone?.();
  };

  return (
    <div className="quote-import">
      <div
        className={`doc-drop${drag ? ' on' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files?.[0]); }}
      >
        <input ref={ref} id="quote-file" type="file" accept={ACCEPT} hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        <button className="btn primary" onClick={() => ref.current?.click()} disabled={!!busy}>Upload a quotation</button>
        <span className="small muted">Excel, CSV, PDF, Word or text from your supplier · every priced line becomes an equipment item with its cost</span>
      </div>
      {busy && <div className="small muted">{busy}</div>}
      {err && <Note tone="warn">{err}</Note>}
      {q && (
        <div className="stack" style={{ marginTop: 10 }}>
          <div className="row" style={{ gap: 10, alignItems: 'center' }}>
            <b className="small">{file}</b>
            <span className="small muted">{rows.length} priced item{rows.length === 1 ? '' : 's'} found</span>
            <label className="small row" style={{ gap: 6 }}>Prices are in
              <select value={cur} onChange={(e) => setCur(e.target.value as Currency)} aria-label="Quotation currency">
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            {cur !== 'OMR' && <span className="tiny muted">1 {cur} = {k.toFixed(4)} OMR{cur === 'AED' || cur === 'SAR' ? ' (USD peg)' : ''}</span>}
          </div>
          {rows.length === 0 ? (
            <Note>No priced equipment lines were found. The reader looks for a table with item, quantity and price columns, or lines ending with quantity and price. If the PDF is a scan, type the items in the list instead.</Note>
          ) : (
            <div className="table-wrap" style={{ maxHeight: 380 }}>
              <table className="t compact">
                <thead><tr><th /><th>Item</th><th className="num">Qty</th><th className="num">Unit price ({cur})</th><th className="num">Total (OMR)</th><th>Imported</th><th>Line in the quotation</th></tr></thead>
                <tbody>
                  {rows.map((r, j) => (
                    <tr key={j}>
                      <td><input type="checkbox" aria-label={`Use ${r.name}`} checked={r.use} onChange={(e) => edit(j, { use: e.target.checked })} /></td>
                      <td style={{ minWidth: 220 }}><input type="text" value={r.name} aria-label="Item name" onChange={(e) => edit(j, { name: e.target.value })} /></td>
                      <td className="num"><input type="number" style={{ width: 64 }} value={r.qty} min={0} aria-label="Quantity" onChange={(e) => edit(j, { qty: Number(e.target.value) })} /></td>
                      <td className="num"><input type="number" style={{ width: 110 }} value={r.unitPrice} min={0} aria-label="Unit price" onChange={(e) => edit(j, { unitPrice: Number(e.target.value) })} /></td>
                      <td className="num small">{full(r.qty * r.unitPrice * k)}</td>
                      <td><input type="checkbox" aria-label="Imported" checked={r.imported} onChange={(e) => edit(j, { imported: e.target.checked })} /></td>
                      <td className="tiny muted" style={{ maxWidth: 320 }}>{r.text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {(q.extras.length > 0 || listed) && (
            <div className="tiny muted">
              Also on the quotation (not added as equipment; installation, freight and contingency are already calculated from E):{' '}
              {q.extras.map((e) => `${e.label} ${full(e.amount)}`).join(' · ')}
              {listed ? `${q.extras.length ? ' · ' : ''}stated total ${full(listed)} ${cur} (items found: ${full(chosen.reduce((s, r) => s + r.qty * r.unitPrice, 0))} ${cur})` : ''}
            </div>
          )}
          {rows.length > 0 && (
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <div className="seg" role="radiogroup" aria-label="Add or replace">
                <button type="button" className={mode === 'replace' ? 'on' : ''} onClick={() => setMode('replace')}>Replace the list</button>
                <button type="button" className={mode === 'add' ? 'on' : ''} onClick={() => setMode('add')} disabled={!hasOwn} title={hasOwn ? 'Keep your items and add these' : 'You have no own items yet'}>Add to my items</button>
              </div>
              <button className="btn primary" disabled={!chosen.length} onClick={apply}>Put {chosen.length} item{chosen.length === 1 ? '' : 's'} in the equipment list (OMR {full(totalOmr)})</button>
              <button className="btn ghost sm" onClick={() => { setQ(null); setRows([]); }}>Cancel</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
