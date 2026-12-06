/**
 * Decision OKF PR gate, ported from attention-spa/newsq@4b8a247d83834ac43c5ca65ddf36e81c0f5db80e
 * (src/okf/decision-pr-gate.ts). The bundle check calls this repo's validator. The satisfying
 * condition differs from the source: story-kit/.github#23 (Decision B) requires an added or
 * changed `x-sk-decision` record per closed Decision (story-kit/.github#43).
 */
import { lstat, readFile, realpath } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { basename, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export type Issue = {
  number: number;
  state: 'OPEN' | 'CLOSED';
  body: string | null;
  issueType: { name: string } | null;
  repository: { nameWithOwner: string };
};
export type ChangedFile = { filename: string; status: string; previous?: string };
export type ClosingInfo = { baseBranch: string; defaultBranch: string; issues: Issue[] };
export type DecisionApi = {
  closingInfo(): Promise<ClosingInfo>;
  subIssues(number: number): Promise<Issue[]>;
  parentIssue(number: number): Promise<Issue | null>;
  changedFiles(): Promise<ChangedFile[]>;
  /** Content of a file at the PR base revision; undefined when the file does not exist there. */
  baseFile(path: string): Promise<string | undefined>;
};
export type Snapshot = { read(path: string): Promise<string | undefined> };
export type GateResult = { passed: boolean; decisions: number[]; bundles: string[]; errors: string[] };

const LIMIT = 500;
const PAGE_SIZE = 100;
const DEFAULT_BUNDLE = 'knowledge/';

function object(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(label + ': expected object');
  }
  return value as Record<string, unknown>;
}

function issue(value: unknown, expectedRepository: string): Issue {
  const data = object(value, 'GitHub issue');
  if (typeof data.number !== 'number' || !Number.isSafeInteger(data.number) || data.number < 1 ||
      (data.state !== 'OPEN' && data.state !== 'CLOSED') ||
      (data.body !== null && typeof data.body !== 'string') ||
      !Object.hasOwn(data, 'issueType') ||
      (data.issueType !== null && typeof object(data.issueType, 'issueType').name !== 'string')) {
    throw new Error('Incomplete GitHub issue metadata');
  }
  const remoteRepo = object(data.repository, 'Issue repository');
  if (typeof remoteRepo.nameWithOwner !== 'string' ||
      remoteRepo.nameWithOwner.toLowerCase() !== expectedRepository.toLowerCase()) {
    throw new Error('Cross-repository Decision hierarchy is not yet supported: ' + String(remoteRepo.nameWithOwner));
  }
  // Every field of Issue was checked above; the cast only restates that on the object.
  return data as Issue;
}

function page(value: unknown, label: string, repository: string): { items: Issue[]; cursor: string | null } {
  const data = object(value, label);
  const info = object(data.pageInfo, label + '.pageInfo');
  if (!Array.isArray(data.nodes) || typeof info.hasNextPage !== 'boolean' ||
      (info.hasNextPage && (typeof info.endCursor !== 'string' || !info.endCursor))) {
    throw new Error(label + ': incomplete pagination metadata');
  }
  return { items: data.nodes.map(node => issue(node, repository)), cursor: info.hasNextPage && typeof info.endCursor === 'string' ? info.endCursor : null };
}

export function validScope(raw: string): string {
  const value = /^\x60([^\x60]+)\x60$/.exec(raw.trim())?.[1] ?? raw.trim();
  if (!/^(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)+$/.test(value) ||
      value.split('/').some(part => part === '.' || part === '..')) {
    throw new Error('Invalid OKF bundle declaration: ' + raw);
  }
  return value;
}

export function scopesInBody(body: string | null): string[] {
  const found: string[] = [];
  let fence: string | undefined;
  for (const line of (body ?? '').replace(/\r\n/g, '\n').split('\n')) {
    const delimiter = /^\s*(\x60{3,}|~{3,})/.exec(line)?.[1]?.[0];
    if (delimiter) { fence = fence === delimiter ? undefined : (fence ?? delimiter); continue; }
    if (fence) continue;
    const match = /^OKF bundle:\s*(.*?)\s*$/.exec(line);
    if (match) found.push(validScope(match[1] ?? ''));
  }
  return [...new Set(found)];
}

function scopesForPath(nodes: Issue[]): string[] {
  // Reject malformed explicit declarations anywhere along a relevant Decision's ancestry.
  const declarations = nodes.map(node => scopesInBody(node.body));
  for (let n = declarations.length - 1; n >= 0; n--) {
    const declared = declarations[n];
    if (declared?.length) return declared;
  }
  return [DEFAULT_BUNDLE];
}

function frontmatter(content: string): string[] | undefined {
  const lines = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n');
  if (lines[0] !== '---') return;
  const end = lines.indexOf('---', 1);
  return end < 0 ? undefined : lines.slice(1, end);
}

function hasScalar(lines: string[] | undefined, key: string): boolean {
  if (!lines) return false;
  const matches = lines.filter(line => line.startsWith(key + ':'));
  const [only] = matches;
  if (matches.length !== 1 || only === undefined) return false;
  const raw = only.slice(key.length + 1).replace(/\s+#.*$/, '').trim();
  if (!raw || /^(?:null|~|true|false|\d+(?:\.\d+)?)$/i.test(raw) ||
      /^[\[\]{},!|>&*]/.test(raw)) return false;
  if (/^(['"]).*\1$/.test(raw)) return raw.length > 2;
  return !/^['"]/.test(raw) && !/:\s/.test(raw);
}

/**
 * Decision numbers recorded by `x-sk-decision` in frontmatter lines: a positive integer, a flow list
 * `[23, 24]` or a block list. Anything else (missing, duplicated key, quoted, malformed) records nothing.
 */
export function decisionNumbers(lines: string[] | undefined): number[] {
  if (!lines) return [];
  const key = 'x-sk-decision:';
  const at = lines.map((line, n) => line.startsWith(key) ? n : -1).filter(n => n >= 0);
  const [start] = at;
  const first = start === undefined ? undefined : lines[start];
  if (at.length !== 1 || start === undefined || first === undefined) return [];
  const raw = first.slice(key.length).replace(/\s+#.*$/, '').trim();
  const parts: string[] = [];
  if (raw) {
    const flow = /^\[(.*)\]$/.exec(raw);
    const list = flow?.[1];
    parts.push(...(list !== undefined ? (list.trim() ? list.split(',') : []) : [raw]).map(x => x.trim()));
  } else {
    for (const line of lines.slice(start + 1)) {
      const item = /^\s+-\s+(\S+)\s*(?:#.*)?$/.exec(line);
      if (!item) break;
      parts.push(item[1] ?? '');
    }
  }
  if (!parts.length || !parts.every(x => /^[1-9]\d{0,14}$/.test(x))) return [];
  return parts.map(Number);
}

function qualifies(file: ChangedFile, bundle: string): boolean {
  if (!['added', 'modified', 'renamed'].includes(file.status) ||
      !file.filename.startsWith(bundle) || !file.filename.endsWith('.md')) return false;
  return !['index.md', 'log.md', 'README.md'].includes(basename(file.filename));
}

export async function evaluateDecisionPr(api: DecisionApi, snapshot: Snapshot): Promise<GateResult> {
  const context = await api.closingInfo();
  if (context.baseBranch !== context.defaultBranch) {
    return { passed: true, decisions: [], bundles: [], errors: [] };
  }
  if (!Array.isArray(context.issues)) throw new Error('Missing PR closing-issue metadata');
  const decisionPaths: Issue[][] = [];
  let visited = 0;
  async function walk(node: Issue, ancestors: Issue[], active: Set<number>): Promise<void> {
    if (++visited > LIMIT) throw new Error('Issue hierarchy exceeds inspection limit');
    if (active.has(node.number)) throw new Error('Issue hierarchy cycle at #' + node.number);
    const chain = [...ancestors, node];
    if (node.issueType?.name === 'Decision') decisionPaths.push(chain);
    const children = await api.subIssues(node.number);
    const next = new Set(active);
    next.add(node.number);
    for (const child of children) await walk(child, chain, next);
  }
  for (const node of context.issues) {
    if (node.state === 'OPEN') await walk(node, [], new Set());
  }
  if (!decisionPaths.length) return { passed: true, decisions: [], bundles: [], errors: [] };

  // A directly closed child may inherit its OKF scope from a parent outside the
  // PR's closing subtree. Follow native parent links until the hierarchy root.
  async function fullPath(path: Issue[]): Promise<Issue[]> {
    const parents: Issue[] = [];
    const seen = new Set(path.map(node => node.number));
    let current = path[0]!; // decisionPaths entries are never empty
    for (let depth = 0; depth < LIMIT; depth++) {
      const parent = await api.parentIssue(current.number);
      if (parent === null) return [...parents.reverse(), ...path];
      if (seen.has(parent.number)) throw new Error('Issue parent cycle at #' + parent.number);
      seen.add(parent.number);
      parents.push(parent);
      current = parent;
    }
    throw new Error('Issue parent chain exceeds inspection limit');
  }
  const fullPaths = await Promise.all(decisionPaths.map(fullPath));
  const decisions = [...new Set(decisionPaths.map(nodes => nodes.at(-1)!.number))].sort((a, b) => a - b);
  // Each Decision is required in the bundles of its own (nearest-ancestor) scope.
  const required = new Map<string, Set<number>>();
  fullPaths.forEach((path, n) => {
    const decision = decisionPaths[n]!.at(-1)!.number;
    for (const bundle of scopesForPath(path)) {
      required.set(bundle, (required.get(bundle) ?? new Set()).add(decision));
    }
  });
  const bundles = [...required.keys()].sort();
  const changes = await api.changedFiles();
  const errors: string[] = [];
  // A record counts only when this PR adds or changes it: the head version carries the Decision
  // number and the base version of the same file (the previous path for a rename) does not. A new
  // file is base-absent; a pure rename or whitespace-only edit of a recorded concept stays recorded.
  async function records(change: ChangedFile, bundle: string): Promise<Set<number>> {
    if (!qualifies(change, bundle)) return new Set();
    const file = await snapshot.read(change.filename);
    const head = file !== undefined && hasScalar(frontmatter(file), 'type')
      ? decisionNumbers(frontmatter(file)) : [];
    if (!head.length) return new Set();
    const before = change.status === 'added' ? undefined : await api.baseFile(change.previous ?? change.filename);
    const base = new Set(before === undefined ? [] : decisionNumbers(frontmatter(before)));
    return new Set(head.filter(number => !base.has(number)));
  }
  for (const bundle of bundles) {
    const index = await snapshot.read(bundle + 'index.md');
    if (!index || !hasScalar(frontmatter(index), 'okf_version')) {
      errors.push(bundle + ': invalid or missing OKF root index.md');
      continue;
    }
    const missing = new Set(required.get(bundle));
    for (const change of changes) {
      if (!missing.size) break;
      for (const number of await records(change, bundle)) missing.delete(number);
    }
    for (const number of [...missing].sort((a, b) => a - b)) {
      errors.push(bundle + ': no added/changed OKF concept records x-sk-decision: ' + number);
    }
  }
  return { passed: errors.length === 0, decisions, bundles, errors };
}

const CLOSING_QUERY = 'query($owner:String!,$repo:String!,$number:Int!,$after:String){repository(owner:$owner,name:$repo){defaultBranchRef{name} pullRequest(number:$number){baseRefName closingIssuesReferences(first:100,after:$after){nodes{number state body issueType{name} repository{nameWithOwner}} pageInfo{hasNextPage endCursor}}}}}';
const CHILDREN_QUERY = 'query($owner:String!,$repo:String!,$number:Int!,$after:String){repository(owner:$owner,name:$repo){issue(number:$number){subIssues(first:100,after:$after){nodes{number state body issueType{name} repository{nameWithOwner}} pageInfo{hasNextPage endCursor}}}}}';
const PARENT_QUERY = 'query($owner:String!,$repo:String!,$number:Int!){repository(owner:$owner,name:$repo){issue(number:$number){parent{number state body issueType{name} repository{nameWithOwner}}}}}';

export class GitHubDecisionApi implements DecisionApi {
  private readonly owner: string;
  private readonly repo: string;
  private readonly endpoint: string;
  private readonly number: number;
  private readonly token: string;
  private readonly fetcher: typeof fetch;
  constructor(repository: string, number: number, token: string,
    fetcher: typeof fetch = fetch, apiUrl: string = 'https://api.github.com') {
    const parts = repository.split('/');
    const [owner, repo] = parts;
    if (parts.length !== 2 || owner === undefined || repo === undefined || parts.some(x => !/^[A-Za-z0-9_.-]+$/.test(x)) ||
        !Number.isSafeInteger(number) || number < 1 || !token) {
      throw new Error('Invalid GitHub repository, PR number or read token');
    }
    this.owner = owner;
    this.repo = repo;
    this.number = number;
    this.token = token;
    this.fetcher = fetcher;
    this.endpoint = apiUrl.replace(/\/$/, '');
  }

  private async request(url: string, input?: Record<string, unknown>): Promise<unknown> {
    const response = await this.fetcher(url, {
      method: input ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + this.token, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(input ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(input ? { body: JSON.stringify(input) } : {}),
    });
    if (!response.ok) throw new Error('GitHub API read failed: HTTP ' + response.status);
    const body: unknown = await response.json();
    if (!Array.isArray(body)) {
      const obj = object(body, 'GitHub API response');
      if (Array.isArray(obj.errors) && obj.errors.length) {
        throw new Error('GitHub GraphQL errors: ' + JSON.stringify(obj.errors).slice(0, 350));
      }
    }
    return body;
  }

  private async graph(query: string, number: number, after: string | null): Promise<Record<string, unknown>> {
    const payload = object(await this.request(this.endpoint + '/graphql', {
      query, variables: { owner: this.owner, repo: this.repo, number, after },
    }), 'GraphQL response');
    return object(object(payload.data, 'GraphQL data').repository, 'GraphQL repository');
  }

  async closingInfo(): Promise<ClosingInfo> {
    const issues: Issue[] = [];
    let cursor: string | null = null;
    for (let n = 0; n < 50; n++) {
      const data = await this.graph(CLOSING_QUERY, this.number, cursor);
      const pr = object(data.pullRequest, 'Pull request');
      const branch = object(data.defaultBranchRef, 'Default branch');
      if (typeof pr.baseRefName !== 'string' || typeof branch.name !== 'string') {
        throw new Error('Missing GitHub PR branch metadata');
      }
      const result = page(pr.closingIssuesReferences, 'closingIssuesReferences', this.owner + '/' + this.repo);
      issues.push(...result.items);
      if (issues.length > LIMIT) throw new Error('Too many PR closing issues');
      if (!result.cursor) return { baseBranch: pr.baseRefName, defaultBranch: branch.name, issues };
      cursor = result.cursor;
    }
    throw new Error('Incomplete PR closing-issue pagination');
  }

  async subIssues(number: number): Promise<Issue[]> {
    const issues: Issue[] = [];
    let cursor: string | null = null;
    for (let n = 0; n < 50; n++) {
      const data = await this.graph(CHILDREN_QUERY, number, cursor);
      const result = page(object(data.issue, 'Issue #' + number).subIssues, 'subIssues', this.owner + '/' + this.repo);
      issues.push(...result.items);
      if (issues.length > LIMIT) throw new Error('Too many sub-issues');
      if (!result.cursor) return issues;
      cursor = result.cursor;
    }
    throw new Error('Incomplete sub-issue pagination at #' + number);
  }

  async parentIssue(number: number): Promise<Issue | null> {
    const data = await this.graph(PARENT_QUERY, number, null);
    const record = object(data.issue, 'Issue #' + number);
    if (!Object.hasOwn(record, 'parent')) throw new Error('Missing native issue parent metadata');
    return record.parent === null ? null : issue(record.parent, this.owner + '/' + this.repo);
  }

  async changedFiles(): Promise<ChangedFile[]> {
    const files: ChangedFile[] = [];
    for (let n = 1; n <= 30; n++) {
      const url = this.endpoint + '/repos/' + this.owner + '/' + this.repo +
        '/pulls/' + this.number + '/files?per_page=100&page=' + n;
      const items = await this.request(url);
      if (!Array.isArray(items)) throw new Error('Incomplete changed-file response');
      for (const value of items) {
        const file = object(value, 'Changed file');
        if (typeof file.filename !== 'string' || typeof file.status !== 'string') {
          throw new Error('Incomplete changed-file metadata');
        }
        if (file.previous_filename !== undefined && typeof file.previous_filename !== 'string') {
          throw new Error('Incomplete changed-file metadata');
        }
        files.push({ filename: file.filename, status: file.status,
          ...(file.previous_filename === undefined ? {} : { previous: file.previous_filename }) });
      }
      if (items.length < PAGE_SIZE) return files;
    }
    throw new Error('PR changed-file pagination reached GitHub API limit');
  }

  private baseSha?: string;

  async baseFile(path: string): Promise<string | undefined> {
    const repo = this.endpoint + '/repos/' + this.owner + '/' + this.repo;
    if (!this.baseSha) {
      const base = object(object(await this.request(repo + '/pulls/' + this.number), 'Pull request').base, 'PR base');
      if (typeof base.sha !== 'string' || !/^[0-9a-f]{40}$/.test(base.sha)) throw new Error('Missing PR base revision');
      this.baseSha = base.sha;
    }
    const url = repo + '/contents/' + path.split('/').map(encodeURIComponent).join('/') + '?ref=' + this.baseSha;
    const response = await this.fetcher(url, { headers: {
      Authorization: 'Bearer ' + this.token, Accept: 'application/vnd.github.raw+json',
      'X-GitHub-Api-Version': '2022-11-28',
    } });
    if (response.status === 404) return undefined;
    if (!response.ok) throw new Error('GitHub API read failed: HTTP ' + response.status);
    return response.text();
  }
}

/** Apply the existing OKF structural validator (bundle mode) to every required root. */
export function validateBundleStructure(bundle: string, checkout: string = process.cwd()): void {
  const validator = fileURLToPath(new URL('./validate.mts', import.meta.url));
  const result = spawnSync(process.execPath,
    [validator, '--bundle', resolve(checkout, validScope(bundle))],
    { encoding: 'utf8', timeout: 60_000 });
  if (result.error || result.status !== 0) {
    throw new Error('OKF validation failed for ' + bundle + ': ' +
      (result.error?.message ?? (result.stdout + result.stderr).trim()).slice(0, 1200));
  }
}

export function checkoutSnapshot(directory: string = process.cwd()): Snapshot {
  const root = resolve(directory);
  return {
    async read(path: string): Promise<string | undefined> {
      if (!path || path.startsWith('/') || path.includes('\\') ||
          path.split('/').some(x => x === '.' || x === '..')) {
        throw new Error('Unsafe checked-out file path: ' + path);
      }
      const name = resolve(root, path);
      if (relative(root, name).split(sep)[0] === '..') throw new Error('Path leaves checkout');
      try {
        if (!(await lstat(name)).isFile()) return;
        const actual = await realpath(name);
        if (relative(root, actual).split(sep)[0] === '..') throw new Error('File leaves checkout');
        return await readFile(name, 'utf8');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
        throw error;
      }
    },
  };
}

async function main(): Promise<void> {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  const token = process.env.GITHUB_TOKEN;
  if (!eventPath || !token) throw new Error('GITHUB_EVENT_PATH/GITHUB_TOKEN missing');
  const event = object(JSON.parse(await readFile(eventPath, 'utf8')) as unknown, 'GitHub event');
  const repo = object(event.repository, 'Event repository');
  if (typeof repo.full_name !== 'string' || typeof event.number !== 'number' || !Number.isSafeInteger(event.number)) {
    throw new Error('GitHub PR event lacks repository/number');
  }
  const api = new GitHubDecisionApi(repo.full_name, event.number, token);
  const outcome = await evaluateDecisionPr(api, checkoutSnapshot());
  if (!outcome.passed) throw new Error('Decision OKF gate: ' + outcome.errors.join('; ') +
    ' (Decision issues: ' + outcome.decisions.join(', ') + ')');
  for (const bundle of outcome.bundles) validateBundleStructure(bundle);
  console.log('Decision OKF gate passed: ' + outcome.decisions.length +
    ' Decision(s), ' + outcome.bundles.length + ' required bundle(s).');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error('Decision OKF gate failed: ' + String(error));
    process.exitCode = 1;
  });
}
