import { useEffect, useMemo, useState } from 'react';
import { getIssueContext, getProjectReadiness, generateBrief, createChecklistSubtasks, isLive } from './api';
import { MOCK_PROJECT } from './mockData';
import './styles.css';

function Ring({ score }) {
  const r = 52, c = 2 * Math.PI * r;
  const color = score >= 85 ? '#36B37E' : score >= 60 ? '#FFAB00' : '#FF5630';
  return (
    <svg width="140" height="140" viewBox="0 0 140 140" className="ring">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#DFE1E6" strokeWidth="11" />
      <circle cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c - (c * score) / 100} transform="rotate(-90 70 70)" />
      <text x="70" y="66" textAnchor="middle" className="ring-score">{score}</text>
      <text x="70" y="86" textAnchor="middle" className="ring-sub">/ 100</text>
    </svg>
  );
}

function toneClass(tone) { return tone === 'good' ? 'tone-good' : tone === 'warn' ? 'tone-warn' : 'tone-bad'; }

function ScoreBar({ score }) {
  const color = score >= 85 ? '#36B37E' : score >= 60 ? '#FFAB00' : '#FF5630';
  return <span className="scorebar"><span style={{ width: `${score}%`, background: color }} /></span>;
}

function StatCard({ label, value, sub, danger }) {
  return (
    <div className={`stat ${danger ? 'stat-danger' : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState('board');
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [selectedKey, setSelectedKey] = useState('SHIP-151');
  const [issueCtx, setIssueCtx] = useState(null);
  const [brief, setBrief] = useState('');
  const [filter, setFilter] = useState('all');
  const [createdMsg, setCreatedMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [checked, setChecked] = useState({});

  useEffect(() => {
    (async () => {
      setLive(await isLive());
      const d = await getProjectReadiness(MOCK_PROJECT.key);
      setData(d);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!selectedKey) return;
    (async () => {
      const ctx = await getIssueContext(selectedKey);
      setIssueCtx(ctx);
      setChecked({});
      setCreatedMsg('');
    })();
  }, [selectedKey]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const issues = data.issues;
    if (filter === 'risk') return issues.filter((i) => i.readiness.score < 60 && i.statusCategory !== 'done');
    if (filter === 'stale') return issues.filter((i) => data.release.stale.some((s) => s.key === i.key));
    if (filter === 'blockers') return issues.filter((i) => (i.blockers || []).some((b) => b.status !== 'done'));
    if (filter === 'unassigned') return issues.filter((i) => !i.assignee && i.statusCategory !== 'done');
    return issues;
  }, [data, filter]);

  const onGenerateBrief = async () => {
    const { brief: b } = await generateBrief(MOCK_PROJECT.key, MOCK_PROJECT.version);
    setBrief(b);
    setTab('brief');
  };

  const onCreateSubtasks = async () => {
    if (!issueCtx) return;
    const items = issueCtx.checklist.filter((c) => !checked[c.title] && !c.done).map((c) => c.title);
    if (!items.length) { setCreatedMsg('Nothing left to create — checklist is already covered.'); return; }
    const res = await createChecklistSubtasks(issueCtx.key, items);
    setCreatedMsg(`Created ${res.count} sub-task${res.count > 1 ? 's' : ''} under ${issueCtx.key}${res.mocked ? ' (demo mode — no live Jira call)' : ''}: ${res.created.join(', ')}`);
  };

  if (loading) return <div className="loading">Loading ShipCheck…</div>;
  const r = data.release;

  return (
    <div className="app">
      <header className="header">
        <div className="brand"><span className="logo">✓</span><div><h1>ShipCheck</h1><p>Release Readiness Copilot · {MOCK_PROJECT.name} · v{MOCK_PROJECT.version}</p></div></div>
        <span className={`mode ${live ? 'mode-live' : 'mode-demo'}`}>{live ? '● Live Jira data' : '● Demo data (no tenant connected)'}</span>
      </header>

      <section className="hero">
        <div className="hero-score">
          <Ring score={r.score} />
          <div>
            <div className={`verdict ${toneClass(r.verdict.tone)}`}>{r.verdict.label}</div>
            <p className="hero-sub">Should {MOCK_PROJECT.version} ship? The score blends completion with
              blockers, staleness and missing context — every point is explainable below.</p>
            <button className="btn-primary" onClick={onGenerateBrief}>Generate release brief</button>
          </div>
        </div>
        <div className="stats">
          <StatCard label="Issues done" value={`${r.done}/${r.total}`} sub={`${r.pctDone}% complete`} />
          <StatCard label="Open blockers" value={r.openBlockers} danger={r.openBlockers > 0} sub="blocking a shippable issue" />
          <StatCard label="Stale issues" value={r.staleCount} danger={r.staleCount > 0} sub="no update in 14+ days" />
          <StatCard label="Unassigned" value={r.unassignedCount} danger={r.unassignedCount > 0} sub="open, nobody owns it" />
          <StatCard label="Unestimated" value={r.unestimatedCount} danger={r.unestimatedCount > 0} sub="open, no story points" />
          <StatCard label="No decision doc" value={r.noDocsCount} danger={r.noDocsCount > 0} sub="open, context not linked" />
        </div>
      </section>

      <nav className="tabs">
        {['board', 'issue', 'brief'].map((t) => (
          <button key={t} className={tab === t ? 'tab active' : 'tab'} onClick={() => setTab(t)}>
            {t === 'board' ? 'Release board' : t === 'issue' ? 'Issue brief' : 'Release brief'}
          </button>
        ))}
      </nav>

      {tab === 'board' && (
        <section>
          <div className="filters">
            {['all', 'risk', 'stale', 'blockers', 'unassigned'].map((f) => (
              <button key={f} className={filter === f ? 'chip active' : 'chip'} onClick={() => setFilter(f)}>
                {f === 'all' ? `All (${data.issues.length})` : f === 'risk' ? 'At risk (< 60)' : f === 'stale' ? `Stale (${r.staleCount})` : f === 'blockers' ? `Blocked (${r.openBlockers})` : `Unassigned (${r.unassignedCount})`}
              </button>
            ))}
          </div>
          <table className="table">
            <thead><tr><th>Issue</th><th>Status</th><th>Assignee</th><th>Updated</th><th>Readiness</th></tr></thead>
            <tbody>
              {filtered.map((i) => (
                <tr key={i.key} onClick={() => { setSelectedKey(i.key); setTab('issue'); }} className="row-click">
                  <td><span className="key">{i.key}</span> {i.summary}
                    {(i.blockers || []).some((b) => b.status !== 'done') && <span className="badge-blocked">blocked</span>}
                  </td>
                  <td><span className={`status st-${i.statusCategory}`}>{i.status}</span></td>
                  <td>{i.assignee || <span className="muted">— unassigned</span>}</td>
                  <td>{new Date(i.updated).toLocaleDateString()}</td>
                  <td><span className="score-num">{i.readiness.score}</span><ScoreBar score={i.readiness.score} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="empty">Nothing matches this filter. Good news.</p>}
        </section>
      )}

      {tab === 'issue' && issueCtx && (
        <section className="issue-grid">
          <div className="card">
            <label className="field-label">Issue</label>
            <select value={selectedKey} onChange={(e) => setSelectedKey(e.target.value)} className="select">
              {data.issues.map((i) => <option key={i.key} value={i.key}>{i.key} — {i.summary}</option>)}
            </select>
            <h2>{issueCtx.key} — {issueCtx.summary}</h2>
            <p className="muted">{issueCtx.description}</p>
            <div className="issue-meta">
              <span>Status: <b>{issueCtx.status}</b></span>
              <span>Type: <b>{issueCtx.type}</b></span>
              <span>Assignee: <b>{issueCtx.assignee || '—'}</b></span>
              <span>Estimate: <b>{issueCtx.estimate ?? '—'} pts</b></span>
            </div>
            <div className="verdict-row"><Ring score={issueCtx.readiness.score} />
              <div><div className={`verdict ${toneClass(issueCtx.readiness.verdict.tone)}`}>{issueCtx.readiness.verdict.label}</div>
              <p className="muted">Score for this issue alone — same rules as the release score.</p></div>
            </div>
            <h3>Why this score</h3>
            <ul className="checks">
              {issueCtx.readiness.checks.map((c) => (
                <li key={c.label} className={c.passed ? 'pass' : 'fail'}>
                  <span>{c.passed ? '✓' : '✕'}</span> <b>{c.label}</b> — {c.detail} <em>({c.points} pts)</em>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="card">
              <h3>Readiness checklist</h3>
              <ul className="checks">
                {issueCtx.checklist.map((c) => (
                  <li key={c.title}>
                    <input type="checkbox" checked={!!checked[c.title] || c.done} disabled={c.done}
                      onChange={(e) => setChecked({ ...checked, [c.title]: e.target.checked })} />
                    <span className={c.done ? 'done-item' : ''}>{c.title}{c.done ? ' (already true)' : ''}</span>
                  </li>
                ))}
              </ul>
              <button className="btn-primary" onClick={onCreateSubtasks}>Create unchecked as sub-tasks</button>
              {createdMsg && <p className="created-msg">{createdMsg}</p>}
            </div>
            <div className="card">
              <h3>Linked decision docs (Confluence)</h3>
              {issueCtx.linkedDocs.length ? (
                <ul className="docs">{issueCtx.linkedDocs.map((d) => <li key={d.id}>📄 {d.title}</li>)}</ul>
              ) : <p className="muted">No decision doc linked — context lives in someone’s head.</p>}
              <h3>Similar past issues</h3>
              {issueCtx.similar?.length ? (
                <ul className="docs">{issueCtx.similar.map((s) => <li key={s.key}><span className="key">{s.key}</span> {s.summary} <span className="muted">· {s.status}</span></li>)}</ul>
              ) : <p className="muted">No similar issues found.</p>}
            </div>
          </div>
        </section>
      )}

      {tab === 'brief' && (
        <section className="card">
          <h3>Release brief — {MOCK_PROJECT.name} v{MOCK_PROJECT.version}</h3>
          {brief ? (
            <>
              <pre className="brief">{brief}</pre>
              <button className="btn-primary" onClick={() => { navigator.clipboard?.writeText(brief); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
                {copied ? 'Copied ✓' : 'Copy brief as Markdown'}
              </button>
            </>
          ) : (
            <><p className="muted">No brief generated yet.</p><button className="btn-primary" onClick={onGenerateBrief}>Generate release brief</button></>
          )}
        </section>
      )}

      <footer className="footer">
        ShipCheck · Codegeist 2026 · Forge app (Jira issue panel + project page) · Scores are explainable heuristics over Jira + Confluence context. Demo data is fictional.
      </footer>
    </div>
  );
}
