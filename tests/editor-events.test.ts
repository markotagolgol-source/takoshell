// ---------------------------------------------------------------------------
// editor-events.test.ts — full-screen apps must report their command to the
// game at LAUNCH (so step 1 ticks while nano/vim/top is on screen), and top
// must report `q` (not `top`) when it closes, so cmdRan ^q can fire.
// Regression: ch4.m1 s1 stayed unticked inside nano — the only event fired on
// exit, so "Continue to step 2" never appeared until after saving/quitting.
// ---------------------------------------------------------------------------

import { describe, expect, it } from 'vitest'
import { baseFs } from '../src/engine/basefs'
import { evalCheck } from '../src/game/checker'
import { allMissions } from '../src/content/registry'
import { Mission } from '../src/content/types'
import { CommandEvent, ShellSession } from '../src/engine/shell'
import { InteractiveShell } from '../src/engine/interactive'

function buildMission(m: Mission) {
  const sess = new ShellSession(baseFs())
  if (m.seed) {
    const home = sess.fs.tryGet('/home/tako')
    if (home) sess.fs.applySpec(home, m.seed as never, 'tako')
  }
  if (m.procSeed) {
    for (const p of m.procSeed) {
      sess.systemProcs.push({ pid: p.pid, user: p.user ?? 'tako', cmd: p.cmd, cpu: p.cpu ?? 1, mem: p.mem ?? 10, state: 'running' })
    }
  }
  const events: CommandEvent[] = []
  const shell = new InteractiveShell(sess, { onCommand: (e) => events.push({ ...e }) })
  shell.attach(() => {})
  return { sess, shell, events }
}

/** Advance the mission's steps exactly the way recordCommand does. */
function advance(m: Mission, sess: ShellSession, stepsDone: number, evt: CommandEvent): number {
  let sd = stepsDone
  while (sd < m.steps!.length && evalCheck(m.steps![sd].check, { sess, evt })) sd++
  return sd
}

const byId = (id: string) => allMissions().find((x) => x.id === id)!

/** normal commands resolve through a promise microtask — let it land */
const flush = () => new Promise<void>((r) => setTimeout(r, 0))

describe('full-screen apps report commands at the right moment', () => {
  it('ch4.m1: nano ticks step 1 on OPEN and step 2 on save+exit', async () => {
    const m = byId('ch4.m1')
    const { sess, shell, events } = buildMission(m)

    shell.feed('nano todo.txt\r')
    // launch event: step 1 (cmdRan nano todo.txt) completes while INSIDE nano
    expect(events.length).toBe(1)
    expect(events[0].line).toBe('nano todo.txt')
    let stepsDone = advance(m, sess, 0, events[0])
    expect(stepsDone).toBe(1)

    // type the line, save (^O), exit (^X)
    shell.feed('learn the shell')
    shell.feed('\x0f')
    shell.feed('\x18')
    // exit event: step 2 (file exists + contains the line) completes
    expect(events.length).toBe(2)
    expect(events[1].line).toBe('nano todo.txt')
    stepsDone = advance(m, sess, stepsDone, events[1])
    expect(stepsDone).toBe(2)
    const f = sess.fs.tryGet('/home/tako/todo.txt')
    expect(f && f.kind === 'file' && f.content).toBe('learn the shell')

    // step 3: prove it with cat — full mission arc 0→3 (async exec path)
    shell.feed('cat todo.txt\r')
    await flush()
    expect(events.length).toBe(3)
    stepsDone = advance(m, sess, stepsDone, events[2])
    expect(stepsDone).toBe(3)
  })

  it('ch4.m2: vim ticks step 1 the moment the editor opens', () => {
    const m = byId('ch4.m2')
    const { sess, shell, events } = buildMission(m)

    shell.feed('vim haiku.txt\r')
    expect(events.length).toBe(1)
    expect(events[0].line).toBe('vim haiku.txt')
    expect(advance(m, sess, 0, events[0])).toBe(1)
  })

  it('ch6.m2: top ticks step 1 on launch and reports `q` (not `top`) on quit', () => {
    const m = byId('ch6.m2')
    const { sess, shell, events } = buildMission(m)

    shell.feed('top\r')
    expect(events.length).toBe(1)
    expect(events[0].line).toBe('top')
    let stepsDone = advance(m, sess, 0, events[0])
    expect(stepsDone).toBe(1)

    shell.feed('q')
    expect(events.length).toBe(2)
    expect(events[1].line).toBe('q')
    stepsDone = advance(m, sess, stepsDone, events[1])
    expect(stepsDone).toBe(2)
  })
})

describe('nano Ctrl+K cuts lines (ch4.m3 Emergency Exit)', () => {
  const SEED = ['garbage: asdasd', 'keep-me', 'garbage: todo fix later', 'garbage: 192.168.0.1', 'garbage: wubwubwub']

  it('Ctrl+K strips garbage lines; goal passes on save', async () => {
    const m = byId('ch4.m3')
    const { sess, shell } = buildMission(m)

    shell.feed('nano big_config.txt\r')
    await flush()
    // cursor starts on line 0 (garbage). Cut it, walk down, cut the three
    // garbage lines under keep-me — the exact intended solution path
    shell.feed('\x0b') // cut 'garbage: asdasd' → cursor on keep-me
    shell.feed('\x1b[B') // down → 'garbage: todo fix later'
    shell.feed('\x0b') // cut → cursor on 192.168.0.1
    shell.feed('\x0b') // cut → cursor on wubwubwub
    shell.feed('\x0b') // cut → cursor on keep-me
    shell.feed('\x0f') // save (Ctrl+O returns from the key loop — own chunk)
    shell.feed('\x18') // exit
    await flush()
    const f = sess.fs.tryGet('/home/tako/big_config.txt')
    expect(f && f.kind === 'file' && f.content).toBe('keep-me')
    expect(evalCheck(m.goal!.check, { sess, evt: { line: '', rc: 0, stdout: '', stderr: '' } })).toBe(true)
  })

  it('consecutive cuts accumulate and Ctrl+U pastes them back in', async () => {
    const m = byId('ch4.m3')
    const { sess, shell } = buildMission(m)

    shell.feed('nano big_config.txt\r')
    await flush()
    shell.feed('\x0b\x0b\x0b') // one chunk: 3 consecutive cuts from line 0
    shell.feed('\x15') // uncut all three above the cursor
    shell.feed('\x0f') // save
    shell.feed('\x18') // exit
    await flush()
    const f = sess.fs.tryGet('/home/tako/big_config.txt')
    expect(f && f.kind === 'file' && f.content).toBe(SEED.join('\n'))
  })
})

describe('read-only website (ch5.m3): nano after chown must work', () => {
  it('the briefed path: sudo chown the file → nano opens, saves, goal passes', async () => {
    const m = byId('ch5.m3')
    const { sess, shell, events } = buildMission(m)
    const goalCtx = () => ({ sess, evt: { line: '', rc: 0, stdout: '', stderr: '' } })
    // before chown: plain nano refuses (root-owned 644 in a www-data dir)
    const out: string[] = []
    shell.attach((s) => out.push(s))
    shell.feed('nano /var/www/site/index.html\r')
    await flush()
    expect(out.join('')).toContain('is read-only for you')
    expect(events.length).toBe(0) // refused at open → no launch event

    shell.feed('sudo chown tako /var/www/site/index.html\r')
    await flush()
    // THE FIX: an existing file needs FILE write only — the parent dir stays www-data's
    shell.feed('nano /var/www/site/index.html\r')
    await flush()
    expect(events.some((e) => e.line === 'nano /var/www/site/index.html')).toBe(true)
    shell.feed('OPEN the site') // any edit adds the word OPEN
    shell.feed('\x0f') // save
    shell.feed('\x18') // exit
    await flush()
    const f = sess.fs.tryGet('/var/www/site/index.html')
    expect(f && f.kind === 'file' && f.content).toContain('OPEN')
    expect(evalCheck(m.goal!.check, goalCtx())).toBe(true)
  })

  it('sudo nano opens the editor AS ROOT on the root-owned file (no chown needed)', async () => {
    const m = byId('ch5.m3')
    const { sess, shell, events } = buildMission(m)

    shell.feed('sudo nano /var/www/site/index.html\r')
    await flush()
    expect(events.some((e) => e.line === 'sudo nano /var/www/site/index.html')).toBe(true)
    shell.feed('OPEN')
    shell.feed('\x0f') // save as root — root bypasses perms
    shell.feed('\x18') // exit
    await flush()
    const f = sess.fs.tryGet('/var/www/site/index.html')
    expect(f && f.kind === 'file' && f.content).toContain('OPEN')
    // ownership untouched (sudo nano does not chown) → goal needs the chown too
    expect(evalCheck(m.goal!.check, { sess, evt: { line: '', rc: 0, stdout: '', stderr: '' } })).toBe(false)
    shell.feed('sudo chown tako /var/www/site/index.html\r')
    await flush()
    expect(evalCheck(m.goal!.check, { sess, evt: { line: '', rc: 0, stdout: '', stderr: '' } })).toBe(true)
  })
})
