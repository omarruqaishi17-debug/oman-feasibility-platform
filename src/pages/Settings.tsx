import { DB_VERSION } from '../data/db';
import { t } from '../lib/i18n';
import { useApp } from '../state';
import { useState } from 'react';
import { geminiKeySource, setGeminiKey, testGeminiKey } from '../ai/gemini';
import { Note, PageHead, Panel, Seg, Spinner } from '../ui/components';

/** Free Google Gemini key, kept only in this browser. Switches on AI reading of live research for every project. */
function AiKey() {
  const { refreshAi } = useApp();
  const [key, setKey] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const src = geminiKeySource();
  const save = async () => {
    setBusy(true);
    setMsg('');
    setGeminiKey(key);
    try {
      const m = await testGeminiKey(AbortSignal.timeout(30_000));
      setMsg(`Key works (${m}). Live research is now on for every project.`);
      setKey('');
      refreshAi();
    } catch (e) {
      setGeminiKey('');
      setMsg(`This key did not work: ${(e as Error).message}`);
      refreshAi();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title="Live research with AI" sub="Free Google Gemini key – no server, no payment">
      <div className="stack small">
        <p>Every project is checked against live internet sources (Crossref journal articles and reports, Wikipedia) as soon as it is created. With an AI key the platform also <b>reads</b> those sources – and, if the key may use Google Search, searches the whole web – and pulls out the plant cost, prices and published returns, each with its source and a quote.</p>
        <ol>
          <li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer noopener">aistudio.google.com/apikey</a>, sign in with a Google account and press “Create API key” (free, no card).</li>
          <li>Paste it here. It is stored only in this browser and sent only to Google.</li>
        </ol>
        <div className="row" style={{ gap: 8 }}>
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={src === 'browser' ? 'A key is saved in this browser' : src === 'site' ? 'The site key is in use' : 'Paste your Gemini API key'} aria-label="Gemini API key" style={{ flex: 1 }} autoComplete="off" />
          <button className="btn primary sm" disabled={busy || !key.trim()} onClick={save}>{busy ? <Spinner /> : null} Save & test</button>
          {src === 'browser' && <button className="btn sm ghost" onClick={() => { setGeminiKey(''); setMsg('Key removed from this browser.'); refreshAi(); }}>Remove</button>}
        </div>
        {msg && <Note tone={msg.startsWith('Key works') ? 'good' : msg.startsWith('This key') ? 'bad' : undefined}>{msg}</Note>}
        <div className="tiny muted">Google Search inside the AI (“grounding”) is not part of Gemini’s free tier; on a key with billing switched on Google gives a monthly allowance of free searches. Without it the AI reads the live journal and encyclopaedia results instead. Either way every figure shows its source, and figures whose quote cannot be found in the retrieved page are marked “not verified” and cannot be applied.</div>
      </div>
    </Panel>
  );
}

export default function Settings() {
  const { lang, setLang, theme, setTheme, ai, storageMode, mcRuns, setMcRuns } = useApp();
  return (
    <div className="page">
      <PageHead title="Settings" />
      <div className="grid g2">
        <Panel title="Display">
          <div className="stack">
            <div className="field"><label>{t('Theme')}</label><Seg value={theme} onChange={setTheme} options={[{ v: 'light', label: t('Light') }, { v: 'system', label: t('System') }, { v: 'dark', label: t('Dark') }]} /></div>
            <div className="field"><label>Monte Carlo runs</label><Seg value={String(mcRuns)} onChange={(v) => setMcRuns(Number(v))} options={['300', '600', '1000', '2000'].map((v) => ({ v, label: v }))} /></div>
          </div>
        </Panel>
        <Panel title="Connections">
          <table className="t compact"><tbody>
            <tr><td>AI</td><td>{ai ? <><b>{ai.mode}</b> – {ai.detail}</> : 'checking…'}</td></tr>
            <tr><td>Live research</td><td>{ai?.mode === 'browser' ? 'on – live sources read by Gemini' : ai?.mode === 'artifact' ? (ai.research ? 'on – web search by Claude, when you press the button' : 'off – web search is not available for this Claude account') : ai?.research ? 'on – project server web search' : 'on – live journal and encyclopaedia search (add an AI key below to read them)'}</td></tr>
            <tr><td>Project storage</td><td>{storageMode === 'claude-db' ? 'Private Artifact storage (per user)' : storageMode === 'server' ? 'Project server (JSON files)' : 'Browser local storage'}</td></tr>
            <tr><td>Database version</td><td className="mono">{DB_VERSION}</td></tr>
            <tr><td>Currency</td><td>Omani rial (OMR); 1 USD = 0.3845 OMR (CBO peg)</td></tr>
          </tbody></table>
        </Panel>
      </div>
      <AiKey />
      <Panel title="Responsible use">
        <div className="stack small">
          <Note tone="warn">{t('Preliminary decision support – not an investment guarantee or approved engineering design.')}</Note>
          <p>The economics are computed by a deterministic, unit-tested engine (Peters, Timmerhaus & West factor method; discounted cash flow). AI is used only to classify ideas, propose clearly labelled assumptions, research cited values (server mode), generate scenarios and explain results. AI never computes NPV/IRR and never overwrites customer inputs.</p>
          <p>Values are classed as Official, Market, Reference, Estimate, AI or Customer. Estimates and AI values must be replaced by quotations or official data before any investment decision. Tax incentives require confirmation with the Tax Authority and the relevant zone authority.</p>
          <p>Prompt-injection safeguards: web content and uploaded text are passed to the model as data with explicit instructions to ignore embedded instructions; AI outputs are parsed as JSON, validated, clamped to plausible ranges and never executed.</p>
        </div>
      </Panel>
    </div>
  );
}
