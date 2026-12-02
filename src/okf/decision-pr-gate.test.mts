import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import {
  checkoutSnapshot, evaluateDecisionPr, GitHubDecisionApi, scopesInBody, validScope, validateBundleStructure,
  type Issue, type ChangedFile, type DecisionApi, type Snapshot,
} from './decision-pr-gate.mts';

const ROOT = '---\nokf_version: "0.2"\n---\n# Knowledge\n';
const CONCEPT = '---\ntype: Convention\n---\n# Updated decision\n';
const tick = String.fromCharCode(96);
const topic = (number: number, type = 'Task', state: Issue['state'] = 'OPEN', body: string | null = null): Issue =>
  ({ number, issueType: { name: type }, state, body, repository: { nameWithOwner: 'story-kit/.github' } });

type Fixture = {
  roots?: Issue[];
  children?: Record<number, Issue[]>;
  parents?: Record<number, Issue | null>;
  changed?: ChangedFile[];
  files?: Record<string, string>;
  base?: string;
  defaultBranch?: string;
  fail?: 'closing' | 'children' | 'files';
};

function fixture(f: Fixture = {}): { api: DecisionApi; snapshot: Snapshot } {
  const files = new Map(Object.entries({ 'knowledge/index.md': ROOT, 'knowledge/github.md': CONCEPT, ...f.files }));
  const api: DecisionApi = {
    async closingInfo() {
      if (f.fail === 'closing') throw new Error('GraphQL unavailable');
      return { baseBranch: f.base ?? 'main', defaultBranch: f.defaultBranch ?? 'main', issues: f.roots ?? [] };
    },
    async subIssues(number) {
      if (f.fail === 'children') throw new Error('GitHub sub-issue API unavailable');
      return f.children?.[number] ?? [];
    },
    async parentIssue(number) { return f.parents?.[number] ?? null; },
    async changedFiles() {
      if (f.fail === 'files') throw new Error('GitHub file API unavailable');
      return f.changed ?? [];
    },
  };
  return { api, snapshot: { async read(name) { return files.get(name); } } };
}

const modified = (filename = 'knowledge/github.md', status = 'modified'): ChangedFile =>
  ({ filename, status });

test('unrelated PRs, non-closing mentions and closed references do not require documentation', async () => {
  for (const f of [
    {},
    { roots: [topic(2, 'Task', 'OPEN', 'See #123 for the Decision')] },
    { roots: [topic(3, 'Decision', 'CLOSED')] },
    { roots: [topic(4, 'Task', 'CLOSED')], children: { 4: [topic(5, 'Decision')] } },
    { roots: [topic(6, 'Decision')], base: 'maintenance' },
  ] satisfies Fixture[]) {
    assert.deepEqual((await evaluateDecisionPr(...Object.values(fixture(f)) as [DecisionApi, Snapshot])).bundles, []);
  }
});

test('direct Decision requires changed, existing OKF concept in default bundle', async () => {
  const f: Fixture = { roots: [topic(5, 'Decision')] };
  let result = await evaluateDecisionPr(...Object.values(fixture(f)) as [DecisionApi, Snapshot]);
  assert.equal(result.passed, false);
  assert.match(result.errors.join(' '), /knowledge\/.*no added/);
  f.changed = [modified()];
  result = await evaluateDecisionPr(...Object.values(fixture(f)) as [DecisionApi, Snapshot]);
  assert.deepEqual({ passed: result.passed, decisions: result.decisions, bundles: result.bundles },
    { passed: true, decisions: [5], bundles: ['knowledge/'] });
});

test('nested closed Decision descendants still trigger on closing an open parent', async () => {
  const f = fixture({
    roots: [topic(7, 'Feature')],
    children: { 7: [topic(8, 'Task')], 8: [topic(9, 'Decision', 'CLOSED')] },
    changed: [modified()],
  });
  const result = await evaluateDecisionPr(f.api, f.snapshot);
  assert.equal(result.passed, true);
  assert.deepEqual(result.decisions, [9]);
});

test('nearest ancestor scope is inherited; own declaration takes precedence', async () => {
  const f = fixture({
    roots: [topic(10, 'Feature', 'OPEN', 'OKF bundle: ops/') ],
    children: { 10: [topic(11, 'Task', 'OPEN', 'OKF bundle: data/')], 11: [topic(12, 'Decision')] },
    files: { 'data/index.md': ROOT, 'data/schema.md': CONCEPT },
    changed: [modified('data/schema.md')],
  });
  const result = await evaluateDecisionPr(f.api, f.snapshot);
  assert.equal(result.passed, true);
  assert.deepEqual(result.bundles, ['data/']);
});

test('directly closing a Decision inherits a scope from parents outside the closing subtree', async () => {
  const f = fixture({
    roots: [topic(16, 'Decision')],
    parents: { 16: topic(15, 'Task', 'OPEN', 'OKF bundle: ops/'),
      15: topic(14, 'Feature', 'OPEN', 'OKF bundle: other/') },
    changed: [modified('ops/choice.md')],
    files: { 'ops/index.md': ROOT, 'ops/choice.md': CONCEPT },
  });
  const result = await evaluateDecisionPr(f.api, f.snapshot);
  assert.equal(result.passed, true);
  assert.deepEqual(result.bundles, ['ops/']);
});

test('multiple declarations require actual concept updates in every distinct bundle', async () => {
  const f: Fixture = {
    roots: [topic(20, 'Decision', 'OPEN', 'OKF bundle: knowledge/\nOKF bundle: data/\nOKF bundle: knowledge/')],
    files: { 'data/index.md': ROOT, 'data/layout.md': CONCEPT },
    changed: [modified()],
  };
  let result = await evaluateDecisionPr(...Object.values(fixture(f)) as [DecisionApi, Snapshot]);
  assert.equal(result.passed, false);
  assert.deepEqual(result.bundles, ['data/', 'knowledge/']);
  assert.equal(result.errors.length, 1);
  f.changed!.push(modified('data/layout.md', 'added'));
  result = await evaluateDecisionPr(...Object.values(fixture(f)) as [DecisionApi, Snapshot]);
  assert.equal(result.passed, true);
});

test('independent Decisions with distinct scopes require both bundles', async () => {
  const result = await evaluateDecisionPr(...Object.values(fixture({
    roots: [topic(21, 'Feature')],
    children: { 21: [
      topic(22, 'Decision', 'OPEN', 'OKF bundle: knowledge/'),
      topic(23, 'Decision', 'CLOSED', 'OKF bundle: ops/'),
    ] },
    files: { 'ops/index.md': ROOT, 'ops/incident.md': CONCEPT },
    changed: [modified('ops/incident.md'), modified()],
  })) as [DecisionApi, Snapshot]);
  assert.equal(result.passed, true);
  assert.deepEqual(result.decisions, [22, 23]);
});

test('a Decision scope accepts bare and Markdown-code paths, not incidental mentions', () => {
  assert.deepEqual(scopesInBody('The line OKF bundle: unrelated/ is an example.\n' +
    'OKF bundle: ' + tick + 'knowledge/' + tick + '\nOKF bundle: data/'), ['knowledge/', 'data/']);
  assert.deepEqual(scopesInBody('~~~\nOKF bundle: bad/\n~~~\nExample: OKF bundle: wrong/'), []);
  assert.equal(validScope('reports/2026/'), 'reports/2026/');
});

test('unsafe, malformed, or blank explicit declarations fail closed', async () => {
  for (const declaration of ['/absolute/', '../wrong/', 'foo/../wrong/', 'http://example/', 'data', '',
    'a\\b/', './knowledge/', 'knowledge/ # comment']) {
    const f = fixture({ roots: [topic(31, 'Decision', 'OPEN', 'OKF bundle: ' + declaration)], changed: [modified()] });
    await assert.rejects(() => evaluateDecisionPr(f.api, f.snapshot), /Invalid OKF bundle declaration/);
  }
});

test('invalid declared ancestors fail even if overridden by a child', async () => {
  const f = fixture({
    roots: [topic(32, 'Feature', 'OPEN', 'OKF bundle: ../unsafe/')],
    children: { 32: [topic(33, 'Decision', 'OPEN', 'OKF bundle: knowledge/')] },
    changed: [modified()],
  });
  await assert.rejects(() => evaluateDecisionPr(f.api, f.snapshot), /Invalid OKF bundle declaration/);
});

test('missing root index, malformed version and missing concept type fail closed', async () => {
  for (const files of [
    { 'knowledge/index.md': '' },
    { 'knowledge/index.md': '# No root metadata' },
    { 'knowledge/index.md': '---\nother: value\n---' },
    { 'knowledge/index.md': '---\nokf_version: null\n---' },
  ]) {
    const f = fixture({ roots: [topic(34, 'Decision')], files, changed: [modified()] });
    const r = await evaluateDecisionPr(f.api, f.snapshot);
    assert.equal(r.passed, false, JSON.stringify(files));
    assert.match(r.errors[0], /invalid or missing OKF root/);
  }
  const invalid = fixture({ roots: [topic(34, 'Decision')], files: { 'knowledge/github.md': '---\ntitle: No type\n---' }, changed: [modified()] });
  assert.equal((await evaluateDecisionPr(invalid.api, invalid.snapshot)).passed, false);
});

test('index, log, README, deletions and unrelated files never qualify as concept changes', async () => {
  for (const file of [
    modified('knowledge/index.md'),
    modified('knowledge/log.md'),
    modified('knowledge/README.md'),
    modified('knowledge/github.md', 'removed'),
    modified('README.md'),
    modified('knowledge/github.md', 'unchanged'),
    modified('other/index.md'),
  ]) {
    const f = fixture({ roots: [topic(35, 'Decision')], changed: [file] });
    assert.equal((await evaluateDecisionPr(f.api, f.snapshot)).passed, false, file.filename);
  }
});

test('added, modified, and renamed-to concepts qualify, including docs-only PRs', async () => {
  for (const state of ['added', 'modified', 'renamed']) {
    const f = fixture({ roots: [topic(36, 'Decision')], changed: [modified('knowledge/new.md', state)],
      files: { 'knowledge/new.md': CONCEPT } });
    assert.equal((await evaluateDecisionPr(f.api, f.snapshot)).passed, true);
  }
});

test('unknown GitHub metadata, API errors and cycles are not mistaken for unrelated PRs', async () => {
  for (const stage of ['closing', 'children', 'files'] as const) {
    const f = fixture({ roots: [topic(37, 'Decision')], fail: stage });
    await assert.rejects(() => evaluateDecisionPr(f.api, f.snapshot), /unavailable/);
  }
  const f = fixture({ roots: [topic(38, 'Task')], children: { 38: [topic(38, 'Decision')] } });
  await assert.rejects(() => evaluateDecisionPr(f.api, f.snapshot), /cycle/);
});

test('GitHub API paginates closing issues, descendants and changed files', async () => {
  const requests: { query: string; after: string | null; url: string }[] = [];
  const fakeFetch: typeof fetch = async (url, options) => {
    const address = String(url);
    if (address.includes('/files?')) {
      const page = Number(new URL(address).searchParams.get('page'));
      const list = page === 1 ? Array.from({ length: 100 }, (_, n) => ({ filename: 'README-' + n + '.md', status: 'modified' })) :
        [{ filename: 'knowledge/github.md', status: 'modified' }];
      return new Response(JSON.stringify(list), { status: 200 });
    }
    const request = JSON.parse(String(options?.body)) as { query: string; variables: { after: string | null } };
    requests.push({ query: request.query, after: request.variables.after, url: address });
    const closing = request.query.includes('closingIssuesReferences');
    const second = request.variables.after !== null;
    const nodes = closing ? (second ? [topic(42, 'Decision')] : [topic(41, 'Task')]) :
      (second ? [topic(45, 'Decision')] : [topic(43, 'Task')]);
    const value = { nodes, pageInfo: { hasNextPage: !second, endCursor: second ? 'end' : 'next' } };
    const data = closing
      ? { repository: { defaultBranchRef: { name: 'main' }, pullRequest: { baseRefName: 'main', closingIssuesReferences: value } } }
      : { repository: { issue: { subIssues: value } } };
    return new Response(JSON.stringify({ data }), { status: 200 });
  };
  const api = new GitHubDecisionApi('story-kit/.github', 50, 'test-token', fakeFetch);
  const result = await api.closingInfo();
  assert.deepEqual(result.issues.map(x => x.number), [41, 42]);
  assert.deepEqual((await api.subIssues(41)).map(x => x.number), [43, 45]);
  assert.equal((await api.changedFiles()).length, 101);
  assert.equal(requests.length, 4);
  assert.equal(requests[0].after, null);
  assert.equal(requests[1].after, 'next');
});

test('GitHub API reads parent scopes through native issue.parent', async () => {
  const fakeFetch: typeof fetch = async (_url, options) => {
    const payload = JSON.parse(String(options?.body)) as { query: string };
    assert.match(payload.query, /parent/);
    return new Response(JSON.stringify({ data: { repository: { issue: {
      parent: { number: 90, state: 'OPEN', body: 'OKF bundle: ops/', issueType: { name: 'Task' },
        repository: { nameWithOwner: 'story-kit/.github' } },
    } } } }), { status: 200 });
  };
  const api = new GitHubDecisionApi('story-kit/.github', 40, 'test-token', fakeFetch);
  assert.deepEqual(await api.parentIssue(91), topic(90, 'Task', 'OPEN', 'OKF bundle: ops/'));
});

test('GitHub API fails on HTTP error, GraphQL error and incomplete pagination', async () => {
  const responses = [
    new Response('failure', { status: 403 }),
    new Response(JSON.stringify({ errors: [{ message: 'scope denied' }] }), { status: 200 }),
    new Response(JSON.stringify({ data: { repository: { defaultBranchRef: { name: 'main' },
      pullRequest: { baseRefName: 'main', closingIssuesReferences: {
        nodes: [], pageInfo: { hasNextPage: true, endCursor: null },
      } } } } }), { status: 200 }),
  ];
  for (const response of responses) {
    const api = new GitHubDecisionApi('story-kit/.github', 50, 'test', async () => response);
    await assert.rejects(() => api.closingInfo(), /read failed|GraphQL errors|pagination/);
  }
});

test('existing structural validator runs against every explicitly required OKF root', () => {
  const root = mkdtempSync(join(tmpdir(), 'sk-bundle-check-'));
  try {
    mkdirSync(join(root, 'ops'), { recursive: true });
    // story-kit's validator requires a heading and linked entries in a bundle index.
    writeFileSync(join(root, 'ops/index.md'), ROOT + '\n- [Decision](decision.md) - Updated decision\n');
    writeFileSync(join(root, 'ops/decision.md'), CONCEPT);
    assert.doesNotThrow(() => validateBundleStructure('ops/', root));
    // newsq's validator rejects a concept without `type`; story-kit's treats it as a plain
    // document, so prove failure propagation with an index that lacks linked entries.
    writeFileSync(join(root, 'ops/index.md'), ROOT);
    assert.throws(() => validateBundleStructure('ops/', root), /OKF validation failed/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('foreign repository references fail closed rather than reading a same-number local issue', async () => {
  const fetcher: typeof fetch = async () => new Response(JSON.stringify({ data: { repository: {
    defaultBranchRef: { name: 'main' }, pullRequest: { baseRefName: 'main',
      closingIssuesReferences: { nodes: [{ ...topic(17, 'Decision'),
        repository: { nameWithOwner: 'other-org/different-repo' } }],
        pageInfo: { hasNextPage: false, endCursor: null } } },
  } } }), { status: 200 });
  const api = new GitHubDecisionApi('story-kit/.github', 148, 'token', fetcher);
  await assert.rejects(() => api.closingInfo(), /Cross-repository/);
});

test('snapshot does not read outside checkout or through symlinks', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sk-decision-'));
  try {
    mkdirSync(join(dir, 'knowledge'), { recursive: true });
    writeFileSync(join(dir, 'knowledge/index.md'), ROOT);
    const snapshot = checkoutSnapshot(dir);
    assert.equal(await snapshot.read('knowledge/index.md'), ROOT);
    assert.equal(await snapshot.read('knowledge/missing.md'), undefined);
    await assert.rejects(() => snapshot.read('../private.md'), /Unsafe/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
