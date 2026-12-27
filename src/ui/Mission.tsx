import { useEffect, useRef, useState } from 'react'
import { getMission, nextMissionId } from '../content/registry'
import { HintLadder, Mission, Step } from '../content/types'
import { useGame } from '../game/GameContext'
import { baseFs } from '../engine/basefs'
import { applyMissionSeeds } from '../engine/missionSeed'
import { InteractiveShell, ModeInfo } from '../engine/interactive'
import { CommandEvent, ShellSession } from '../engine/shell'
import { missionSave, snapshotMatchesMode } from '../game/save'
import { TerminalPane } from './Terminal'
import { TermText } from './TermText'
import { BADGES } from '../game/progression'

export function MissionScreen({
  missionId,
  onBack,
  onOpenMission,
  onCompleteVisible,
}: {
  missionId: string
  onBack: () => void
  onOpenMission: (id: string) => void
  onCompleteVisible?: (visible: boolean) => void
}) {
  const game = useGame()
  const mission = getMission(missionId)!
  const save = game.save
  const ms = missionSave(save, missionId)

  const [interactive, setInteractive] = useState<InteractiveShell | null>(null)
  const [resetKey, setResetKey] = useState(0)
  const [stepsDone, setStepsDone] = useState(ms.stepsDone)
  // Which step's full card (command + teach + expect) is expanded. NOTHING
  // auto-advances it (Marko: "let the user click continue") — finishing a step
  // lights its ✓ and shows a Continue button instead. ← / → flip freely;
  // future steps stay folded (no spoilers).
  const [viewStep, setViewStep] = useState(() =>
    Math.min(ms.stepsDone, Math.max(0, (mission.steps?.length ?? 1) - 1)),
  )
  const [showComplete, setShowComplete] = useState(false)
  const [stepPulse, setStepPulse] = useState(0)
  // "🔁 Need more practice" runs: load one of the mission's alternate exercise
  // sets. Missions with a rotation serve a DIFFERENT set on every entry — the
  // save counts runs, so the repeat is never the round the learner just did.
  const [practiceOn, setPracticeOn] = useState(false)
  const [practiceIdx, setPracticeIdx] = useState(0)
  const celebrateTimer = useRef<number | null>(null)
  const awaitingCelebration = useRef(false)
  const celebrationScheduled = useRef(false)
  // replays say it ONCE per visit — every later satisfying command stays quiet
  const replayNotedRef = useRef(false)

  // THE PROOF COMES FIRST (Marko's law): after the final step, give the learner
  // time to see the result and run a confirmation command (pwd!) — the
  // celebration starts only after one more command (plus a beat to read it),
  // or after a pause if they just stare at their victory.
  const startCelebration = () => {
    celebrationScheduled.current = false
    awaitingCelebration.current = false
    setShowComplete(true)
    onCompleteVisible?.(true)
  }

  const scheduleCelebration = (ms: number) => {
    celebrationScheduled.current = true
    awaitingCelebration.current = true
    if (celebrateTimer.current) clearTimeout(celebrateTimer.current)
    celebrateTimer.current = window.setTimeout(startCelebration, ms)
  }
  const [modeInfo, setModeInfo] = useState<ModeInfo>({ kind: 'shell' })
  const termApiRef = useRef<{ focus: () => void } | null>(null)
  const sessRef = useRef<ShellSession | null>(null)
  const handleCommandRef = useRef<(evt: CommandEvent) => void>(() => {})

  // the mission as seen during THIS run: a practice run swaps in one of the
  // alternate exercise sets (seed, steps, goal, briefing) while keeping the
  // mission's id/xp
  const p = practiceOn ? (mission.practiceVariants?.[practiceIdx] ?? mission.practice) : mission.practice
  const eff: Mission = practiceOn && p
    ? {
        ...mission,
        briefing: p.briefing ?? mission.briefing,
        motd: p.motd ?? mission.motd,
        seed: p.seed ?? mission.seed,
        absoluteSeed: p.absoluteSeed ?? mission.absoluteSeed,
        procSeed: p.procSeed ?? mission.procSeed,
        disk: p.disk ?? mission.disk,
        gitSeed: p.gitSeed ?? mission.gitSeed,
        steps: p.steps ?? mission.steps,
        goal: p.goal ?? mission.goal,
      }
    : mission

  const totalSteps = eff.steps?.length ?? 0
  const missionWasDone = ms.status === 'done'
  // What the learner can SEE is the source of truth for affordances: if every
  // visible step is ✓, completion buttons must show even if a glitch left the
  // save's status behind (stuck runs heal via healMissionDone below).
  const effDone = missionWasDone || (totalSteps > 0 && stepsDone >= totalSteps)
  // only exercise missions get a practice set; explaining pages (playgrounds)
  // and missions without authored variants show no practice button at all
  const hasExercise = (mission.steps?.length ?? 0) > 0 || (!!mission.goal && mission.type !== 'playground')
  const canPractice = hasExercise && !!p

  // save self-heal: all visible steps ✓ but the save says in-progress — the
  // completion commit was lost. Without this the run is stuck forever: the
  // record loop starts at stepsDone (= total) and never re-commits 'done'.
  useEffect(() => {
    if (eff.steps && stepsDone >= eff.steps.length && ms.status !== 'done') {
      game.healMissionDone(missionId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepsDone, ms.status, missionId])

  useEffect(() => {
    // Build (or restore) the sandbox for this mission. The content seed is only
    // applied on a FRESH island — a restored snapshot already contains it.
    let sess: ShellSession
    let restored = false
    try {
      // A snapshot captured during a practice run holds the practice seed data;
      // every mount starts in lesson mode, so restoring it would pair the
      // lesson goal with the practice sandbox. Practice snapshots never resume.
      const ms = game.save.missions[missionId]
      const snapshot = snapshotMatchesMode(ms, false) ? ms?.vm : undefined
      if (snapshot) {
        sess = ShellSession.restoreState(snapshot)
        restored = true
      } else {
        sess = new ShellSession(baseFs())
      }
    } catch {
      sess = new ShellSession(baseFs())
    }
    if (eff.seed || eff.absoluteSeed || eff.procSeed || eff.disk) {
      applyMissionSeeds(sess, eff, { restored })
    }
    sessRef.current = sess

    const shell = new InteractiveShell(sess, {
      motd: eff.motd,
      onCommand: (evt) => handleCommandRef.current(evt),
    })
    shell.onTab = () => game.awardBadge('tab-master')
    setInteractive(shell)
    return () => {
      if (celebrateTimer.current) clearTimeout(celebrateTimer.current)
      celebrationScheduled.current = false
      awaitingCelebration.current = false
      replayNotedRef.current = false
      onCompleteVisible?.(false)
      sessRef.current = null
      setInteractive(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missionId, resetKey])

  handleCommandRef.current = (evt: CommandEvent) => {
    const sess = sessRef.current
    if (!sess) return
    const outcome = game.recordCommand(eff, sess, evt, practiceOn ? 'practice' : 'lesson')
    if (outcome.replayGoalMet && !replayNotedRef.current) {
      replayNotedRef.current = true
      game.pushToast(
        'info',
        `${mission.emoji} Solved again — all glory, no XP twice`,
        'This mission was already completed; its reward is banked.',
      )
    }
    if (outcome.stepsJustCompleted > 0) {
      setStepsDone(outcome.stepsDone)
      setStepPulse((p) => p + 1)
    }
    if (outcome.missionCompleted) {
      scheduleCelebration(6000)
    } else if (awaitingCelebration.current) {
      // this command was the learner's confirmation (their pwd) — let the result
      // sit on screen for a beat, then celebrate
      scheduleCelebration(1200)
    }
  }

  const doReset = () => {
    game.resetMission(missionId)
    if (celebrateTimer.current) clearTimeout(celebrateTimer.current)
    awaitingCelebration.current = false
    celebrationScheduled.current = false
    onCompleteVisible?.(false)
    setShowComplete(false)
    setPracticeOn(false)
    setStepsDone(0)
    setViewStep(0)
    setResetKey((k) => k + 1)
  }

  // enter (or leave) the practice exercise set: reset the sandbox and progress
  // so the alternate steps/goal can be played from zero. Entering also draws
  // the NEXT set from the rotation — the run counter is read BEFORE it is
  // incremented, so run 0 serves variant 0, run 1 variant 1, and so on,
  // wrapping around; a rotation of ≥2 never repeats the previous round.
  const togglePractice = () => {
    game.resetMission(missionId, { freshSteps: true })
    if (!practiceOn && mission.practiceVariants && mission.practiceVariants.length > 1) {
      const runs = game.save.missions[missionId]?.practiceRuns ?? 0
      setPracticeIdx(runs % mission.practiceVariants.length)
      game.notePracticeRun(missionId)
    }
    if (celebrateTimer.current) clearTimeout(celebrateTimer.current)
    awaitingCelebration.current = false
    celebrationScheduled.current = false
    onCompleteVisible?.(false)
    setShowComplete(false)
    setStepsDone(0)
    setViewStep(0)
    setPracticeOn((v) => !v)
    setResetKey((k) => k + 1)
  }

  const currentStep: Step | null = eff.steps && stepsDone < totalSteps ? eff.steps[stepsDone] : null
  const nextId = nextMissionId(missionId)

  // the newest readable step: the live one, or the last step after completion
  const maxView = Math.max(0, Math.min(stepsDone, totalSteps - 1))

  // Enter at an idle prompt is the keyboard twin of the "Continue to step N →"
  // button: finish a step, tap Enter on the empty line, the quest log advances.
  // Only fires when the terminal itself has focus and nothing is typed, so a
  // real command's Enter still just runs the command, and buttons elsewhere
  // keep their native Enter.
  const continueAvailRef = useRef(false)
  continueAvailRef.current = !!eff.steps && viewStep < maxView
  const maxViewRef = useRef(maxView)
  maxViewRef.current = maxView
  useEffect(() => {
    if (!interactive) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return
      const el = document.activeElement as HTMLElement | null
      if (!el?.classList?.contains('xterm-helper-textarea')) return
      if (!continueAvailRef.current || !interactive.atIdlePrompt) return
      e.preventDefault()
      e.stopPropagation()
      setViewStep((v) => Math.min(maxViewRef.current, v + 1))
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive])

  return (
    <div className="mission-screen">
      <header className="topbar mission-topbar">
        <button className="btn btn-ghost btn-small" onClick={onBack}>
          ← Island map
        </button>
        <div className="mission-title">
          <span>{mission.emoji}</span>
          <b>{mission.title}</b>
          <span className="mission-type-chip">
            {mission.type} · {mission.xp} XP
          </span>
        </div>
        <button className="btn btn-ghost btn-small" onClick={doReset} title="One-click sandbox reset — nothing to fear">
          ↺ Reset sandbox
        </button>
      </header>

      <div className="mission-grid">
        <aside className="mission-panel">
          {eff.story && (
            <div className="story card">
              {eff.story.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          )}
          {eff.briefing.length > 0 && (
            <div className="briefing card">
              {eff.briefing.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          )}

          {eff.steps && (
            <div className="steps card">
              <div className="steps-head">
                <h3>Quest log</h3>
                {practiceOn && p && (
                  <span className="practice-chip" data-testid="practice-chip">
                    {p.label ?? 'practice round'}
                  </span>
                )}
                <div className="steps-nav">
                  <button
                    className="steps-arrow"
                    onClick={() => setViewStep((v) => Math.max(0, v - 1))}
                    disabled={viewStep <= 0}
                    title="Re-read the previous step"
                    aria-label="Previous step"
                  >
                    ←
                  </button>
                  <span className="dim" data-testid="steps-progress">
                    {Math.min(stepsDone, totalSteps)}/{totalSteps}
                  </span>
                  <button
                    className="steps-arrow"
                    onClick={() => setViewStep((v) => Math.min(maxView, v + 1))}
                    disabled={viewStep >= maxView}
                    title="Forward — back toward the current step"
                    aria-label="Next step"
                  >
                    →
                  </button>
                </div>
              </div>
              {eff.steps.map((s, i) => {
                const state = i < stepsDone ? 'done' : i === stepsDone ? 'current' : 'future'
                const viewing = i === viewStep
                return (
                  <div key={s.id} className={`step ${state}${viewing ? ' viewing' : ''}`} data-testid={`step-${i}`}>
                    <span className="step-marker">{i < stepsDone ? '✓' : i + 1}</span>
                    <span className="step-text">
                      <TermText text={s.text} />
                      {s.command && viewing && i <= stepsDone && (
                        <span className="step-teach">
                          <code
                            className="step-cmd"
                            title="Click to copy, then paste into the terminal (Ctrl+Shift+V)"
                            onClick={() => {
                              void navigator.clipboard?.writeText(s.command!)
                            }}
                          >
                            {s.command}
                          </code>
                          {s.teach && (
                            <span className="step-teach-text">
                              <TermText text={s.teach} />
                            </span>
                          )}
                          {s.expect && (
                            <span className="step-expect">
                              <span className="dim step-expect-label">You should see:</span>
                              <code className="step-expect-out">{s.expect}</code>
                            </span>
                          )}
                          {s.note && (
                            <span className="step-teach-note dim">
                              <TermText text={s.note} />
                            </span>
                          )}
                        </span>
                      )}
                    </span>
                  </div>
                )
              })}
              {viewStep < maxView && (
                <button
                  className="btn step-continue"
                  data-testid="step-continue"
                  onClick={() => setViewStep((v) => Math.min(maxView, v + 1))}
                >
                  Continue to step {viewStep + 2} →
                </button>
              )}
              {effDone && (
                <p className="dim replay-note">Completed — replay freely, no XP twice, all glory twice.</p>
              )}
            </div>
          )}

          {eff.goal && (
            <div className="goal card">
              <h3>🎯 Goal</h3>
              <p>{eff.goal.text}</p>
              {effDone && (
                <p className="dim replay-note">Completed — replay freely, no XP twice, all glory twice.</p>
              )}
            </div>
          )}

          {effDone && (
            <div className="mission-next-actions">
              {canPractice && (
                <button className="btn btn-ghost" onClick={togglePractice} data-testid="practice-btn">
                  {practiceOn ? '↩ Back to the lesson exercise' : '🔁 Need more practice'}
                </button>
              )}
              {nextId && (
                <button
                  className="btn"
                  data-testid="mission-continue"
                  onClick={() => onOpenMission(nextId)}
                >
                  Continue →
                </button>
              )}
            </div>
          )}

          {mission.suggestions && mission.suggestions.length > 0 && (
            <div className="suggestions card">
              <h3>Things to try</h3>
              {mission.suggestions.map((s) => (
                <code key={s}>{s}</code>
              ))}
            </div>
          )}

          {currentStep && (
            <HintPanel
              key={currentStep.id}
              ladder={currentStep.hints}
              hintsUsed={ms.hintsUsed}
              onReveal={() => game.revealHint(missionId)}
            />
          )}
        </aside>

        <section className="terminal-wrap" onClick={(e) => e.stopPropagation()}>
          {modeInfo.kind !== 'shell' && (
            <div className="mode-banner" data-testid="mode-banner">
              <span className="mode-banner-text">
                {modeInfo.kind === 'pager'
                  ? `📖 ${modeInfo.label ?? 'A manual page'} is open — press q inside the terminal`
                  : modeInfo.app === 'nano' || modeInfo.app === 'vim'
                    ? `✏️ ${modeInfo.label ?? 'The editor'} is open — click the terminal to type (nano: Ctrl+O saves, Ctrl+X exits · vim: :wq)`
                    : '📊 top is running — press q to quit'}
              </span>
              <button
                className="mode-banner-btn"
                onClick={() => {
                  if (interactive) interactive.exitMode()
                  termApiRef.current?.focus()
                }}
              >
                {modeInfo.kind === 'pager' || modeInfo.app === 'top'
                  ? 'Close it'
                  : 'Exit without saving'}
              </button>
              <button
                className="mode-banner-btn ghost"
                onClick={() => termApiRef.current?.focus()}
              >
                Focus terminal
              </button>
            </div>
          )}
          {interactive ? (
            <TerminalPane
              key={`${missionId}-${resetKey}`}
              interactive={interactive}
              onModeChange={(m) => setModeInfo(m)}
              onReady={(api) => (termApiRef.current = api)}
            />
          ) : (
            <div className="terminal-boot dim">waking the octopus…</div>
          )}
        </section>
      </div>

      {showComplete && (
        <MissionComplete
          missionTitle={mission.title}
          emoji={mission.emoji}
          xp={mission.xp}
          hintsUsed={ms.hintsUsed}
          badges={save.badges}
          onBack={() => {
            onCompleteVisible?.(false)
            onBack()
          }}
          onReplay={doReset}
          onClose={() => {
            onCompleteVisible?.(false)
            setShowComplete(false)
          }}
          next={nextId ? { id: nextId, title: getMission(nextId)!.title, emoji: getMission(nextId)!.emoji } : null}
          onNext={(id) => {
            onCompleteVisible?.(false)
            setShowComplete(false)
            onOpenMission(id)
          }}
        />
      )}
      <div data-testid="step-pulse-sentinel" data-pulse={stepPulse} hidden />
    </div>
  )
}

function HintPanel({
  ladder,
  hintsUsed,
  onReveal,
}: {
  ladder: HintLadder
  hintsUsed: number
  onReveal: () => void
}) {
  const [revealed, setRevealed] = useState(0)
  const [showConfirm, setShowConfirm] = useState(false)
  const rungs = [ladder.idea, ladder.tool, ladder.example]

  const reveal = () => {
    setRevealed((r) => Math.min(3, r + 1))
    onReveal()
  }

  return (
    <div className="sensei card" data-testid="hint-panel">
      <div className="sensei-head">
        <span className="sensei-emoji">🥋</span>
        <div>
          <b>The Sensei</b>
          <p className="dim">Stuck is a place, not a fate. Nudges, never spoilers.</p>
        </div>
      </div>
      {revealed === 0 && (
        <button className="btn btn-ghost btn-small" onClick={reveal}>
          Ask for a nudge
        </button>
      )}
      {rungs.slice(0, revealed).map((r, i) => (
        <div key={i} className="sensei-rung" data-testid={`hint-${i + 1}`}>
          <span className="sensei-rung-label dim">nudge {i + 1}</span>
          {r}
        </div>
      ))}
      {revealed > 0 && revealed < 3 && (
        <button className="btn btn-ghost btn-small" onClick={reveal}>
          Still stuck — nudge me harder
        </button>
      )}
      {revealed >= 3 && (
        <div className="sensei-solution-area">
          {!showConfirm ? (
            <button className="link-btn dim" onClick={() => setShowConfirm(true)}>
              Show the full solution… (the treasure is sweeter if you dig)
            </button>
          ) : (
            <div className="sensei-confirm">
              <span>Sure? Solving it yourself is the good stuff.</span>
              <div>
                <button className="btn btn-ghost btn-small" onClick={() => { setRevealed(4); onReveal() }}>
                  Yes, show me
                </button>
                <button className="btn btn-ghost btn-small" onClick={() => setShowConfirm(false)}>
                  No, I'll fight on
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {revealed >= 4 && (
        <pre className="solution" data-testid="solution">
          {ladder.solution}
        </pre>
      )}
    </div>
  )
}

function MissionComplete({
  missionTitle,
  emoji,
  xp,
  hintsUsed,
  badges,
  onBack,
  onReplay,
  onClose,
  next,
  onNext,
}: {
  missionTitle: string
  emoji: string
  xp: number
  hintsUsed: number
  badges: string[]
  onBack: () => void
  onReplay: () => void
  onClose: () => void
  next: { id: string; title: string; emoji: string } | null
  onNext: (id: string) => void
}) {
  return (
    <div className="overlay" data-testid="mission-complete">
      <Confetti />
      <div className="overlay-card complete-card">
        <button
          className="overlay-close"
          onClick={onClose}
          aria-label="Close"
          title="Close — stay on this mission"
        >
          ✕
        </button>
        <div className="complete-emoji">{emoji}</div>
        <h2 className="pixel">MISSION COMPLETE</h2>
        <p className="complete-title">{missionTitle}</p>
        <div className="complete-xp">+{xp} XP</div>
        <p className="dim">
          {hintsUsed === 0
            ? 'Flawless — no hints. The Sensei bows respectfully.'
            : `Hints used: ${hintsUsed}. Asking is a skill. You did fine.`}
        </p>
        <div className="complete-badges">
          {badges.map((b) => {
            const def = BADGES.find((x) => x.id === b)
            if (!def) return null
            return (
              <span key={b} className="badge-chip">
                {def.emoji} {def.name}
              </span>
            )
          })}
        </div>
        <div className="complete-actions">
          {next && (
            <button className="btn btn-big" onClick={() => onNext(next.id)}>
              Next mission: {next.emoji} {next.title} →
            </button>
          )}
          <button className="btn btn-ghost" onClick={onBack}>
            Back to the island map 🗺️
          </button>
          <button className="btn btn-ghost" onClick={onReplay}>
            Replay from scratch
          </button>
        </div>
      </div>
    </div>
  )
}

function Confetti() {
  const pieces = Array.from({ length: 28 }, (_, i) => i)
  const colors = ['#ffb454', '#4cd7d0', '#57d98a', '#6ea8fe', '#c792ea', '#ff6b6b']
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 7) * 0.12}s`,
            animationDuration: `${1.8 + (i % 5) * 0.35}s`,
          }}
        />
      ))}
    </div>
  )
}
