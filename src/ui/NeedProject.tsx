import { useApp, type PageId } from '../state';
import { itemOf, groupOf } from '../nav';
import { DEMO_ID } from '../data/demo';
import { findTemplate } from '../data/templates';
import { t } from '../lib/i18n';
import { Panel } from './components';

/**
 * Shown when a page that needs a project is opened with no project open.
 * These pages never need the AI: every figure comes from the offline engine and the cited database,
 * so the only thing missing is a project to calculate.
 */
export default function NeedProject({ page }: { page: PageId }) {
  const { projects, setSpec, go } = useApp();
  const label = itemOf(page).label;
  const demo = projects.find((p) => p.id === DEMO_ID);
  const list = [...projects].sort((a, b) => (a.id === DEMO_ID ? -1 : b.id === DEMO_ID ? 1 : 0)).slice(0, 8);
  const openP = (p: (typeof projects)[number]) => { setSpec(p); go(page); };
  return (
    <div className="need-project">
      <Panel title={`${t(label)}: ${t('open a project first')}`}>
        <p style={{ marginTop: 0 }}>
          The {t(groupOf(page)?.group ?? '')} pages calculate from a project, and <b>they do not need the AI</b>. Every figure comes from the
          built-in calculation engine and the cited Omani database, so they work offline. No project is open yet, so there is nothing to calculate.
        </p>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
          {demo && <button className="btn primary" onClick={() => openP(demo)}>Open the demo project</button>}
          <button className="btn" onClick={() => go('home')}>Create a new project on Home</button>
          <button className="btn" onClick={() => go('saved')}>{t('Saved projects & comparison')}</button>
        </div>
        {list.length > 0 && (
          <div className="table-wrap">
            <table className="t compact">
              <thead><tr><th>{t('Project name')}</th><th className="hide-mobile">Archetype</th><th /></tr></thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td className="small hide-mobile">{p.customTemplate?.name ?? findTemplate(p.templateId)?.name ?? p.templateId}</td>
                    <td><button className="btn sm" onClick={() => openP(p)}>{t('Open')}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
