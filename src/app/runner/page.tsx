'use client'

import { useState } from 'react'
import { IRace } from '@/types/race'
import PinView from './PinView'
import RaceSelectView from './RaceSelectView'
import RacingView from './RacingView'

type View = 'pin' | 'select' | 'racing'

export default function RunnerPage() {
  const [view, setView] = useState<View>('pin')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState(false)
  const [activeRace, setActiveRace] = useState<IRace | null>(null)

  function handleUnauthorized() {
    setPin('')
    setPinError(true)
    setView('pin')
  }

  if (view === 'pin') {
    return (
      <PinView
        onSuccess={(p) => { setPinError(false); setPin(p); setView('select') }}
        error={pinError ? 'Invalid PIN' : undefined}
      />
    )
  }

  if (view === 'select') {
    return (
      <RaceSelectView
        pin={pin}
        onRaceSelected={(race) => { setActiveRace(race); setView('racing') }}
        onUnauthorized={handleUnauthorized}
      />
    )
  }

  return (
    <RacingView
      pin={pin}
      activeRace={activeRace!}
      onSwitchRace={() => setView('select')}
      onUnauthorized={handleUnauthorized}
    />
  )
}
