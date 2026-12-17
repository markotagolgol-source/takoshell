import { CHAPTERS, FUTURE_CHAPTERS, isMissionUnlocked } from '../content/registry'
import { Mission } from '../content/types'
import { useGame } from '../game/GameContext'
import { levelForXp, nextLevelFor } from '../game/progression'
import { missionSave } from '../game/save'
import { PenguinLogo } from './Intro'
import { useState } from 'react'
import { SettingsModal } from './Settings'

const TYPE_LABEL: Record<Mission['type'], { label: string; emoji: string }> = {
  guided: { label: 'guided', emoji: '🧭' },
  puzzle: { label: 'puzzle', emoji: '🗝️' },
  scenario: { label: 'scenario', emoji: '🚨' },
  playground: { label: 'playground', emoji: '🏖️' },
}

export function MapScreen({ onOpenMission }: { onOpenMission: (id: string) => void }) {
  const { save } = useGame()
  const [showSettings, setShowSettings] = useState(false)
  const level = levelForXp(save.xp)
  const next = nextLevelFor(save.xp)
  const prevXp = level.xp
  const pct = next ? Math.min(100, Math.round(((save.xp - prevXp) / (next.xp - prevXp)) * 100)) : 100

  const firstOpen = CHAPTERS.flatMap((c) => c.missions).find((m) => {
    const ms = save.missions[m.id]
    return isMissionUnlocked(save, m.id) && ms?.status !== 'done'
  })

  return (
    <div className="map-screen">
      <header className="topbar">
        <div className="topbar-brand">
          <PenguinLogo size={30} />
          <span className="brand-mini pixel">SHELLFU</span>
        </div>
        <div className="topbar-stats">
          <div className="level-chip" title="Your Tux growth stage">
            <span className="level-emoji">{level.emoji}</span>
            <span className="level-title">{level.title}</span>
            <span className="level-xp">{save.xp} XP</span>
          </div>
          <div className="xpbar" title={next ? `${next.xp - save.xp} XP to ${next.title}` : 'Max level!'}>
            <div className="xpbar-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="streak-chip" title="Practice daily to grow the flame">
            {save.streakCount > 0 ? (
              <>
                <span>🔥</span>
                <b>{save.streakCount}</b>
                <span className="dim">{save.streakCount === 1 ? 'day' : 'days'}</span>
              </>
            ) : (
              <>
                <span>🔥</span>
                <span className="dim">start a streak</span>
              </>
            )}
          </div>
          <button className="icon-btn" title="Settings & save file" onClick={() => setShowSettings(true)}>
            ⚙️
          </button>
        </div>
      </header>

      <main className="map-body">
        {firstOpen && (
          <button className="continue-card" onClick={() => onOpenMission(firstOpen.id)}>
            <span className="continue-label dim">Continue your journey</span>
            <span className="continue-title">
              {firstOpen.emoji} {firstOpen.title}
            </span>
            <span className="continue-arrow">▶</span>
          </button>
        )}

        {CHAPTERS.map((chapter) => (
          <section className="chapter" key={chapter.id}>
            <div className="chapter-head">
              <span className="chapter-emoji">{chapter.emoji}</span>
              <div>
                <h2>{chapter.title}</h2>
                <p className="dim">{chapter.blurb}</p>
              </div>
            </div>
            <div className="mission-list">
              {chapter.missions.map((m) => {
                const ms = missionSave(save, m.id)
                const unlocked = isMissionUnlocked(save, m.id)
                const done = ms.status === 'done'
                return (
                  <button
                    key={m.id}
                    className={`mission-node ${done ? 'done' : ''} ${unlocked ? '' : 'locked'}`}
                    onClick={() => unlocked && onOpenMission(m.id)}
                    disabled={!unlocked}
                  >
                    <span className="mission-status">{done ? '✅' : unlocked ? '▶️' : '🔒'}</span>
                    <span className="mission-emoji">{m.emoji}</span>
                    <span className="mission-name">{m.title}</span>
                    <span className="mission-type">
                      {TYPE_LABEL[m.type].emoji} {TYPE_LABEL[m.type].label}
                    </span>
                    <span className="mission-xp">{m.xp} XP</span>
                  </button>
                )
              })}
              {(chapter.planned ?? []).map((title) => (
                <div className="mission-node planned" key={title}>
                  <span className="mission-status">🌫️</span>
                  <span className="mission-emoji">❔</span>
                  <span className="mission-name">{title}</span>
                  <span className="mission-type dim">coming soon</span>
                  <span className="mission-xp" />
                </div>
              ))}
            </div>
          </section>
        ))}

        {FUTURE_CHAPTERS.map((c) => (
          <section className="chapter locked-chapter" key={c.id}>
            <div className="chapter-head">
              <span className="chapter-emoji">{c.emoji}</span>
              <div>
                <h2>{c.title}</h2>
                <p className="dim">{c.blurb}</p>
              </div>
              <span className="fog-tag">fog covers this trail…</span>
            </div>
          </section>
        ))}

        <div className="badges-strip">
          <h3 className="dim">Badge shelf</h3>
          <div className="badges-row">
            {save.badges.length === 0 && <span className="dim">Earn your first badge in Mission 1.</span>}
            {save.badges.map((b) => {
              // badge shelf shows earned badges with tooltip
              return <BadgeChip key={b} id={b} />
            })}
          </div>
        </div>
      </main>
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}

import { BADGES } from '../game/progression'

function BadgeChip({ id }: { id: string }) {
  const def = BADGES.find((b) => b.id === id)
  if (!def) return null
  return (
    <span className="badge-chip" title={`${def.name} — ${def.desc}`}>
      {def.emoji} {def.name}
    </span>
  )
}
