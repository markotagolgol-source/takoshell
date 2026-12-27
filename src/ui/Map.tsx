import { CHAPTERS, COURSES, chaptersOf, isChapterUnlocked, isMissionUnlocked } from '../content/registry'
import { Chapter, Course, Mission } from '../content/types'
import { useGame } from '../game/GameContext'
import { levelForXp, nextLevelFor } from '../game/progression'
import { missionSave } from '../game/save'
import { TakoLogo } from './Intro'
import { useState } from 'react'
import { SettingsModal } from './Settings'

const TYPE_LABEL: Record<Mission['type'], { label: string; emoji: string }> = {
  guided: { label: 'guided', emoji: '🧭' },
  puzzle: { label: 'puzzle', emoji: '🗝️' },
  scenario: { label: 'scenario', emoji: '🚨' },
  playground: { label: 'playground', emoji: '🏖️' },
}

interface CourseStats {
  chapters: Chapter[]
  done: number
  total: number
  /** the mission the course's own Start/Continue button opens */
  next?: Mission
}

function courseStats(course: Course, save: ReturnType<typeof useGame>['save']): CourseStats {
  const chapters = chaptersOf(course.id)
  const missions = chapters.flatMap((c) => c.missions)
  const done = missions.filter((m) => save.missions[m.id]?.status === 'done').length
  const next = missions.find((m) => isMissionUnlocked(save, m.id) && save.missions[m.id]?.status !== 'done')
  return { chapters, done, total: missions.length, next }
}

type CourseStatus = 'fresh' | 'playing' | 'done'

function courseStatus(s: CourseStats): CourseStatus {
  if (s.done === 0) return 'fresh'
  if (s.done >= s.total) return 'done'
  return 'playing'
}

const STATUS_TEXT: Record<CourseStatus, string> = {
  fresh: 'Not started',
  playing: 'In progress',
  done: 'Completed',
}

export function MapScreen({ onOpenMission }: { onOpenMission: (id: string) => void }) {
  const { save, resetCourse } = useGame()
  const [showSettings, setShowSettings] = useState(false)
  /** course id whose reset is awaiting confirmation (two-step, like Settings' danger zone) */
  const [confirmReset, setConfirmReset] = useState<string | null>(null)
  /** course id the map is focused on (its chapters only), or null = all courses */
  const [focusCourse, setFocusCourse] = useState<string | null>(null)
  const shownCourses = focusCourse ? COURSES.filter((c) => c.id === focusCourse) : COURSES
  const focusedCourse = COURSES.find((c) => c.id === focusCourse)
  const level = levelForXp(save.xp)
  const next = nextLevelFor(save.xp)
  const prevXp = level.xp
  const pct = next ? Math.min(100, Math.round(((save.xp - prevXp) / (next.xp - prevXp)) * 100)) : 100

  const firstOpen = CHAPTERS.flatMap((c) => c.missions).find((m) => {
    const ms = save.missions[m.id]
    return isMissionUnlocked(save, m.id) && ms?.status !== 'done'
  })

  /** clicking a course card focuses the map on that course; clicking it again shows all */
  const toggleCourseFocus = (courseId: string) => {
    setFocusCourse((cur) => (cur === courseId ? null : courseId))
  }

  return (
    <div className="map-screen">
      <header className="topbar">
        <div className="topbar-brand">
          <TakoLogo size={30} />
          <span className="brand-mini pixel">TAKOSHELL</span>
        </div>
        <div className="topbar-stats">
          <div className="level-chip" title="Your Tako growth stage">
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

      <div className="map-body">
        {/* ---- LEFT: course navigation — start or continue a course ---------- */}
        <aside className="course-nav" aria-label="Courses">
          <h3 className="course-nav-title dim">Courses</h3>
          {COURSES.map((course) => {
            const stats = courseStats(course, save)
            const status = courseStatus(stats)
            const pctDone = stats.total === 0 ? 0 : Math.round((stats.done / stats.total) * 100)
            return (
              <div
                className={`course-card ${status} ${focusCourse === course.id ? 'focused' : ''}`}
                key={course.id}
                role="button"
                tabIndex={0}
                title={STATUS_TEXT[status] + ' — ' + course.title}
                onClick={() => toggleCourseFocus(course.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') toggleCourseFocus(course.id)
                }}
              >
                <div className="course-card-head">
                  <span className="course-emoji">{course.emoji}</span>
                  <div className="course-card-name">
                    <h3>{course.title}</h3>
                    <p className="dim">
                      {STATUS_TEXT[status]} · {stats.done}/{stats.total} missions
                    </p>
                  </div>
                </div>
                <div className="course-bar" title={`${stats.done} of ${stats.total} missions done`}>
                  <div className="course-bar-fill" style={{ width: `${pctDone}%` }} />
                </div>
                {status === 'fresh' && stats.next && (
                  <button
                    className="course-action"
                    onClick={(e) => {
                      e.stopPropagation()
                      onOpenMission(stats.next!.id)
                    }}
                  >
                    ▶ Start course
                  </button>
                )}
                {status === 'playing' && stats.next && (
                  <button
                    className="course-action"
                    onClick={(e) => {
                      e.stopPropagation()
                      onOpenMission(stats.next!.id)
                    }}
                  >
                    ▶ Continue: {stats.next.title}
                  </button>
                )}
                {status === 'done' && <p className="course-complete">✅ Course complete</p>}
                {status !== 'fresh' &&
                  (confirmReset === course.id ? (
                    <div className="course-reset-confirm" onClick={(e) => e.stopPropagation()}>
                      <span>
                        Start {course.title} over? {stats.done} done{' '}
                        {stats.done === 1 ? 'mission goes' : 'missions go'} back to zero (badges
                        and streak stay).
                      </span>
                      <div>
                        <button
                          className="btn btn-small danger"
                          data-testid={`reset-confirm-${course.id}`}
                          onClick={() => {
                            resetCourse(course.id)
                            setConfirmReset(null)
                          }}
                        >
                          Yes, reset
                        </button>
                        <button className="btn btn-ghost btn-small" onClick={() => setConfirmReset(null)}>
                          Keep progress
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      className="course-reset"
                      title={`Start ${course.title} over from its first mission`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setConfirmReset(course.id)
                      }}
                    >
                      ↺ Reset course
                    </button>
                  ))}
              </div>
            )
          })}
          <div className="course-nav-hint dim">
            pick a course to focus its chapters — click it again to see all
          </div>
        </aside>

        {/* ---- RIGHT: the chapters of the focused course, or all in play order -- */}
        <main className="map-main">
          {firstOpen && (
            <button className="continue-card" onClick={() => onOpenMission(firstOpen.id)}>
              <span className="continue-label dim">Continue your journey</span>
              <span className="continue-title">
                {firstOpen.emoji} {firstOpen.title}
              </span>
              <span className="continue-arrow">▶</span>
            </button>
          )}

          {focusedCourse && (
            <div className="focus-bar">
              <span className="dim">showing only</span>
              <b>
                {focusedCourse.emoji} {focusedCourse.title}
              </b>
              <button className="btn btn-ghost btn-small" onClick={() => setFocusCourse(null)}>
                Show all courses
              </button>
            </div>
          )}

          {shownCourses.map((course) => {
            const stats = courseStats(course, save)
            return (
              <section className="course" key={course.id}>
                {stats.chapters.map((chapter) => (
                  <div className="chapter" key={chapter.id}>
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
                        const unlocked = isChapterUnlocked(save, CHAPTERS.indexOf(chapter)) && isMissionUnlocked(save, m.id)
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
                  </div>
                ))}
              </section>
            )
          })}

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
      </div>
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
