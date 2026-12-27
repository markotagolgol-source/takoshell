// ---------------------------------------------------------------------------
// registry.ts — the content catalog. This is the ONLY content file the app
// knows about; the engine never imports missions directly.
// CHAPTERS is the flat play order (unlock logic walks it); COURSES is the
// display grouping on the map ("categories"). Same chapters, two views.
// ---------------------------------------------------------------------------

import { Chapter, Course, Mission, MissionPractice } from './types'
import { PRACTICE } from './practice'
import { CHAPTER_1 } from './ch01'
import { CHAPTER_2 } from './ch02'
import { CHAPTER_3 } from './ch03'
import { CHAPTER_4 } from './ch04'
import { CHAPTER_5 } from './ch05'
import { CHAPTER_6 } from './ch06'
import { CHAPTER_7 } from './ch07'
import { CHAPTER_8 } from './ch08'
import { CHAPTER_9 } from './ch09'
import { CHAPTER_10 } from './ch10'
import { CHAPTER_11 } from './ch11'
import { CHAPTER_12 } from './ch12'
import { CHAPTER_13 } from './ch13'
import { CHAPTER_14 } from './ch14'
import { CHAPTER_15 } from './ch15'
import { CHAPTER_16 } from './ch16'
import { CHAPTER_17 } from './ch17'
import { CHAPTER_18 } from './ch18'
import { CHAPTER_19 } from './ch19'
import { CHAPTER_20 } from './ch20'
import { CHAPTER_21 } from './ch21'
import { CHAPTER_22 } from './ch22'
import { CHAPTER_23 } from './ch23'
import { CHAPTER_24 } from './ch24'

// play order inside the netsec course: intro → depth, and the capstone last.
// (chapter ids are opaque — ch13/14/15/16 are the depth chapters)
export const CHAPTERS: Chapter[] = [
  CHAPTER_1,
  CHAPTER_2,
  CHAPTER_3,
  CHAPTER_4,
  CHAPTER_5,
  CHAPTER_6,
  CHAPTER_7,
  CHAPTER_8,
  CHAPTER_9,
  CHAPTER_13,
  CHAPTER_10,
  CHAPTER_14,
  CHAPTER_11,
  CHAPTER_15,
  CHAPTER_16,
  CHAPTER_12,
  // course 3 · Git & GitHub (ch17-ch24 play in order)
  CHAPTER_17,
  CHAPTER_18,
  CHAPTER_19,
  CHAPTER_20,
  CHAPTER_21,
  CHAPTER_22,
  CHAPTER_23,
  CHAPTER_24,
]

/**
 * The two courses ("categories") on the map. They are INDEPENDENT: both start
 * open, each sequences its own chapters, and neither gates the other. The
 * sidebar on the map is the entry point (Start / Continue per course).
 */
export const COURSES: Course[] = [
  {
    id: 'linux',
    title: 'Linux Basics',
    emoji: '🐧',
    blurb: 'From first command to working scripts — the Shell Island arc.',
    chapterIds: ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8'],
  },
  {
    id: 'netsec',
    title: 'Networking & Security Basics',
    emoji: '🌐',
    blurb: 'Addressing, DNS, ssh, firewalls, services — every basic a homelab needs, capstone included.',
    chapterIds: ['ch9', 'ch13', 'ch10', 'ch14', 'ch11', 'ch15', 'ch16', 'ch12'],
  },
  {
    id: 'git',
    title: 'Git & GitHub',
    emoji: '🌿',
    blurb: 'From first commit to shipped release: branches, merges, conflicts, undo, and the whole pull-request dance.',
    chapterIds: ['ch17', 'ch18', 'ch19', 'ch20', 'ch21', 'ch22', 'ch23', 'ch24'],
  },
]

export function courseOf(chapterId: string): Course | undefined {
  return COURSES.find((c) => c.chapterIds.includes(chapterId))
}

export function chaptersOf(courseId: string): Chapter[] {
  const course = COURSES.find((c) => c.id === courseId)
  if (!course) return []
  return course.chapterIds
    .map((id) => CHAPTERS.find((ch) => ch.id === id))
    .filter((ch): ch is Chapter => !!ch)
}

/** The flat mission-id sequence of one course (its chapterIds order). */
export function courseMissionIds(courseId: string): string[] {
  return chaptersOf(courseId).flatMap((c) => c.missions.map((m) => m.id))
}

/**
 * Wipe ONE course's progress from a save, leaving the other courses, badges,
 * streak and started flag untouched — "start this course again". Done
 * missions of the course hand their XP back (floored at 0) so replaying the
 * course re-earns it honestly instead of granting XP twice; everything else
 * earned along the way (badges, the streak) stays on the shelf as a keepsake.
 * Returns the SAME object when the course has no saved progress (fresh),
 * so callers can no-op cheaply.
 */
export function resetCourseProgress<S extends { xp: number; missions: Record<string, unknown> }>(
  save: S,
  courseId: string,
): S {
  const ids = courseMissionIds(courseId)
  const touched = ids.filter((id) => save.missions[id])
  if (touched.length === 0) return save
  const xpByMission = new Map(allMissions().map((m) => [m.id, m.xp]))
  const xpBack = touched.reduce((sum, id) => {
    const ms = save.missions[id] as { status?: string } | undefined
    return sum + (ms?.status === 'done' ? (xpByMission.get(id) ?? 0) : 0)
  }, 0)
  const missions = { ...save.missions }
  for (const id of touched) delete missions[id]
  return { ...save, xp: Math.max(0, save.xp - xpBack), missions }
}

export function allMissions(): Mission[] {
  // practice sets live in their own annex file, attached here so the rest of
  // the app sees them as ordinary mission fields. A set may be a single
  // exercise round OR a rotation: an array of distinct rounds served one at a
  // time by the practice button (variant 0 is the mission's `practice`).
  return CHAPTERS.flatMap((c) => c.missions).map((m) => {
    const set: MissionPractice | MissionPractice[] | undefined = PRACTICE[m.id]
    if (!set) return m
    const variants = Array.isArray(set) ? set : [set]
    return { ...m, practice: variants[0], practiceVariants: variants.length > 1 ? variants : undefined }
  })
}

export function getMission(id: string): Mission | undefined {
  return allMissions().find((m) => m.id === id)
}

export function getChapter(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id)
}

/**
 * Missions unlock within their own course: the first mission of EVERY course
 * is always open (the courses are independent — you can start Networking &
 * Security from minute one), and later missions need their in-course
 * predecessor done. The sequence is the course's chapterIds order.
 */
export function isMissionUnlocked(save: { missions: Record<string, { status: string }> }, id: string): boolean {
  const flat = allMissions()
  const idx = flat.findIndex((m) => m.id === id)
  if (idx <= 0) return true
  const mission = flat[idx]
  const course = courseOf(mission.chapterId)
  if (course) {
    const seq = chaptersOf(course.id).flatMap((c) => c.missions.map((m) => m.id))
    const pos = seq.indexOf(id)
    if (pos <= 0) return true
    return save.missions[seq[pos - 1]]?.status === 'done'
  }
  const prev = flat[idx - 1]
  return save.missions[prev.id]?.status === 'done'
}

/**
 * A chapter opens when every mission of the previous chapter IN ITS OWN
 * COURSE is done — the fog lifts from the trail, piece by piece. The first
 * chapter of every course starts open.
 */
export function isChapterUnlocked(save: { missions: Record<string, { status: string }> }, chapterIndex: number): boolean {
  const chapter = CHAPTERS[chapterIndex]
  if (!chapter) return true
  const course = courseOf(chapter.id)
  if (!course) return true
  const pos = course.chapterIds.indexOf(chapter.id)
  if (pos <= 0) return true
  const prev = CHAPTERS.find((c) => c.id === course.chapterIds[pos - 1])
  return prev ? prev.missions.every((m) => save.missions[m.id]?.status === 'done') : true
}

export function firstMissionId(): string {
  return CHAPTERS[0].missions[0].id
}

/** The mission that comes right after a given one (for the "Next →" button). */
export function nextMissionId(id: string): string | null {
  const flat = allMissions()
  const idx = flat.findIndex((m) => m.id === id)
  if (idx === -1 || idx + 1 >= flat.length) return null
  return flat[idx + 1].id
}
