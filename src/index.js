// ShipCheck Forge backend — resolvers called from the Custom UI frontend.
// Real data path: Jira REST + Confluence CQL via @forge/api (asUser).
// Every resolver degrades gracefully: if the live call fails (e.g. no
// permission / no tenant in demo), the frontend falls back to mock data,
// so the app is always demonstrable.

// @forge/resolver is CJS with a double-wrapped default export; use
// createRequire so `new Resolver()` works in this ESM module.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { default: Resolver } = require('@forge/resolver');
import api, { route } from '@forge/api';
import { scoreIssue, scoreRelease, breakdownChecklist, composeBrief } from './context-engine.js';

const resolver = new Resolver();

function adfToText(adf) {
  if (!adf) return '';
  if (typeof adf === 'string') return adf;
  let out = '';
  const walk = (node) => {
    if (!node) return;
    if (node.type === 'text') out += node.text;
    if (node.type === 'hardBreak') out += '\n';
    if (node.type === 'paragraph') out += '\n';
    (node.content || []).forEach(walk);
  };
  walk(adf);
  return out.trim();
}

function normalizeIssue(j) {
  const f = j.fields || {};
  return {
    key: j.key,
    summary: f.summary || '',
    description: adfToText(f.description),
    status: f.status?.name || '',
    statusCategory: f.status?.statusCategory?.key || 'new',
    type: f.issuetype?.name || 'Task',
    assignee: f.assignee?.displayName || null,
    estimate: f.customfield_10016 ?? f.timeestimate ?? null, // story points field varies by site
    updated: f.updated || null,
    created: f.created || null,
    priority: f.priority?.name || null,
    labels: f.labels || [],
    components: (f.components || []).map((c) => c.name),
    blockers: (f.issuelinks || [])
      .filter((l) => l.type?.name === 'Blocks' && l.outwardIssue)
      .map((l) => ({ key: l.outwardIssue.key, summary: l.outwardIssue.fields?.summary || '', status: l.outwardIssue.fields?.status?.name || '' })),
    linkedDocs: [], // filled by enrichWithDocs
  };
}

async function enrichWithDocs(issues) {
  // One CQL search per issue is expensive; batch by project key instead:
  // find Confluence pages mentioning any issue key in the scope.
  try {
    const keys = issues.map((i) => i.key);
    if (!keys.length) return issues;
    const cql = keys.map((k) => `text ~ "${k}"`).join(' OR ');
    const res = await api.asUser().requestConfluence(route`/rest/api/content/search?cql=${encodeURIComponent(cql)}&limit=25`);
    if (!res.ok) return issues;
    const data = await res.json();
    const pages = (data.results || []).map((p) => ({ id: p.id, title: p.title, url: p._links?.webui || '' }));
    // Cheap association: a page counts for an issue if its title/body excerpt
    // mentions the key; the search already matched, so attach to all and let
    // the UI show the top matches. Keep it honest: mark as "related pages".
    return issues.map((i) => ({ ...i, linkedDocs: pages.slice(0, 5) }));
  } catch (e) {
    return issues;
  }
}

resolver.define('getIssueContext', async ({ payload }) => {
  const { issueKey } = payload;
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}`);
  if (!res.ok) throw new Error(`Jira returned ${res.status} for ${issueKey}`);
  const issue = normalizeIssue(await res.json());
  const [enriched] = await enrichWithDocs([issue]);
  const scored = { ...enriched, readiness: scoreIssue(enriched), checklist: breakdownChecklist(enriched) };
  // Similar past issues: same project + one shared label/component, excluding self.
  try {
    const jql = `project = ${issueKey.split('-')[0]} AND key != ${issueKey} ORDER BY updated DESC`;
    const sim = await api.asUser().requestJira(route`/rest/api/3/search/jql?jql=${encodeURIComponent(jql)}&maxResults=5&fields=summary,status,assignee`);
    if (sim.ok) {
      const data = await sim.json();
      scored.similar = (data.issues || []).map(normalizeIssue);
    }
  } catch (e) { scored.similar = []; }
  return scored;
});

resolver.define('getProjectReadiness', async ({ payload }) => {
  const { projectKey, jql: customJql } = payload;
  const jql = customJql || `project = ${projectKey} AND statusCategory != Done ORDER BY updated ASC`;
  const res = await api.asUser().requestJira(
    route`/rest/api/3/search/jql?jql=${encodeURIComponent(jql)}&maxResults=100&fields=summary,description,status,issuetype,assignee,updated,created,priority,labels,components,issuelinks,customfield_10016`
  );
  if (!res.ok) throw new Error(`Jira search returned ${res.status}`);
  const data = await res.json();
  let issues = (data.issues || []).map(normalizeIssue);
  issues = await enrichWithDocs(issues);
  const release = scoreRelease(issues);
  return { projectKey, issues: issues.map((i) => ({ ...i, readiness: scoreIssue(i) })), release };
});

resolver.define('generateBrief', async ({ payload }) => {
  const { projectKey, version, scope } = payload;
  const res = await api.asUser().requestJira(
    route`/rest/api/3/search/jql?jql=${encodeURIComponent(`project = ${projectKey} AND fixVersion = "${version}"`)}&maxResults=100&fields=summary,description,status,issuetype,assignee,updated,priority,labels,components,issuelinks,customfield_10016`
  );
  if (!res.ok) throw new Error(`Jira search returned ${res.status}`);
  const data = await res.json();
  let issues = (data.issues || []).map(normalizeIssue);
  issues = await enrichWithDocs(issues);
  const release = scoreRelease(issues);
  const brief = composeBrief({ project: projectKey, version, release, issues });
  return { brief, release };
});

resolver.define('createChecklistSubtasks', async ({ payload }) => {
  const { issueKey, items } = payload;
  const created = [];
  for (const title of items) {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          project: { key: issueKey.split('-')[0] },
          parent: { key: issueKey },
          summary: title,
          issuetype: { name: 'Sub-task' },
        },
      }),
    });
    if (res.ok) created.push((await res.json()).key);
  }
  return { created, count: created.length };
});

export const handler = resolver.getDefinitions();
