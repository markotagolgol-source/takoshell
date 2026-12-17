import { useState } from 'react'
import { GameProvider, useGame } from './game/GameContext'
import { IntroScreen } from './ui/Intro'
import { MapScreen } from './ui/Map'
import { MissionScreen } from './ui/Mission'
import { LevelUpOverlay, Toasts } from './ui/Overlays'

function Shell() {
  const { save, levelUp } = useGame()
  const [route, setRoute] = useState<{ screen: 'map' | 'mission'; missionId?: string }>({
    screen: 'map',
  })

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
          missionId={route.missionId!}
          onBack={() => setRoute({ screen: 'map' })}
          onOpenMission={(id) => setRoute({ screen: 'mission', missionId: id })}
        />
      )}
      <Toasts />
      {levelUp && <LevelUpOverlay level={levelUp} />}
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
