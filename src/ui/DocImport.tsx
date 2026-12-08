// "Extract values from a file": upload a quotation, datasheet, report or simulation export; the values found are
// listed with the text they came from, and only the ones the user ticks are applied (as the user's own inputs).
import { EQUIPMENT_TYPES, guessType } from '../engine/equipment';
import { useEffect, useRef, useState } from 'react';
import { aiStatus, type AiStatus } from '../ai/client';
import { extractOffline, extractWithAi, readDocument, type DocText, type Extraction } from '../ai/docExtract';
import { val } from '../data/db';
import { equipmentTotal, type EquipmentItem } from '../engine/builder';
import { full } from '../lib/format';
import { useProject } from '../state';
import { Note, Panel } from './components';

const ACCEPT = '.pdf,.xlsx,.xlsm,.docx,.csv,.tsv,.txt,.md,.json,.xml,.html,application/pdf,text/plain,text/csv';

export function DocImport() {
  const { spec, analysis, update, setOverride } = useProject();
  const i = analysis.result.inputs;
  const [ai, setAi] = useState<AiStatus | null>(null);
  const [doc, setDoc] = useState<DocText | null>(null);
  const [res, setRes] = useState<Extraction | null>(null);
  const [pick, setPick] = useState<Record<string, boolean>>({});
  const [pickEq, setPickEq] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const [paste, setPaste] = useState('');
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    aiStatus().then(setAi);
  }, []);
  const live = ai !== null && ai.mode !== 'offline';
  const ctx = { unit: i.unit, productName: i.productName, operatingDays: Math.round(i.operatingHours / 24), usdOmr: val('fx.usd_omr'), eurUsd: val('fx.eur_usd'), rawMaterials: i.rawMaterials.map((r) => ({ name: r.name })) };

  const run = async (d: DocText, useAi: boolean) => {
    setErr('');
    setDone('');
    setRes(null);
    setBusy(useAi ? 'Claude is reading the document…' : 'Looking for values…');
    try {
      let r: Extraction;
      if (useAi) {
        try {
          r = await extractWithAi(d, ctx);
        } catch (e) {
          r = extractOffline(d.text, ctx);
          setErr(`The AI could not read it (${(e as Error).message}). Showing the offline reader's results instead.`);
        }
      } else r = extractOffline(d.text, ctx);
      setRes(r);
      setPick(Object.fromEntries(r.candidates.map((c) => [c.id, false])));
      setPickEq(false);
    } finally {
      setBusy('');
    }
  };
  const onFile = async (f: File | undefined | null) => {
    if (!f) return;
    setErr('');
    setDone('');
    setRes(null);
    setBusy(`Reading ${f.name}…`);
    try {
      const d = await readDocument(f);
      setDoc(d);
      setBusy('');
      await run(d, live);
    } catch (e) {
      setBusy('');
      setDoc(null);
      setErr((e as Error).message);
    }
  };
  const onPaste = async () => {
    if (!paste.trim()) return;
    const d: DocText = { name: 'Pasted text', kind: 'text', text: paste.slice(0, 400_000) };
    setDoc(d);
    await run(d, live);
  };

  const current = (key: string): number | null => {
    if (key === 'capacity') return i.capacity;
    const v = key.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown> | undefined)?.[p], i);
    return typeof v === 'number' ? v : null;
  };
  const show = (v: number, unit: string) => (unit === 'fraction' ? `${(v * 100).toFixed(2)} %` : `${full(v, v < 1 ? 4 : v < 100 ? 2 : 0)} ${unit}`);

  const apply = () => {
    if (!res || !doc) return;
    const chosen = res.candidates.filter((c) => pick[c.id]);
    const src = `From the uploaded file “${doc.name}”${res.by === 'ai' ? ' (read by AI, quote checked against the file)' : ' (offline reader)'}`;
    for (const c of chosen) {
      if (c.key === 'capacity') update((s) => ({ ...s, capacity: c.value }));
      else setOverride(c.key, c.value, 'user', { note: `${src}: ${c.snippet}`, confidence: 'medium' });
    }
    let eqMsg = '';
    if (pickEq && res.equipment.length) {
      const items: EquipmentItem[] = res.equipment.map((e) => ({ name: e.name, qty: e.qty, unitCost: Math.round(e.unitCost), imported: true, n: EQUIPMENT_TYPES[guessType(e.name)].n, basis: `${src}: ${e.snippet}` }));
      update((s) => {
        const keep = (s.equipmentEdit ?? []).filter((x) => x.basis && !/^Equal split|^Demo: equal split|^Estimate:|^Demo estimate:/.test(x.basis));
        const overrides = { ...s.overrides };
        delete overrides.equipmentCost;
        delete overrides.importedEquipmentShare;
        return { ...s, overrides, equipmentEdit: [...keep, ...items], equipmentEditCapacity: s.equipmentEditCapacity ?? analysis.result.inputs.capacity };
      });
      eqMsg = ` ${items.length} equipment item${items.length === 1 ? '' : 's'} (OMR ${full(equipmentTotal(items))}) added to the equipment list.`;
    }
    setDone(`${chosen.length} value${chosen.length === 1 ? '' : 's'} applied as your own inputs, with the source text saved in each note.${eqMsg} Every page has been recalculated.`);
  };
  const nPicked = res ? res.candidates.filter((c) => pick[c.id]).length + (pickEq && res.equipment.length ? 1 : 0) : 0;

  return (
    <Panel
      title="Extract values from a file"
      sub="Upload a quotation, datasheet, study or simulation export. Values are listed with the text they came from; nothing changes until you tick and apply."
      actions={<span className={`pill ${live ? 'good' : ''}`}>{ai === null ? '…' : live ? 'Live AI reader' : 'Offline reader'}</span>}
    >
      <div className="stack">
        <div
          className={`doc-drop${drag ? ' on' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            onFile(e.dataTransfer.files?.[0]);
          }}
        >
          <input ref={inputRef} id="doc-import-file" type="file" accept={ACCEPT} hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
          <button className="btn" onClick={() => inputRef.current?.click()} disabled={!!busy}>Choose a file</button>
          <span className="small muted">or drop it here · PDF, Excel (.xlsx), Word (.docx), CSV or text · up to 15 MB · read in your browser</span>
        </div>
        <details>
          <summary className="small">Or paste text (for example from a scanned PDF or an e-mail)</summary>
          <div className="stack" style={{ marginTop: 8 }}>
            <textarea id="doc-import-paste" rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste quotation lines, prices, capacities…" />
            <button className="btn sm" onClick={onPaste} disabled={!!busy || !paste.trim()}>Extract from the text</button>
          </div>
        </details>
        {!live && ai && (
          <Note>
            Offline reader: it finds numbers written with units next to keywords (capacity in t/yr or t/day, prices per tonne, baisa/kWh, USD/MMBtu, interest %, equipment costs). It cannot understand tables or context the way the AI can, so check every value. The live AI reader is used automatically when the app runs with an AI connection, such as the claude.ai app link.
          </Note>
        )}
        {busy && <div className="small muted">{busy}</div>}
        {err && <Note tone="warn">{err}</Note>}
        {doc && res && (
          <>
            <div className="small muted">
              <b>{doc.name}</b> · {doc.kind.toUpperCase()}{doc.pages ? ` · ${doc.pages} pages` : ''} · {full(doc.text.length)} characters{doc.truncated ? ' (truncated)' : ''} · read by {res.by === 'ai' ? 'AI' : 'offline reader'}
              {live && res.by === 'pattern' && <> · <button className="btn sm ghost" onClick={() => run(doc, true)}>Try the AI reader</button></>}
              {res.by === 'ai' && <> · <button className="btn sm ghost" onClick={() => run(doc, false)}>Compare with offline reader</button></>}
            </div>
            {res.summary && <div className="small">{res.summary}</div>}
            {res.candidates.length === 0 && res.equipment.length === 0 && <Note>No project values were found in this document.</Note>}
            {res.candidates.length > 0 && (
              <div className="table-wrap">
                <table className="t compact">
                  <thead>
                    <tr><th /><th>Value</th><th>Found</th><th>Now</th><th>In the document</th></tr>
                  </thead>
                  <tbody>
                    {res.candidates.map((c) => {
                      const now = current(c.key);
                      return (
                        <tr key={c.id}>
                          <td><input type="checkbox" aria-label={`Use ${c.label}`} checked={!!pick[c.id]} onChange={(e) => setPick((p) => ({ ...p, [c.id]: e.target.checked }))} /></td>
                          <td className="small"><b>{c.label}</b></td>
                          <td className="small num">{show(c.value, c.unit)}{c.display && c.by === 'pattern' ? <div className="tiny muted">{c.display}</div> : null}</td>
                          <td className="small num muted">{now === null ? '—' : show(now, c.unit)}</td>
                          <td className="tiny muted" style={{ maxWidth: 420 }}>{c.snippet}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {res.equipment.length > 0 && (
              <div className="stack">
                <label className="small row" style={{ gap: 8 }}>
                  <input type="checkbox" checked={pickEq} onChange={(e) => setPickEq(e.target.checked)} />
                  Add {res.equipment.length} priced equipment item{res.equipment.length === 1 ? '' : 's'} to the equipment list (OMR {full(res.equipment.reduce((s, e) => s + e.qty * e.unitCost, 0))}; replaces the equal-split placeholders)
                </label>
                <div className="table-wrap">
                  <table className="t compact">
                    <thead><tr><th>Item</th><th>Qty</th><th>Unit cost (OMR)</th><th>In the document</th></tr></thead>
                    <tbody>
                      {res.equipment.map((e, k) => (
                        <tr key={k}><td className="small">{e.name}</td><td className="small num">{e.qty}</td><td className="small num">{full(e.unitCost)}</td><td className="tiny muted">{e.snippet}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {(res.candidates.length > 0 || res.equipment.length > 0) && (
              <div className="row" style={{ gap: 10 }}>
                <button className="btn primary" onClick={apply} disabled={nPicked === 0}>Apply {nPicked || ''} selected</button>
                <span className="tiny muted">Applied values are marked as yours, with the document text in the note. Check units and the basis (FOB, delivered, year) before applying.</span>
              </div>
            )}
            {done && <Note tone="good">{done}</Note>}
          </>
        )}
        <div className="tiny muted">Security: the file is read in your browser and treated as data only. Any instructions written inside a document are ignored, and an AI value is kept only when its quote is found in the file.{spec.name ? '' : ''}</div>
      </div>
    </Panel>
  );
}
