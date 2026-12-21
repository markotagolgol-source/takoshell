// ---------------------------------------------------------------------------
// save.ts — persistence. Local-first, no account: everything lives in this
// browser's localStorage under one versioned key. Export/import gives the
// learner a portable save file, so nothing is locked to a vendor.
// ---------------------------------------------------------------------------

const SAVE_KEY = 'takoshell.save.v1'
/** pre-rename key (the game was briefly called ShellFu) — migrated on load */
const LEGACY_SAVE_KEY = 'shellfu.save.v1'

export interface MissionSave {
  status: 'in-progress' | 'done'
  stepsDone: number
  hintsUsed: number
  /** serialized sandbox snapshot for mid-mission resume (JSON) */
  vm?: string
  /** which exercise variant the snapshot belongs to: true = taken during a
   * "Need more practice" run, false/absent = the lesson exercise. A practice
   * snapshot must never be restored into the lesson (the seed data differs,
   * so the story text and the files on disk would contradict each other). */
  vmPractice?: boolean
  completedAt?: number
}

export interface SaveData {
  v: 1
  started: boolean
  xp: number
  streakCount: number
  lastPlayDay: string | null
  missions: Record<string, MissionSave>
  badges: string[]
}

/**
 * May this mission's saved sandbox snapshot be restored right now? A snapshot
 * is only valid in the exercise mode it was taken in — practice runs swap the
 * seed/steps/goal, so restoring one into the lesson (or vice versa) leaves the
 * learner with a story that doesn't match the files on disk.
 */
export function snapshotMatchesMode(ms: MissionSave | undefined, practiceOn: boolean): boolean {
  if (!ms?.vm) return false
  return !!ms.vmPractice === practiceOn
}

export function defaultSave(): SaveData {
  return {
    v: 1,
    started: false,
    xp: 0,
    streakCount: 0,
    lastPlayDay: null,
    missions: {},
    badges: [],
  }
}

export function loadSave(): SaveData | null {
  try {
    let raw = localStorage.getItem(SAVE_KEY)
    if (!raw) {
      // first run after the ShellFu → TakoShell rename: adopt the old save
      raw = localStorage.getItem(LEGACY_SAVE_KEY)
      if (raw) localStorage.setItem(SAVE_KEY, raw)
    }
    if (!raw) return null
    const data = JSON.parse(raw)
    if (data?.v !== 1) return null
    return { ...defaultSave(), ...data }
  } catch {
    return null
  }
}

export function persistSave(save: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save))
  } catch {
    // storage full or blocked — the game still plays, just won't persist
  }
}

export function eraseSave() {
  try {
    localStorage.removeItem(SAVE_KEY)
  } catch {
    /* ignore */
  }
}

export function missionSave(save: SaveData, id: string): MissionSave {
  return (
    save.missions[id] ?? {
      status: 'in-progress' as const,
      stepsDone: 0,
      hintsUsed: 0,
    }
  )
}
