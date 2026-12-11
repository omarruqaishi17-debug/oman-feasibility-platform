import { FortBand, OmanSkyline } from './ui/OmanHeritage';
import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { t } from './lib/i18n';
import { useApp, type PageId } from './state';
import { ErrorBoundary, Seg, Spinner } from './ui/components';
import { LogoLockup, LogoMark } from './ui/Logo';
import { Icon } from './ui/icons';
import { NAV, JOURNEY, groupOf, itemOf, journeyStep } from './nav';
import { decisionTone } from './pages/Dashboard';
import { omr } from './lib/format';
import ChatWidget from './ui/ChatWidget';
import NeedProject from './ui/NeedProject';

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
  validation: page(() => import('./pages/Validation')),
  reports: page(() => import('./pages/Reports')),
  saved: page(() => import('./pages/Saved')),
  settings: page(() => import('./pages/Settings')),
};

export { NAV } from './nav';

const TABS = ['home', 'dashboard', 'financial', 'reports'] as const;
/** Short labels for the global navigation bar (desktop). */
const SHORT: Record<string, string> = { Start: 'Start', 'Your result': 'Result', Money: 'Money', 'Market & location': 'Market', 'Plant design': 'Plant', 'Data & settings': 'Data' };

export default function App() {
  const { page, go, spec, analysis, analysisError, lang, setLang, theme, setTheme, ai, saved, stale } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mega, setMega] = useState<string | null>(null);
  useEffect(() => {
    if (!mega) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setMega(null);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [mega]);
  const item = itemOf(page);
  const blocked = item.needsProject && (!spec || !analysis);
  const Page = PAGES[page];
  const shown = page;
  const group = groupOf(shown);
  const step = journeyStep(shown, !!spec);
  const stepIdx = JOURNEY.findIndex((j) => j.key === step);
  const open = (id: typeof page, anchor?: string) => {
    go(id);
    setMobileOpen(false);
    setMega(null);
    if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
    else document.querySelector('.content')?.scrollTo({ top: 0 });
  };
  const megaGroup = NAV.find((g) => g.group === mega);
  return (
    <div className={`app${mobileOpen ? ' mobile-open' : ''}${mega ? ' mega-open' : ''}`}>
      <aside className="sidebar" aria-label="Navigation">
        <div className="brand">
          {lang === 'ar' ? (
            <>
              <LogoMark size={40} />
              <div className="brand-text">
                <div className="brand-name">{t('Oman Feasibility Platform')}</div>
                <div className="brand-sub">{t('AI techno-economic assessment')}</div>
              </div>
            </>
          ) : (
            <LogoLockup size={40} sub={t('AI techno-economic assessment')} />
          )}
          <button className="side-close show-mobile" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>
        {spec && analysis ? (
          <button className="side-project" onClick={() => open('dashboard')}>
            <span className="side-project-label">{t('Current project')}</span>
            <span className="side-project-name">{spec.name}</span>
            <span className="side-project-meta">
              <span className={`verdict-dot ${decisionTone(analysis.decision.cls)}`} />
              {analysis.decision.cls}
            </span>
            <span className="side-project-npv">NPV {omr(analysis.result.kpis.npv)} OMR</span>
          </button>
        ) : (
          <button className="side-project empty" onClick={() => open('home')}>
            <span className="side-project-label">{t('No project open')}</span>
            <span className="side-project-name">{t('Start with your idea')} →</span>
          </button>
        )}
        <nav className="nav">
          {NAV.map((g) => (
            <div key={g.group} className="nav-section">
              <div className="nav-group" title={t(g.hint)}>{t(g.group)}</div>
              {g.items.map((it) => (
                <button
                  key={it.id}
                  className={shown === it.id ? 'active' : ''}
                 
                  title={it.needsProject && !spec ? 'Create or open a project first' : t(it.label)}
                  aria-current={shown === it.id ? 'page' : undefined}
                  onClick={() => open(it.id)}
                >
                  <span className="nav-tile"><Icon name={it.id} size={16} /></span>
                  <span className="nav-label">{t(it.label)}</span>
                  {it.needsProject && !spec && <Icon name="lock" size={13} className="nav-lock" />}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">{t('Preliminary decision support – not an investment guarantee or approved engineering design.')}</div>
      </aside>
      <div className="scrim" onClick={() => setMobileOpen(false)} />
      <main className="main">
        <header className="gnav" onMouseLeave={() => setMega(null)}>
          <div className="gnav-bar">
            <button className="gnav-brand" onClick={() => open('home')} aria-label={t('Oman Feasibility Platform')}>
              <LogoMark size={26} />
              <span>{t('Oman Feasibility')}</span>
              <span className="gnav-brand-ar" lang="ar">جدوى عُمان</span>
            </button>
            <nav className="gnav-links" aria-label="Main">
              {NAV.map((g) => (
                <button
                  key={g.group}
                  className={`${group?.group === g.group ? 'on' : ''}${mega === g.group ? ' open' : ''}`}
                  aria-expanded={mega === g.group}
                  onMouseEnter={() => setMega(g.group)}
                  onFocus={() => setMega(g.group)}
                  onClick={() => setMega(g.group)}
                >
                  {t(SHORT[g.group] ?? g.group)}
                </button>
              ))}
            </nav>
            <div className="gnav-tools">
              {ai && (
                <span className={`pill ${ai.mode === 'offline' ? '' : 'good'}`} title={ai.detail}>
                  {ai.mode === 'artifact' ? 'AI: Claude (viewer)' : ai.mode === 'server' ? (ai.provider === 'gemini' ? 'AI: Gemini (live)' : 'AI: Claude API') : 'Offline · cited data'}
                </span>
              )}
              <Seg value={lang} onChange={setLang} options={[{ v: 'en', label: 'EN' }, { v: 'ar', label: 'ع' }]} />
              <Seg value={theme} onChange={setTheme} options={[{ v: 'light', label: '☀' }, { v: 'system', label: 'A' }, { v: 'dark', label: '☾' }]} />
            </div>
          </div>
          {megaGroup && (
            <div className="gnav-panel" role="menu">
              <div className="gnav-panel-in">
                <div className="gnav-intro">
                  <div className="gnav-kicker">{t(megaGroup.group)}</div>
                  <div className="gnav-hint">{t(megaGroup.hint)}</div>
                </div>
                <ul className="gnav-items">
                  {megaGroup.items.map((it, n) => (
                    <li key={it.id}>
                      <button role="menuitem" className={shown === it.id ? 'on' : ''} onClick={() => open(it.id)} title={it.needsProject && !spec ? 'Create or open a project first' : undefined}>
                        <span className="gnav-n">{String(n + 1).padStart(2, '0')}</span>
                        <span className="gnav-l">{t(it.label)}</span>
                        {it.needsProject && !spec ? <Icon name="lock" size={14} className="gnav-lock" /> : <span className="gnav-arrow" aria-hidden>→</span>}
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="gnav-side">
                  {spec && analysis ? (
                    <button className="gnav-proj" onClick={() => open('dashboard')}>
                      <span className="gnav-proj-k">{t('Current project')}</span>
                      <span className="gnav-proj-n">{spec.name}</span>
                      <span className="gnav-proj-m"><span className={`verdict-dot ${decisionTone(analysis.decision.cls)}`} />{analysis.decision.cls}</span>
                      <span className="gnav-proj-v">NPV {omr(analysis.result.kpis.npv)} OMR</span>
                    </button>
                  ) : (
                    <button className="gnav-proj" onClick={() => open('home')}>
                      <span className="gnav-proj-k">{t('No project open')}</span>
                      <span className="gnav-proj-n">{t('Start with your idea')} →</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </header>
        <div className="gnav-scrim" onClick={() => setMega(null)} />
        <div className="subnav">
          <div className="subnav-in">
            <span className="subnav-title">{group ? t(group.group) : t('Home & projects')}</span>
            <div className="subnav-links">
              {group?.items.map((it) => (
                <button key={it.id} className={shown === it.id ? 'on' : ''} onClick={() => open(it.id)}>{t(it.label)}</button>
              ))}
            </div>
            <div className="spacer" />
            {spec && (
              <span className="subnav-proj" title={spec.name}>
                <span className="subnav-proj-n">{spec.name}</span>
                <span className="pill">{stale ? 'Recalculating…' : saved ? t('Saved') : 'Saving…'}</span>
              </span>
            )}
          </div>
        </div>
        <header className="topbar">
          <button className="icon-btn show-mobile" onClick={() => setMobileOpen((o) => !o)} aria-label="Menu">
            <Icon name="menu" />
          </button>
          <span className="show-mobile topbar-mark"><LogoMark size={30} /></span>
          <div className="crumbs">
            {group && <span className="crumb-group hide-mobile">{t(group.group)}</span>}
            {group && <span className="crumb-sep hide-mobile">/</span>}
            <span className="title">{spec ? spec.name : t('Oman Feasibility Platform')}</span>
          </div>
          {spec && <span className="pill hide-mobile">{stale ? 'Recalculating…' : saved ? t('Saved') : 'Saving…'}</span>}
          <div className="spacer" />
          {ai && (
            <span className={`pill ${ai.mode === 'offline' ? '' : 'good'} hide-mobile`} title={ai.detail}>
              {ai.mode === 'artifact' ? 'AI: Claude (viewer)' : ai.mode === 'server' ? (ai.provider === 'gemini' ? 'AI: Gemini (live)' : 'AI: Claude API') : 'Offline mode · cited data'}
            </span>
          )}
          <Seg value={lang} onChange={setLang} options={[{ v: 'en', label: 'EN' }, { v: 'ar', label: 'ع' }]} />
          <Seg value={theme} onChange={setTheme} options={[{ v: 'light', label: '☀' }, { v: 'system', label: 'A' }, { v: 'dark', label: '☾' }]} />
        </header>
        <div className="content" onClick={() => mobileOpen && setMobileOpen(false)}>
          {spec && analysis && step && (
            <ol className="journey" aria-label={t('Your path')}>
              {JOURNEY.map((j, k) => (
                <li key={j.key} className={k < stepIdx ? 'done' : k === stepIdx ? 'on' : ''}>
                  <button onClick={() => open(j.page, j.anchor)} aria-current={k === stepIdx ? 'step' : undefined}>
                    <span className="j-n">{k < stepIdx ? <Icon name="check" size={14} /> : k + 1}</span>
                    <span className="j-l">{t(j.label)}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
          {analysisError && spec && <div className="note bad" style={{ maxWidth: 1320, margin: '0 auto 12px' }}>Model error: {analysisError}. Check the advanced inputs for invalid values.</div>}
          <ErrorBoundary resetKey={`${page}:${spec?.id ?? ''}`}>
            <Suspense fallback={<div className="empty"><Spinner /> Loading…</div>}>
              {blocked ? <NeedProject page={page} /> : <Page />}
            </Suspense>
          </ErrorBoundary>
          <footer className="site-foot">
            <OmanSkyline />
            <FortBand />
            <div className="site-foot-in">
              <div>
                <div className="site-foot-ar" lang="ar" dir="rtl">منصة جدوى عُمان · من عُمان، لعُمان</div>
                <div className="small">{t('Oman Feasibility Platform')} · built for investors in the Sultanate of Oman</div>
              </div>
              <div className="tiny muted">{t('Preliminary decision support – not an investment guarantee or approved engineering design.')}</div>
            </div>
          </footer>
        </div>
        <nav className="tabbar show-mobile" aria-label="Quick navigation">
          {TABS.map((id) => {
            const it = itemOf(id);
            return (
              <button key={id} className={shown === id ? 'on' : ''} onClick={() => open(id)}>
                <Icon name={id} size={21} />
                <span>{t({ home: 'Home', dashboard: 'Result', financial: 'Money', reports: 'Report' }[id])}</span>
              </button>
            );
          })}
          <button className={mobileOpen ? 'on' : ''} onClick={() => setMobileOpen((o) => !o)}>
            <Icon name="menu" size={21} />
            <span>{t('All pages')}</span>
          </button>
        </nav>
      </main>
      <ChatWidget />
    </div>
  );
}
