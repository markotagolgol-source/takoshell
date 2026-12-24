// ---------------------------------------------------------------------------
// content-consistency.test.ts — the two ways a round can contradict itself:
// (1) authored numbers that don't match the seed data (ch3.m5 once said
//     "4 unique events" over a 3-unique log), and (2) a sandbox snapshot
//     from one exercise mode restored into the other (practice log.txt
//     leaking into the lesson's story). If either happens again, this fails.
// ---------------------------------------------------------------------------

import { describe, expect, it } from 'vitest'
import { allMissions, getMission } from '../src/content/registry'
import { Mission } from '../src/content/types'
import { MissionSave, snapshotMatchesMode } from '../src/game/save'
import { baseFs } from '../src/engine/basefs'
import { ShellSession } from '../src/engine/shell'
import { evalCheck } from '../src/game/checker'

function uniqueCount(seed: Record<string, unknown>): number | null {
  const log = seed['log.txt']
  if (typeof log !== 'string') return null
  const lines = log.split('\n').filter((l) => l.length > 0)
  return new Set(lines).size
}

function assertNumbersAgree(m: Mission, label: string) {
  const n = uniqueCount(m.seed ?? {})
  if (n === null) return // no log.txt seed — nothing to cross-check

  const goalText = m.goal?.text ?? ''
  const mGoal = goalText.match(/contains (\d+)/)
  expect(mGoal, `${label}: goal.text should state the count ("contains N")`).toBeTruthy()
  expect(
    Number(mGoal![1]),
    `${label}: goal.text says ${mGoal![1]} but log.txt has ${n} unique lines`,
  ).toBe(n)

  for (const line of m.briefing ?? []) {
    const mBrief = line.match(/has (\d+) unique/)
    if (mBrief) {
      expect(
        Number(mBrief[1]),
        `${label}: briefing says ${mBrief[1]} unique events but log.txt has ${n}`,
      ).toBe(n)
    }
  }
}

describe('authored numbers match the seed data', () => {
  it('every lesson mission: goal/briefing unique-count equals the log.txt seed', () => {
    for (const m of allMissions()) assertNumbersAgree(m, m.id)
  })

  it('every practice set: goal/briefing unique-count equals its own log.txt seed', () => {
    for (const m of allMissions()) {
      for (const p of m.practiceVariants ?? (m.practice ? [m.practice] : [])) {
        assertNumbersAgree({ ...m, ...p } as Mission, `${m.id} (practice)`)
      }
    }
  })
})

describe('snapshotMatchesMode — practice snapshots never restore into the lesson', () => {
  const snap = (vm?: string, vmPractice?: boolean): MissionSave =>
    ({ status: 'in-progress', stepsDone: 1, hintsUsed: 0, vm, vmPractice }) as MissionSave

  it('lesson snapshot restores in lesson mode', () => {
    expect(snapshotMatchesMode(snap('SNAP'), false)).toBe(true)
  })
  it('practice snapshot restores in practice mode', () => {
    expect(snapshotMatchesMode(snap('SNAP', true), true)).toBe(true)
  })
  it('practice snapshot is rejected in lesson mode (the ch3.m5 leak)', () => {
    expect(snapshotMatchesMode(snap('SNAP', true), false)).toBe(false)
  })
  it('lesson snapshot is rejected in practice mode', () => {
    expect(snapshotMatchesMode(snap('SNAP', false), true)).toBe(false)
  })
  it('no snapshot restores nothing', () => {
    expect(snapshotMatchesMode(snap(undefined), false)).toBe(false)
    expect(snapshotMatchesMode(undefined, false)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// THE CH3.M5 JOURNEY — the exact repro a learner hit: start the lesson, dip
// into "Need more practice", leave it half-done, come back to the lesson.
// Mirrors what Mission.tsx + recordCommand do: after every command the
// sandbox snapshot is saved under the mission id, tagged with the exercise
// mode it was taken in; on re-entry it is restored only if the mode matches.
// ---------------------------------------------------------------------------

async function run(sess: ShellSession, line: string): Promise<{ rc: number; stdout: string; stderr: string }> {
  sess.history.push(line)
  const out: string[] = []
  const err: string[] = []
  const rc = await sess.runLine(line, { out: (x) => out.push(x), err: (x) => err.push(x) })
  return { rc, stdout: out.join(''), stderr: err.join('') }
}

/** A fresh island seeded exactly the way Mission.tsx seeds a mission. */
function freshIsland(seed: Record<string, unknown> | undefined): ShellSession {
  const sess = new ShellSession(baseFs())
  if (seed) {
    const home = sess.fs.tryGet('/home/tako')
    if (home) sess.fs.applySpec(home, seed as never, 'tako')
  }
  return sess
}

/** The MissionSave shape recordCommand writes (with the mode tag). */
function saveSnapshot(sess: ShellSession, practice: boolean): MissionSave {
  return {
    status: 'in-progress',
    stepsDone: 1,
    hintsUsed: 0,
    vm: sess.serializeState(),
    vmPractice: practice,
  } as MissionSave
}

describe('the ch3.m5 journey — lesson → half-done practice → back to lesson', () => {
  it('the lesson stays consistent and solvable after a practice run', async () => {
    const lesson = getMission('ch3.m5')!
    const practice = lesson.practice!

    // 1) learner starts the lesson: the log matches the story (3 unique events)
    let sess = freshIsland(lesson.seed)
    let r = await run(sess, 'cat log.txt')
    expect(r.stdout).toContain('tide high')
    expect(r.stdout).not.toContain('crab dance')

    // 2) dips into practice: a DIFFERENT log (crab dance / storm / …, 4 uniques)
    sess = freshIsland(practice.seed)
    r = await run(sess, 'cat log.txt')
    expect(r.stdout).toContain('crab dance')

    // 3) leaves practice half-done; its snapshot is tagged practice
    const practiceSave = saveSnapshot(sess, true)

    // 4) back in the lesson: the practice snapshot must NOT restore
    expect(snapshotMatchesMode(practiceSave, false)).toBe(false)
    sess = freshIsland(lesson.seed) // the fallback: fresh, correctly-seeded island
    r = await run(sess, 'cat log.txt')
    expect(r.stdout).toContain('tide high') // story and files agree again
    expect(r.stdout).not.toContain('crab dance')

    // 5) the elder's recipe passes the REAL goal check — the count is 3, as told
    const solution = lesson.goal!.hints!.solution!
    const solved = await run(sess, solution)
    expect(solved.rc).toBe(0)
    const evt = { line: solution, rc: solved.rc, stdout: solved.stdout, stderr: '' }
    expect(evalCheck(lesson.goal!.check, { sess, evt })).toBe(true)
  })

  it('WITHOUT the mode gate the leaked practice log makes the round unsolvable', async () => {
    // Documents the original bug: restoring the practice snapshot into the
    // lesson yields the 4-unique log under a goal that demands 3.
    const lesson = getMission('ch3.m5')!
    const sess = freshIsland(lesson.practice!.seed) // == the old restoreState path
    const r = await run(sess, 'sort log.txt | uniq | wc -l')
    expect(r.stdout.trim()).toBe('4') // what the learner sees, contradicts the story
    const evt = { line: 'sort log.txt | uniq | wc -l', rc: r.rc, stdout: r.stdout, stderr: '' }
    expect(evalCheck(lesson.goal!.check, { sess, evt })).toBe(false) // and never passes
  })
})
