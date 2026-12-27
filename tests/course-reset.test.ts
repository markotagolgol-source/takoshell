// ---------------------------------------------------------------------------
// course-reset.test.ts — "start this course again": the pure save transform
// wipes exactly one course's missions, hands back that course's XP (floored
// at 0), and leaves the other courses, badges, streak and started flag alone.
// ---------------------------------------------------------------------------

import { describe, expect, it } from 'vitest'
import {
  CHAPTERS,
  COURSES,
  allMissions,
  courseMissionIds,
  isChapterUnlocked,
  isMissionUnlocked,
  resetCourseProgress,
} from '../src/content/registry'
import { MissionSave, SaveData, defaultSave } from '../src/game/save'

const xpOf = new Map(allMissions().map((m) => [m.id, m.xp]))

function saveWith(
  progress: Record<string, Partial<MissionSave>>,
  opts: { xp?: number; badges?: string[]; streak?: number; started?: boolean } = {},
): SaveData {
  const missions: Record<string, MissionSave> = {}
  for (const [id, ms] of Object.entries(progress)) {
    missions[id] = {
      status: 'done',
      stepsDone: 3,
      hintsUsed: 0,
      completedAt: 1,
      ...ms,
    } as MissionSave
  }
  return {
    ...defaultSave(),
    started: opts.started ?? true,
    xp: opts.xp ?? 0,
    streakCount: opts.streak ?? 0,
    lastPlayDay: opts.streak ? '2026-12-26' : null,
    missions,
    badges: opts.badges ?? [],
  }
}

describe('courseMissionIds', () => {
  it('lists every mission of each course, in course order', () => {
    for (const course of COURSES) {
      const ids = courseMissionIds(course.id)
      const fromChapters = chaptersOfNow(course.id).flatMap((c) => c.missions.map((m) => m.id))
      expect(ids).toEqual(fromChapters)
    }
  })

  it('covers all 102 missions across the three courses with no overlap', () => {
    const idsPerCourse = COURSES.map((c) => courseMissionIds(c.id))
    expect(idsPerCourse.reduce((n, ids) => n + ids.length, 0)).toBe(allMissions().length)
    for (let i = 0; i < idsPerCourse.length; i++) {
      for (let j = i + 1; j < idsPerCourse.length; j++) {
        expect(idsPerCourse[i].filter((id) => idsPerCourse[j].includes(id))).toEqual([])
      }
    }
  })
})

describe('resetCourseProgress', () => {
  it('wipes the named course and only that course', () => {
    const linuxIds = courseMissionIds('linux')
    const netsecIds = courseMissionIds('netsec')
    const gitIds = courseMissionIds('git')
    const before = saveWith(
      {
        [linuxIds[0]]: {},
        [linuxIds[1]]: { status: 'in-progress', stepsDone: 1 },
        [netsecIds[0]]: { hintsUsed: 2 },
        [gitIds[0]]: {},
      },
      { xp: xpOf.get(linuxIds[0])! + xpOf.get(gitIds[0])! },
    )

    const after = resetCourseProgress(before, 'linux')

    expect(after.missions[linuxIds[0]]).toBeUndefined()
    expect(after.missions[linuxIds[1]]).toBeUndefined()
    // the other courses keep every scrap of their progress
    expect(after.missions[netsecIds[0]]).toEqual(before.missions[netsecIds[0]])
    expect(after.missions[gitIds[0]]).toEqual(before.missions[gitIds[0]])
  })

  it('hands back exactly the XP of the course’s done missions, floored at 0', () => {
    const linuxIds = courseMissionIds('linux')
    const doneXp = xpOf.get(linuxIds[0])! + xpOf.get(linuxIds[1])!
    const before = saveWith(
      {
        [linuxIds[0]]: {},
        [linuxIds[1]]: {},
        // in-progress missions granted nothing — they hand nothing back
        [linuxIds[2]]: { status: 'in-progress' },
      },
      { xp: doneXp + 40 },
    )

    const after = resetCourseProgress(before, 'linux')
    expect(after.xp).toBe(40)

    // more XP than the course ever granted (badges/other sources): floor at 0
    const floored = resetCourseProgress({ ...before, xp: 3 }, 'linux')
    expect(floored.xp).toBe(0)
  })

  it('keeps badges, streak, lastPlayDay and the started flag', () => {
    const linuxIds = courseMissionIds('linux')
    const before = saveWith({ [linuxIds[0]]: {} }, {
      xp: xpOf.get(linuxIds[0])!,
      badges: ['first-contact', 'flawless'],
      streak: 4,
    })

    const after = resetCourseProgress(before, 'linux')
    expect(after.badges).toEqual(['first-contact', 'flawless'])
    expect(after.streakCount).toBe(4)
    expect(after.lastPlayDay).toBe('2026-12-26')
    expect(after.started).toBe(true)
  })

  it('is a no-op on a course with no saved progress (same object back)', () => {
    const fresh = defaultSave()
    expect(resetCourseProgress(fresh, 'linux')).toBe(fresh)
    // a save that only played the other course also leaves this one untouched
    const netsecOnly = saveWith({ [courseMissionIds('netsec')[0]]: {} })
    expect(resetCourseProgress(netsecOnly, 'linux')).toBe(netsecOnly)
  })

  it('re-locks the course trail: first mission open, everything after locked', () => {
    const linuxIds = courseMissionIds('linux')
    const done: Record<string, Partial<MissionSave>> = {}
    for (const id of linuxIds) done[id] = {}
    const full = saveWith(done, { xp: linuxIds.reduce((s, id) => s + xpOf.get(id)!, 0) })

    // sanity: at full completion every linux mission is done and unlocked
    expect(courseDoneCount(full, 'linux')).toBe(linuxIds.length)
    expect(isMissionUnlocked(full, linuxIds.at(-1)!)).toBe(true)

    const after = resetCourseProgress(full, 'linux')
    expect(isMissionUnlocked(after, linuxIds[0])).toBe(true)
    expect(isMissionUnlocked(after, linuxIds[1])).toBe(false)
    // chapter 2 of the course is fogged again
    expect(isChapterUnlocked(after, CHAPTERS.findIndex((c) => c.id === 'ch2'))).toBe(false)
    // the XP handed back equals everything the course granted
    expect(after.xp).toBe(0)
    expect(courseDoneCount(after, 'linux')).toBe(0)
  })

  it('leaves the other course’s unlocks and completion alone', () => {
    const netsecIds = courseMissionIds('netsec')
    const linuxIds = courseMissionIds('linux')
    const before = saveWith(
      {
        [netsecIds[0]]: {},
        [netsecIds[1]]: {},
        [linuxIds[0]]: {},
      },
      { xp: xpOf.get(netsecIds[0])! + xpOf.get(netsecIds[1])! + xpOf.get(linuxIds[0])! },
    )

    const after = resetCourseProgress(before, 'linux')
    expect(after.missions[netsecIds[0]]?.status).toBe('done')
    expect(isMissionUnlocked(after, netsecIds[1])).toBe(true)
    expect(after.xp).toBe(xpOf.get(netsecIds[0])! + xpOf.get(netsecIds[1])!)
  })

  it('drops sandbox snapshots, hints and practice runs with the entry', () => {
    const linuxIds = courseMissionIds('linux')
    const before = saveWith(
      {
        [linuxIds[0]]: { vm: '{"pwd":"/home/tako"}', vmVariant: 'lesson', hintsUsed: 2, practiceRuns: 3 },
      },
      { xp: xpOf.get(linuxIds[0])! },
    )

    const after = resetCourseProgress(before, 'linux')
    expect(after.missions[linuxIds[0]]).toBeUndefined()
  })
})

// -- helpers ----------------------------------------------------------------

function chaptersOfNow(courseId: string) {
  const course = COURSES.find((c) => c.id === courseId)!
  return course.chapterIds.map((id) => CHAPTERS.find((c) => c.id === id)!)
}

function courseDoneCount(save: SaveData, courseId: string): number {
  return courseMissionIds(courseId).filter((id) => save.missions[id]?.status === 'done').length
}
