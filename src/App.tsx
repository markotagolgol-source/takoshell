import { useRef, useState } from 'react'
import { GameProvider, useGame } from './game/GameContext'
import { IntroScreen } from './ui/Intro'
import { MapScreen } from './ui/Map'
import { MissionScreen } from './ui/Mission'
import { LevelUpOverlay, Toasts } from './ui/Overlays'

function Shell() {
  const { save, levelUp } = useGame()
  const completeRef = useRef(false)
  const [levelUpUnlocked, setLevelUpUnlocked] = useState(false)
  const [route, setRoute] = useState<{ screen: 'map' | 'mission'; missionId?: string }>({
    screen: 'map',
  })

  // celebration order: proof -> mission card -> level-up. The level-up card is
  // "unlocked" (allowed to show) only after the mission card has been dismissed.
  const handleCompleteVisible = (v: boolean) => {
    const was = completeRef.current
    completeRef.current = v
    if (v) setLevelUpUnlocked(false)
    else if (was) setLevelUpUnlocked(true)
  }

  if (!save.started) {
    return (
      <>
        <IntroScreen />
        <Toasts />
      </>
    )
  }

  return (
    <>
      {route.screen === 'map' ? (
        <MapScreen onOpenMission={(id) => setRoute({ screen: 'mission', missionId: id })} />
      ) : (
        <MissionScreen
          key={route.missionId}
          missionId={route.missionId!}
          onBack={() => setRoute({ screen: 'map' })}
          onOpenMission={(id) => setRoute({ screen: 'mission', missionId: id })}
          onCompleteVisible={handleCompleteVisible}
        />
      )}
      <Toasts />
      {/* the level-up celebration queues BEHIND the mission card, never on top
          of the learner's terminal moment */}
      {levelUp && levelUpUnlocked && <LevelUpOverlay level={levelUp} />}
    </>
  )
}

export default function App() {
  return (
    <GameProvider>
      <Shell />
    </GameProvider>
  )
}
