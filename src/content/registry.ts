// ---------------------------------------------------------------------------
// registry.ts — the content catalog. This is the ONLY content file the app
// knows about; the engine never imports missions directly.
// ---------------------------------------------------------------------------

import { Chapter, Mission } from './types'
import { CHAPTER_1 } from './ch01'

export const CHAPTERS: Chapter[] = [CHAPTER_1]

export function allMissions(): Mission[] {
  return CHAPTERS.flatMap((c) => c.missions)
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

export function firstMissionId(): string {
  return CHAPTERS[0].missions[0].id
}

/** Map-only teasers for chapters not yet written (approved arc, pending build). */
export const FUTURE_CHAPTERS: { id: string; title: string; emoji: string; blurb: string }[] = [
  { id: 'ch2', title: 'File-Fu', emoji: '🗂️', blurb: 'Create, copy, move, delete — and find anything, anywhere.' },
  { id: 'ch3', title: 'Text-Fu', emoji: '🐉', blurb: 'Pipes, greps, and sorts. Make text do push-ups.' },
  { id: 'ch4', title: 'The Editors Guild', emoji: '✒️', blurb: 'nano for the merciful, vim for the legendary (and how to exit it).' },
  { id: 'ch5', title: 'Who Goes There', emoji: '🛡️', blurb: 'Users, groups, permissions — the bouncer of the Linux club.' },
  { id: 'ch6', title: 'Process Hunt', emoji: '🎯', blurb: 'Find what is running, stop what should not be.' },
  { id: 'ch7', title: 'Packets & Packages', emoji: '📦', blurb: 'Install software, fetch pages, and meet a talking cow.' },
  { id: 'ch8', title: 'ScriptCraft', emoji: '📜', blurb: 'Teach the shell to do your chores. Final boss included.' },
]
