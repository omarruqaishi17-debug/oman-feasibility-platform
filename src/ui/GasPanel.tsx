// Natural gas / LPG as a raw material: supply route, price, calorific value (LHV) and quantities.
import { GAS_SUPPLY, gasDetails, gasPriceFor, type GasSupply } from '../engine/gas';
import { full, qty } from '../lib/format';
import { useProject } from '../state';
import { NumInput, Panel, ProvBadge } from './components';

export default function GasPanel() {
  const { spec, analysis, update, setOverride, clearOverride } = useProject();
  const i = analysis.result.inputs;
  const g = gasDetails(i);
  const chosen: GasSupply = spec.gasSupply ?? 'pipeline';
  const choose = (s: GasSupply) => {
    if (spec.overrides.gasPriceUsd?.by === 'user') clearOverride('gasPriceUsd');
    update((o) => ({ ...o, gasSupply: s }));
  };
  const none = i.gasMMBtuPerUnit <= 0;
  return (
    <Panel
      title="Natural gas – feedstock & fuel"
      sub={none ? `This process uses no gas in the base case. If yours does (steam boiler, furnace, reformer feed), enter the gas use per ${i.unit} below.` : `${g.label} · ${qty(g.mmbtuYear)} MMBtu/yr · ${full(g.costOmrYear)} OMR/yr`}
    >
      <div className="gas-grid">
        <div>
          <div className="small muted" style={{ marginBottom: 6 }}>How the gas reaches the plant</div>
          <div className="gas-opts" role="radiogroup" aria-label="Gas supply">
            {GAS_SUPPLY.map((o) => {
              const p = gasPriceFor(o.id);
              return (
                <label key={o.id} className={`gas-opt ${chosen === o.id ? 'on' : ''}`}>
                  <input type="radio" name="gas-supply" checked={chosen === o.id} onChange={() => choose(o.id)} />
                  <span>
                    <b>{o.label}</b>
                    <span className="tiny muted">USD {p.usd.toFixed(2)}/MMBtu · {o.note}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {g.supply === 'diesel' && <div className="tiny muted" style={{ marginTop: 6 }}>This site has no confirmed gas pipeline, so heat is priced as diesel. Choose LNG or LPG if you will truck gas in.</div>}
          <div className="row" style={{ marginTop: 10, gap: 8, alignItems: 'center' }}>
            <span className="small">Gas use</span>
            <NumInput width={110} ariaLabel="Gas use per unit" value={i.gasMMBtuPerUnit} min={0} overridden={spec.overrides.gasMMBtuPerUnit?.by === 'user'} onCommit={(v) => setOverride('gasMMBtuPerUnit', v, 'user', { note: 'Customer-provided gas use' })} />
            <span className="small muted">MMBtu (HHV) per {i.unit}</span>
          </div>
        </div>
        <table className="t compact">
          <tbody>
            <tr><td>Price used</td><td className="num">USD {g.priceUsd.toFixed(2)}/MMBtu <ProvBadge prov={analysis.built.prov.gasPriceUsd} compact /></td></tr>
            <tr><td>Price per tonne of gas</td><td className="num">{full(g.priceOmrPerT)} OMR/t</td></tr>
            <tr><td>Lower heating value (LHV, net)</td><td className="num">{g.lhvMJperKg.toFixed(1)} MJ/kg</td></tr>
            <tr><td>Gas per {i.unit} of product</td><td className="num">{i.gasMMBtuPerUnit} MMBtu · {qty(g.kgPerUnit)} kg</td></tr>
            <tr><td>Gas needed per year</td><td className="num">{qty(g.mmbtuYear)} MMBtu · {qty(g.tonnesYear)} t</td></tr>
            <tr><td>Energy per year (LHV)</td><td className="num">{qty(g.gjLhvYear)} GJ</td></tr>
            {g.sm3PerDay !== null && <tr><td>Flow (≈, at 0.75 kg/Sm³)</td><td className="num">{qty(g.sm3PerDay)} Sm³/day · {g.mmscfd!.toFixed(2)} MMSCFD</td></tr>}
            <tr className="total"><td>Gas cost per year</td><td className="num">{full(g.costOmrYear)} OMR</td></tr>
          </tbody>
        </table>
      </div>
      <div className="tiny muted" style={{ marginTop: 8 }}>
        Gas in Oman is priced per MMBtu on the gross (higher heating value) basis. LHV = HHV ÷ {g.supply === 'lpg' ? '1.08' : '1.11'}; net calorific values are the IPCC 2006 defaults (natural gas 48.0, LPG 47.3 GJ/t). Density 0.75 kg/Sm³ is a typical value – use your gas analysis.
      </div>
    </Panel>
  );
}
