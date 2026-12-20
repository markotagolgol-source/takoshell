import { useGame } from '../game/GameContext'

export function PenguinLogo({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <ellipse cx="50" cy="52" rx="30" ry="36" fill="#1c2333" stroke="#2a3350" strokeWidth="2" />
      <ellipse cx="50" cy="60" rx="19" ry="26" fill="#f4f7ff" />
      <circle cx="42" cy="36" r="4.5" fill="#0b0e18" />
      <circle cx="58" cy="36" r="4.5" fill="#0b0e18" />
      <circle cx="43.5" cy="34.5" r="1.4" fill="#fff" />
      <circle cx="59.5" cy="34.5" r="1.4" fill="#fff" />
      <path d="M46 44 L54 44 L50 51 Z" fill="#ffb454" />
      <path d="M28 62 q-8 6 -4 14 q6 -2 8 -10 Z" fill="#1c2333" />
      <path d="M72 62 q8 6 4 14 q-6 -2 -8 -10 Z" fill="#1c2333" />
      <rect x="44" y="6" width="12" height="8" rx="2" fill="#ffb454" />
      <rect x="47" y="2" width="6" height="5" rx="1" fill="#4cd7d0" />
    </svg>
  )
}

export function IntroScreen() {
  const { start } = useGame()
  return (
    <div className="intro">
      <div className="intro-card">
        <PenguinLogo size={110} />
        <h1 className="brand pixel">TAKOSHELL</h1>
        <p className="tagline">Learn Linux by doing it — one tiny mission at a time.</p>
        <div className="intro-points">
          <div className="point">
            <span className="point-emoji">⌨️</span>
            <span>
              <b>Real commands, zero risk.</b> A Linux island in your browser. Break it, reset it,
              break it again — nobody's laptop is harmed.
            </span>
          </div>
          <div className="point">
            <span className="point-emoji">🎮</span>
            <span>
              <b>It plays like a game.</b> XP, streaks, badges, an island map. Boredom is a bug, and
              we treat bugs seriously.
            </span>
          </div>
          <div className="point">
            <span className="point-emoji">💾</span>
            <span>
              <b>No account. No install. No paywall.</b> Progress saves in this browser and you can
              export it anytime.
            </span>
          </div>
        </div>
        <button className="btn btn-big" onClick={start}>
          Start the adventure →
        </button>
        <p className="intro-foot dim">
          First mission: talk to a penguin. Takes 3 minutes. Your first command happens in the
          first minute — that's the law here.
        </p>
      </div>
    </div>
  )
}
