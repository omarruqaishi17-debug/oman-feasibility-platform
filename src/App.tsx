import { lazy, Suspense, useState, type ComponentType } from 'react';
import { t } from './lib/i18n';
import { useApp, type PageId } from './state';
import { ErrorBoundary, Seg, Spinner } from './ui/components';
import { LogoMark } from './ui/Logo';
import ChatWidget from './ui/ChatWidget';

const page = (f: () => Promise<{ default: ComponentType }>) => lazy(f);
const PAGES: Record<PageId, ComponentType> = {
  home: page(() => import('./pages/Home')),
  guide: page(() => import('./pages/Guide')),
  assistant: page(() => import('./pages/Assistant')),
  dashboard: page(() => import('./pages/Dashboard')),
  market: page(() => import('./pages/Market')),
  technical: page(() => import('./pages/Technical')),
  pfd: page(() => import('./pages/Pfd')),
  layout: page(() => import('./pages/Layout')),
  locations: page(() => import('./pages/Locations')),
  renewable: page(() => import('./pages/Renewable')),
  capex: page(() => import('./pages/Capex')),
  opex: page(() => import('./pages/Opex')),
  financial: page(() => import('./pages/Financial')),
  tax: page(() => import('./pages/Tax')),
  sensitivity: page(() => import('./pages/Sensitivity')),
  recommendations: page(() => import('./pages/Recommendations')),
  database: page(() => import('./pages/Database')),
  sources: page(() => import('./pages/Sources')),
  reports: page(() => import('./pages/Reports')),
  saved: page(() => import('./pages/Saved')),
  settings: page(() => import('./pages/Settings')),
};

export const NAV: { group: string; items: { id: PageId; label: string; needsProject: boolean }[] }[] = [
  { group: 'Project', items: [
    { id: 'home', label: 'Home & projects', needsProject: false },
    { id: 'guide', label: 'Guide & glossary', needsProject: false },
    { id: 'assistant', label: 'AI project assistant', needsProject: true },
    { id: 'dashboard', label: 'Executive dashboard', needsProject: true },
  ] },
  { group: 'Analysis', items: [
    { id: 'market', label: 'Market analysis', needsProject: true },
    { id: 'locations', label: 'Location comparison', needsProject: true },
    { id: 'recommendations', label: 'AI recommendations', needsProject: true },
  ] },
  { group: 'Engineering', items: [
    { id: 'technical', label: 'Technical & engineering', needsProject: true },
    { id: 'pfd', label: 'Process flow diagram', needsProject: true },
    { id: 'layout', label: 'Plant layout & area', needsProject: true },
    { id: 'renewable', label: 'Renewable energy', needsProject: true },
  ] },
  { group: 'Economics', items: [
    { id: 'capex', label: 'Capital expenditure', needsProject: true },
    { id: 'opex', label: 'Operating expenditure', needsProject: true },
    { id: 'financial', label: 'Financial analysis', needsProject: true },
    { id: 'tax', label: 'Taxation & regulations', needsProject: true },
    { id: 'sensitivity', label: 'Sensitivity & risk', needsProject: true },
  ] },
  { group: 'Data', items: [
    { id: 'database', label: 'Omani economic database', needsProject: false },
    { id: 'sources', label: 'Sources & verification', needsProject: false },
  ] },
  { group: 'Output', items: [
    { id: 'reports', label: 'Report generation', needsProject: true },
    { id: 'saved', label: 'Saved projects & comparison', needsProject: false },
    { id: 'settings', label: 'Settings', needsProject: false },
  ] },
];

export default function App() {
  const { page, go, spec, analysis, analysisError, lang, setLang, theme, setTheme, ai, saved, stale } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const item = NAV.flatMap((g) => g.items).find((i) => i.id === page)!;
  const blocked = item.needsProject && (!spec || !analysis);
  const Page = blocked ? PAGES.home : PAGES[page];
  let idx = 0;
  return (
    <div className={`app${mobileOpen ? ' mobile-open' : ''}`}>
      <aside className="sidebar" aria-label="Navigation">
        <div className="brand">
          <LogoMark size={38} />
          <div className="brand-text">
            <div className="brand-name">{t('Oman Feasibility Platform')}</div>
            <div className="brand-sub">{t('AI techno-economic assessment')}</div>
          </div>
        </div>
        <nav className="nav">
          {NAV.map((g) => (
            <div key={g.group} style={{ display: 'contents' }}>
              <div className="nav-group">{t(g.group)}</div>
              {g.items.map((it) => {
                idx++;
                return (
                  <button
                    key={it.id}
                    className={page === it.id ? 'active' : ''}
                    disabled={it.needsProject && !spec}
                    title={it.needsProject && !spec ? 'Create or open a project first' : t(it.label)}
                    onClick={() => {
                      go(it.id);
                      setMobileOpen(false);
                    }}
                  >
                    <span className="idx">{String(idx).padStart(2, '0')}</span>
                    <span className="nav-label">{t(it.label)}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="tiny muted" style={{ padding: '10px 14px', marginTop: 'auto', borderTop: '1px solid var(--border)' }}>
          {t('Preliminary decision support – not an investment guarantee or approved engineering design.')}
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button className="btn sm show-mobile" onClick={() => setMobileOpen((o) => !o)} aria-label="Menu">
            ☰
          </button>
          <span className="show-mobile topbar-mark"><LogoMark size={28} /></span>
          <div className="title">{spec ? spec.name : t('Oman Feasibility Platform')}</div>
          {spec && <span className="pill hide-mobile">{stale ? 'Recalculating…' : saved ? t('Saved') : 'Saving…'}</span>}
          <div className="spacer" />
          {ai && (
            <span className={`pill ${ai.mode === 'offline' ? 'warn' : 'good'} hide-mobile`} title={ai.detail}>
              AI: {ai.mode === 'artifact' ? 'Claude (viewer)' : ai.mode === 'server' ? 'Claude API' : 'offline'}
            </span>
          )}
          <Seg value={lang} onChange={setLang} options={[{ v: 'en', label: 'EN' }, { v: 'ar', label: 'ع' }]} />
          <Seg value={theme} onChange={setTheme} options={[{ v: 'light', label: '☀' }, { v: 'system', label: 'A' }, { v: 'dark', label: '☾' }]} />
        </header>
        <div className="content" onClick={() => mobileOpen && setMobileOpen(false)}>
          {analysisError && spec && <div className="note bad" style={{ maxWidth: 1320, margin: '0 auto 12px' }}>Model error: {analysisError}. Check the advanced inputs for invalid values.</div>}
          <ErrorBoundary resetKey={`${page}:${spec?.id ?? ''}`}>
            <Suspense fallback={<div className="empty"><Spinner /> Loading…</div>}>
              <Page />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
      <ChatWidget />
    </div>
  );
}
