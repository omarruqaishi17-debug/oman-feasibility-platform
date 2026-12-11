// "Use your own data" on the Omani economic database page: download the template, fill in your values
// (tax rates, tariffs, land rent, salaries …) and upload it – or upload any PDF / Word / text with values in it.
// Each value is matched to a database parameter and shown for checking; ticked values become new
// "Customer-provided" versions that every project then uses (the history is kept and can be reverted).
import { useMemo, useRef, useState } from 'react';
import { readRows } from '../ai/readTable';
import { allDatapoints, type DpVersion } from '../data/db';
import { matchUserData, parseCsv, templateCsv, toUnit, type DataMatch } from '../engine/userData';
import { full } from '../lib/format';
import { useApp } from '../state';
import { Note, Panel } from './components';

const ACCEPT = '.csv,.tsv,.xlsx,.xlsm,.pdf,.docx,.txt,.md,.json';

export function DataUpload() {
  const { dbVersions, setDbVersions } = useApp();
  const dps = useMemo(() => allDatapoints(), [dbVersions]); // eslint-disable-line react-hooks/exhaustive-deps
  const [file, setFile] = useState('');
  const [rows, setRows] = useState<DataMatch[] | null>(null);
  const [pick, setPick] = useState<Record<string, boolean>>({});
  const [src, setSrc] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const [paste, setPaste] = useState('');
  const [drag, setDrag] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const byId = useMemo(() => new Map(dps.map((d) => [d.id, d])), [dps]);

  const load = (name: string, m: DataMatch[]) => {
    setFile(name);
    setRows(m);
    setPick(Object.fromEntries(m.map((x) => [x.id, !!x.dpId && x.score >= 0.6])));
    setSrc(name);
  };
  const onFile = async (f?: File | null) => {
    if (!f) return;
    setErr('');
    setDone('');
    setBusy(`Reading ${f.name}…`);
    try {
      load(f.name, matchUserData(await readRows(f), dps));
    } catch (e) {
      setRows(null);
      setErr((e as Error).message);
    } finally {
      setBusy('');
    }
  };
  const download = () => {
    const blob = new Blob([templateCsv(dps)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'oman-database-template.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const assign = (rowId: string, dpId: string) =>
    setRows((rs) =>
      (rs ?? []).map((r) => {
        if (r.id !== rowId) return r;
        const d = byId.get(dpId);
        const conv = d ? toUnit(r.raw, d) : null;
        return { ...r, dpId: dpId || null, value: conv?.value ?? r.value, note: conv?.note, how: 'label', score: 1 };
      }),
    );
  const apply = () => {
    if (!rows) return;
    const now = new Date();
    const chosen = rows.filter((r) => pick[r.id] && r.dpId && Number.isFinite(r.value));
    const nv: DpVersion[] = chosen.map((r) => {
      const cur = byId.get(r.dpId!)!;
      const label = (r.source || src || file).trim();
      return { ...cur, value: r.value, cls: 'user', sources: r.url ? [r.url] : [], notes: `${label} – uploaded by you (“${r.text.slice(0, 120)}”)`, method: `Customer data from: ${label}`, effective: r.effective || undefined, verified: now.toISOString().slice(0, 10), versionDate: now.toISOString(), supersedes: `${cur.value}`, confidence: r.url ? 'medium' : 'low' };
    });
    setDbVersions([...dbVersions, ...nv]);
    setDone(`${nv.length} value${nv.length === 1 ? '' : 's'} saved as your own data (class “Customer-provided”). Every project now uses ${nv.length === 1 ? 'it' : 'them'}; the earlier values stay in each parameter's history.`);
    setRows(null);
  };
  const n = rows ? rows.filter((r) => pick[r.id] && r.dpId).length : 0;
  const show = (v: number, unit: string) => (/fraction/.test(unit) ? `${(v * 100).toFixed(v < 0.1 ? 2 : 1)}%` : `${full(v, Math.abs(v) < 10 && v % 1 ? 4 : v % 1 ? 2 : 0)} ${unit}`);

  return (
    <Panel title="Use your own data" sub="Have a special tax rate, a negotiated tariff, a land offer or your own salary survey? Upload it and the platform uses your values instead of the database ones, for every project. You check each value before it is used.">
      <div className="stack">
        <div className="row" style={{ gap: 10 }}>
          <button className="btn" onClick={download}>⬇ Download the data template (CSV)</button>
          <span className="small muted">Fill in the “your value” column (and the source if you have one), save, and upload it below. Percentages can be written as 12% or 0.12.</span>
        </div>
        <div
          className={`doc-drop${drag ? ' on' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files?.[0]); }}
        >
          <input ref={ref} id="data-upload-file" type="file" accept={ACCEPT} hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
          <button className="btn primary" onClick={() => ref.current?.click()} disabled={!!busy}>Upload your data</button>
          <span className="small muted">template, Excel or CSV table, PDF, Word or text · read in your browser, nothing is sent anywhere</span>
        </div>
        <details>
          <summary className="small">Or type / paste your values (one per line, e.g. “Corporate income tax 12%”)</summary>
          <div className="stack" style={{ marginTop: 8 }}>
            <textarea rows={4} aria-label="Paste your values" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'Corporate income tax 12%\nElectricity tariff 22 baisa/kWh\nSohar Freezone land lease 1.8 OMR/m2/yr'} />
            <button className="btn sm" disabled={!paste.trim()} onClick={() => { setErr(''); setDone(''); load('Typed by you', matchUserData({ text: paste }, dps)); }}>Match my values</button>
          </div>
        </details>
        {busy && <div className="small muted">{busy}</div>}
        {err && <Note tone="warn">{err}</Note>}
        {rows && (
          <>
            <div className="small muted"><b>{file}</b> · {rows.length} value{rows.length === 1 ? '' : 's'} found · {rows.filter((r) => r.dpId).length} matched to a database parameter</div>
            {rows.length === 0 && <Note>No values were found. Use the template, or write one value per line with its name (for example “VAT 5%”).</Note>}
            {rows.length > 0 && (
              <div className="table-wrap" style={{ maxHeight: 460 }}>
                <table className="t compact">
                  <thead><tr><th /><th>Database parameter</th><th className="num">Now</th><th className="num">Your value</th><th>From your file</th></tr></thead>
                  <tbody>
                    {rows.map((r) => {
                      const d = r.dpId ? byId.get(r.dpId) : undefined;
                      return (
                        <tr key={r.id}>
                          <td><input type="checkbox" aria-label="Use this value" disabled={!d} checked={!!pick[r.id] && !!d} onChange={(e) => setPick((p) => ({ ...p, [r.id]: e.target.checked }))} /></td>
                          <td className="small" style={{ minWidth: 240 }}>
                            <select aria-label="Database parameter" value={r.dpId ?? ''} onChange={(e) => { assign(r.id, e.target.value); setPick((p) => ({ ...p, [r.id]: !!e.target.value })); }}>
                              <option value="">— choose the parameter —</option>
                              {dps.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                            </select>
                            {d && r.how !== 'id' && <div className="tiny muted">matched by {r.how === 'label' ? 'name' : 'keywords'} ({Math.round(r.score * 100)}%) – check it</div>}
                          </td>
                          <td className="num small muted">{d ? show(d.value, d.unit) : '—'}</td>
                          <td className="num small"><b>{d ? show(r.value, d.unit) : r.raw}</b>{r.note && <div className="tiny muted">{r.note}</div>}</td>
                          <td className="tiny muted" style={{ maxWidth: 380 }}>{r.text}{r.source ? ` · source: ${r.source}` : ''}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {rows.length > 0 && (
              <div className="row" style={{ gap: 10 }}>
                <div className="field" style={{ minWidth: 260 }}>
                  <label>Source name for these values</label>
                  <input type="text" value={src} onChange={(e) => setSrc(e.target.value)} placeholder="e.g. Tax ruling letter 2026, OPAZ offer" />
                </div>
                <button className="btn primary" disabled={n === 0} onClick={apply}>Use {n || ''} selected value{n === 1 ? '' : 's'}</button>
              </div>
            )}
          </>
        )}
        {done && <Note tone="good">{done}</Note>}
        {dbVersions.length > 0 && <div className="tiny muted">{dbVersions.length} of your values are in use. Each one is marked “Customer-provided” in the table below and in every report.</div>}
      </div>
    </Panel>
  );
}
