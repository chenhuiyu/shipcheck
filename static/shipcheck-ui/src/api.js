// Data layer: tries the real Forge bridge first, falls back to mock data.
// In Forge, `invoke` calls the resolvers in src/index.js. Outside Forge
// (local `npm run dev`), the @forge/bridge import fails and we use mocks,
// so the demo works with zero Atlassian setup.
import { MOCK_ISSUES, MOCK_PROJECT } from './mockData.js';
import { scoreIssue, scoreRelease, breakdownChecklist, composeBrief } from '../../../src/context-engine.js';

let bridge = null;
let bridgeTried = false;

async function getBridge() {
  if (bridgeTried) return bridge;
  bridgeTried = true;
  try {
    const mod = await import('@forge/bridge');
    bridge = mod;
  } catch (e) {
    bridge = null; // not running inside Forge
  }
  return bridge;
}

export async function isLive() {
  return !!(await getBridge());
}

function mockIssueContext(issueKey) {
  const issue = MOCK_ISSUES.find((i) => i.key === issueKey) || MOCK_ISSUES[0];
  return {
    ...issue,
    readiness: scoreIssue(issue),
    checklist: breakdownChecklist(issue),
    similar: MOCK_ISSUES.filter((i) => i.key !== issue.key && i.components.some((c) => issue.components.includes(c))).slice(0, 3),
  };
}

function mockProjectReadiness() {
  const issues = MOCK_ISSUES.map((i) => ({ ...i, readiness: scoreIssue(i) }));
  return { projectKey: MOCK_PROJECT.key, issues, release: scoreRelease(MOCK_ISSUES) };
}

export async function getIssueContext(issueKey) {
  const b = await getBridge();
  if (b) {
    try { return await b.invoke('getIssueContext', { issueKey }); } catch (e) { /* fall through to mock */ }
  }
  return mockIssueContext(issueKey);
}

export async function getProjectReadiness(projectKey) {
  const b = await getBridge();
  if (b) {
    try { return await b.invoke('getProjectReadiness', { projectKey }); } catch (e) { /* fall through */ }
  }
  return mockProjectReadiness();
}

export async function generateBrief(projectKey, version) {
  const b = await getBridge();
  if (b) {
    try { return await b.invoke('generateBrief', { projectKey, version }); } catch (e) { /* fall through */ }
  }
  const { release } = mockProjectReadiness();
  return { brief: composeBrief({ project: MOCK_PROJECT.name, version, release, issues: MOCK_ISSUES }), release };
}

export async function createChecklistSubtasks(issueKey, items) {
  const b = await getBridge();
  if (b) {
    try { return await b.invoke('createChecklistSubtasks', { issueKey, items }); } catch (e) { /* fall through */ }
  }
  // Mock: pretend they were created.
  return { created: items.map((_, i) => `${issueKey}-sub${i + 1}`), count: items.length, mocked: true };
}
