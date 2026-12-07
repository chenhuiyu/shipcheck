// ShipCheck context engine — pure functions, no Atlassian API calls.
// Used by the Forge resolver (src/index.js) and mirrored in the frontend
// mock mode so the demo behaves identically with and without a live tenant.

export const STALE_DAYS = 14;

export function daysSince(iso) {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

export function isStale(issue) {
  const d = daysSince(issue.updated);
  return d !== null && d > STALE_DAYS && issue.statusCategory !== 'done';
}

/**
 * Readiness score for ONE issue, 0-100, with explainable reasons.
 * Weights: assignee 20, estimate 15, description 15, no open blockers 25,
 * linked docs/decisions 15, recently updated 10.
 */
export function scoreIssue(issue) {
  const checks = [];
  let score = 0;

  const add = (points, label, passed, detail) => {
    if (passed) score += points;
    checks.push({ label, points, passed, detail });
  };

  add(20, 'Has an assignee', !!issue.assignee, issue.assignee || 'Unassigned — nobody owns the outcome');
  add(15, 'Has an estimate', issue.estimate != null, issue.estimate != null ? `${issue.estimate} pts` : 'No story points — scope is unquantified');
  add(15, 'Has a description', !!(issue.description && issue.description.trim().length > 20), issue.description ? `${issue.description.trim().length} chars` : 'Empty description');
  add(25, 'No open blockers', (issue.blockers || []).filter((b) => b.status !== 'done').length === 0,
    (issue.blockers || []).length ? `${(issue.blockers || []).filter((b) => b.status !== 'done').length} blocker(s) still open` : 'No blockers');
  add(15, 'Linked decision doc', (issue.linkedDocs || []).length > 0,
    (issue.linkedDocs || []).length ? `${issue.linkedDocs.length} Confluence page(s) linked` : 'No decision doc linked — context lives in someone’s head');
  const d = daysSince(issue.updated);
  add(10, 'Recently updated', d !== null && d <= STALE_DAYS,
    d === null ? 'No update timestamp' : d === 0 ? 'Updated today' : `Last updated ${d}d ago`);

  return { score, checks, verdict: verdictFor(score) };
}

export function verdictFor(score) {
  if (score >= 85) return { label: 'Ready to ship', tone: 'good' };
  if (score >= 60) return { label: 'Almost there', tone: 'warn' };
  if (score >= 35) return { label: 'Needs work', tone: 'warn' };
  return { label: 'Not shippable', tone: 'bad' };
}

/** Aggregate readiness for a release scope (list of normalized issues). */
export function scoreRelease(issues) {
  const total = issues.length;
  const done = issues.filter((i) => i.statusCategory === 'done').length;
  const blockers = issues.flatMap((i) => (i.blockers || []).filter((b) => b.status !== 'done'));
  const stale = issues.filter(isStale);
  const unassigned = issues.filter((i) => !i.assignee && i.statusCategory !== 'done');
  const unestimated = issues.filter((i) => i.estimate == null && i.statusCategory !== 'done');
  const noDocs = issues.filter((i) => !(i.linkedDocs || []).length && i.statusCategory !== 'done');
  const avgScore = total ? Math.round(issues.reduce((s, i) => s + scoreIssue(i).score, 0) / total) : 0;

  // Release score: completion dominates, blockers and staleness drag it down.
  let score = total ? Math.round((done / total) * 70 + (avgScore / 100) * 30) : 0;
  score -= Math.min(20, blockers.length * 4);
  score -= Math.min(10, stale.length);
  score = Math.max(0, Math.min(100, score));

  return {
    score,
    verdict: verdictFor(score),
    total, done,
    pctDone: total ? Math.round((done / total) * 100) : 0,
    openBlockers: blockers.length,
    staleCount: stale.length,
    unassignedCount: unassigned.length,
    unestimatedCount: unestimated.length,
    noDocsCount: noDocs.length,
    stale, unassigned, unestimated, noDocs,
  };
}

/** Deterministic checklist decomposition for an issue (no LLM needed). */
export function breakdownChecklist(issue) {
  const type = (issue.type || 'Task').toLowerCase();
  const base = [
    { title: 'Confirm acceptance criteria with reporter', done: false },
    { title: 'Link the decision doc / design spec', done: (issue.linkedDocs || []).length > 0 },
    { title: 'Add estimate and owner', done: !!(issue.assignee && issue.estimate != null) },
  ];
  const byType = {
    story: [
      { title: 'Split into implementable sub-tasks', done: false },
      { title: 'Write happy-path + edge-case tests', done: false },
      { title: 'Get code review from a teammate', done: false },
    ],
    bug: [
      { title: 'Reproduce and capture steps + environment', done: false },
      { title: 'Add a regression test', done: false },
      { title: 'Verify fix on staging', done: false },
    ],
    task: [
      { title: 'Define done criteria', done: false },
      { title: 'Do the work, update status daily', done: false },
    ],
    epic: [
      { title: 'Break epic into stories with owners', done: false },
      { title: 'Confirm scope with stakeholders', done: false },
    ],
  };
  return [...base, ...(byType[type] || byType.task)];
}

/** Compose a markdown release brief from a scored release scope. */
export function composeBrief({ project, version, release, issues }) {
  const lines = [];
  lines.push(`# Release Brief — ${project} ${version ? `· ${version}` : ''}`);
  lines.push('');
  lines.push(`**Verdict: ${release.verdict.label} (${release.score}/100)** · ${release.done}/${release.total} issues done (${release.pctDone}%)`);
  lines.push('');
  lines.push('## Risks');
  lines.push(`- Open blockers: **${release.openBlockers}**`);
  lines.push(`- Stale issues (>${STALE_DAYS}d without update): **${release.staleCount}**`);
  lines.push(`- Unassigned open issues: **${release.unassignedCount}**`);
  lines.push(`- Unestimated open issues: **${release.unestimatedCount}**`);
  lines.push(`- Open issues with no linked decision doc: **${release.noDocsCount}**`);
  lines.push('');
  if (release.stale.length) {
    lines.push('## Stale — needs a nudge');
    release.stale.slice(0, 8).forEach((i) => lines.push(`- ${i.key} — ${i.summary} (${i.assignee || 'unassigned'}, last update ${daysSince(i.updated)}d ago)`));
    lines.push('');
  }
  const blockers = issues.flatMap((i) => (i.blockers || []).filter((b) => b.status !== 'done').map((b) => ({ issue: i, blocker: b })));
  if (blockers.length) {
    lines.push('## Open blockers');
    blockers.slice(0, 8).forEach(({ issue, blocker }) => lines.push(`- ${blocker.key} blocks ${issue.key} — ${blocker.summary}`));
    lines.push('');
  }
  lines.push('_Generated by ShipCheck (Forge) — scores are explainable heuristics over live Jira + Confluence context, not a black box._');
  return lines.join('\n');
}
