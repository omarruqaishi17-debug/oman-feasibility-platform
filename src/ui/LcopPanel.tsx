import { useMemo } from 'react';
import { lcop } from '../engine/model';
import { pct, price } from '../lib/format';
import { useProject } from '../state';
import { Calc, Eq, Panel } from './components';

/** Levelised cost of production: what each unit really costs over the plant life, compared with the price. */
export function LcopPanel({ compact }: { compact?: boolean }) {
  const { analysis } = useProject();
  const r = analysis.result;
  const i = r.inputs;
  const k = r.kpis;
  const l = useMemo(() => lcop(i), [i]);
  if (l.value === null) return null;
  const v = l.value;
  const margin = i.price - v;
  const pos = l.parts.filter((p) => p.perUnit > 0);
  const neg = l.parts.filter((p) => p.perUnit < 0);
  const gross = pos.reduce((s, p) => s + p.perUnit, 0) || 1;
  const COLORS: Record<string, string> = { capital: 'var(--chart-1)', raw: 'var(--chart-2)', utilities: 'var(--chart-3)', selling: 'var(--chart-4)', labour: '#c77d3a', fixed: 'var(--muted)' };
  return (
    <Panel
      title="Levelised cost of production (LCOP)"
      sub={`What one ${i.unit} really costs to make over the whole plant life, including paying back the investment at the ${pct(l.discountRate)} discount rate (before tax and loan).`}
    >
      <div className="lcop">
        <div className="lcop-figs">
          <div className="lcop-big">
            <span className="tiny muted">LCOP</span>
            <b>{price(v)}</b>
            <span className="small muted">OMR/{i.unit}</span>
          </div>
          <div className="lcop-cmp small">
            <div>Selling price <b>{price(i.price)}</b></div>
            <div>Minimum selling price (after tax) <b>{k.msp === null ? '—' : price(k.msp)}</b></div>
            <div className={margin >= 0 ? 'good-text' : 'bad-text'}>
              {margin >= 0 ? `Price is ${price(margin)} OMR/${i.unit} (${pct(margin / (i.price || 1), 0)}) above the LCOP` : `Price is ${price(-margin)} OMR/${i.unit} below the LCOP: every ${i.unit} sold loses money over the plant life`}
            </div>
          </div>
        </div>
        <div className="lcop-bar" role="img" aria-label="LCOP breakdown">
          {pos.map((p) => (
            <span key={p.key} style={{ width: `${(p.perUnit / gross) * 100}%`, background: COLORS[p.key] }} title={`${p.label}: ${price(p.perUnit)} OMR/${i.unit}`} />
          ))}
        </div>
        <table className="t compact">
          <tbody>
            {[...pos, ...neg].map((p) => (
              <tr key={p.key}>
                <td><i className="lcop-dot" style={{ background: COLORS[p.key] ?? 'var(--good)' }} /> {p.label}</td>
                <td className="num">{price(p.perUnit)}</td>
                <td className="num muted">{pct(p.perUnit / v, 0)}</td>
              </tr>
            ))}
            <tr><td><b>Levelised cost of production</b></td><td className="num"><b>{price(v)}</b></td><td className="num muted">OMR/{i.unit}</td></tr>
          </tbody>
        </table>
      </div>
      {!compact && (
        <Calc title="How the LCOP is calculated">
          <Eq>{`LCOP = Σ (CAPEX_t + ΔWC_t − salvage_t + OPEX_t − by-product credit_t) / (1 + r)^t
       ÷ Σ production_t × (1 + e)^t / (1 + r)^t
r = ${pct(l.discountRate, 2)} (discount rate), e = ${pct(i.priceEscalation, 1)} (yearly price escalation), t = 0 … ${i.constructionYears + i.lifetime - 1}
→ LCOP = ${price(v)} OMR/${i.unit} (a base-year price, directly comparable with today's selling price)`}</Eq>
          <p className="small">The LCOP is the constant (escalating) price at which the plant exactly recovers all its costs and earns the required return, before corporate tax and financing, the way IEA and IRENA quote levelised costs of hydrogen or electricity. The minimum selling price (MSP) is the same price after Omani corporate tax and VAT timing, so it is usually a little higher. Unit production cost on the dashboard is a single steady-state year with accounting depreciation, so it does not include the return on capital.</p>
        </Calc>
      )}
    </Panel>
  );
}
