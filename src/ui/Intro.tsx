import { useGame } from '../game/GameContext'

export function TakoLogo({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {/* dome (mantle) */}
      <ellipse cx="50" cy="44" rx="30" ry="27" fill="#ff9d6b" stroke="#2a3350" strokeWidth="2" />
      {/* texture spots */}
      <circle cx="32" cy="30" r="2.2" fill="#e8804f" />
      <circle cx="68" cy="30" r="2.2" fill="#e8804f" />
      <circle cx="50" cy="24" r="2.2" fill="#e8804f" />
      {/* eyes */}
      <circle cx="42" cy="44" r="4.5" fill="#0b0e18" />
      <circle cx="58" cy="44" r="4.5" fill="#0b0e18" />
      <circle cx="43.5" cy="42.5" r="1.4" fill="#fff" />
      <circle cx="59.5" cy="42.5" r="1.4" fill="#fff" />
      {/* smile */}
      <path d="M43 55 q7 5 14 0" fill="none" stroke="#0b0e18" strokeWidth="2" strokeLinecap="round" />
      {/* tentacles */}
      <path d="M28 64 q-6 14 -14 18" fill="none" stroke="#ff9d6b" strokeWidth="7" strokeLinecap="round" />
      <path d="M40 70 q-3 14 -8 22" fill="none" stroke="#ff9d6b" strokeWidth="7" strokeLinecap="round" />
      <path d="M60 70 q3 14 8 22" fill="none" stroke="#ff9d6b" strokeWidth="7" strokeLinecap="round" />
      <path d="M72 64 q6 14 14 18" fill="none" stroke="#ff9d6b" strokeWidth="7" strokeLinecap="round" />
      {/* the same little hat the elder penguin wore */}
      <rect x="44" y="10" width="12" height="8" rx="2" fill="#ffb454" />
      <rect x="47" y="5" width="6" height="5" rx="1" fill="#4cd7d0" />
    </svg>
  )
}

export function IntroScreen() {
  const { start } = useGame()
  return (
    <div className="intro">
      <div className="intro-card">
        <TakoLogo size={110} />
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
        <p className="intro-wip">🚧 work in progress — buggy, not perfect, some missions still 🌫️ coming soon. Bear with me!</p>
        <p className="intro-foot dim">
          First mission: talk to a penguin. Takes 3 minutes. Your first command happens in the
          first minute — that's the law here.
        </p>
      </div>
    </div>
  )
}
