// ---------------------------------------------------------------------------
// commands-git.ts — the Git & GitHub course command set: a working simulated
// git (init/status/add/commit/log/diff/branch/switch/merge/restore/reset/
// revert/reflog/tag/stash/rm/mv/remote/push/fetch/pull/clone/config) plus a
// small `gh` CLI talking to the simulated github.com (auth, repo create, PRs).
// Registered into COMMANDS by commands.ts, same seam as commands-netsec.ts.
// Real output shapes everywhere — the course teaches by matching what
// learners will see on a real machine.
// ---------------------------------------------------------------------------

import { joinPath, userHome } from './fs'
import { ShellSession } from './shell'
import { GitSeedCommit, GitSeedSpec } from '../content/types'
import { CmdCtx, CmdDef, out, err, absResolve } from './cmdkit'
import {
  DEFAULT_AUTHOR,
  GH_HOST,
  GitCommit,
  GitRepo,
  adoptFrom,
  applyAndMove,
  applyTreeToFs,
  changeSummary,
  createCommit,
  diffTrees,
  doMerge,
  ghDisplayUrl,
  ghKeyFromUrl,
  headCommit,
  headHash,
  headTree,
  historyOf,
  isAncestor,
  isClean,
  mergeBase,
  mergeTrees,
  newGhRepo,
  newRepo,
  repoFor,
  repoPath,
  resolveRef,
  short,
  stagedTree,
  statusOf,
  syncCommitsTo,
  walkWorktree,
} from './gitcore'

// ---- shared helpers -----------------------------------------------------------

function gitUsage(ctx: CmdCtx): number {
  out(
    ctx,
    [
      'usage: git <subcommand> [args]',
      '',
      '  init status add commit log diff show',
      '  branch switch checkout merge restore reset revert',
      '  tag stash reflog remote push fetch pull clone config',
      '',
      'Tip: man git explains every subcommand this island supports.',
    ].join('\n') + '\n',
  )
  return 0
}

/** The repo containing cwd, or an honest git-style fatal. */
function needRepo(ctx: CmdCtx): GitRepo | null {
  const repo = repoFor(ctx.sess.repos, ctx.sess.cwd)
  if (!repo) {
    err(
      ctx,
      'fatal: not a git repository (or any of the parent directories): .git\n',
    )
    return null
  }
  return repo
}

/** Repo for an explicitly given path argument (falls back to cwd's repo). */
function repoAtPath(ctx: CmdCtx, path: string): GitRepo | null {
  const abs = path.startsWith('/') ? path : joinPath(ctx.sess.cwd, path)
  return repoFor(ctx.sess.repos, abs)
}

function authorOf(repo: GitRepo): string {
  return repo.config['user.name']
    ? `${repo.config['user.name']} <${repo.config['user.email'] ?? 'tako@shellisland.dev'}>`
    : DEFAULT_AUTHOR
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function gitDate(t: number): string {
  const d = new Date(t)
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const mm = String(d.getUTCMinutes()).padStart(2, '0')
  const ss = String(d.getUTCSeconds()).padStart(2, '0')
  return `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')} ${hh}:${mm}:${ss} ${d.getUTCFullYear()} +0000`
}

function resolveRepoRef(repo: GitRepo, ref: string): string | null {
  return resolveRef(repo, ref)
}

/** True when any recorded conflict path still carries markers on disk. */
function unresolvedConflicts(ctx: CmdCtx, repo: GitRepo): string[] {
  const st = statusOf(repo, ctx.sess.fs)
  return st.conflicted
}

/** merge label used in messages: 'origin/x' stays, plain branches get quoted */
function mergeMsgFor(label: string): string {
  return label.startsWith('origin/')
    ? `Merge remote-tracking branch '${label}'`
    : `Merge branch '${label}'`
}

// ---- init -----------------------------------------------------------------------

const gitInit: CmdDef = {
  brief: 'create an empty git repository',
  run: (ctx) => {
    const argv = ctx.argv.slice(1)
    const target = argv.find((a) => !a.startsWith('-')) ?? '.'
    const root = absResolve(ctx.sess, target)
    const existing = ctx.sess.repos[root]
    if (existing) {
      out(ctx, `Reinitialized existing Git repository in ${root}/.git/\n`)
      return 0
    }
    const node = ctx.sess.fs.tryGet(root, 'tako')
    if (node && node.kind !== 'dir') {
      err(ctx, `fatal: cannot mkdir ${root}: Not a directory\n`)
      return 1
    }
    if (!node) ctx.sess.fs.mkdir(root, { recursive: true, user: 'tako' })
    const repo = newRepo(root)
    repo.headBranch = 'main'
    ctx.sess.repos[root] = repo
    out(ctx, `Initialized empty Git repository in ${root}/.git/\n`)
    return 0
  },
}

// ---- status -----------------------------------------------------------------------

function listBlock(ctx: CmdCtx, title: string, hint: string, paths: string[], label: (p: string) => string) {
  out(ctx, `${title}:\n`)
  if (hint) out(ctx, `  (${hint})\n`)
  for (const p of paths.sort()) out(ctx, `\t${label(p)}\n`)
}

const gitStatus: CmdDef = {
  brief: 'show what changed in the repo',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const st = statusOf(repo, ctx.sess.fs)
    const noCommits = historyOf(repo, headHash(repo)).length === 0

    const branchName = repo.detached ? 'HEAD (detached)' : repo.headBranch
    out(ctx, `On branch ${branchName}\n`)
    const up = repo.upstream[repo.headBranch]
    if (up && !repo.detached) {
      const remoteName = up.split('/')[0]
      const remoteBranch = up.slice(remoteName.length + 1)
      const remoteTip = repo.remotes[remoteName]?.[remoteBranch]
      const localTip = headHash(repo)
      if (remoteTip && localTip) {
        if (remoteTip === localTip) out(ctx, `Your branch is up to date with '${up}'.\n`)
        else if (isAncestor(repo, localTip, remoteTip)) {
          const behind = historyOf(repo, remoteTip).length - historyOf(repo, localTip).length
          out(ctx, `Your branch is behind '${up}' by ${behind} commit${behind === 1 ? '' : 's'}, and can be fast-forwarded.\n`)
        } else if (isAncestor(repo, remoteTip, localTip)) {
          const ahead = historyOf(repo, localTip).length - historyOf(repo, remoteTip).length
          out(ctx, `Your branch is ahead of '${up}' by ${ahead} commit${ahead === 1 ? '' : 's'}.\n`)
        } else {
          out(ctx, `Your branch and '${up}' have diverged.\n`)
        }
      }
    }
    if (repo.merging) out(ctx, `You are in the middle of a merge.\n`)
    if (noCommits) out(ctx, `\nNo commits yet\n`)

    if (st.conflicted.length > 0) {
      listBlock(ctx, 'Unmerged paths', 'use "git add <file>..." to mark resolution', st.conflicted, (p) => `both modified:   ${p}`)
    }
    if (st.staged.length > 0 || st.stagedDeleted.length > 0) {
      out(ctx, `Changes to be committed:\n`)
      out(ctx, `  (use "git restore --staged <file>..." to unstage)\n`)
      for (const p of st.staged.sort()) {
        const isNew = !(p in headTree(repo))
        out(ctx, `\t${isNew ? 'new file:     ' : 'modified:     '}${p}\n`)
      }
      for (const p of st.stagedDeleted.sort()) out(ctx, `\tdeleted:      ${p}\n`)
    }
    if (st.modified.length > 0 || st.deleted.length > 0) {
      out(ctx, `Changes not staged for commit:\n`)
      out(ctx, `  (use "git add <file>..." to update what will be committed)\n`)
      out(ctx, `  (use "git restore <file>..." to discard changes in working directory)\n`)
      for (const p of st.modified.sort()) out(ctx, `\tmodified:     ${p}\n`)
      for (const p of st.deleted.sort()) out(ctx, `\tdeleted:      ${p}\n`)
    }
    if (st.untracked.length > 0) {
      listBlock(
        ctx,
        'Untracked files',
        'use "git add <file>..." to include in what will be committed',
        st.untracked,
        (p) => p,
      )
    }
    if (isClean(st)) {
      out(ctx, `nothing to commit, working tree clean\n`)
    } else if (
      st.staged.length === 0 &&
      st.stagedDeleted.length === 0 &&
      st.conflicted.length === 0 &&
      st.modified.length === 0 &&
      st.deleted.length === 0
    ) {
      out(ctx, `nothing added to commit but untracked files present (use "git add" to track)\n`)
    }
    return 0
  },
}

// ---- add -------------------------------------------------------------------------

const gitAdd: CmdDef = {
  brief: 'stage file changes for the next commit',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const argv = ctx.argv.slice(1).filter((a) => a !== '--')
    const all = argv.some((a) => a === '-A' || a === '--all')
    const targets = argv.filter((a) => !a.startsWith('-'))
    if (!all && targets.length === 0) {
      err(ctx, "Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?\n")
      return 1
    }
    const fs = ctx.sess.fs
    const paths = all ? ['.'] : targets
    let added = 0
    for (const t of paths) {
      const abs = absResolve(ctx.sess, t)
      const rel = repoPath(repo, abs)
      if (!abs.startsWith(repo.root)) {
        err(ctx, `fatal: ${t}: '${t}' is outside repository\n`)
        return 1
      }
      const node = fs.tryGet(abs, 'tako')
      if (!node) {
        // deleting? staging a deleted tracked file is legal; unknown paths are not
        const tracked = rel in headTree(repo) || rel in repo.index || repo.indexDeletes.includes(rel)
        if (tracked) {
          if (!repo.indexDeletes.includes(rel)) repo.indexDeletes.push(rel)
          delete repo.index[rel]
          added++
          continue
        }
        err(ctx, `fatal: pathspec '${t}' did not match any files\n`)
        return 1
      }
      for (const p of walkWorktree(repo, fs, abs)) {
        const content = fs.tryGet(joinPath(repo.root, p), 'tako')?.content ?? ''
        if (repo.indexDeletes.includes(p)) repo.indexDeletes = repo.indexDeletes.filter((x) => x !== p)
        if (repo.index[p] === undefined || repo.index[p] !== content) added++
        repo.index[p] = content
      }
      // stage deletions of tracked files that vanished under this path
      const head = headTree(repo)
      const prefix = rel === '' ? '' : rel + '/'
      for (const p of Object.keys(head)) {
        if (!p.startsWith(prefix)) continue
        if (!fs.tryGet(joinPath(repo.root, p), 'tako')) {
          if (!repo.indexDeletes.includes(p)) {
            repo.indexDeletes.push(p)
            added++
          }
          delete repo.index[p]
        }
      }
    }
    void added
    return 0
  },
}

// ---- rm / mv -----------------------------------------------------------------------

const gitRm: CmdDef = {
  brief: 'remove tracked files and stage the deletion',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const cached = ctx.argv.includes('--cached')
    const targets = ctx.argv.slice(1).filter((a) => !a.startsWith('-'))
    if (targets.length === 0) {
      err(ctx, 'fatal: No pathspec was given. Which files should I remove?\n')
      return 1
    }
    const fs = ctx.sess.fs
    for (const t of targets) {
      const abs = absResolve(ctx.sess, t)
      const rel = repoPath(repo, abs)
      const tracked = rel in headTree(repo) || rel in repo.index
      if (!tracked) {
        err(ctx, `fatal: pathspec '${t}' did not match any files\n`)
        return 1
      }
      if (!cached) {
        const node = fs.tryGet(abs, 'tako')
        if (node && node.kind === 'file') {
          const dir = fs.get(abs.slice(0, abs.lastIndexOf('/')) || '/', 'tako')
          dir.children = dir.children.filter((c) => c !== node)
        }
      }
      if (!repo.indexDeletes.includes(rel)) repo.indexDeletes.push(rel)
      delete repo.index[rel]
    }
    return 0
  },
}

const gitMv: CmdDef = {
  brief: 'move or rename tracked files (stages the rename)',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const [srcArg, dstArg] = ctx.argv.slice(1)
    if (!srcArg || !dstArg) {
      err(ctx, 'usage: git mv <source> <destination>\n')
      return 1
    }
    const src = absResolve(ctx.sess, srcArg)
    let finalDst = absResolve(ctx.sess, dstArg)
    if (dstArg.endsWith('/')) finalDst = joinPath(finalDst, srcArg.split('/').filter(Boolean).pop() ?? '')
    const node = ctx.sess.fs.tryGet(src, 'tako')
    if (!node) {
      err(ctx, `fatal: bad source, source='${srcArg}' does not exist\n`)
      return 1
    }
    const srcRel = repoPath(repo, src)
    if (!(srcRel in headTree(repo)) && !(srcRel in repo.index)) {
      err(ctx, `fatal: not under version control, source=${srcArg}\n`)
      return 1
    }
    ctx.sess.fs.move(src, finalDst, 'tako')
    const dstRel = repoPath(repo, finalDst)
    // stage the rename: old path deleted, new path staged with its content
    const content = node.content
    if (!repo.indexDeletes.includes(srcRel)) repo.indexDeletes.push(srcRel)
    delete repo.index[srcRel]
    repo.index[dstRel] = content
    return 0
  },
}

// ---- commit -----------------------------------------------------------------------

const gitCommit: CmdDef = {
  brief: 'record staged changes as a new commit',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    let mIdx = args.findIndex((a) => a === '-m' || a === '--message')
    if (mIdx === -1) {
      // combined short flags: -am, -ma — the m means "message follows"
      mIdx = args.findIndex((a) => /^-[a-z]*m[a-z]*$/.test(a) && a !== '-m')
    }
    const message = mIdx !== -1 ? args[mIdx + 1] : undefined
    const amend = args.includes('--amend')
    const stageTracked = args.some((a) => a === '-a' || a === '--all' || /^-[a-z]*a[a-z]*$/.test(a))

    // -a stages edits/deletions of TRACKED files only (new files still need add)
    if (stageTracked) {
      const fs = ctx.sess.fs
      const head = headTree(repo)
      for (const p of Object.keys(head)) {
        const node = fs.tryGet(joinPath(repo.root, p), 'tako')
        if (!node) {
          if (!repo.indexDeletes.includes(p)) repo.indexDeletes.push(p)
          delete repo.index[p]
        } else if (node.kind === 'file' && node.content !== head[p]) {
          repo.index[p] = node.content
        }
      }
    }

    const unmerged = unresolvedConflicts(ctx, repo)
    if (unmerged.length > 0) {
      err(
        ctx,
        `error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add <file>'\nhint: as appropriate to mark resolution and make a commit.\n`,
      )
      return 1
    }

    if (repo.merging && repo.mergeTheirs) {
      // finishing a merge: parents = [HEAD, theirs]
      const parents = [headHash(repo)!, repo.mergeTheirs]
      const msg = message ?? mergeMsgFor(repo.merging)
      const tree = stagedTree(repo)
      const commit = createCommit(repo, msg, tree, parents)
      applyAndMove(repo, ctx.sess.fs, tree, commit.hash, `commit (merge): ${msg}`)
      repo.merging = null
      repo.mergeTheirs = null
      repo.conflicts = []
      out(ctx, `[${repo.detached ? 'detached HEAD' : repo.headBranch} ${short(commit.hash)}] ${msg}\n`)
      return 0
    }

    if (amend) {
      const head = headCommit(repo)
      if (!head) {
        err(ctx, 'fatal: You have nothing to amend.\n')
        return 1
      }
      const tree = stagedTree(repo)
      const msg = message ?? head.message
      const commit = createCommit(repo, msg, tree, head.parents)
      applyAndMove(repo, ctx.sess.fs, tree, commit.hash, `commit (amend): ${msg}`)
      const diffs = diffTrees(head.tree, commit.tree)
      out(ctx, `[${repo.detached ? 'detached HEAD' : repo.headBranch} ${short(commit.hash)}] ${msg}\n`)
      if (diffs.length) out(ctx, ` ${changeSummary(diffs)}\n`)
      return 0
    }

    const tree = stagedTree(repo)
    const head = headCommit(repo)
    if (!message) {
      err(
        ctx,
        `hint: Waiting for your editor... but this island keeps it simple:\nusage: git commit -m "your message"\nAborting\n`,
      )
      return 1
    }
    const sameAsHead =
      head && JSON.stringify(Object.entries(tree).sort()) === JSON.stringify(Object.entries(head.tree).sort())
    if (sameAsHead || (!head && Object.keys(tree).length === 0)) {
      out(ctx, `On branch ${repo.headBranch}\nnothing to commit, working tree clean\n`)
      return 1
    }
    const parents = head ? [head.hash] : []
    const commit = createCommit(repo, message, tree, parents)
    applyAndMove(repo, ctx.sess.fs, tree, commit.hash, `commit: ${message}`)
    out(ctx, `[${repo.headBranch}${parents.length === 0 ? ' (root-commit)' : ''} ${short(commit.hash)}] ${message}\n`)
    const diffs = diffTrees(head?.tree ?? {}, tree)
    if (diffs.length) {
      out(ctx, ` ${changeSummary(diffs)}\n`)
      for (const d of diffs) {
        const isNew = !(d.path in (head?.tree ?? {}))
        const isGone = !(d.path in tree)
        if (isNew) out(ctx, ` create mode 100644 ${d.path}\n`)
        if (isGone) out(ctx, ` delete mode 100644 ${d.path}\n`)
      }
    }
    return 0
  },
}

// ---- log / show / diff ---------------------------------------------------------------

function printLog(ctx: CmdCtx, repo: GitRepo, commits: GitCommit[], oneline: boolean): number {
  if (commits.length === 0) {
    err(ctx, `fatal: your current branch '${repo.headBranch}' does not have any commits yet\n`)
    return 128
  }
  for (const c of commits) {
    if (oneline) {
      out(ctx, `${short(c.hash)} ${c.message}\n`)
      continue
    }
    out(ctx, `commit ${c.hash}\n`)
    const tags = Object.entries(repo.tags).filter(([, h]) => h === c.hash).map(([t]) => t)
    if (tags.length) out(ctx, `Tag: ${tags.join(', ')}\n`)
    if (c.parents.length > 1) {
      out(ctx, `Merge: ${c.parents.map(short).join(' ')}\n`)
    }
    out(ctx, `Author: ${c.author}\n`)
    out(ctx, `Date:   ${gitDate(c.time)}\n\n`)
    out(ctx, `    ${c.message}\n\n`)
  }
  return 0
}

const gitLog: CmdDef = {
  brief: 'show the commit history',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    const oneline = args.includes('--oneline')
    const nIdx = args.findIndex((a) => a === '-n' || a === '--max-count')
    const limit = nIdx !== -1 ? parseInt(args[nIdx + 1], 10) : Infinity
    const graph = args.includes('--graph')
    const refArg = args.find((a, i) => !a.startsWith('-') && (nIdx === -1 || i !== nIdx + 1))
    const start = refArg ? resolveRepoRef(repo, refArg) : headHash(repo)
    if (!start) {
      err(ctx, `fatal: ambiguous argument '${refArg}': unknown revision\n`)
      return 128
    }
    const commits = historyOf(repo, start).slice(0, Number.isNaN(limit) ? undefined : limit)
    if (graph && !oneline) return printLog(ctx, repo, commits, false)
    if (graph) {
      for (const c of commits) out(ctx, `* ${short(c.hash)} ${c.message}\n`)
      return 0
    }
    return printLog(ctx, repo, commits, oneline)
  },
}

const gitShow: CmdDef = {
  brief: 'show one commit: what it changed',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const ref = ctx.argv[1] ?? 'HEAD'
    const hash = resolveRepoRef(repo, ref)
    const c = hash ? repo.commits[hash] : null
    if (!c) {
      err(ctx, `fatal: ambiguous argument '${ref}': unknown revision\n`)
      return 128
    }
    out(ctx, `commit ${c.hash}\n`)
    if (c.parents.length > 1) out(ctx, `Merge: ${c.parents.map(short).join(' ')}\n`)
    out(ctx, `Author: ${c.author}\n`)
    out(ctx, `Date:   ${gitDate(c.time)}\n\n`)
    out(ctx, `    ${c.message}\n\n`)
    const parent = c.parents[0] ? repo.commits[c.parents[0]] : null
    const diffs = diffTrees(parent?.tree ?? {}, c.tree)
    for (const d of diffs) out(ctx, d.lines.join('\n') + '\n')
    return 0
  },
}

const gitDiff: CmdDef = {
  brief: 'show unstaged changes (or --staged)',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    const staged = args.includes('--staged') || args.includes('--cached')
    const pathArg = args.find((a) => !a.startsWith('-') && a !== '--')
    const only = pathArg ? [repoPath(repo, absResolve(ctx.sess, pathArg))].filter((p) => p !== '') : undefined
    const diffs = staged
      ? diffTrees(headTree(repo), stagedTree(repo), { only })
      : diffTrees(stagedTree(repo), worktreeTracked(repo, ctx.sess), { only })
    if (diffs.length === 0) return 0
    for (const d of diffs) out(ctx, d.lines.join('\n') + '\n')
    return 0
  },
}

/** The tracked files as they exist on disk right now (index wins over HEAD). */
function worktreeTracked(repo: GitRepo, sess: ShellSession): Record<string, string> {
  const tree = stagedTree(repo)
  for (const p of Object.keys(tree)) {
    const node = sess.fs.tryGet(joinPath(repo.root, p), 'tako')
    if (!node || node.kind !== 'file') delete tree[p]
    else tree[p] = node.content
  }
  return tree
}

// ---- branch -------------------------------------------------------------------------

const gitBranch: CmdDef = {
  brief: 'list or create branches',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    const allF = args.includes('-a')
    const del = args.find((a) => a === '-d' || a === '-D')
    const name = args.find((a) => !a.startsWith('-') && a !== del)
    if (del) {
      if (!name) {
        err(ctx, 'fatal: branch name required\n')
        return 1
      }
      if (name === repo.headBranch) {
        err(ctx, `error: Cannot delete branch '${name}' checked out at '${repo.root}'\n`)
        return 1
      }
      if (!(name in repo.branches)) {
        err(ctx, `error: branch '${name}' not found.\n`)
        return 1
      }
      if (del === '-d' && !isAncestor(repo, repo.branches[name], headHash(repo)!)) {
        err(ctx, `error: the branch '${name}' is not fully merged.\nhint: If you are sure you want to delete it, run 'git branch -D ${name}'.\n`)
        return 1
      }
      const gone = repo.branches[name]
      delete repo.branches[name]
      delete repo.upstream[name]
      out(ctx, `Deleted branch ${name} (was ${short(gone)}).\n`)
      return 0
    }
    if (name) {
      if (repo.branches[name] !== undefined) {
        err(ctx, `fatal: a branch named '${name}' already exists\n`)
        return 1
      }
      repo.branches[name] = headHash(repo)!
      return 0
    }
    const names = Object.keys(repo.branches).sort()
    for (const n of names) {
      out(ctx, `${n === repo.headBranch && !repo.detached ? '* ' : '  '}${n}\n`)
    }
    if (allF) {
      for (const [remote, refs] of Object.entries(repo.remotes)) {
        for (const b of Object.keys(refs).sort()) {
          out(ctx, `  remotes/${remote}/${b}\n`)
        }
      }
    }
    return 0
  },
}

// ---- switch / checkout ---------------------------------------------------------------

function switchTo(ctx: CmdCtx, repo: GitRepo, target: string, create: boolean): number {
  if (create) {
    if (repo.branches[target] !== undefined) {
      err(ctx, `fatal: a branch named '${target}' already exists\n`)
      return 1
    }
    repo.branches[target] = headHash(repo)!
    repo.reflog.unshift({ hash: headHash(repo)!, label: `checkout: moving from ${repo.headBranch} to ${target}` })
  }
  if (target === '-') {
    if (!repo.prevBranch) {
      err(ctx, 'fatal: no previous branch to return to\n')
      return 1
    }
    return doSwitch(ctx, repo, repo.prevBranch)
  }
  return doSwitch(ctx, repo, target)
}

function doSwitch(ctx: CmdCtx, repo: GitRepo, target: string): number {
  const fs = ctx.sess.fs
  const destHash = repo.branches[target]
  if (destHash === undefined) {
    // maybe a commit hash → detached HEAD
    const hash = resolveRepoRef(repo, target)
    const c = hash ? repo.commits[hash] : null
    if (!c) {
      err(ctx, `fatal: invalid reference: ${target}\n`)
      return 1
    }
    const guard = switchGuard(ctx, repo, c.tree)
    if (guard) {
      err(ctx, guard)
      return 1
    }
    repo.prevBranch = repo.detached ? repo.prevBranch : repo.headBranch
    // apply BEFORE moving HEAD — the old tracked set defines what to clean up
    applyTreeToFs(repo, fs, c.tree)
    repo.index = {}
    repo.indexDeletes = []
    repo.detached = c.hash
    repo.reflog.unshift({ hash: c.hash, label: `checkout: moving from ${repo.prevBranch} to ${short(c.hash)}` })
    out(
      ctx,
      `Note: switching to '${target}'.\n\nHEAD is now at ${short(c.hash)} ${c.message}\n`,
    )
    return 0
  }
  const guard = switchGuard(ctx, repo, repo.commits[destHash].tree)
  if (guard) {
    err(ctx, guard)
    return 1
  }
  if (!repo.detached) repo.prevBranch = repo.headBranch
  // apply BEFORE moving HEAD — the old tracked set defines what to clean up
  applyTreeToFs(repo, fs, repo.commits[destHash].tree)
  repo.index = {}
  repo.indexDeletes = []
  repo.detached = null
  repo.headBranch = target
  repo.reflog.unshift({ hash: destHash, label: `checkout: moving from ${repo.prevBranch} to ${target}` })
  out(ctx, `Switched to branch '${target}'\n`)
  const up = repo.upstream[target]
  if (up) {
    const remoteName = up.split('/')[0]
    const branch = up.slice(remoteName.length + 1)
    const tip = repo.remotes[remoteName]?.[branch]
    if (tip === destHash) out(ctx, `Your branch is up to date with '${up}'.\n`)
  }
  return 0
}

/** Refuse to switch when dirty paths would be clobbered (real git behavior). */
function switchGuard(ctx: CmdCtx, repo: GitRepo, destTree: Record<string, string>): string | null {
  const st = statusOf(repo, ctx.sess.fs)
  if (isClean(st)) return null
  const cur = headTree(repo)
  const dirty = new Set([...st.staged, ...st.stagedDeleted, ...st.modified, ...st.deleted])
  const clobbered = [...dirty].filter((p) => cur[p] !== destTree[p] && !(p in destTree && cur[p] === undefined))
  if (clobbered.length === 0) return null
  return (
    `error: Your local changes to the following files would be overwritten by checkout:\n` +
    clobbered.map((p) => `\t${p}\n`).join('') +
    `Please commit your changes or stash them before you switch branches.\nAborting\n`
  )
}

const gitSwitch: CmdDef = {
  brief: 'switch to a branch (-c creates it)',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    const create = args.includes('-c')
    const target = args.find((a) => !a.startsWith('-')) ?? (args.includes('-') ? '-' : undefined)
    if (!target) {
      err(ctx, 'usage: git switch <branch>   (-c creates a new branch)\n')
      return 1
    }
    return switchTo(ctx, repo, target, create)
  },
}

const gitCheckout: CmdDef = {
  brief: 'the classic switch command (-b creates a branch)',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const dashDash = ctx.argv.includes('--')
    const args = ctx.argv.slice(1).filter((a) => a !== '--')
    const create = args.includes('-b')
    const target = args.find((a) => !a.startsWith('-'))
    if (!target) {
      err(ctx, 'usage: git checkout <branch>   (-b creates one; -- <file> restores a file)\n')
      return 1
    }
    if (dashDash) {
      // git checkout -- <file> → restore that file from the index
      const rc = restoreOne(ctx, repo, target, false)
      if (rc !== 0) return rc
      return 0
    }
    return switchTo(ctx, repo, target, create)
  },
}

// ---- restore --------------------------------------------------------------------------

function restoreOne(ctx: CmdCtx, repo: GitRepo, pathArg: string, fromStaged: boolean): number {
  const abs = absResolve(ctx.sess, pathArg)
  const rel = repoPath(repo, abs)
  const source = fromStaged ? headTree(repo) : repo.index[rel] !== undefined ? { [rel]: repo.index[rel] } : headTree(repo)
  const content = source[rel]
  if (content === undefined) {
    err(ctx, `error: pathspec '${pathArg}' did not match any file(s) known to git\n`)
    return 1
  }
  if (fromStaged) {
    // unstage: index goes back to HEAD's version
    delete repo.index[rel]
    repo.indexDeletes = repo.indexDeletes.filter((p) => p !== rel)
    return 0
  }
  const node = ctx.sess.fs.tryGet(abs, 'tako')
  if (node && node.kind === 'file') node.content = content
  else ctx.sess.fs.createFileDeep(abs, content, 'tako')
  return 0
}

const gitRestore: CmdDef = {
  brief: 'unstage (--staged) or discard worktree changes',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1).filter((a) => a !== '--')
    const fromStaged = args.includes('--staged')
    const paths = args.filter((a) => !a.startsWith('-'))
    if (paths.length === 0) {
      err(ctx, 'fatal: you must specify path(s) to restore\n')
      return 1
    }
    let rc = 0
    for (const p of paths) {
      const r = restoreOne(ctx, repo, p, fromStaged)
      if (r !== 0) rc = r
    }
    return rc
  },
}

// ---- merge -----------------------------------------------------------------------------

const gitMerge: CmdDef = {
  brief: 'join another branch into the current one',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    if (args.includes('--abort')) {
      if (!repo.merging) {
        err(ctx, 'fatal: There is no merge to abort (MERGE_HEAD missing).\n')
        return 1
      }
      applyTreeToFs(repo, ctx.sess.fs, headTree(repo))
      repo.index = {}
      repo.indexDeletes = []
      repo.merging = null
      repo.mergeTheirs = null
      repo.conflicts = []
      return 0
    }
    const label = args.find((a) => !a.startsWith('-'))
    if (!label) {
      err(ctx, 'usage: git merge <branch>   (--abort gives up on a conflicted merge)\n')
      return 1
    }
    const theirs = resolveRepoRef(repo, label)
    if (!theirs) {
      err(ctx, `merge: ${label} - not something we can merge\n`)
      return 1
    }
    if (repo.merging) {
      err(ctx, 'error: Merging is not possible because you have unmerged files.\nhint: Fix them up in the work tree, or use git merge --abort.\n')
      return 1
    }
    const st = statusOf(repo, ctx.sess.fs)
    if (!isClean(st) && st.staged.length === 0 && st.stagedDeleted.length === 0 && (st.modified.length > 0 || st.deleted.length > 0 || st.conflicted.length > 0)) {
      err(
        ctx,
        `error: Your local changes to the following files would be overwritten by merge:\n${[...st.modified, ...st.deleted, ...st.conflicted].map((p) => `\t${p}\n`).join('')}Please commit your changes or stash them before you merge.\nAborting\n`,
      )
      return 1
    }

    const outcome = doMerge(repo, theirs, label)
    switch (outcome.kind) {
      case 'up-to-date':
        out(ctx, 'Already up to date.\n')
        return 0
      case 'fast-forward': {
        const oldHead = headHash(repo)!
        const theirsCommit = repo.commits[theirs]
        applyAndMove(repo, ctx.sess.fs, outcome.tree!, theirs, `merge ${label}: Fast-forward`)
        out(ctx, `Updating ${short(oldHead)}..${short(theirs)}\n`)
        out(ctx, `Fast-forward\n`)
        const diffs = diffTrees(repo.commits[oldHead].tree, theirsCommit.tree)
        if (diffs.length) {
          for (const d of diffs) out(ctx, ` ${d.path} | ${d.added + d.removed} ${'+'.repeat(Math.min(d.added, 12))}${'-'.repeat(Math.min(d.removed, 12))}\n`)
          out(ctx, ` ${changeSummary(diffs)}\n`)
        }
        return 0
      }
      case 'conflict': {
        applyMergeConflict(repo, ctx.sess.fs, outcome, theirs, label)
        for (const p of outcome.conflicts!.sort()) out(ctx, `Auto-merging ${p}\nCONFLICT (content): Merge conflict in ${p}\n`)
        out(ctx, `Automatic merge failed; fix conflicts and then commit the result.\n`)
        return 1
      }
      case 'merged': {
        const before = headHash(repo)!
        applyAndMove(repo, ctx.sess.fs, outcome.tree!, outcome.hash!, `merge ${label}: Merge made by the 'ort' strategy.`)
        const diffs = diffTrees(repo.commits[before].tree, outcome.tree!)
        for (const d of diffs) out(ctx, ` ${d.path} | ${d.added + d.removed} ${'+'.repeat(Math.min(d.added, 12))}${'-'.repeat(Math.min(d.removed, 12))}\n`)
        out(ctx, ` ${changeSummary(diffs)}\n`)
        out(ctx, `Merge made by the 'ort' strategy.\n`)
        return 0
      }
    }
  },
}

// ---- reset / revert / reflog ------------------------------------------------------------

const gitReset: CmdDef = {
  brief: 'move HEAD (and optionally the worktree) back',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    const mode = args.includes('--hard') ? 'hard' : args.includes('--soft') ? 'soft' : 'mixed'
    const positional = args.filter((a) => !a.startsWith('-'))
    // `git reset HEAD <file>...` — unstage one or more paths
    if (positional.length > 1) {
      let rc = 0
      for (const p of positional.slice(1)) {
        const r = restoreOne(ctx, repo, p, true)
        if (r !== 0) rc = r
      }
      return rc
    }
    const ref = positional[0] ?? 'HEAD'
    const hash = resolveRepoRef(repo, ref)
    if (!hash) {
      err(ctx, `fatal: ambiguous argument '${ref}': unknown revision\n`)
      return 128
    }
    const target = repo.commits[hash]
    if (!target) {
      err(ctx, `fatal: ambiguous argument '${ref}': unknown revision\n`)
      return 128
    }
    repo.reflog.unshift({ hash, label: `reset: moving to ${ref}` })
    if (mode === 'soft') {
      // real git keeps the undone commit's state staged, ready to re-commit
      const undone = headTree(repo)
      repo.index = { ...undone }
      repo.indexDeletes = []
      if (repo.detached) repo.detached = hash
      else repo.branches[repo.headBranch] = hash
      return 0
    }
    const tree = target.tree
    repo.index = {}
    repo.indexDeletes = []
    if (mode === 'hard') {
      applyTreeToFs(repo, ctx.sess.fs, tree)
    }
    if (repo.detached) repo.detached = hash
    else repo.branches[repo.headBranch] = hash
    if (mode === 'hard') {
      out(ctx, `HEAD is now at ${short(hash)} ${target.message}\n`)
    }
    return 0
  },
}

const gitRevert: CmdDef = {
  brief: 'undo a commit with a new, safer commit',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const ref = ctx.argv[1]
    if (!ref) {
      err(ctx, 'usage: git revert <commit>   (HEAD reverts the latest one)\n')
      return 1
    }
    const hash: string | null = resolveRepoRef(repo, ref)
    const c = hash ? repo.commits[hash] : null
    if (!c || c.parents.length !== 1) {
      err(ctx, `error: commit ${ref || 'HEAD'} is a merge commit but no '-m' option was given.\n`)
      return 1
    }
    const parent = repo.commits[c.parents[0]]
    // 3-way: base = the bad commit itself, ours = now, theirs = the state before it
    const result = mergeTrees(c.tree, headTree(repo), parent.tree, ref)
    if (result.conflicts.length > 0) {
      err(ctx, `error: could not revert ${short(c.hash)}...\nhint: your newer work touched the same lines — revert would clash.\nhint: resolve by hand (this island keeps reverting teachable).\n`)
      return 1
    }
    const msg = `Revert "${c.message}"\n\nThis reverts commit ${c.hash}.`.split('\n')[0]
    const commit = createCommit(repo, msg, result.tree, [headHash(repo)!])
    applyAndMove(repo, ctx.sess.fs, result.tree, commit.hash, `revert: ${msg}`)
    out(ctx, `[${repo.headBranch} ${short(commit.hash)}] ${msg}\n`)
    return 0
  },
}

const gitReflog: CmdDef = {
  brief: 'show every move HEAD ever made',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    if (repo.reflog.length === 0) {
      err(ctx, 'fatal: your current branch has no reflog yet\n')
      return 128
    }
    repo.reflog.forEach((e, i) => {
      out(ctx, `${e.hash} HEAD@{${i}}: ${e.label}\n`)
    })
    return 0
  },
}

// ---- tag ------------------------------------------------------------------------------

const gitTag: CmdDef = {
  brief: 'list or create tags (named milestones)',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1).filter((a) => a !== '-a' && a !== '--annotate')
    const del = args.includes('-d')
    const rest = args.filter((a) => !a.startsWith('-'))
    if (del) {
      const name = rest[0]
      if (!name || !repo.tags[name]) {
        err(ctx, `error: tag '${name}' not found.\n`)
        return 1
      }
      delete repo.tags[name]
      return 0
    }
    if (rest.length === 0) {
      for (const t of Object.keys(repo.tags).sort()) out(ctx, `${t}\n`)
      return 0
    }
    const [name, ref] = rest
    if (repo.tags[name]) {
      err(ctx, `fatal: tag '${name}' already exists\n`)
      return 1
    }
    const hash = ref ? resolveRepoRef(repo, ref) : headHash(repo)
    if (!hash) {
      err(ctx, `fatal: failed to resolve '${ref}' as a valid ref.\n`)
      return 128
    }
    repo.tags[name] = hash
    return 0
  },
}

// ---- stash ------------------------------------------------------------------------------

const gitStash: CmdDef = {
  brief: 'shelve dirty changes and get them back later',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    const sub = args.find((a) => !a.startsWith('-')) ?? 'push'
    const fs = ctx.sess.fs

    if (sub === 'list') {
      repo.stashes.forEach((s, i) => {
        const base = repo.commits[s.base]
        out(ctx, `stash@{${i}}: WIP on ${repo.headBranch}: ${short(s.base)} ${base?.message ?? ''}\n`)
      })
      if (repo.stashes.length === 0) out(ctx, 'No stash entries found.\n')
      return 0
    }

    if (sub === 'pop' || sub === 'apply') {
      const s = repo.stashes.shift()
      if (!s) {
        err(ctx, 'No stash entries found.\n')
        return 1
      }
      // files may record deletions (null) as well as contents
      for (const [p, content] of Object.entries(s.files)) {
        const abs = joinPath(repo.root, p)
        if (content === null) {
          const node = fs.tryGet(abs, 'tako')
          if (node && node.kind === 'file') {
            const dir = fs.get(abs.slice(0, abs.lastIndexOf('/')) || '/', 'tako')
            dir.children = dir.children.filter((c) => c !== node)
          }
        } else {
          const node = fs.tryGet(abs, 'tako')
          if (node && node.kind === 'file') node.content = content
          else fs.createFileDeep(abs, content, 'tako')
        }
      }
      out(ctx, `Dropped refs/stash@{0} (${short(s.base)})\n`)
      return 0
    }

    // push (default): park every dirty tracked change, worktree resets to HEAD
    const st = statusOf(repo, ctx.sess.fs)
    if (st.staged.length === 0 && st.stagedDeleted.length === 0 && st.modified.length === 0 && st.deleted.length === 0) {
      out(ctx, 'No local changes to save\n')
      return 0
    }
    const head = headTree(repo)
    const files: Record<string, string | null> = {}
    for (const p of new Set([...Object.keys(head), ...Object.keys(repo.index)])) {
      const node = fs.tryGet(joinPath(repo.root, p), 'tako')
      const expected = repo.index[p] ?? head[p]
      const onDisk = node && node.kind === 'file' ? node.content : null
      if (onDisk !== expected) files[p] = onDisk
    }
    const mIdx = args.findIndex((a) => a === '-m' || a === '--message')
    const msg = mIdx !== -1 ? args[mIdx + 1] : `WIP on ${repo.headBranch}`
    repo.stashes.unshift({ msg, files, base: headHash(repo)!, time: Date.now() })
    applyTreeToFs(repo, fs, head)
    repo.index = {}
    repo.indexDeletes = []
    out(ctx, `Saved working directory and index state WIP on ${repo.headBranch}: ${short(headHash(repo)!)} ${headCommit(repo)?.message ?? ''}\n`)
    return 0
  },
}

// ---- remote ------------------------------------------------------------------------------

const gitRemote: CmdDef = {
  brief: 'manage the repos this one talks to',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    const sub = args[0]
    if (!sub || sub === '-v') {
      for (const [name, url] of Object.entries(repo.remoteUrls)) {
        out(ctx, `${name}\t${url}${sub === '-v' ? ' (fetch)' : ''}\n`)
        if (sub === '-v') out(ctx, `${name}\t${url} (push)\n`)
      }
      return 0
    }
    if (sub === 'add') {
      const [, name, url] = args
      if (!name || !url) {
        err(ctx, 'usage: git remote add <name> <url>\n')
        return 1
      }
      if (repo.remoteUrls[name]) {
        err(ctx, `error: remote ${name} already exists.\n`)
        return 1
      }
      repo.remoteUrls[name] = url
      repo.remotes[name] = repo.remotes[name] ?? {}
      return 0
    }
    if (sub === 'remove' || sub === 'rm') {
      const name = args[1]
      if (!repo.remoteUrls[name]) {
        err(ctx, `error: No such remote: '${name}'\n`)
        return 1
      }
      delete repo.remoteUrls[name]
      delete repo.remotes[name]
      return 0
    }
    if (sub === 'get-url') {
      const name = args[1]
      if (!repo.remoteUrls[name]) {
        err(ctx, `error: No such remote '${name}'\n`)
        return 1
      }
      out(ctx, `${repo.remoteUrls[name]}\n`)
      return 0
    }
    err(ctx, `error: Unknown subcommand: ${sub}\n`)
    return 1
  },
}

// ---- push / fetch / pull -------------------------------------------------------------------

function ghRepoFor(ctx: CmdCtx, url: string): { key: string; repo: ReturnType<typeof newGhRepo> } | null {
  const parsed = ghKeyFromUrl(url)
  if (!parsed) return null
  const gh = ctx.sess.github[parsed.key]
  if (!gh) return null
  return { key: parsed.key, repo: gh }
}

const gitPush: CmdDef = {
  brief: 'send your commits to the remote (github)',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1)
    const setUpstream = args.includes('-u') || args.includes('--set-upstream')
    const pushTags = args.includes('--tags')
    const positional = args.filter((a) => !a.startsWith('-'))
    const branch = repo.detached ? null : repo.headBranch
    const upstream = branch ? repo.upstream[branch] : undefined
    if (!branch) {
      err(ctx, 'fatal: You are not currently on a branch.\n')
      return 1
    }
    if (!positional[0] && !upstream) {
      err(
        ctx,
        `fatal: The current branch ${branch} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${branch}\n`,
      )
      return 1
    }
    const remoteName = positional[0] ?? upstream!.split('/')[0]
    const refSpec = positional[1]
    const pushBranch = refSpec ?? branch
    const url = repo.remoteUrls[remoteName]
    if (!url) {
      err(ctx, `fatal: '${remoteName}' does not appear to be a git repository\nfatal: Could not read from remote repository.\n`)
      return 1
    }
    const host = ghRepoFor(ctx, url)
    if (!host) {
      err(ctx, `fatal: '${url}' does not appear to be a git repository\nfatal: Could not read from remote repository.\n`)
      return 1
    }
    if (!ctx.sess.ghAuthed) {
      err(
        ctx,
        `remote: Support for password authentication was removed on the island too.\nfatal: Authentication failed for '${url}'\nhint: run 'gh auth login' once, then push again.\n`,
      )
      return 1
    }

    const localHash = repo.branches[pushBranch] ?? (pushBranch === branch ? headHash(repo) : null)
    if (!localHash) {
      err(ctx, `error: src refspec ${pushBranch} does not match any\nerror: failed to push some refs to '${url}'\n`)
      return 1
    }
    const remoteRefs = host.repo.refs
    const remoteHash = remoteRefs[pushBranch]
    if (remoteHash === localHash) {
      out(ctx, `Everything up-to-date\n`)
      return 0
    }
    if (remoteHash && !isAncestor(repo, remoteHash, localHash)) {
      err(
        ctx,
        `To ${url}\n ! [rejected]        ${pushBranch} -> ${pushBranch} (fetch first)\nerror: failed to push some refs to '${url}'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing\nhint: to the same ref. You may want to first integrate the remote changes\nhint: (e.g., 'git pull ...') before pushing again.\n`,
      )
      return 1
    }
    syncCommitsTo(host.repo.commits, repo, localHash)
    const isNew = !remoteHash
    remoteRefs[pushBranch] = localHash
    if (!repo.remotes[remoteName]) repo.remotes[remoteName] = {}
    repo.remotes[remoteName][pushBranch] = localHash
    if (setUpstream) repo.upstream[pushBranch] = `${remoteName}/${pushBranch}`

    out(ctx, `Enumerating objects: ${historyOf(repo, localHash).length}, done.\n`)
    out(ctx, `Writing objects: 100% (3/3), 231 bytes | 231.00 KiB/s, done.\n`)
    out(ctx, `To ${url}\n`)
    if (isNew) out(ctx, ` * [new branch]      ${pushBranch} -> ${pushBranch}\n`)
    else out(ctx, `   ${short(remoteHash)}..${short(localHash)}  ${pushBranch} -> ${pushBranch}\n`)
    if (setUpstream) out(ctx, `branch '${pushBranch}' set up to track '${remoteName}/${pushBranch}'.\n`)

    if (pushTags) {
      for (const [t, h] of Object.entries(repo.tags)) {
        host.repo.commits[h] = repo.commits[h]
      }
    }
    return 0
  },
}

const gitFetch: CmdDef = {
  brief: 'download new commits from the remote without merging',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const remoteName = ctx.argv[1] ?? 'origin'
    const url = repo.remoteUrls[remoteName]
    if (!url) {
      err(ctx, `fatal: '${remoteName}' does not appear to be a git repository\nfatal: Could not read from remote repository.\n`)
      return 1
    }
    const host = ghRepoFor(ctx, url)
    if (!host) {
      err(ctx, `fatal: '${url}' does not appear to be a git repository\n`)
      return 1
    }
    if (!repo.remotes[remoteName]) repo.remotes[remoteName] = {}
    const before = { ...repo.remotes[remoteName] }
    for (const [b, h] of Object.entries(host.repo.refs)) {
      adoptFrom(repo, host.repo, h)
      repo.remotes[remoteName][b] = h
      if (before[b] !== h) {
        out(ctx, `From ${url}\n`)
        out(ctx, ` * [new branch]      ${b}     -> ${remoteName}/${b}\n`)
      }
    }
    return 0
  },
}

const gitPull: CmdDef = {
  brief: 'fetch the remote and merge its new work in',
  run: async (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const rebase = ctx.argv.includes('--rebase')
    const branch = repo.headBranch
    const up = repo.upstream[branch]
    if (!up && !ctx.argv[1]) {
      err(
        ctx,
        `There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\nhint: git push -u origin ${branch} sets the upstream once, and pull works forever after.\n`,
      )
      return 1
    }
    // fetch first (updates origin/*) — with fetch's own argv, not ours
    const fetchRc = await gitFetch.run({ ...ctx, argv: ['git'] })
    if (fetchRc !== 0) return fetchRc
    const remoteName = up ? up.split('/')[0] : ctx.argv[1]?.split(':')[0] ?? 'origin'
    const remoteBranch = up ? up.slice(remoteName.length + 1) : branch
    const remoteHash = repo.remotes[remoteName]?.[remoteBranch]
    if (!remoteHash) {
      err(ctx, `fatal: couldn't find remote ref ${remoteBranch}\n`)
      return 1
    }
    const localHash = headHash(repo)!
    if (localHash === remoteHash) {
      out(ctx, 'Already up to date.\n')
      return 0
    }
    if (isAncestor(repo, remoteHash, localHash)) {
      out(ctx, 'Already up to date.\n')
      return 0
    }
    if (isAncestor(repo, localHash, remoteHash)) {
      // fast-forward
      const before = localHash
      const theirsCommit = repo.commits[remoteHash]
      applyAndMove(repo, ctx.sess.fs, theirsCommit.tree, remoteHash, `pull: Fast-forward`)
      out(ctx, `Updating ${short(before)}..${short(remoteHash)}\nFast-forward\n`)
      const diffs = diffTrees(repo.commits[before].tree, theirsCommit.tree)
      for (const d of diffs) {
        out(ctx, ` ${d.path} | ${d.added + d.removed} ${'+'.repeat(Math.min(d.added, 12))}${'-'.repeat(Math.min(d.removed, 12))}\n`)
      }
      if (diffs.length) out(ctx, ` ${changeSummary(diffs)}\n`)
      return 0
    }
    if (rebase) {
      // replay our commits since the FORK POINT on top of the remote tip
      const base = mergeBase(repo, localHash, remoteHash)
      const localOnly: GitCommit[] = []
      for (const c of historyOf(repo, localHash)) {
        if (c.hash === base) break
        localOnly.unshift(c) // oldest first
      }
      const target = repo.commits[remoteHash]
      applyAndMove(repo, ctx.sess.fs, target.tree, remoteHash, `rebase (start): checkout ${remoteName}/${remoteBranch}`)
      for (const c of localOnly) {
        const nc = createCommit(repo, c.message, c.tree, [headHash(repo)!])
        repo.branches[branch] = nc.hash
        repo.reflog.unshift({ hash: nc.hash, label: `rebase (pick): ${c.message}` })
      }
      if (!repo.remotes[remoteName]) repo.remotes[remoteName] = {}
      repo.remotes[remoteName][remoteBranch] = headHash(repo)!
      // the replayed tip's tree IS the worktree — materialize it (the reset
      // above removed files that only the replayed commits re-add)
      applyTreeToFs(repo, ctx.sess.fs, repo.commits[headHash(repo)!].tree)
      out(ctx, `Successfully rebased and updated refs/heads/${branch}.\n`)
      return 0
    }
    const outcome = doMerge(repo, remoteHash, `${remoteName}/${remoteBranch}`)
    if (outcome.kind === 'up-to-date') {
      out(ctx, 'Already up to date.\n')
      return 0
    }
    if (outcome.kind === 'fast-forward') {
      const before = localHash
      applyAndMove(repo, ctx.sess.fs, outcome.tree!, remoteHash, `pull: Fast-forward`)
      out(ctx, `Updating ${short(before)}..${short(remoteHash)}\nFast-forward\n`)
      const diffs = diffTrees(repo.commits[before].tree, outcome.tree!)
      if (diffs.length) out(ctx, ` ${changeSummary(diffs)}\n`)
      return 0
    }
    if (outcome.kind === 'merged') {
      const before = localHash
      applyAndMove(repo, ctx.sess.fs, outcome.tree!, outcome.hash!, `pull: Merge made by the 'ort' strategy.`)
      out(ctx, `Merge made by the 'ort' strategy.\n`)
      void before
      return 0
    }
    // conflict
    applyMergeConflict(repo, ctx.sess.fs, outcome, remoteHash, `${remoteName}/${remoteBranch}`)
    for (const p of outcome.conflicts!.sort()) out(ctx, `Auto-merging ${p}\nCONFLICT (content): Merge conflict in ${p}\n`)
    out(ctx, `Automatic merge failed; fix conflicts and then commit the result.\n`)
    return 1
  },
}

// ---- clone -----------------------------------------------------------------------------

const gitClone: CmdDef = {
  brief: 'copy a github repository to a new folder',
  run: (ctx) => {
    const url = ctx.argv[1]
    if (!url) {
      err(ctx, "usage: git clone <url>   (e.g. git clone https://github.com/tako/reef-recipes.git)\n")
      return 1
    }
    const parsed = ghKeyFromUrl(url)
    if (!parsed) {
      err(ctx, `fatal: '${url}' does not appear to be a git repository\nfatal: Could not read from remote repository.\n`)
      return 1
    }
    const host = ctx.sess.github[parsed.key]
    if (!host) {
      err(ctx, `fatal: repository '${url}' not found\n`)
      return 1
    }
    const tip = host.refs[host.defaultBranch]
    if (!tip) {
      err(ctx, `warning: You appear to have cloned an empty repository.\n`)
    }
    const dirName = ctx.argv[2] ?? host.name
    const root = absResolve(ctx.sess, dirName)
    if (ctx.sess.repos[root]) {
      err(ctx, `fatal: destination path '${dirName}' already exists and is not an empty directory.\n`)
      return 1
    }
    ctx.sess.fs.mkdir(root, { recursive: true, user: 'tako' })
    const repo = newRepo(root)
    repo.headBranch = host.defaultBranch
    if (tip) {
      adoptFrom(repo, host, tip)
      repo.branches[host.defaultBranch] = tip
      applyTreeToFs(repo, ctx.sess.fs, repo.commits[tip].tree)
    }
    repo.remoteUrls.origin = url
    if (tip) repo.remotes.origin = { [host.defaultBranch]: tip }
    if (tip) repo.upstream[host.defaultBranch] = `origin/${host.defaultBranch}`
    ctx.sess.repos[root] = repo
    out(ctx, `Cloning into '${dirName}'...\n`)
    if (tip) {
      const count = Object.keys(host.commits).length
      out(ctx, `remote: Enumerating objects: ${count}, done.\n`)
      out(ctx, `Receiving objects: 100% (${count}/${count}), done.\n`)
    }
    return 0
  },
}

// ---- config -----------------------------------------------------------------------------

const gitConfig: CmdDef = {
  brief: 'set or read repo settings (user.name, user.email)',
  run: (ctx) => {
    const repo = needRepo(ctx)
    if (!repo) return 128
    const args = ctx.argv.slice(1).filter((a) => a !== '--global')
    const [key, value] = args
    if (!key) {
      err(ctx, 'usage: git config user.name "Your Name"\n')
      return 1
    }
    if (value === undefined) {
      const v = repo.config[key]
      if (v === undefined) return 1
      out(ctx, `${v}\n`)
      return 0
    }
    repo.config[key] = value
    return 0
  },
}

/** Put the repo into a live conflicted-merge state (shared by merge, pull, seeding). */
function applyMergeConflict(
  repo: GitRepo,
  fs: import('./fs').Fs,
  outcome: { tree?: Record<string, string>; conflicts?: string[] },
  theirs: string,
  label: string,
): void {
  repo.merging = label
  repo.mergeTheirs = theirs
  repo.conflicts = outcome.conflicts!
  // stage the cleanly merged part; conflicted paths wait for git add
  const head = headTree(repo)
  for (const [p, content] of Object.entries(outcome.tree!)) {
    if (outcome.conflicts!.includes(p)) continue
    if (head[p] !== content) repo.index[p] = content
    if (repo.indexDeletes.includes(p)) repo.indexDeletes = repo.indexDeletes.filter((x) => x !== p)
  }
  for (const p of Object.keys(head)) {
    if (!(p in outcome.tree!) && !outcome.conflicts!.includes(p)) {
      if (!repo.indexDeletes.includes(p)) repo.indexDeletes.push(p)
    }
  }
  applyTreeToFs(repo, fs, outcome.tree!)
}

// ---- seeding (used by missionSeed) ---------------------------------------------------------

// The seed SPEC lives in content/types.ts (it is content data); the engine
// builds real repos from it here.
export type { GitSeedCommit, GitSeedSpec } from '../content/types'

/** Build a seeded git repository exactly as a mission's content describes. */
export function seedGitRepo(sess: ShellSession, spec: GitSeedSpec): void {
  const root = spec.dir
    ? spec.dir.startsWith('/')
      ? spec.dir
      : spec.dir.startsWith('~')
        ? joinPath(userHome('tako'), spec.dir.slice(1))
        : joinPath(userHome('tako'), spec.dir)
    : null
  const repo = root ? newRepo(root) : null
  if (!repo) {
    // no local repo requested — only standalone github repos (clone lessons)
    for (const gr of spec.githubRepos ?? []) {
      const parsed = ghKeyFromUrl(gr.url)
      if (!parsed) continue
      const gh = newGhRepo(parsed.owner, parsed.name, gr.defaultBranch ?? 'main')
      let cur: string | null = null
      for (const c of gr.commits) {
        const tree = { ...(cur ? gh.commits[cur].tree : {}) }
        for (const [p2, content] of Object.entries(c.files ?? {})) tree[p2] = content
        for (const p2 of c.delete ?? []) delete tree[p2]
        const commit: GitCommit = {
          hash: ghHash(gh),
          parents: cur ? [cur] : [],
          message: c.msg,
          author: 'reefmate <reefmate@shellisland.dev>',
          time: Date.now(),
          tree,
        }
        gh.commits[commit.hash] = commit
        cur = commit.hash
      }
      if (cur) gh.refs[gh.defaultBranch] = cur
      sess.github[parsed.key] = gh
    }
    return
  }
  repo!.headBranch = spec.defaultBranch ?? 'main'
  if (spec.author) {
    const m = /^(.*) <(.*)>$/.exec(spec.author)
    if (m) {
      repo.config['user.name'] = m[1]
      repo.config['user.email'] = m[2]
    }
  }
  sess.repos[root!] = repo!

  const buildOn = (branch: string, parentHash: string | null, commits: GitSeedCommit[]): string => {
    repo.headBranch = branch
    if (!(branch in repo.branches)) repo.branches[branch] = parentHash ?? ''
    let cur = parentHash
    for (const c of commits) {
      const base = cur ? repo.commits[cur].tree : {}
      const tree = { ...base }
      for (const [p, content] of Object.entries(c.files ?? {})) tree[p] = content
      for (const p of c.delete ?? []) delete tree[p]
      const commit = createCommit(repo, c.msg, tree, cur ? [cur] : [])
      cur = commit.hash
    }
    repo.branches[branch] = cur ?? ''
    return cur ?? ''
  }

  const tip = buildOn(repo.headBranch, null, spec.commits ?? [])
  void tip
  for (const b of spec.branches ?? []) {
    let startFrom = repo.branches[b.from ?? ''] ?? repo.branches[repo.headBranch] ?? null
    if (!b.from && b.at !== undefined) {
      const hist = historyOf(repo, repo.branches[repo.headBranch])
      startFrom = hist[hist.length - 1 - b.at]?.hash ?? startFrom
    }
    buildOn(b.name, startFrom, b.commits ?? [])
  }
  // return to the default branch tip
  repo.headBranch = spec.defaultBranch ?? 'main'
  for (const t of spec.tags ?? []) {
    const idx = t.at ?? 0
    const hist = historyOf(repo, repo.branches[repo.headBranch])
    const target = hist[hist.length - 1 - idx] ?? hist[0]
    if (target) repo.tags[t.name] = target.hash
  }
  repo.reflog.unshift({ hash: repo.branches[repo.headBranch] ?? '', label: 'clone: from onboarding' })

  // reflog entries for the authored history, so HEAD@{n} can walk back into it
  const fullHistory = historyOf(repo, repo.branches[repo.headBranch])
  for (let i = fullHistory.length - 1; i >= 0; i--) {
    repo.reflog.unshift({ hash: fullHistory[i].hash, label: `commit: ${fullHistory[i].message}` })
  }

  // "the wipe already happened": HEAD parked on an older commit, the rest
  // dangling-but-recoverable via the reflog above
  if (spec.startAt !== undefined) {
    const full = fullHistory.slice().reverse()
    const target = full[spec.startAt]
    if (target) {
      repo.branches[repo.headBranch] = target.hash
      repo.reflog.unshift({ hash: target.hash, label: `reset: moving to HEAD~${fullHistory.length - 1 - spec.startAt}` })
    }
  }

  // materialize the checked-out branch's files exactly as a checkout would
  const tipHash = repo.branches[repo.headBranch]
  if (tipHash) applyTreeToFs(repo, sess.fs, repo.commits[tipHash].tree)

  // wake up mid-conflict when the story says so
  if (spec.mergeConflict) {
    const theirs = repo.branches[spec.mergeConflict.branch]
    if (theirs) {
      const outcome = doMerge(repo, theirs, spec.mergeConflict.branch)
      if (outcome.kind === 'conflict') {
        applyMergeConflict(repo, sess.fs, outcome, theirs, spec.mergeConflict.branch)
      }
    }
  }

  for (const r of spec.remotes ?? []) {
    const parsed = ghKeyFromUrl(r.url)
    const key = parsed?.key ?? r.url
    const gh = newGhRepo(parsed?.owner ?? 'tako', parsed?.name ?? key.split('/')[1] ?? key)
    sess.github[key] = gh
    // the remote starts as a mirror of the local branch tip, then runs ahead
    const localTip = repo.branches[repo.headBranch]
    syncCommitsTo(gh.commits, repo, localTip)
    gh.refs[repo.headBranch] = localTip
    if (r.ahead && r.ahead.length > 0) {
      let cur: string | null = gh.refs[repo.headBranch]
      const buildTree = (hash: string | null): Record<string, string> => (hash ? gh.commits[hash].tree : {})
      for (const c of r.ahead) {
        const tree = buildTree(cur)
        for (const [p, content] of Object.entries(c.files ?? {})) tree[p] = content
        for (const p of c.delete ?? []) delete tree[p]
        const commit: GitCommit = {
          hash: ghHash(gh),
          parents: cur ? [cur] : [],
          message: c.msg,
          author: 'reefmate <reefmate@shellisland.dev>',
          time: Date.now(),
          tree,
        }
        gh.commits[commit.hash] = commit
        cur = commit.hash
      }
      gh.refs[repo.headBranch] = cur!
    }
    // proposals from earlier missions, still open on the server
    for (const pr of r.prs ?? []) {
      gh.prCounter++
      gh.prs.push({
        number: gh.prCounter,
        title: pr.title,
        body: pr.body ?? '',
        head: pr.head,
        base: pr.base ?? gh.defaultBranch,
        state: 'open',
      })
    }
    // local branches the story says were pushed earlier
    for (const b of r.pushedBranches ?? []) {
      const localTip = repo.branches[b]
      if (localTip) {
        syncCommitsTo(gh.commits, repo, localTip)
        gh.refs[b] = localTip
        repo.remotes[r.name] = repo.remotes[r.name] ?? {}
        repo.remotes[r.name][b] = localTip
        repo.upstream[b] = `${r.name}/${b}`
      }
    }
    // the LOCAL repo's tracking ref stays where the local repo last looked
    repo.remoteUrls[r.name] = r.url
    repo.remotes[r.name] = repo.remotes[r.name] ?? { [repo.headBranch]: repo.branches[repo.headBranch] }
    if (r.ahead && r.ahead.length > 0) {
      // local knows about an OLDER tip: as if the last fetch was before the teammate pushed
      const older = historyOfFrom(gh, gh.refs[repo.headBranch], (r.ahead.length ?? 0))
      repo.remotes[r.name][repo.headBranch] = older ?? repo.branches[repo.headBranch]
    }
    if (repo.headBranch === (spec.defaultBranch ?? 'main')) {
      repo.upstream[repo.headBranch] = `${r.name}/${repo.headBranch}`
    }
  }

  // standalone github repositories (the clone lessons) — also when a local
  // repo exists alongside them
  for (const gr of spec.githubRepos ?? []) {
    const parsed = ghKeyFromUrl(gr.url)
    if (!parsed) continue
    const gh = newGhRepo(parsed.owner, parsed.name, gr.defaultBranch ?? 'main')
    let cur: string | null = null
    for (const c of gr.commits) {
      const tree = { ...(cur ? gh.commits[cur].tree : {}) }
      for (const [p2, content] of Object.entries(c.files ?? {})) tree[p2] = content
      for (const p2 of c.delete ?? []) delete tree[p2]
      const commit: GitCommit = {
        hash: ghHash(gh),
        parents: cur ? [cur] : [],
        message: c.msg,
        author: 'reefmate <reefmate@shellisland.dev>',
        time: Date.now(),
        tree,
      }
      gh.commits[commit.hash] = commit
      cur = commit.hash
    }
    if (cur) gh.refs[gh.defaultBranch] = cur
    sess.github[parsed.key] = gh
  }
}

/** The hash N first-parent steps back from a remote's tip (for stale tracking refs). */
function historyOfFrom(gh: { commits: Record<string, GitCommit> }, tip: string, steps: number): string | null {
  let cur: string | null = tip
  for (let i = 0; i < steps; i++) {
    const c: GitCommit | null = cur ? gh.commits[cur] : null
    if (!c) return null
    cur = c.parents[0] ?? null
  }
  return cur
}

/** Deterministic per-remote commit hash (remote repos keep their own counter). */
function ghHash(gh: GhRepoHashed): string {
  gh.counter++
  let x = (Math.imul(gh.name.length, 31) ^ Math.imul(gh.counter, 2654435761) ^ 0x85ebca6b) >>> 0
  let h = ''
  for (let i = 0; i < 10; i++) {
    x = (Math.imul(x, 1103515245) + 12345 + gh.counter) >>> 0
    h += x.toString(16).padStart(8, '0').slice(0, 4)
  }
  return h
}

type GhRepoHashed = { name: string; counter: number }

// ---- gh — the GitHub CLI -------------------------------------------------------------------

function ghUsage(ctx: CmdCtx): number {
  out(
    ctx,
    [
      'usage: gh <subcommand> [args]',
      '',
      '  auth login        sign in to github.com (simulated)',
      '  repo create NAME  create a new repository',
      '  pr create         open a pull request',
      '  pr list           show open pull requests',
      '  pr view [N]       show one pull request',
      '  pr merge [N]      merge a pull request',
      '',
      'Tip: man gh explains the flags this island supports.',
    ].join('\n') + '\n',
  )
  return 0
}

const ghCmd: CmdDef = {
  brief: 'talk to github.com from the terminal',
  run: (ctx) => {
    const [sub, action, ...rest] = ctx.argv.slice(1)
    if (!sub) return ghUsage(ctx)

    if (sub === 'auth') {
      if (action === 'login') {
        if (ctx.sess.ghAuthed) {
          out(ctx, `✓ Already logged in as tako\n`)
          return 0
        }
        ctx.sess.ghAuthed = true
        out(ctx, `- Logging in...\n`)
        out(ctx, `! Real GitHub opens a browser here; the island keeps it simple.\n`)
        out(ctx, `✓ Logged in as tako\n`)
        return 0
      }
      if (action === 'status') {
        out(ctx, ctx.sess.ghAuthed ? `✓ Logged in to github.com as tako\n` : `✗ Not logged in: run 'gh auth login'\n`)
        return ctx.sess.ghAuthed ? 0 : 1
      }
      err(ctx, 'usage: gh auth login\n')
      return 1
    }

    if (sub === 'repo') {
      if (action === 'create') {
        if (!ctx.sess.ghAuthed) {
          err(ctx, `error: auth required — run 'gh auth login' first\n`)
          return 1
        }
        const name = rest.find((a) => !a.startsWith('-'))
        if (!name) {
          err(ctx, 'usage: gh repo create <name> [--public]\n')
          return 1
        }
        const key = name.includes('/') ? name : `tako/${name}`
        const [owner, repoName] = key.split('/')
        if (ctx.sess.github[key]) {
          err(ctx, `error: repository ${key} already exists\n`)
          return 1
        }
        ctx.sess.github[key] = newGhRepo(owner, repoName)
        out(ctx, `✓ Created repository ${owner}/${repoName} on github.com\n`)
        return 0
      }
      if (action === 'view') {
        const key = rest.find((a) => !a.startsWith('-')) ?? originKeyOf(ctx)
        const gh = key ? ctx.sess.github[key] : null
        if (!gh) {
          err(ctx, `error: repository ${key ?? '(no origin)'} not found\n`)
          return 1
        }
        out(ctx, `${gh.owner}/${gh.name}\n`)
        const tip = gh.refs[gh.defaultBranch]
        let count = 0
        if (tip) {
          const seen = new Set<string>()
          const stack = [tip]
          while (stack.length) {
            const h = stack.pop()!
            if (seen.has(h)) continue
            seen.add(h)
            count++
            stack.push(...(gh.commits[h]?.parents ?? []))
          }
        }
        out(ctx, `default branch: ${gh.defaultBranch} · commits on github: ${count}\n`)
        return 0
      }
      err(ctx, 'usage: gh repo create <name>   |   gh repo view <owner/name>\n')
      return 1
    }

    if (sub === 'pr') {
      return ghPr(ctx, action, rest)
    }

    return ghUsage(ctx)
  },
}

function originKeyOf(ctx: CmdCtx): string | null {
  const repo = repoFor(ctx.sess.repos, ctx.sess.cwd)
  const url = repo?.remoteUrls.origin
  if (!url) return null
  return ghKeyFromUrl(url)?.key ?? null
}

function ghPr(ctx: CmdCtx, action: string | undefined, rest: string[]): number {
  const repo = repoFor(ctx.sess.repos, ctx.sess.cwd)
  const key = originKeyOf(ctx)
  if (action !== 'list' || true) {
    if (!repo || !key) {
      err(ctx, `error: no github repository connected — 'git remote add origin <url>' first\n`)
      return 1
    }
  }
  const gh = ctx.sess.github[key!]
  if (!gh) {
    err(ctx, `error: repository ${key} not found on github\n`)
    return 1
  }
  if (!ctx.sess.ghAuthed) {
    err(ctx, `error: auth required — run 'gh auth login' first\n`)
    return 1
  }
  const branch = repo!.headBranch

  if (action === 'create') {
    const tIdx = rest.indexOf('--title') !== -1 ? rest.indexOf('--title') : rest.indexOf('-t')
    const bIdx = rest.indexOf('--body') !== -1 ? rest.indexOf('--body') : rest.indexOf('-b')
    const fill = rest.includes('--fill')
    const title = tIdx !== -1 ? rest[tIdx + 1] : undefined
    const body = bIdx !== -1 ? rest[bIdx + 1] : ''
    if (branch === gh.defaultBranch) {
      err(ctx, `error: No commits between ${gh.defaultBranch} and ${branch}\nhint: work on a feature branch, push it, then open the PR.\n`)
      return 1
    }
    const pushedTip = gh.refs[branch]
    if (!pushedTip) {
      err(ctx, `error: branch '${branch}' was never pushed — 'git push -u origin ${branch}' first\n`)
      return 1
    }
    const finalTitle = title ?? (fill ? repo!.commits[pushedTip]?.message ?? branch : branch)
    gh.prCounter++
    const number = gh.prCounter
    gh.prs.push({ number, title: finalTitle, body: body ?? '', head: branch, base: gh.defaultBranch, state: 'open' })
    out(ctx, `Creating pull request for '${branch}' into ${gh.defaultBranch} in ${key}\n`)
    out(ctx, `  * https://github.com/${key}/pull/${number}\n`)
    return 0
  }

  if (action === 'list' || action === undefined) {
    const open = gh.prs.filter((p) => p.state === 'open')
    out(ctx, `\nShowing ${open.length} of ${open.length} pull request${open.length === 1 ? '' : 's'} in ${key}\n\n`)
    for (const p of open) {
      out(ctx, `  #${p.number}  ${p.title} [${p.head}]\n`)
    }
    out(ctx, `\n`)
    return 0
  }

  if (action === 'view') {
    const num = parseInt(rest.find((a) => !a.startsWith('-')) ?? '', 10)
    const pr = gh.prs.find((p) => p.number === num || (Number.isNaN(num) && p.state === 'open'))
    if (!pr) {
      err(ctx, `error: no pull request found\n`)
      return 1
    }
    out(ctx, `Pull request #${pr.number}: ${pr.title}\n`)
    out(ctx, `  state: ${pr.state} · head: ${pr.head} · base: ${pr.base}\n`)
    if (pr.body) out(ctx, `\n  ${pr.body}\n`)
    out(ctx, `\n  https://github.com/${key}/pull/${pr.number}\n`)
    return 0
  }

  if (action === 'merge') {
    const num = parseInt(rest.find((a) => !a.startsWith('-')) ?? '', 10)
    const pr = gh.prs.find((p) => p.number === num || (Number.isNaN(num) && p.state === 'open'))
    if (!pr) {
      err(ctx, `error: no open pull request to merge\n`)
      return 1
    }
    if (pr.state === 'merged') {
      err(ctx, `error: pull request #${pr.number} was already merged\n`)
      return 1
    }
    const baseTip = gh.refs[pr.base]
    const headTip = gh.refs[pr.head]
    if (baseTip === undefined || headTip === undefined) {
      err(ctx, `error: refs missing for PR #${pr.number}\n`)
      return 1
    }
    // a merge commit lands on the base branch, GitHub-style
    const baseTree = gh.commits[baseTip]?.tree ?? {}
    const headTreeO = gh.commits[headTip]?.tree ?? {}
    const mergedTree = { ...baseTree, ...headTreeO }
    const commit: GitCommit = {
      hash: ghHash(gh),
      parents: [baseTip, headTip],
      message: `Merge pull request #${pr.number} from ${gh.owner}/${pr.head}`,
      author: 'tako <tako@shellisland.dev>',
      time: Date.now(),
      tree: mergedTree,
    }
    gh.commits[commit.hash] = commit
    gh.refs[pr.base] = commit.hash
    pr.state = 'merged'
    out(ctx, `✓ Merged pull request #${pr.number}: "${pr.title}"\n`)
    return 0
  }

  err(ctx, 'usage: gh pr create | list | view [N] | merge [N]\n')
  return 1
}

// ---- registry ---------------------------------------------------------------------------

export const GIT_COMMANDS: Record<string, CmdDef> = {
  git: {
    brief: 'version control — save snapshots of your work',
    run: (ctx) => {
      const sub = ctx.argv[1]
      if (!sub || sub === 'help' || sub === '--help' || sub === '-h') return gitUsage(ctx)
      if (sub === 'version') {
        out(ctx, 'git version 2.43.0 (takoshell island edition)\n')
        return 0
      }
      err(ctx, `git: '${sub}' is not a git command on this island. See 'git help'.\n`)
      return 1
    },
  },
  gh: ghCmd,
}

// git's subcommands live behind the single `git` entry — dispatched here.
const SUBCOMMANDS: Record<string, CmdDef> = {
  init: gitInit,
  status: gitStatus,
  add: gitAdd,
  rm: gitRm,
  mv: gitMv,
  commit: gitCommit,
  log: gitLog,
  diff: gitDiff,
  show: gitShow,
  branch: gitBranch,
  switch: gitSwitch,
  checkout: gitCheckout,
  restore: gitRestore,
  merge: gitMerge,
  reset: gitReset,
  revert: gitRevert,
  reflog: gitReflog,
  tag: gitTag,
  stash: gitStash,
  remote: gitRemote,
  push: gitPush,
  fetch: gitFetch,
  pull: gitPull,
  clone: gitClone,
  config: gitConfig,
}

const realGitRun = GIT_COMMANDS.git.run
GIT_COMMANDS.git.run = (ctx) => {
  const sub = ctx.argv[1]
  const def = SUBCOMMANDS[sub]
  if (def) {
    ctx.argv = ['git', ...ctx.argv.slice(2)]
    return def.run(ctx)
  }
  return realGitRun(ctx)
}

export const GIT_HELP_GROUP: [string, string[]] = ['Version control', ['git', 'gh']]
export const GIT_MAN_TOPICS = ['git', 'gh']
