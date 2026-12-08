// "Is this business valid for the Omani market?" – verdict and reasons, at the end of the executive dashboard.
import type { FullAnalysis } from '../engine/engineering';
import { omanMarketFit, type FitStatus } from '../engine/omanFit';
import { Panel } from './components';

const PILL: Record<FitStatus, [string, string]> = { pass: ['good', '✓ yes'], warn: ['warn', '! watch'], fail: ['bad', '✗ no'], check: ['info', '? confirm'] };

export default function OmanFitPanel({ analysis }: { analysis: FullAnalysis }) {
  const f = omanMarketFit(analysis);
  const tone = f.verdict === 'valid' ? 'good' : f.verdict === 'conditional' ? 'warn' : 'bad';
  return (
    <Panel title="Is this business valid for the Omani market?" sub="Checked against Omani costs, prices, raw materials, market size, location and rules">
      <div className={`oman-fit ${tone}`} id="oman-fit">
        <div className="oman-fit-verdict">
          <span className={`pill ${tone}`}>{f.verdict === 'valid' ? '✓' : f.verdict === 'conditional' ? '!' : '✗'}</span>
          <div>
            <b>{f.headline}</b>
            <div className="small">{f.summary}</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="t compact">
            <thead>
              <tr>
                <th>What was checked</th>
                <th>Answer</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {f.criteria.map((c) => (
                <tr key={c.key}>
                  <td style={{ minWidth: 170 }}><b>{c.title}</b></td>
                  <td><span className={`pill ${PILL[c.status][0]}`} style={{ whiteSpace: 'nowrap' }}>{PILL[c.status][1]}</span></td>
                  <td className="small">{c.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="tiny muted" style={{ marginTop: 6 }}>Decision support from the model and the cited database – not an investment, legal or licensing opinion. “Confirm” items depend on the sector licence and must be checked with the ministry.</div>
      </div>
    </Panel>
  );
}
