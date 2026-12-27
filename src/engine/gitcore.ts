// ---------------------------------------------------------------------------
// gitcore.ts — the simulated git engine for the Git & GitHub course. Full
// snapshots per commit (files are small; honesty beats delta gymnastics),
// a staged index, branches, tags, merge machinery, stash, reflog, and a
// github.com-shaped remote side (repos with refs and PRs) that push/pull/
// clone talk to. Everything is plain JSON-able state so a learner's repo
// survives save/restore exactly like the rest of the island.
// ---------------------------------------------------------------------------

import { Fs, FsNode, joinPath } from './fs'

export interface GitCommit {
  hash: string
  parents: string[]
  message: string
  author: string
  time: number
  /** full tree snapshot: repo-relative path -> content */
  tree: Record<string, string>
}

export interface GitStash {
  msg: string
  /** worktree state of tracked files that differed from HEAD; null = deleted */
  files: Record<string, string | null>
  base: string
  time: number
}

export interface GitRepo {
  root: string
  headBranch: string
  /** set when HEAD points at a commit rather than a branch */
  detached: string | null
  /** where `git switch -` goes */
  prevBranch: string | null
  commits: Record<string, GitCommit>
  branches: Record<string, string>
  /** remote-tracking refs: origin -> { main: hash } */
  remotes: Record<string, Record<string, string>>
  remoteUrls: Record<string, string>
  /** branch -> 'origin/main' style upstream */
  upstream: Record<string, string>
  tags: Record<string, string>
  /** staged content: relPath -> content (adds and modifications) */
  index: Record<string, string>
  /** paths staged for deletion (git rm / git add of a deleted path) */
  indexDeletes: string[]
  /** merge in progress: the label of the branch being merged in */
  merging: string | null
  /** paths this merge conflicted on (still-unmerged until added + committed) */
  conflicts: string[]
  /** the theirs-hash of a merge in progress (second parent of the merge commit) */
  mergeTheirs: string | null
  config: Record<string, string>
  reflog: { hash: string; label: string }[]
  stashes: GitStash[]
  counter: number
}

/** a pull request on the simulated github */
export interface GhPr {
  number: number
  title: string
  body: string
  head: string
  base: string
  state: 'open' | 'merged'
}

/** a repository hosted on the simulated github */
export interface GhRepo {
  owner: string
  name: string
  defaultBranch: string
  commits: Record<string, GitCommit>
  refs: Record<string, string>
  prs: GhPr[]
  prCounter: number
  /** hash generator state (remote repos mint their own hashes) */
  counter: number
}

export const GH_HOST = 'github.com'
export const DEFAULT_AUTHOR = 'tako <tako@shellisland.dev>'

export function emptyGithub(): Record<string, GhRepo> {
  return {}
}

export function newRepo(root: string): GitRepo {
  return {
    root,
    headBranch: '',
    detached: null,
    prevBranch: null,
    commits: {},
    branches: {},
    remotes: {},
    remoteUrls: {},
    upstream: {},
    tags: {},
    index: {},
    indexDeletes: [],
    merging: null,
    conflicts: [],
    mergeTheirs: null,
    config: {},
    reflog: [],
    stashes: [],
    counter: 1,
  }
}

export function newGhRepo(owner: string, name: string, defaultBranch = 'main'): GhRepo {
  return { owner, name, defaultBranch, commits: {}, refs: {}, prs: [], prCounter: 0, counter: 1 }
}

/**
 * Parse a remote URL into its github key ('owner/name') — or null when the
 * URL is not a repo this simulated github knows how to host.
 * Accepts https://github.com/o/n(.git) and git@github.com:o/n(.git).
 */
export function ghKeyFromUrl(url: string): { key: string; owner: string; name: string } | null {
  const m =
    /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/.exec(url) ??
    /^git@github\.com:([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?$/.exec(url)
  if (!m) return null
  return { key: `${m[1]}/${m[2]}`, owner: m[1], name: m[2] }
}

/** The URL shape git prints in messages. */
export function ghDisplayUrl(key: string): string {
  return `${GH_HOST}:${key}.git`
}

// ---- lookups -----------------------------------------------------------------

/** Nearest repo containing `dir` (the root itself or an ancestor), else null. */
export function repoFor(repos: Record<string, GitRepo>, dir: string): GitRepo | null {
  let cur = dir
  for (;;) {
    const r = repos[cur]
    if (r) return r
    const parent = cur.slice(0, cur.lastIndexOf('/')) || '/'
    if (parent === cur || cur === '/') return null
    cur = parent
  }
}

/** Repo-relative path of an absolute path inside the repo ('' at the root). */
export function repoPath(repo: GitRepo, abs: string): string {
  if (abs === repo.root) return ''
  if (abs.startsWith(repo.root + '/')) return abs.slice(repo.root.length + 1)
  return abs
}

export function absPath(repo: GitRepo, rel: string): string {
  return rel === '' ? repo.root : joinPath(repo.root, rel)
}

export function headHash(repo: GitRepo): string | null {
  if (repo.detached) return repo.detached
  return repo.branches[repo.headBranch] ?? null
}

export function currentAuthor(repo: GitRepo): string {
  const name = repo.config['user.name'] ?? 'tako'
  const email = repo.config['user.email'] ?? 'tako@shellisland.dev'
  return `${name} <${email}>`
}

export function short(hash: string): string {
  return hash.slice(0, 7)
}

// ---- history -----------------------------------------------------------------

export function commitOf(repo: GitRepo, hash: string | null): GitCommit | null {
  return hash ? repo.commits[hash] ?? null : null
}

export function headCommit(repo: GitRepo): GitCommit | null {
  return commitOf(repo, headHash(repo))
}

export function headTree(repo: GitRepo): Record<string, string> {
  return { ...(headCommit(repo)?.tree ?? {}) }
}

/** Walk first-parent history from a commit, newest first. */
export function historyOf(repo: GitRepo, hash: string | null): GitCommit[] {
  const out: GitCommit[] = []
  let cur = commitOf(repo, hash)
  const guard = new Set<string>()
  while (cur && !guard.has(cur.hash)) {
    guard.add(cur.hash)
    out.push(cur)
    cur = commitOf(repo, cur.parents[0] ?? null)
  }
  return out
}

export function isAncestor(repo: GitRepo, maybeAncestor: string, of: string): boolean {
  return historyOf(repo, of).some((c) => c.hash === maybeAncestor)
}

/** First common ancestor of two commits (null when the histories never met). */
export function mergeBase(repo: GitRepo, a: string, b: string): string | null {
  const seen = new Set(historyOf(repo, a).map((c) => c.hash))
  for (const c of historyOf(repo, b)) {
    if (seen.has(c.hash)) return c.hash
  }
  return null
}

// ---- trees ---------------------------------------------------------------------

/** Tree a commit SHOULD have right now: HEAD tree overridden by the index. */
export function stagedTree(repo: GitRepo): Record<string, string> {
  const tree = headTree(repo)
  for (const [p, c] of Object.entries(repo.index)) tree[p] = c
  for (const p of repo.indexDeletes) delete tree[p]
  return tree
}

/**
 * Put a commit's tree onto the real filesystem: every path tracked by the
 * CURRENT head (plus the index) is written/deleted to match the new tree;
 * files untracked by the old head are left alone (or created if the new tree
 * has them). This is what checkout / reset --hard / merge actually DO.
 */
export function applyTreeToFs(repo: GitRepo, fs: Fs, tree: Record<string, string>): void {
  const tracked = new Set([
    ...Object.keys(headTree(repo)),
    ...Object.keys(repo.index),
    ...repo.indexDeletes,
  ])
  for (const p of tracked) {
    if (!(p in tree)) {
      const abs = absPath(repo, p)
      const node = fs.tryGet(abs, 'tako')
      if (node && node.kind === 'file') {
        const dir = fs.get(parentOf(abs), 'tako')
        dir.children = dir.children.filter((c) => c !== node)
      }
    }
  }
  for (const [p, content] of Object.entries(tree)) {
    const abs = absPath(repo, p)
    if (fs.tryGet(abs, 'tako')?.kind !== 'file') fs.createFileDeep(abs, content, 'tako')
    else fs.createFile(abs, content, { user: 'tako' })
  }
}

function parentOf(abs: string): string {
  const i = abs.lastIndexOf('/')
  return i <= 0 ? '/' : abs.slice(0, i)
}

// ---- status ---------------------------------------------------------------------

export function readIgnore(repo: GitRepo, fs: Fs): string[] {
  const node = fs.tryGet(joinPath(repo.root, '.gitignore'), 'tako')
  if (!node || node.kind !== 'file') return []
  return node.content
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '' && !l.startsWith('#'))
}

export function isIgnored(repo: GitRepo, fs: Fs, rel: string): boolean {
  const parts = rel.split('/')
  for (const pat of readIgnore(repo, fs)) {
    if (pat.endsWith('/')) {
      const dirPat = pat.slice(0, -1)
      if (parts.some((p) => p === dirPat)) return true
    } else if (pat.includes('*')) {
      const re = new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '$')
      if (re.test(parts[parts.length - 1]) || re.test(rel)) return true
    } else if (pat === rel || parts.includes(pat)) {
      return true
    }
  }
  return false
}

/** All non-ignored file paths under `abs` (repo-relative), recursively. */
export function walkWorktree(repo: GitRepo, fs: Fs, abs: string): string[] {
  const out: string[] = []
  const node = fs.tryGet(abs, 'tako')
  if (!node) return out
  const walk = (dir: FsNode, prefix: string) => {
    for (const c of dir.children) {
      const p = prefix ? `${prefix}/${c.name}` : c.name
      if (isIgnored(repo, fs, p)) continue
      if (c.kind === 'file') out.push(p)
      else walk(c, p)
    }
  }
  if (node.kind === 'file') {
    const rel = repoPath(repo, abs)
    if (rel && !isIgnored(repo, fs, rel)) out.push(rel)
  } else {
    walk(node, repoPath(repo, abs))
  }
  return out
}

export interface Status {
  /** staged adds/modifications */
  staged: string[]
  /** staged deletions */
  stagedDeleted: string[]
  /** tracked, changed on disk since staging */
  modified: string[]
  /** tracked, missing on disk (not staged) */
  deleted: string[]
  /** on disk, not tracked, not ignored */
  untracked: string[]
  /** merge conflicts whose markers are still on disk */
  conflicted: string[]
}

export function statusOf(repo: GitRepo, fs: Fs): Status {
  const st: Status = { staged: [], stagedDeleted: [], modified: [], deleted: [], untracked: [], conflicted: [] }
  const head = headTree(repo)

  for (const [p, c] of Object.entries(repo.index)) {
    if (head[p] === undefined || head[p] !== c) st.staged.push(p)
  }
  for (const p of repo.indexDeletes) if (p in head) st.stagedDeleted.push(p)

  if (repo.conflicts.length > 0) {
    for (const p of repo.conflicts) {
      const node = fs.tryGet(absPath(repo, p), 'tako')
      if (node?.kind === 'file' && /^(<{7}|={7}$|>{7})/m.test(node.content)) st.conflicted.push(p)
    }
  }

  const seen = new Set<string>()
  const consider = (rel: string) => {
    if (seen.has(rel)) return
    seen.add(rel)
    const node = fs.tryGet(absPath(repo, rel), 'tako')
    const stagedContent = repo.index[rel] ?? head[rel]
    if (stagedContent === undefined) {
      if (!isIgnored(repo, fs, rel)) st.untracked.push(rel)
      return
    }
    if (!node) {
      if (!repo.indexDeletes.includes(rel)) st.deleted.push(rel)
      return
    }
    if (node.kind === 'file' && node.content !== stagedContent && node.content !== repo.index[rel]) st.modified.push(rel)
  }
  for (const p of Object.keys(head)) consider(p)
  for (const p of Object.keys(repo.index)) consider(p)
  for (const p of walkWorktree(repo, fs, repo.root)) consider(p)
  return st
}

export function isClean(st: Status): boolean {
  return (
    st.staged.length === 0 &&
    st.stagedDeleted.length === 0 &&
    st.modified.length === 0 &&
    st.deleted.length === 0 &&
    st.untracked.length === 0 &&
    st.conflicted.length === 0
  )
}

// ---- diff ---------------------------------------------------------------------

/** LCS line diff producing unified-ish hunks with 3 lines of context. */
export function lineDiff(oldText: string, newText: string): string[] {
  const a = oldText.split('\n')
  const b = newText.split('\n')
  const n = a.length
  const m = b.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  type Op = { t: ' ' | '-' | '+'; line: string }
  const ops: Op[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ t: ' ', line: a[i] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ t: '-', line: a[i] })
      i++
    } else {
      ops.push({ t: '+', line: b[j] })
      j++
    }
  }
  while (i < n) ops.push({ t: '-', line: a[i++] })
  while (j < m) ops.push({ t: '+', line: b[j++] })

  const hunks: string[] = []
  let idx = 0
  while (idx < ops.length) {
    if (ops[idx].t === ' ') {
      idx++
      continue
    }
    const start = Math.max(0, idx - 3)
    let end = idx
    while (end < ops.length) {
      if (ops[end].t !== ' ') {
        end++
        continue
      }
      // stop at a quiet run of 4+ context lines
      if (ops.slice(end, end + 4).every((o) => o.t === ' ')) break
      end++
    }
    end = Math.min(ops.length, end + 3)
    let aCount = 0
    let bCount = 0
    const body: string[] = []
    for (let k = start; k < end; k++) {
      body.push(ops[k].t + ops[k].line)
      if (ops[k].t !== '+') aCount++
      if (ops[k].t !== '-') bCount++
    }
    hunks.push(`@@ -${start + 1},${aCount} +${start + 1},${bCount} @@`)
    hunks.push(...body)
    idx = end
  }
  return hunks
}

export interface FileDiff {
  path: string
  lines: string[]
  added: number
  removed: number
}

export function diffTrees(
  from: Record<string, string>,
  to: Record<string, string>,
  opts: { only?: string[] } = {},
): FileDiff[] {
  const paths = new Set([...Object.keys(from), ...Object.keys(to)])
  const out: FileDiff[] = []
  for (const p of [...paths].sort()) {
    if (opts.only && !opts.only.includes(p)) continue
    const a = from[p]
    const b = to[p]
    if (a === b) continue
    const lines = [`diff --git a/${p} b/${p}`]
    if (a === undefined) lines.push('new file mode 100644')
    if (b === undefined) lines.push('deleted file mode 100644')
    lines.push(`--- ${a === undefined ? '/dev/null' : 'a/' + p}`)
    lines.push(`+++ ${b === undefined ? '/dev/null' : 'b/' + p}`)
    lines.push(...lineDiff(a ?? '', b ?? ''))
    out.push({
      path: p,
      lines,
      added: lines.filter((l) => l.startsWith('+') && !l.startsWith('+++')).length,
      removed: lines.filter((l) => l.startsWith('-') && !l.startsWith('---')).length,
    })
  }
  return out
}

/** The classic ` 1 file changed, 2 insertions(+), 1 deletion(-)` summary. */
export function changeSummary(files: { added: number; removed: number }[]): string {
  const f = files.length
  const ins = files.reduce((s, x) => s + x.added, 0)
  const del = files.reduce((s, x) => s + x.removed, 0)
  const parts = [`${f} file${f === 1 ? '' : 's'} changed`]
  if (ins) parts.push(`${ins} insertion${ins === 1 ? '' : 's'}(+)`)
  if (del) parts.push(`${del} deletion${del === 1 ? '' : 's'}(-)`)
  return parts.join(', ')
}

// ---- commits ---------------------------------------------------------------------

export function makeHash(repo: GitRepo): string {
  const n = repo.counter++
  let x = (Math.imul(repo.root.length, 31) ^ Math.imul(n, 2654435761) ^ repo.reflog.length ^ 0x9e3779b9) >>> 0
  let h = ''
  for (let i = 0; i < 10; i++) {
    x = (Math.imul(x, 1103515245) + 12345 + n) >>> 0
    h += x.toString(16).padStart(8, '0').slice(0, 4)
  }
  return h
}

export function createCommit(
  repo: GitRepo,
  message: string,
  tree: Record<string, string>,
  parents: string[],
): GitCommit {
  const commit: GitCommit = {
    hash: makeHash(repo),
    parents,
    message,
    author: currentAuthor(repo),
    time: Date.now(),
    tree,
  }
  repo.commits[commit.hash] = commit
  return commit
}

/** Attach a commit (and its missing ancestors) to a repo — used by clone/fetch. */
export function adoptCommit(repo: GitRepo, commit: GitCommit): void {
  if (!repo.commits[commit.hash]) repo.commits[commit.hash] = commit
}

function reflog(repo: GitRepo, hash: string, label: string): void {
  repo.reflog.unshift({ hash, label })
}

/** Write a tree to disk, clear the index, move HEAD, record the reflog. */
export function applyAndMove(
  repo: GitRepo,
  fs: Fs,
  tree: Record<string, string>,
  hash: string,
  label: string,
): void {
  applyTreeToFs(repo, fs, tree)
  repo.index = {}
  repo.indexDeletes = []
  if (repo.detached) repo.detached = hash
  else repo.branches[repo.headBranch] = hash
  reflog(repo, hash, label)
}

// ---- merge -----------------------------------------------------------------------

export interface MergeOutcome {
  kind: 'up-to-date' | 'fast-forward' | 'merged' | 'conflict'
  /** the resulting tree (merged / conflict-markered) — commands apply it */
  tree?: Record<string, string>
  /** for 'merged': the merge commit itself (the branch must move to it) */
  hash?: string
  theirs?: string
  base?: string
  conflicts?: string[]
  /** message a merge COMMIT should carry for this outcome */
  message?: string
}

/** Three-way merge of full trees. Conflicted files get real conflict markers. */
export function mergeTrees(
  baseTree: Record<string, string>,
  oursTree: Record<string, string>,
  theirsTree: Record<string, string>,
  theirLabel: string,
): { tree: Record<string, string>; conflicts: string[] } {
  const tree: Record<string, string> = {}
  const conflicts: string[] = []
  const paths = new Set([...Object.keys(baseTree), ...Object.keys(oursTree), ...Object.keys(theirsTree)])
  const nl = (s: string | undefined) => (s === undefined ? '' : s.endsWith('\n') || s === '' ? s : s + '\n')
  for (const p of paths) {
    const b = baseTree[p]
    const o = oursTree[p]
    const t = theirsTree[p]
    if (o === t) {
      if (o !== undefined) tree[p] = o
    } else if (b === o) {
      // we did not touch it — take theirs (including their deletion)
      if (t !== undefined) tree[p] = t
    } else if (b === t) {
      // they did not touch it — keep ours
      if (o !== undefined) tree[p] = o
    } else {
      conflicts.push(p)
      tree[p] = `<<<<<<< HEAD\n${nl(o)}=======\n${nl(t)}>>>>>>> ${theirLabel}\n`
    }
  }
  return { tree, conflicts }
}

/**
 * Merge `theirHash` into the current branch. Returns what happened; the
 * COMMAND layer applies trees to the fs (it owns the filesystem handle).
 * For a conflict, `tree` holds the marker files — write them out and set
 * the repo's merging/conflicts state.
 */
export function doMerge(repo: GitRepo, theirHash: string, theirLabel: string): MergeOutcome {
  const ours = headHash(repo)!
  const base = mergeBase(repo, ours, theirHash)
  if (base === theirHash) return { kind: 'up-to-date' }

  const theirsCommit = commitOf(repo, theirHash)!
  const isRemote = theirLabel.startsWith('origin/')
  const branchName = isRemote ? theirLabel : theirLabel
  const mergeMsg = isRemote
    ? `Merge remote-tracking branch '${theirLabel}'`
    : `Merge branch '${branchName}'`

  if (base === ours) {
    return { kind: 'fast-forward', tree: theirsCommit.tree, theirs: theirHash }
  }
  const result = mergeTrees(
    commitOf(repo, base)!.tree,
    commitOf(repo, ours)!.tree,
    theirsCommit.tree,
    theirLabel,
  )
  if (result.conflicts.length > 0) {
    return {
      kind: 'conflict',
      tree: result.tree,
      conflicts: result.conflicts,
      base: base ?? undefined,
      theirs: theirHash,
      message: mergeMsg,
    }
  }
  const merge = createCommit(repo, mergeMsg, result.tree, [ours, theirHash])
  return { kind: 'merged', tree: merge.tree, hash: merge.hash, theirs: theirHash, message: mergeMsg }
}

// ---- refs -----------------------------------------------------------------------

/** Resolve HEAD, a branch, tag, remote ref, HEAD~N / HEAD^N, HEAD@{n}, or a (short) hash. */
export function resolveRef(repo: GitRepo, ref: string): string | null {
  if (ref === 'HEAD') return headHash(repo)
  const reflogRef = /^HEAD@\{(\d+)\}$/.exec(ref)
  if (reflogRef) {
    const entry = repo.reflog[parseInt(reflogRef[1], 10)]
    return entry ? entry.hash : null
  }
  const modsMatch = /^(.+?)(([~^]\d*)+)$/.exec(ref)
  if (modsMatch && !repo.branches[ref] && !repo.tags[ref]) {
    let hash: string | null = resolveRef(repo, modsMatch[1])
    for (const m of ref.slice(modsMatch[1].length).matchAll(/[~^](\d*)/g)) {
      const n = m[1] === '' ? 1 : parseInt(m[1], 10)
      for (let k = 0; k < n; k++) {
        const c = commitOf(repo, hash)
        if (!c) return null
        hash = c.parents[0] ?? null
      }
    }
    return hash
  }
  if (repo.branches[ref] !== undefined) return repo.branches[ref]
  if (repo.tags[ref]) return repo.tags[ref]
  const slash = ref.indexOf('/')
  if (slash > 0) {
    const remote = repo.remotes[ref.slice(0, slash)]
    const b = remote?.[ref.slice(slash + 1)]
    if (b) return b
  }
  if (repo.commits[ref]) return ref
  const prefix = Object.keys(repo.commits).find((h) => h.startsWith(ref))
  return prefix ?? null
}

// ---- github -----------------------------------------------------------------------

/** Copy every commit reachable from `hash` (plus merge parents) to a store. */
export function syncCommitsTo(target: Record<string, GitCommit>, repo: GitRepo, hash: string): void {
  for (const c of historyOf(repo, hash)) {
    if (!target[c.hash]) target[c.hash] = c
    for (const p of c.parents) {
      const pc = commitOf(repo, p)
      if (pc && !target[p]) target[p] = pc
    }
  }
}

/** Copy a repo's commits (recursively through parents) from a GhRepo into a local repo. */
export function adoptFrom(local: GitRepo, remote: GhRepo, hash: string): void {
  const stack = [hash]
  const seen = new Set<string>()
  while (stack.length) {
    const h = stack.pop()!
    if (seen.has(h)) continue
    seen.add(h)
    const c = remote.commits[h]
    if (!c) continue
    adoptCommit(local, c)
    stack.push(...c.parents)
  }
}
