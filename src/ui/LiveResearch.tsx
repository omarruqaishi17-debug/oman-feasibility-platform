// Live research panel + background runner. The runner starts the research as soon as a project exists and
// again whenever the product or the capacity changes, so every project – archetype or not – is checked
// against live internet sources before the customer relies on the numbers.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { KIND_LABEL, researchProject, type Finding, type ProjectResearch } from '../ai/projectResearch';
import { TIER_LABEL } from '../ai/webSources';
import { full, omr, pct } from '../lib/format';
import { classifyByKeywords, type Template } from '../data/templates';
import type { ProjectSpec } from '../engine/builder';
import { useApp } from '../state';
import { Note, Panel, Spinner } from './components';

// ---- tiny store shared by the runner and every panel
let status = { running: false, step: '', error: '' };
const subs = new Set<() => void>();
const setStatus = (s: Partial<typeof status>) => {
  status = { ...status, ...s };
  subs.forEach((f) => f());
};
const useStatus = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => status);
let rerun = 0;
const rerunSubs = new Set<() => void>();
const requestRerun = () => {
  rerun++;
  rerunSubs.forEach((f) => f());
};

export function researchKey(templateId: string, productName: string, capacity: number) {
  return `${templateId}|${productName}|${Math.round(capacity)}`;
}

/** What to search for: the matched industry when the idea really is that industry; otherwise the customer's own
 *  words, so a totally new product is researched as itself and not as the nearest stand-in archetype. */
export function researchSubject(spec: Pick<ProjectSpec, 'idea' | 'templateId' | 'customTemplate'>, t: Template): { product: string; standIn: boolean } {
  if (spec.customTemplate) return { product: spec.customTemplate.name, standIn: false };
  const top = classifyByKeywords(spec.idea)[0];
  if (top && top.template.id === spec.templateId && top.score >= 4) return { product: t.name, standIn: false };
  const cleaned = spec.idea
    .replace(/\b(in|at|near)\s+(the\s+)?(sultanate of\s+)?(oman|sohar|duqm|salalah|muscat|sur|nizwa|ibri|rusayl|khazaen|buraimi|samail|raysut|mazunah)\b.*$/i, '')
    .replace(/[0-9][0-9,.]*\s*(t|ton|tons|tonne|tonnes|kt|mt|tpa|tpd)?\s*(\/|per)?\s*(year|yr|day|d|annum)?/gi, ' ')
    .replace(/\b(a|an|the|new|small|large|plant|factory|project|facility|unit|company|business|for|to|of|producing|produce|production|manufacturing|manufacture|make|making|setting up|set up|build|building)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { product: (cleaned || spec.idea).slice(0, 100), standIn: true };
}

/** Mounted once (App). Runs the research automatically. */
export function LiveResearchRunner() {
  const { spec, analysis, update, ai } = useApp();
  const ctl = useRef<AbortController | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    rerunSubs.add(f);
    return () => void rerunSubs.delete(f);
  }, []);
  const i = analysis?.result.inputs;
  const subject = spec && analysis ? researchSubject(spec, analysis.built.template) : null;
  const key = spec && i && subject ? researchKey(spec.templateId, subject.product, i.capacity) : '';
  const aiMode = ai?.mode ?? 'pending';
  const lastMode = spec?.liveResearch?.mode;
  const upgraded = !!spec?.liveResearch && lastMode === 'literature' && (aiMode === 'browser' || aiMode === 'server');
  // On a viewer's own Claude account every search uses their allowance, so it runs only when they press the button.
  const needed = !!spec && !!i && ai !== null && (tick > 0 || (aiMode !== 'artifact' && (spec.liveResearch?.key !== key || upgraded)));
  useEffect(() => {
    if (!needed || !spec || !analysis) return;
    const t = analysis.built.template;
    const k = analysis.result.kpis;
    const timer = setTimeout(async () => {
      ctl.current?.abort();
      const c = new AbortController();
      ctl.current = c;
      setStatus({ running: true, step: 'Starting live research…', error: '' });
      try {
        const r = await researchProject(
          {
            key,
            product: subject!.product,
            standIn: subject!.standIn ? t.name : undefined,
            idea: spec.idea,
            unit: i!.unit,
            capacity: i!.capacity,
            locationName: analysis.built.location.name,
            model: { equipmentCost: i!.equipmentCost, tci: k.tci, price: i!.price, irr: k.irr, rawMaterials: i!.rawMaterials.map((m) => ({ name: m.name, price: m.price, unit: m.unit })) },
          },
          { signal: c.signal, onStep: (step) => setStatus({ step }) },
        );
        if (c.signal.aborted) return;
        update((s) => ({ ...s, liveResearch: r, aiLog: [...s.aiLog, { at: r.at, task: 'live research', summary: `${r.docs.length} live sources, ${r.findings.filter((f) => f.verified).length} verified figures (${r.mode}). ${r.summary.slice(0, 600)}` }] }));
        setStatus({ running: false, step: '' });
      } catch (e) {
        if (c.signal.aborted) return;
        setStatus({ running: false, step: '', error: (e as Error).message });
      }
      setTick(0);
    }, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, needed, aiMode, tick]);
  return null;
}

const MODE_TEXT: Record<ProjectResearch['mode'], string> = {
  claude: 'Web search by Claude, on your account',
  google: 'Google Search, read by the AI',
  server: 'Web search through the project server',
  'literature+ai': 'Live journal and encyclopaedia search, read by the AI',
  literature: 'Live journal and encyclopaedia search (no AI reading)',
};

function money(f: Finding, v: number | null) {
  return v === null ? '—' : `${omr(v)} OMR`;
}

export function LiveResearchPanel({ compact }: { compact?: boolean }) {
  const { spec, analysis, ai, setOverride, go } = useApp();
  const st = useStatus();
  if (!spec || !analysis) return null;
  const r = spec.liveResearch;
  const i = analysis.result.inputs;
  const subject = researchSubject(spec, analysis.built.template);
  const current = r && r.key === researchKey(spec.templateId, subject.product, i.capacity);
  const viewer = ai?.mode === 'artifact';
  const aiOn = ai?.mode === 'browser' || ai?.mode === 'server' || (viewer && !!ai?.research);

  const apply = (f: Finding) => {
    const note = `Live research (${new Date(r!.at).toISOString().slice(0, 10)}): ${f.label} = ${full(f.value)} ${f.unit}${f.year ? ` (${f.year})` : ''} – ${f.sourceTitle}, ${f.url}. Quote: “${f.quote}”${f.refCapacity ? ` Rescaled from ${full(f.refCapacity)} to ${full(i.capacity)} ${i.unit}/yr with the six-tenths rule.` : ''}`;
    const extra = { note, confidence: f.tier === 'official' || f.tier === 'peer-reviewed' ? ('medium' as const) : ('low' as const), sources: [] };
    if (f.kind === 'price' && f.omr) setOverride('price', f.omr, 'ai', extra);
    else if (f.kind === 'equipment_cost' && (f.scaledOmr ?? f.omr)) setOverride('equipmentCost', (f.scaledOmr ?? f.omr)!, 'ai', { ...extra, atCapacity: i.capacity });
    else if (f.kind === 'total_investment' && (f.scaledOmr ?? f.omr)) {
      const e = i.equipmentCost * ((f.scaledOmr ?? f.omr)! / analysis.result.kpis.tci);
      setOverride('equipmentCost', e, 'ai', { ...extra, note: `${note} Converted to equipment cost with this project's ratio TCI/E.`, atCapacity: i.capacity });
    } else if (f.kind === 'raw_material_price' && f.omr) {
      const words = f.label.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3);
      const idx = i.rawMaterials.findIndex((m) => words.some((w) => m.name.toLowerCase().includes(w)));
      if (idx >= 0) setOverride(`rawMaterials.${idx}.price`, f.omr, 'ai', extra);
    }
  };
  const canApply = (f: Finding) => f.verified && ((f.kind === 'price' && !!f.omr) || ((f.kind === 'equipment_cost' || f.kind === 'total_investment') && !!(f.scaledOmr ?? f.omr)) || (f.kind === 'raw_material_price' && !!f.omr && f.modelValue !== null));

  const returns = r?.findings.filter((f) => f.verified && (f.kind === 'irr' || f.kind === 'payback')) ?? [];
  const k = analysis.result.kpis;

  return (
    <Panel
      title="Live research for this project"
      sub={r ? `${MODE_TEXT[r.mode]} · ${new Date(r.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}${current ? '' : viewer ? ' · capacity or product changed – search again' : ' · capacity or product changed – updating'}` : viewer ? 'Press the button to let Claude search the web for this product' : 'Searching the internet for this product before you rely on the numbers'}
      actions={
        <button className="btn sm" disabled={st.running} onClick={requestRerun}>
          {st.running ? <Spinner /> : null} {st.running ? 'Researching…' : viewer && !r ? 'Search with Claude' : 'Search again'}
        </button>
      }
    >
      <div className="stack small">
        {st.running && <div className="muted">{st.step}</div>}
        {st.error && <Note tone="bad">Live research failed: {st.error}</Note>}
        {!aiOn && !viewer && (
          <Note tone="warn">
            Live sources are searched without any key. To let the AI also <b>read them and pull out plant cost, prices and published returns</b>, add a free Google Gemini key once in{' '}
            <button className="linkish" onClick={() => go('settings')}>Settings</button>.
          </Note>
        )}
        {subject.standIn && (
          <Note tone="warn">
            “{subject.product}” is a new product for this platform. The research searches for it by name; the starting numbers come from the nearest industry (“{analysis.built.template.name}”) until you replace them with the figures found below or your own.
          </Note>
        )}
        {r && r.summary && <p>{r.summary}</p>}
        {r && returns.length > 0 && (
          <Note tone={k.irr !== null && returns.some((f) => f.kind === 'irr' && Math.abs(f.value - k.irr! * 100) > 10) ? 'warn' : 'good'}>
            Published studies: {returns.map((f) => `${KIND_LABEL[f.kind]} ${full(f.value)} ${f.unit}${f.year ? ` (${f.year})` : ''}`).join('; ')}. This model: IRR {pct(k.irr)}, payback {k.paybackSimple === null ? '—' : `${k.paybackSimple.toFixed(1)} yr`}. Large gaps usually come from a different price, plant cost or country – check the rows below.
          </Note>
        )}
        {r && r.findings.length > 0 && (
          <div className="table-wrap">
            <table className="t compact">
              <thead>
                <tr><th>Item</th><th>Found</th><th>At your capacity</th><th>This model</th><th>Source</th><th /></tr>
              </thead>
              <tbody>
                {r.findings.slice(0, compact ? 6 : 20).map((f, n) => (
                  <tr key={n} className={f.verified ? '' : 'muted'}>
                    <td><b>{KIND_LABEL[f.kind]}</b><div className="tiny">{f.label}</div></td>
                    <td className="mono">{full(f.value)} {f.unit}{f.year ? <div className="tiny muted">{f.year}</div> : null}</td>
                    <td className="mono">{f.kind === 'irr' || f.kind === 'payback' || f.kind === 'market' || f.kind === 'other' ? '—' : money(f, f.scaledOmr ?? f.omr)}{f.refCapacity ? <div className="tiny muted">from {full(f.refCapacity)} {i.unit}/yr</div> : null}</td>
                    <td className="mono">{f.modelValue === null ? '—' : f.kind === 'irr' ? `${f.modelValue.toFixed(1)} %` : `${omr(f.modelValue)} OMR`}{f.ratio !== null && f.kind !== 'irr' ? <div className={`tiny ${f.ratio > 1.5 || f.ratio < 0.67 ? 'bad' : 'muted'}`}>found = {f.ratio.toFixed(2)}× model</div> : null}</td>
                    <td>
                      <a href={f.url} target="_blank" rel="noreferrer noopener">{f.sourceTitle}</a>
                      <div className="tiny">{TIER_LABEL[f.tier]} · {f.verified ? (r.mode === 'claude' || r.mode === 'google' ? '✓ site found by the search – open it to confirm the number' : '✓ checked against the retrieved page') : `✗ not verified: ${f.why ?? ''}`}</div>
                      {f.quote && <div className="tiny muted">“{f.quote}”</div>}
                    </td>
                    <td>{canApply(f) ? <button className="btn sm" onClick={() => apply(f)} title="Use this value in the model (labelled AI research, with the source)">Use</button> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {r && r.findings.length === 0 && aiOn && !st.running && <div className="muted">No figure with a checkable source was found for this product. The model keeps its cited database values.</div>}
        {r && r.docs.length > 0 && (
          <details open={!aiOn && !compact}>
            <summary>{r.docs.length} live sources searched</summary>
            <ol className="tiny">
              {r.docs.map((d) => (
                <li key={d.url}>
                  <a href={d.url} target="_blank" rel="noreferrer noopener">{d.title}</a> – {d.publisher}{d.year ? `, ${d.year}` : ''} <span className="muted">({TIER_LABEL[d.tier]})</span>
                </li>
              ))}
            </ol>
          </details>
        )}
        {r && r.errors.length > 0 && <div className="tiny muted">{r.errors.join(' · ')}</div>}
        <div className="tiny muted">Values found online are never used automatically: press “Use” to put one into the model; it is then labelled “AI” with its source and quote, and costs found for another plant size are rescaled to {full(i.capacity)} {i.unit}/yr.</div>
      </div>
    </Panel>
  );
}
