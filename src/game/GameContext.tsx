// ---------------------------------------------------------------------------
// GameContext.tsx — the game state layer: XP, levels, badges, streaks,
// mission progress, sandbox snapshots, toasts. Persistence is local-first
// (localStorage) with export/import — never an account requirement.
// ---------------------------------------------------------------------------

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import {
  MissionSave,
  SaveData,
  defaultSave,
  eraseSave,
  loadSave,
  missionSave,
  persistSave,
} from './save'
import { LevelDef, badgeById, dayString, levelForXp, yesterdayString } from './progression'
import { Mission } from '../content/types'
import { COURSES, courseMissionIds, resetCourseProgress } from '../content/registry'
import { CommandEvent, ShellSession } from '../engine/shell'
import { evalCheck, isManCommand } from './checker'

export interface Toast {
  id: number
  kind: 'xp' | 'badge' | 'info' | 'mission'
  title: string
  body?: string
}

export interface CommandOutcome {
  stepsDone: number
  missionCompleted: boolean
  stepsJustCompleted: number
  /** the win condition was satisfied while the save ALREADY said done (a
   * replay) — no XP twice, but the UI should still acknowledge the swing */
  replayGoalMet: boolean
}

interface GameContextValue {
  save: SaveData
  toasts: Toast[]
  levelUp: LevelDef | null
  clearLevelUp: () => void
  start: () => void
  awardBadge: (id: string, silent?: boolean) => void
  revealHint: (missionId: string) => void
  recordCommand: (
    mission: Mission,
    sess: ShellSession,
    evt: CommandEvent,
    variant?: 'lesson' | 'practice',
  ) => CommandOutcome
  /** freshSteps forces progress to 0 even for done missions (practice runs) */
  resetMission: (missionId: string, opts?: { freshSteps?: boolean }) => void
  /**
   * Count one more started practice run for a mission — the practice button
   * reads the PREVIOUS count to pick which exercise set to serve, so each
   * click lands on a different set than the one before it.
   */
  notePracticeRun: (missionId: string) => void
  /**
   * Repair a stuck run: the UI shows every step ✓ but the save says
   * in-progress (a corrupted/lost completion commit). Marks the mission done
   * without re-granting XP — no rewards twice, no stuck learners.
   */
  healMissionDone: (missionId: string) => void
  /**
   * Start ONE course over: every mission of the course forgets its status,
   * steps, hints and sandbox snapshot; the XP those missions granted is
   * handed back so replaying re-earns it (no XP twice). The other course,
   * badges, streak and the game's started flag survive. No-op on a fresh
   * course.
   */
  resetCourse: (courseId: string) => void
  wipeAll: () => void
  exportSave: () => string
  importSave: (json: string) => boolean
  pushToast: (kind: Toast['kind'], title: string, body?: string) => void
}

const GameContext = createContext<GameContextValue | null>(null)

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame outside provider')
  return ctx
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [save, setSave] = useState<SaveData>(() => loadSave() ?? defaultSave())
  const [toasts, setToasts] = useState<Toast[]>([])
  const [levelUp, setLevelUp] = useState<LevelDef | null>(null)
  const toastId = useRef(1)
  const saveRef = useRef(save)
  saveRef.current = save

  const commit = useCallback((next: SaveData) => {
    saveRef.current = next
    setSave(next)
    persistSave(next)
  }, [])

  const pushToast = useCallback((kind: Toast['kind'], title: string, body?: string) => {
    const id = toastId.current++
    setToasts((t) => [...t.slice(-4), { id, kind, title, body }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])

  const awardBadge = useCallback(
    (id: string, silent = false) => {
      const cur = saveRef.current
      if (cur.badges.includes(id)) return
      const def = badgeById(id)
      const next = { ...cur, badges: [...cur.badges, id] }
      commit(next)
      if (def && !silent) pushToast('badge', `${def.emoji} Badge: ${def.name}`, def.desc)
    },
    [commit, pushToast],
  )

  const start = useCallback(() => {
    const next = { ...saveRef.current, started: true }
    commit(next)
  }, [commit])

  const revealHint = useCallback(
    (missionId: string) => {
      const cur = saveRef.current
      const ms = missionSave(cur, missionId)
      const next = {
        ...cur,
        missions: { ...cur.missions, [missionId]: { ...ms, hintsUsed: ms.hintsUsed + 1 } },
      }
      commit(next)
      awardBadge('sensei-ear')
    },
    [awardBadge, commit],
  )

  /** Award XP, handle level-ups and streaks. */
  const grantCompletionRewards = useCallback(
    (mission: Mission, hintsUsed: number): SaveData => {
      const cur = saveRef.current
      const prevLevel = levelForXp(cur.xp)
      const nextXp = cur.xp + mission.xp
      const newLevel = levelForXp(nextXp)

      let streak = cur.streakCount
      const today = dayString()
      if (cur.lastPlayDay === today) {
        /* already played today */
      } else if (cur.lastPlayDay === yesterdayString()) {
        streak += 1
      } else {
        streak = 1
      }

      let next: SaveData = {
        ...cur,
        xp: nextXp,
        streakCount: streak,
        lastPlayDay: today,
        badges: [...cur.badges],
      }

      if (!next.badges.includes('first-contact')) next.badges.push('first-contact')
      if (hintsUsed === 0 && !next.badges.includes('flawless')) next.badges.push('flawless')
      if (streak >= 3 && !next.badges.includes('on-fire')) next.badges.push('on-fire')
      // missions may carry their own milestone badge (the homelab capstone)
      if (mission.badge && !next.badges.includes(mission.badge)) next.badges.push(mission.badge)

      pushToast('mission', `${mission.emoji} Mission complete: ${mission.title}`, 'The island is a little prouder today.')
      pushToast('xp', `+${mission.xp} XP`)
      for (const b of next.badges) {
        if (!cur.badges.includes(b)) {
          const def = badgeById(b)
          if (def) pushToast('badge', `${def.emoji} Badge: ${def.name}`, def.desc)
        }
      }
      if (streak > 1) pushToast('info', `🔥 ${streak}-day streak!`, 'Come back tomorrow to keep the fire.')
      if (newLevel.n > prevLevel.n) {
        setLevelUp(newLevel)
      }
      return next
    },
    [pushToast],
  )

  const recordCommand = useCallback(
    (mission: Mission, sess: ShellSession, evt: CommandEvent, variant: 'lesson' | 'practice' = 'lesson'): CommandOutcome => {
      const cur = saveRef.current
      const ms = missionSave(cur, mission.id)
      const ctx = { sess, evt }

      if (isManCommand(evt.line)) awardBadge('man-reader')

      let stepsDone = ms.stepsDone
      let stepsJustCompleted = 0
      if (mission.steps) {
        while (
          stepsDone < mission.steps.length &&
          evalCheck(mission.steps[stepsDone].check, ctx)
        ) {
          stepsDone++
          stepsJustCompleted++
        }
      }
      const goalDone =
        !mission.steps && mission.goal ? evalCheck(mission.goal.check, ctx) : false

      const wasDone = ms.status === 'done'
      const nowDone = wasDone || (mission.steps ? stepsDone >= mission.steps.length : goalDone)

      let next: SaveData = {
        ...cur,
        missions: {
          ...cur.missions,
          [mission.id]: {
            ...ms,
            stepsDone,
            status: nowDone ? 'done' : 'in-progress',
            vm: sess.serializeState(),
            vmVariant: variant,
            completedAt: nowDone ? ms.completedAt ?? Date.now() : undefined,
          } satisfies MissionSave,
        },
      }

      if (nowDone && !wasDone) {
        next = grantCompletionRewards(mission, ms.hintsUsed)
        next = {
          ...next,
          missions: {
            ...next.missions,
            [mission.id]: {
              ...(next.missions[mission.id] as MissionSave),
              status: 'done',
              completedAt: Date.now(),
            },
          },
        }
      }
      commit(next)
      return {
        stepsDone,
        missionCompleted: nowDone && !wasDone,
        stepsJustCompleted,
        replayGoalMet:
          wasDone && !mission.steps && !!mission.goal && goalDone && variant === 'lesson',
      }
    },
    [awardBadge, commit, grantCompletionRewards],
  )

  const resetMission = useCallback(
    (missionId: string, opts?: { freshSteps?: boolean }) => {
      const cur = saveRef.current
      const ms = missionSave(cur, missionId)
      const next = {
        ...cur,
        missions: {
          ...cur.missions,
          [missionId]: {
            ...ms,
            vm: undefined,
            stepsDone: opts?.freshSteps || ms.status !== 'done' ? 0 : ms.stepsDone,
          } as MissionSave,
        },
      }
      commit(next)
    },
    [commit],
  )

  const notePracticeRun = useCallback(
    (missionId: string) => {
      const cur = saveRef.current
      const ms = missionSave(cur, missionId)
      const next = {
        ...cur,
        missions: {
          ...cur.missions,
          [missionId]: { ...ms, practiceRuns: (ms.practiceRuns ?? 0) + 1 } as MissionSave,
        },
      }
      commit(next)
    },
    [commit],
  )

  // Repair a stuck run (UI shows all steps done but the save says
  // in-progress). Marks done WITHOUT rewards — XP never grants twice anyway,
  // and a missing completion commit means it was already granted or lost in
  // whatever glitch stuck the save; either way the learner is unblocked.
  const healMissionDone = useCallback(
    (missionId: string) => {
      const cur = saveRef.current
      const ms = missionSave(cur, missionId)
      if (ms.status === 'done') return
      const next = {
        ...cur,
        missions: {
          ...cur.missions,
          [missionId]: { ...ms, status: 'done', completedAt: ms.completedAt ?? Date.now() } as MissionSave,
        },
      }
      commit(next)
    },
    [commit],
  )

  const resetCourse = useCallback(
    (courseId: string) => {
      const cur = saveRef.current
      const next = resetCourseProgress(cur, courseId)
      if (next === cur) return
      const cleared = courseMissionIds(courseId).filter((id) => cur.missions[id]).length
      const course = COURSES.find((c) => c.id === courseId)
      pushToast(
        'info',
        `🔄 ${course?.title ?? 'Course'} reset`,
        `${cleared} ${cleared === 1 ? 'mission' : 'missions'} back to zero — the trail starts again.`,
      )
      commit(next)
    },
    [commit, pushToast],
  )

  const wipeAll = useCallback(() => {
    eraseSave()
    const fresh = defaultSave()
    commit(fresh)
  }, [commit])

  const exportSave = useCallback(() => JSON.stringify(saveRef.current, null, 2), [])

  const importSave = useCallback(
    (json: string) => {
      try {
        const data = JSON.parse(json)
        if (data?.v !== 1) return false
        const next = { ...defaultSave(), ...data }
        commit(next)
        return true
      } catch {
        return false
      }
    },
    [commit],
  )

  const value = useMemo<GameContextValue>(
    () => ({
      save,
      toasts,
      levelUp,
      clearLevelUp: () => setLevelUp(null),
      start,
      awardBadge,
      revealHint,
      recordCommand,
      resetMission,
      notePracticeRun,
      healMissionDone,
      resetCourse,
      wipeAll,
      exportSave,
      importSave,
      pushToast,
    }),
    [
      save,
      toasts,
      levelUp,
      start,
      awardBadge,
      revealHint,
      recordCommand,
      resetMission,
      notePracticeRun,
      healMissionDone,
      resetCourse,
      wipeAll,
      exportSave,
      importSave,
      pushToast,
    ],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}
