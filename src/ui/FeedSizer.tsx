// Project form, step 2: size the plant from the raw material the customer has, and check that the model
// really consumes that amount at steady state.
import { useState } from 'react';
import type { ProjectSpec } from '../engine/builder';
import { capacityFromFeed, mainRawMaterialIndex, operatingDays } from '../engine/feedSizing';
import type { ModelInputs } from '../engine/types';
import { full } from '../lib/format';

export default function FeedSizer({ spec, inputs: i, range, update }: { spec: ProjectSpec; inputs: ModelInputs; range: [number, number]; update: (fn: (s: ProjectSpec) => ProjectSpec) => void }) {
  const rms = i.rawMaterials.filter((m) => m.qtyPerUnit > 0);
  const main = Math.max(0, mainRawMaterialIndex(rms));
  const [rmName, setRmName] = useState(spec.feedBasis?.rmName ?? rms[main]?.name ?? '');
  const [qty, setQty] = useState(spec.feedBasis ? String(Math.round(spec.feedBasis.perYear)) : '');
  const [per, setPer] = useState<'year' | 'day'>('year');
  if (!rms.length) return null;
  const rm = rms.find((m) => m.name === rmName) ?? rms[main];
  const days = operatingDays(i.operatingHours);
  const perYear = Number(qty) * (per === 'day' ? days : 1);
  const fs = perYear > 0 ? capacityFromFeed({ feedPerYear: perYear, rm, utilisation: i.utilisation, salesFraction: i.salesFraction, range, unit: i.unit }) : null;

  // Check against the current model: steady-state use of the chosen raw material vs the stated supply.
  const fb = spec.feedBasis;
  const fbRm = fb ? i.rawMaterials.find((m) => m.name === fb.rmName) : undefined;
  const used = fbRm ? i.capacity * i.utilisation * i.salesFraction * fbRm.qtyPerUnit : 0;
  const gap = fb && fbRm ? used / fb.perYear - 1 : 0;

  const apply = () => {
    if (!fs || !(fs.capacity > 0)) return;
    const cap = Math.round(fs.capacity);
    update((s) => ({
      ...s,
      capacity: cap,
      feedBasis: { rmName: rm.name, perYear },
      aiLog: [...s.aiLog, { at: new Date().toISOString(), task: 'capacity', summary: `Capacity sized from the customer's raw material: ${full(perYear)} ${rm.unit}/yr of ${rm.name} → ${full(cap)} ${i.unit}/yr. ${fs.warnings.join(' ')}` }],
    }));
  };

  return (
    <div className="feed-sizer">
      <div className="small"><b>Know your raw material, not the capacity?</b> Enter how much you can get and the plant is sized to use all of it.</div>
      <div className="row" style={{ gap: 6, marginTop: 6 }}>
        <input type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} placeholder="amount" aria-label="Raw material available" style={{ width: 130 }} />
        <select value={per} onChange={(e) => setPer(e.target.value as 'year' | 'day')} aria-label="Per" style={{ width: 'auto' }}>
          <option value="year">{rm.unit}/year</option>
          <option value="day">{rm.unit}/day ({days} days)</option>
        </select>
        {rms.length > 1 ? (
          <select value={rm.name} onChange={(e) => setRmName(e.target.value)} aria-label="Raw material" style={{ maxWidth: 300 }}>
            {rms.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
          </select>
        ) : <span className="small muted">of {rm.name}</span>}
        <button className="btn sm primary" disabled={!fs || !(fs.capacity > 0)} onClick={apply}>Set capacity</button>
      </div>
      {fs && (
        <div className="tiny muted" style={{ marginTop: 4 }}>
          {full(perYear)} {rm.unit}/yr ÷ ({rm.qtyPerUnit} {rm.unit}/{i.unit} × {Math.round(i.utilisation * 100)}% utilisation × {Math.round(i.salesFraction * 100)}% sold) = <b>{full(fs.capacity)} {i.unit}/yr</b> design capacity, {full(fs.productPerYear)} {i.unit}/yr sold.
          {fs.warnings.map((w) => <div key={w} style={{ color: 'var(--warn)' }}>⚠ {w}</div>)}
        </div>
      )}
      {fb && fbRm && (
        <div className={`small ${Math.abs(gap) <= 0.02 ? '' : 'warn-text'}`} style={{ marginTop: 6 }}>
          {Math.abs(gap) <= 0.02
            ? <>✓ Check: at steady state the model uses {full(used)} {fbRm.unit}/yr of {fbRm.name.split(/[(,]/)[0].trim()} – matches your supply of {full(fb.perYear)} {fbRm.unit}/yr.</>
            : <>⚠ The model now uses {full(used)} {fbRm.unit}/yr of {fbRm.name.split(/[(,]/)[0].trim()}, {gap > 0 ? 'more' : 'less'} than your supply of {full(fb.perYear)} {fbRm.unit}/yr ({(gap * 100).toFixed(0)}%), because capacity, utilisation or consumption changed. Press “Set capacity” to re-size.</>}
        </div>
      )}
    </div>
  );
}
