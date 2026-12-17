import { useGame } from '../game/GameContext'
import { LevelDef } from '../game/progression'

export function Toasts() {
  const { toasts } = useGame()
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`} data-testid="toast">
          <b>{t.title}</b>
          {t.body && <p className="dim">{t.body}</p>}
        </div>
      ))}
    </div>
  )
}

export function LevelUpOverlay({ level }: { level: LevelDef }) {
  const { clearLevelUp } = useGame()
  return (
    <div className="overlay levelup" data-testid="levelup">
      <div className="overlay-card levelup-card">
        <div className="levelup-emoji">{level.emoji}</div>
        <h2 className="pixel">LEVEL UP</h2>
        <p className="levelup-title">
          You are now a <b>{level.title}</b>
        </p>
        <p className="dim">The penguins have noticed you. In a good way.</p>
        <button className="btn" onClick={clearLevelUp}>
          Accept the honor
        </button>
      </div>
    </div>
  )
}
