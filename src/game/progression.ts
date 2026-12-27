// ---------------------------------------------------------------------------
// progression.ts — XP levels (Tako growth stages), badges, streak logic.
// Small, legible, no formulas a learner can't feel.
// ---------------------------------------------------------------------------

export interface LevelDef {
  n: number
  title: string
  emoji: string
  xp: number // cumulative xp needed
}

export const LEVELS: LevelDef[] = [
  { n: 1, title: 'Egg', emoji: '🥚', xp: 0 },
  { n: 2, title: 'Hatchling', emoji: '🐣', xp: 60 },
  { n: 3, title: 'Drifter', emoji: '🫧', xp: 200 },
  { n: 4, title: 'Inkling', emoji: '🐙', xp: 450 },
  { n: 5, title: 'Emperor Tako', emoji: '🐙', xp: 800 },
  { n: 6, title: 'Shell Sage', emoji: '🌟', xp: 1350 },
  { n: 7, title: 'Tako Incarnate', emoji: '🏆', xp: 2100 },
  { n: 8, title: 'Homelab Hero', emoji: '🏠', xp: 3800 },
  { n: 9, title: 'Lighthouse Keeper', emoji: '🗼', xp: 4800 },
]

export function levelForXp(xp: number): LevelDef {
  let cur = LEVELS[0]
  for (const l of LEVELS) if (xp >= l.xp) cur = l
  return cur
}

export function nextLevelFor(xp: number): LevelDef | null {
  return LEVELS.find((l) => l.xp > xp) ?? null
}

export interface BadgeDef {
  id: string
  name: string
  emoji: string
  desc: string
}

export const BADGES: BadgeDef[] = [
  { id: 'first-contact', name: 'First Contact', emoji: '🥋', desc: 'Completed your first mission.' },
  { id: 'sensei-ear', name: 'Ask the Sensei', emoji: '👂', desc: 'Opened the hint ladder. Smart move, not a weakness.' },
  { id: 'tab-master', name: 'Tab Slasher', emoji: '⌨️', desc: 'Used Tab completion. Your fingers thank you.' },
  { id: 'man-reader', name: 'Man Page Monk', emoji: '📜', desc: 'Read a manual page. Ancient wisdom, modern power.' },
  { id: 'flawless', name: 'Untouchable', emoji: '🛡️', desc: 'Finished a mission without a single hint.' },
  { id: 'on-fire', name: 'On Fire', emoji: '🔥', desc: 'Practiced 3 days in a row.' },
  { id: 'homelab-ready', name: 'Homelab Ready', emoji: '🏠', desc: 'Passed the homelab capstone. You can run your own little server now.' },
  { id: 'shipwright', name: 'Shipwright', emoji: '🌿', desc: 'Shipped the Lighthouse release: branch, commits, pull request, tag. The whole dance.' },
]

export function badgeById(id: string): BadgeDef | undefined {
  return BADGES.find((b) => b.id === id)
}

/** Local-date day string, e.g. "2026-12-17" */
export function dayString(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function yesterdayString(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return dayString(d)
}
