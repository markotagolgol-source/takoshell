// ---------------------------------------------------------------------------
// registry.ts — the content catalog. This is the ONLY content file the app
// knows about; the engine never imports missions directly.
// ---------------------------------------------------------------------------

import { Chapter, Mission } from './types'
import { PRACTICE } from './practice'
import { CHAPTER_1 } from './ch01'
import { CHAPTER_2 } from './ch02'
import { CHAPTER_3 } from './ch03'
import { CHAPTER_4 } from './ch04'
import { CHAPTER_5 } from './ch05'
import { CHAPTER_6 } from './ch06'
import { CHAPTER_7 } from './ch07'
import { CHAPTER_8 } from './ch08'

export const CHAPTERS: Chapter[] = [
  CHAPTER_1,
  CHAPTER_2,
  CHAPTER_3,
  CHAPTER_4,
  CHAPTER_5,
  CHAPTER_6,
  CHAPTER_7,
  CHAPTER_8,
]

export function allMissions(): Mission[] {
  // practice sets live in their own annex file, attached here so the rest of
  // the app sees them as ordinary mission fields
  return CHAPTERS.flatMap((c) => c.missions).map((m) =>
    PRACTICE[m.id] ? { ...m, practice: PRACTICE[m.id] } : m,
  )
}

export function getMission(id: string): Mission | undefined {
  return allMissions().find((m) => m.id === id)
}

export function getChapter(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id)
}

/** Missions unlock in order within a chapter; chapters unlock in order. */
export function isMissionUnlocked(save: { missions: Record<string, { status: string }> }, id: string): boolean {
  const flat = allMissions()
  const idx = flat.findIndex((m) => m.id === id)
  if (idx <= 0) return true
  const prev = flat[idx - 1]
  return save.missions[prev.id]?.status === 'done'
}

/**
 * A chapter opens when every mission of the previous chapter is done —
 * the fog lifts from the trail, piece by piece.
 */
export function isChapterUnlocked(save: { missions: Record<string, { status: string }> }, chapterIndex: number): boolean {
  if (chapterIndex <= 0) return true
  const prev = CHAPTERS[chapterIndex - 1]
  return prev.missions.every((m) => save.missions[m.id]?.status === 'done')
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
