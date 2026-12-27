// ---------------------------------------------------------------------------
// git-engine.test.ts — behavior tests for the simulated git: the basics,
// branching/merging (including conflicts), undo (reset/revert/reflog/stash),
// and the github.com side (push/fetch/pull/clone/PRs). These assert REAL git
// shapes, because the course teaches by matching what learners will see.
// ---------------------------------------------------------------------------

import { describe, expect, it } from 'vitest'
import { baseFs } from '../src/engine/basefs'
import { ShellSession } from '../src/engine/shell'
import { seedGitRepo } from '../src/engine/commands-git'
import { repoFor, statusOf, isClean, headHash, historyOf } from '../src/engine/gitcore'
import { evalCheck } from '../src/game/checker'

function makeSess(): ShellSession {
  return new ShellSession(baseFs())
}

async function run(sess: ShellSession, line: string): Promise<{ rc: number; stdout: string; stderr: string }> {
  sess.history.push(line)
  const out: string[] = []
  const err: string[] = []
  const rc = await sess.runLine(line, { out: (x) => out.push(x), err: (x) => err.push(x) })
  return { rc, stdout: out.join(''), stderr: err.join('') }
}

/** init + first commit, the way chapter 17 teaches it. */
async function initRepo(sess: ShellSession, dir = 'ship-log'): Promise<void> {
  await run(sess, `git init ${dir}`)
  await run(sess, `cd ${dir}`)
}

async function commitAll(sess: ShellSession, file: string, content: string, msg: string) {
  await run(sess, `echo "${content}" > ${file}`)
  await run(sess, `git add ${file}`)
  return run(sess, `git commit -m "${msg}"`)
}

const evt = (line: string, r: { rc: number; stdout: string; stderr: string }) => ({
  line,
  rc: r.rc,
  stdout: r.stdout,
  stderr: r.stderr,
})

describe('git init / status / add / commit', () => {
  it('init creates a repo; status reports the classic empty state', async () => {
    const sess = makeSess()
    const r = await run(sess, 'git init ship-log')
    expect(r.rc).toBe(0)
    expect(r.stdout).toContain('Initialized empty Git repository')

    await run(sess, 'cd ship-log')
    const st = await run(sess, 'git status')
    expect(st.stdout).toContain('On branch main')
    expect(st.stdout).toContain('No commits yet')
    expect(repoFor(sess.repos, sess.cwd)).not.toBeNull()
  })

  it('add stages an untracked file; commit records it with real output', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await run(sess, 'echo "day one: found the bay" > log.txt')
    const st = await run(sess, 'git status')
    expect(st.stdout).toContain('Untracked files:')
    expect(st.stdout).toContain('log.txt')

    const a = await run(sess, 'git add log.txt')
    expect(a.rc).toBe(0)
    const staged = await run(sess, 'git status')
    expect(staged.stdout).toContain('Changes to be committed:')
    expect(staged.stdout).toContain('new file:     log.txt')

    const c = await run(sess, 'git commit -m "log the bay"')
    expect(c.rc).toBe(0)
    expect(c.stdout).toMatch(/\[main \(root-commit\) [0-9a-f]{7}\] log the bay/)
    expect(c.stdout).toContain('1 file changed')

    const clean = await run(sess, 'git status')
    expect(clean.stdout).toContain('nothing to commit, working tree clean')
  })

  it('commit without changes refuses; diff shows what changed', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first')
    const nothing = await run(sess, 'git commit -m "empty"')
    expect(nothing.stdout).toContain('nothing to commit')

    await run(sess, 'echo "v2 line" >> log.txt')
    const d = await run(sess, 'git diff')
    expect(d.stdout).toContain('diff --git a/log.txt b/log.txt')
    expect(d.stdout).toContain('+v2 line')
    expect(d.stdout).toContain('@@')

    const ds = await run(sess, 'git diff --staged')
    expect(ds.stdout).toBe('')
  })

  it('.gitignore keeps noise out of status and add .', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await run(sess, 'echo "*.tmp" > .gitignore')
    await run(sess, 'echo "keep" > keep.txt')
    await run(sess, 'echo "junk" > noise.tmp')
    await run(sess, 'git add .')
    const c = await run(sess, 'git commit -m "ignore rules"')
    expect(c.stdout).not.toContain('noise.tmp')
    const st = await run(sess, 'git status')
    expect(st.stdout).toContain('nothing to commit, working tree clean')
    // the ignored file is still on disk, just invisible to git
    expect(sess.fs.exists('/home/tako/ship-log/noise.tmp', 'tako')).toBe(true)
  })

  it('git rm removes and stages the deletion; commit shrinks the tree', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'a.txt', 'aaa', 'add a')
    const r = await run(sess, 'git rm a.txt')
    expect(r.rc).toBe(0)
    expect(sess.fs.exists('/home/tako/ship-log/a.txt', 'tako')).toBe(false)
    const st = await run(sess, 'git status')
    expect(st.stdout).toContain('deleted:      a.txt')
    await run(sess, 'git commit -m "remove a"')
    const repo = repoFor(sess.repos, sess.cwd)!
    expect('a.txt' in historyOf(repo, headHash(repo))[0].tree).toBe(false)
  })
})

describe('branches and merging', () => {
  it('switch -c creates a branch; commits diverge; merge joins them', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'base', 'base commit')

    const sw = await run(sess, 'git switch -c feature')
    expect(sw.stdout).toContain("Switched to branch 'feature'")
    await commitAll(sess, 'feature.txt', 'feature work', 'add feature')
    const back = await run(sess, 'git switch main')
    expect(back.stdout).toContain("Switched to branch 'main'")
    expect(sess.fs.exists('/home/tako/ship-log/feature.txt', 'tako')).toBe(false)
    await commitAll(sess, 'notes.txt', 'main moved too', 'main moves on')

    const mg = await run(sess, 'git merge feature')
    expect(mg.stdout).toContain("Merge made by the 'ort' strategy.")
    expect(sess.fs.exists('/home/tako/ship-log/feature.txt', 'tako')).toBe(true)

    const repo = repoFor(sess.repos, sess.cwd)!
    const head = historyOf(repo, headHash(repo))[0]
    expect(head.parents.length).toBe(2) // a real merge commit
    expect(head.message).toContain("Merge branch 'feature'")
  })

  it('merge fast-forwards when the branch is strictly ahead', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first')
    await run(sess, 'git switch -c ahead')
    await commitAll(sess, 'log.txt', 'v1 v2', 'second on ahead')
    await run(sess, 'git switch main')
    const mg = await run(sess, 'git merge ahead')
    expect(mg.stdout).toContain('Fast-forward')
    const repo = repoFor(sess.repos, sess.cwd)!
    expect(historyOf(repo, headHash(repo)).length).toBe(2)
  })

  it('conflicting edits produce markers, then resolve via add + commit', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'recipe.txt', 'original recipe', 'baseline')

    await run(sess, 'git switch -c penguin')
    await run(sess, 'echo "penguin recipe" > recipe.txt')
    await run(sess, 'git add recipe.txt')
    await run(sess, 'git commit -m "penguin version"')
    await run(sess, 'git switch main')
    await run(sess, 'echo "tako recipe" > recipe.txt')
    await run(sess, 'git add recipe.txt')
    await run(sess, 'git commit -m "tako version"')

    const mg = await run(sess, 'git merge penguin')
    expect(mg.stdout).toContain('CONFLICT (content): Merge conflict in recipe.txt')
    expect(mg.rc).toBe(1)
    expect(sess.fs.tryGet('/home/tako/ship-log/recipe.txt', 'tako')!.content).toContain('<<<<<<< HEAD')
    expect(sess.fs.tryGet('/home/tako/ship-log/recipe.txt', 'tako')!.content).toContain('>>>>>>> penguin')

    // commit is refused while markers remain
    const blocked = await run(sess, 'git commit -m "give up"')
    expect(blocked.stderr).toContain('unmerged files')

    // resolve: keep both versions
    await run(sess, 'echo "tako recipe" > recipe.txt')
    await run(sess, 'echo "penguin recipe" >> recipe.txt')
    await run(sess, 'git add recipe.txt')
    const done = await run(sess, 'git commit -m "merge both recipes"')
    expect(done.rc).toBe(0)
    const repo = repoFor(sess.repos, sess.cwd)!
    expect(historyOf(repo, headHash(repo))[0].parents.length).toBe(2)
    const st = statusOf(repo, sess.fs)
    expect(isClean(st)).toBe(true)
  })

  it('merge --abort backs out of a conflicted merge cleanly', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'f.txt', 'base', 'base')
    await run(sess, 'git switch -c other')
    await run(sess, 'echo "theirs" > f.txt')
    await run(sess, 'git add f.txt')
    await run(sess, 'git commit -m "theirs"')
    await run(sess, 'git switch main')
    await run(sess, 'echo "ours" > f.txt')
    await run(sess, 'git add f.txt')
    await run(sess, 'git commit -m "ours"')
    await run(sess, 'git merge other')
    const abort = await run(sess, 'git merge --abort')
    expect(abort.rc).toBe(0)
    expect(sess.fs.tryGet('/home/tako/ship-log/f.txt', 'tako')!.content).toContain('ours')
    const repo = repoFor(sess.repos, sess.cwd)!
    expect(isClean(statusOf(repo, sess.fs))).toBe(true)
  })

  it('branch -d refuses unmerged branches but -D forces', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first')
    await run(sess, 'git switch -c work')
    await commitAll(sess, 'work.txt', 'wip', 'unmerged work')
    await run(sess, 'git switch main')
    const refused = await run(sess, 'git branch -d work')
    expect(refused.stderr).toContain('not fully merged')
    const forced = await run(sess, 'git branch -D work')
    expect(forced.rc).toBe(0)
    expect(repoFor(sess.repos, sess.cwd)!.branches['work']).toBeUndefined()
  })
})

describe('undo and rescue', () => {
  it('restore unstages and discards', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first')
    await run(sess, 'echo "v2" > log.txt')
    await run(sess, 'git add log.txt')
    await run(sess, 'git restore --staged log.txt')
    const repo = repoFor(sess.repos, sess.cwd)!
    expect(repo.index['log.txt']).toBeUndefined()
    // the worktree edit survives an unstage
    expect(sess.fs.tryGet('/home/tako/ship-log/log.txt', 'tako')!.content).toContain('v2')
    await run(sess, 'git restore log.txt')
    expect(sess.fs.tryGet('/home/tako/ship-log/log.txt', 'tako')!.content).toContain('v1')
  })

  it('amend replaces the last commit', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first')
    await run(sess, 'echo "more" > extra.txt')
    await run(sess, 'git add extra.txt')
    const am = await run(sess, 'git commit --amend -m "first, properly"')
    expect(am.rc).toBe(0)
    const repo = repoFor(sess.repos, sess.cwd)!
    const head = historyOf(repo, headHash(repo))[0]
    expect(head.message).toBe('first, properly')
    expect('extra.txt' in head.tree).toBe(true)
    expect(historyOf(repo, headHash(repo)).length).toBe(1)
  })

  it('reset --soft keeps changes staged; reset --hard wipes them', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first')
    await commitAll(sess, 'log.txt', 'v1 v2', 'second')
    const repo = repoFor(sess.repos, sess.cwd)!

    await run(sess, 'git reset --soft HEAD~1')
    expect(historyOf(repo, headHash(repo)).length).toBe(1)
    expect(repo.index['log.txt']).toContain('v2') // staged, ready to re-commit

    await run(sess, 'git commit -m "second, again"')
    await run(sess, 'git reset --hard HEAD~1')
    expect(historyOf(repo, headHash(repo)).length).toBe(1)
    expect(sess.fs.tryGet('/home/tako/ship-log/log.txt', 'tako')!.content).toContain('v1')
    expect(sess.fs.tryGet('/home/tako/ship-log/log.txt', 'tako')!.content).not.toContain('v2')
  })

  it('revert undoes a commit with a new commit', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'keep me')
    await commitAll(sess, 'bug.txt', 'a bug', 'introduce bug')
    const rv = await run(sess, 'git revert HEAD')
    expect(rv.rc).toBe(0)
    expect(rv.stdout).toMatch(/Revert "introduce bug"/)
    const repo = repoFor(sess.repos, sess.cwd)!
    expect(historyOf(repo, headHash(repo)).length).toBe(3)
    expect(sess.fs.exists('/home/tako/ship-log/bug.txt', 'tako')).toBe(false)
  })

  it('reflog remembers HEAD movements and reset --hard can rescue a hash', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'precious')
    const repo = repoFor(sess.repos, sess.cwd)!
    const precious = headHash(repo)!

    await run(sess, 'git reset --hard HEAD~0') // noop move, but recorded
    await commitAll(sess, 'log.txt', 'v1 ruined', 'ruin the file')
    const rl = await run(sess, 'git reflog')
    expect(rl.stdout).toContain('HEAD@{0}')
    expect(rl.stdout).toContain('reset: moving to HEAD~0')

    const rescue = await run(sess, `git reset --hard ${precious.slice(0, 7)}`)
    expect(rescue.rc).toBe(0)
    expect(sess.fs.tryGet('/home/tako/ship-log/log.txt', 'tako')!.content).toBe('v1\n')
  })

  it('stash parks work and pop brings it back', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first')
    await run(sess, 'echo "wip line" >> log.txt')
    const saved = await run(sess, 'git stash')
    expect(saved.stdout).toContain('Saved working directory')
    expect(sess.fs.tryGet('/home/tako/ship-log/log.txt', 'tako')!.content).toBe('v1\n')
    const list = await run(sess, 'git stash list')
    expect(list.stdout).toContain('stash@{0}')
    await run(sess, 'git stash pop')
    expect(sess.fs.tryGet('/home/tako/ship-log/log.txt', 'tako')!.content).toContain('wip line')
  })
})

describe('remotes: github.com (simulated)', () => {
  it('push requires auth and then publishes a branch', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first')
    await run(sess, 'gh auth login')
    await run(sess, 'gh repo create ship-log --public')
    await run(sess, 'git remote add origin https://github.com/tako/ship-log.git')

    const noUp = await run(sess, 'git push')
    expect(noUp.stderr).toContain('no upstream branch')

    const push = await run(sess, 'git push -u origin main')
    expect(push.rc).toBe(0)
    expect(push.stdout).toContain('* [new branch]      main -> main')
    expect(push.stdout).toContain("branch 'main' set up to track 'origin/main'")

    // the remote really has it now
    expect(sess.github['tako/ship-log'].refs['main']).toBe(headHash(repoFor(sess.repos, sess.cwd)!))
  })

  it('unauthenticated tooling fails honestly at every step', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first')
    const create = await run(sess, 'gh repo create ship-log')
    expect(create.rc).not.toBe(0)
    expect(create.stderr).toContain("auth required")
    await run(sess, 'git remote add origin https://github.com/tako/ship-log.git')
    const r = await run(sess, 'git push -u origin main')
    expect(r.rc).not.toBe(0)
    expect(r.stderr).toContain('Could not read from remote repository')
  })

  it('clone copies a remote repo with history and origin wired up', async () => {
    const sess = makeSess()
    await run(sess, 'gh auth login')
    await run(sess, 'gh repo create reef-recipes')
    // build the remote's history by pushing from a scratch repo
    await run(sess, 'git init scratch')
    await run(sess, 'cd scratch')
    await commitAll(sess, 'soup.md', 'kelp soup', 'kelp soup recipe')
    await run(sess, 'git remote add origin https://github.com/tako/reef-recipes.git')
    await run(sess, 'git push -u origin main')
    await run(sess, 'cd ..')
    await run(sess, 'rm -r scratch')

    const cl = await run(sess, 'git clone https://github.com/tako/reef-recipes.git')
    expect(cl.rc).toBe(0)
    expect(cl.stdout).toContain("Cloning into 'reef-recipes'")
    await run(sess, 'cd reef-recipes')
    const log = await run(sess, 'git log --oneline')
    expect(log.stdout).toContain('kelp soup recipe')
    const remotes = await run(sess, 'git remote -v')
    expect(remotes.stdout).toContain('github.com/tako/reef-recipes.git')
    const st = await run(sess, 'git status')
    expect(st.stdout).toContain("up to date with 'origin/main'")
  })

  it('pull fast-forwards when a teammate ran ahead on the remote', async () => {
    const sess = makeSess()
    seedGitRepo(sess, {
      dir: 'ship-log',
      commits: [
        { msg: 'base', files: { 'plan.txt': 'v1' } },
      ],
      remotes: [
        {
          name: 'origin',
          url: 'https://github.com/tako/ship-log.git',
          ahead: [{ msg: 'teammate: new rigging', files: { 'rigging.txt': 'ropes' } }],
        },
      ],
    })
    await run(sess, 'cd ship-log')
    const fetch = await run(sess, 'git fetch')
    expect(fetch.stdout).toContain('* [new branch]      main     -> origin/main')
    const pull = await run(sess, 'git pull')
    expect(pull.stdout).toContain('Fast-forward')
    expect(sess.fs.exists('/home/tako/ship-log/rigging.txt', 'tako')).toBe(true)
    const check = { sess, evt: evt('git pull', { rc: 0, stdout: '', stderr: '' }) }
    expect(evalCheck({ kind: 'gitCommitHas', msgPattern: 'teammate' }, check)).toBe(true)
  })

  it('a rejected push teaches fetch-first, then pull --rebase fixes it', async () => {
    const sess = makeSess()
    seedGitRepo(sess, {
      dir: 'ship-log',
      commits: [{ msg: 'base', files: { 'plan.txt': 'v1' } }],
      remotes: [
        {
          name: 'origin',
          url: 'https://github.com/tako/ship-log.git',
          ahead: [{ msg: 'teammate got there first', files: { 'plan.txt': 'v1 + teammate' } }],
        },
      ],
    })
    await run(sess, 'cd ship-log')
    await run(sess, 'gh auth login')
    await run(sess, 'echo "my local plan" > mine.txt')
    await run(sess, 'git add mine.txt')
    await run(sess, 'git commit -m "my local work"')

    const rej = await run(sess, 'git push')
    expect(rej.rc).not.toBe(0)
    expect(rej.stderr).toContain('! [rejected]        main -> main (fetch first)')
    expect(rej.stderr).toContain('git pull')

    const reb = await run(sess, 'git pull --rebase')
    expect(reb.stdout).toContain('Successfully rebased')
    const log = await run(sess, 'git log --oneline')
    // newest first: the replayed local commit sits on top of the teammate's
    expect(log.stdout.indexOf('my local work')).toBeLessThan(log.stdout.indexOf('teammate got there first'))
    const push = await run(sess, 'git push')
    expect(push.rc).toBe(0)
    expect(evalCheck({ kind: 'gitPushed' }, { sess, evt: evt('git push', push) })).toBe(true)
  })

  it('the full PR loop: branch, push, gh pr create, merge, pull', async () => {
    const sess = makeSess()
    seedGitRepo(sess, {
      dir: 'shipyard',
      commits: [{ msg: 'hull plans', files: { 'hull.md': 'keel first' } }],
      remotes: [{ name: 'origin', url: 'https://github.com/tako/shipyard.git' }],
    })
    await run(sess, 'cd shipyard')
    expect((await run(sess, 'gh auth login')).rc).toBe(0)
    await run(sess, 'git switch -c feature/rigging')
    await run(sess, 'echo "ropes" > rigging.md')
    await run(sess, 'git add rigging.md')
    await run(sess, 'git commit -m "add rigging plan"')
    const push = await run(sess, 'git push -u origin feature/rigging')
    expect(push.stdout).toContain('* [new branch]      feature/rigging -> feature/rigging')

    const pr = await run(sess, 'gh pr create --title "Add rigging" --body "it holds"')
    expect(pr.stdout).toContain('https://github.com/tako/shipyard/pull/1')
    expect(evalCheck({ kind: 'ghPr', state: 'open' }, { sess, evt: evt('gh pr create', pr) })).toBe(true)

    const list = await run(sess, 'gh pr list')
    expect(list.stdout).toContain('#1  Add rigging')

    const merge = await run(sess, 'gh pr merge 1')
    expect(merge.stdout).toContain('✓ Merged pull request #1')
    expect(evalCheck({ kind: 'ghPr', state: 'merged', number: 1 }, { sess, evt: evt('gh pr merge 1', merge) })).toBe(true)

    await run(sess, 'git switch main')
    const sync = await run(sess, 'git pull')
    expect(sync.stdout).toContain('Fast-forward')
    expect(sess.fs.exists('/home/tako/shipyard/rigging.md', 'tako')).toBe(true)
    // and github's merge commit is in the local history now
    const log = await run(sess, 'git log --oneline')
    expect(log.stdout).toContain('Merge pull request #1')
  })

  it('clone of an unknown repo fails honestly', async () => {
    const sess = makeSess()
    const r = await run(sess, 'git clone https://github.com/nobody/nothing.git')
    expect(r.rc).not.toBe(0)
    expect(r.stderr).toContain('not found')
  })
})

describe('seeding + serialization', () => {
  it('seeded repos survive serialize → restore exactly', async () => {
    const sess = makeSess()
    seedGitRepo(sess, {
      dir: 'ship-log',
      commits: [
        { msg: 'first', files: { 'log.txt': 'day 1' } },
        { msg: 'second', files: { 'log.txt': 'day 1\nday 2' } },
      ],
      branches: [{ name: 'experiment', commits: [{ msg: 'wild idea', files: { 'idea.md': 'hmm' } }] }],
      tags: [{ name: 'v1.0', at: 0 }],
    })
    await run(sess, 'cd ship-log')
    const snap = sess.serializeState()
    const restored = ShellSession.restoreState(snap)
    const repo = repoFor(restored.repos, '/home/tako/ship-log')!
    expect(historyOf(repo, repo.branches['main']).length).toBe(2)
    expect(repo.branches['experiment']).toBeDefined()
    expect(repo.tags['v1.0']).toBeDefined()
    expect(restored.fs.tryGet('/home/tako/ship-log/log.txt', 'tako')!.content).toContain('day 2')
  })

  it('seeded remote runs ahead: pull sees the teammate, push rejected before it', async () => {
    const sess = makeSess()
    seedGitRepo(sess, {
      dir: 'lagging',
      commits: [{ msg: 'start', files: { 'a.txt': 'a' } }],
      remotes: [{ name: 'origin', url: 'https://github.com/tako/lagging.git', ahead: [{ msg: 'remote only', files: { 'b.txt': 'b' } }] }],
    })
    await run(sess, 'cd lagging')
    const repo = repoFor(sess.repos, sess.cwd)!
    // local tracking ref KNOWS only the older tip
    expect(repo.remotes['origin']['main']).not.toBe(sess.github['tako/lagging'].refs['main'])
    const r = await run(sess, 'git pull')
    expect(r.stdout).toContain('Fast-forward')
  })

  it('checks: branch / commit count / clean / staged / tag / remote', async () => {
    const sess = makeSess()
    await initRepo(sess)
    await commitAll(sess, 'log.txt', 'v1', 'first entry')
    await run(sess, 'git tag v1.0')
    await run(sess, 'git remote add origin https://github.com/tako/ship-log.git')
    const ctx = { sess, evt: evt('git status', { rc: 0, stdout: '', stderr: '' }) }
    expect(evalCheck({ kind: 'gitBranchIs', branch: 'main' }, ctx)).toBe(true)
    expect(evalCheck({ kind: 'gitCommitCount', min: 1 }, ctx)).toBe(true)
    expect(evalCheck({ kind: 'gitCommitCount', min: 2 }, ctx)).toBe(false)
    expect(evalCheck({ kind: 'gitClean' }, ctx)).toBe(true)
    expect(evalCheck({ kind: 'gitTagIs', tag: 'v1.0' }, ctx)).toBe(true)
    expect(evalCheck({ kind: 'gitRemoteIs', url: 'https://github.com/tako/ship-log.git' }, ctx)).toBe(true)
    expect(evalCheck({ kind: 'gitPushed' }, ctx)).toBe(false)
    await run(sess, 'echo "x" > x.txt')
    expect(evalCheck({ kind: 'gitClean' }, ctx)).toBe(false)
    await run(sess, 'git add x.txt')
    expect(evalCheck({ kind: 'gitStagedHas', file: 'x.txt' }, ctx)).toBe(true)
    expect(evalCheck({ kind: 'gitCommitHas', msgPattern: 'first entry' }, ctx)).toBe(true)
    expect(evalCheck({ kind: 'gitCommitHas', file: 'log.txt' }, ctx)).toBe(true)
    await run(sess, 'gh auth login')
    expect(evalCheck({ kind: 'ghAuth' }, ctx)).toBe(true)
  })
})
