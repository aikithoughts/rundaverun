'use client'

import { useState, useRef, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { CHECKPOINTS } from '@/data/checkpoints'
import { STATUS_OPTIONS, IRace } from '@/types/race'

const RaceMap = dynamic(() => import('@/components/RaceMap'), { ssr: false })

interface Props {
  pin: string
  activeRace: IRace
  onSwitchRace: () => void
  onUnauthorized: () => void
}

export default function RacingView({ pin, activeRace, onSwitchRace, onUnauthorized }: Props) {
  const [activeTab, setActiveTab] = useState<'checkin' | 'status'>('checkin')
  const [lastCheckIn, setLastCheckIn] = useState<string | null>(null)
  const [lastStatus, setLastStatus] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ msg: string; ok: boolean } | null>(null)
  const [undoType, setUndoType] = useState<'checkin' | 'status' | null>(null)
  const [undoSeconds, setUndoSeconds] = useState(0)
  const [busy, setBusy] = useState(false)
  const undoTimer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    return () => { if (undoTimer.current) clearInterval(undoTimer.current) }
  }, [])

  function startUndoCountdown(type: 'checkin' | 'status') {
    if (undoTimer.current) clearInterval(undoTimer.current)
    setUndoType(type)
    setUndoSeconds(10)
    undoTimer.current = setInterval(() => {
      setUndoSeconds((s) => {
        if (s <= 1) { clearInterval(undoTimer.current!); setUndoType(null); return 0 }
        return s - 1
      })
    }, 1000)
  }

  async function doUndo() {
    if (!undoType) return
    if (undoTimer.current) clearInterval(undoTimer.current)
    const type = undoType
    setUndoType(null)
    setBusy(true)
    try {
      await fetch(`/api/${type}`, { method: 'DELETE', headers: { 'x-runner-pin': pin } })
      if (type === 'checkin') setLastCheckIn(null)
      else setLastStatus(null)
      setFeedback({ msg: 'Undone', ok: true })
    } catch {
      setFeedback({ msg: 'Undo failed', ok: false })
    } finally {
      setBusy(false)
    }
  }

  async function doCheckIn(checkpointId: string) {
    setBusy(true)
    setFeedback(null)
    let lat: number | undefined, lng: number | undefined
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 })
      )
      lat = pos.coords.latitude
      lng = pos.coords.longitude
    } catch { /* use checkpoint coords */ }

    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-runner-pin': pin },
        body: JSON.stringify({ checkpointId, lat, lng }),
      })
      if (res.ok) {
        const cp = CHECKPOINTS.find((c) => c.id === checkpointId)
        setLastCheckIn(checkpointId)
        setFeedback({ msg: `Checked in: ${cp?.shortName}`, ok: true })
        startUndoCountdown('checkin')
      } else if (res.status === 401) {
        onUnauthorized()
      } else {
        setFeedback({ msg: 'Check-in failed. Try again.', ok: false })
      }
    } catch {
      setFeedback({ msg: 'No connection. Try again.', ok: false })
    } finally {
      setBusy(false)
    }
  }

  async function doStatus(type: string, label: string) {
    setBusy(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-runner-pin': pin },
        body: JSON.stringify({ type }),
      })
      if (res.ok) {
        setLastStatus(type)
        setFeedback({ msg: `Status: ${label}`, ok: true })
        startUndoCountdown('status')
      } else if (res.status === 401) {
        onUnauthorized()
      } else {
        setFeedback({ msg: 'Update failed. Try again.', ok: false })
      }
    } catch {
      setFeedback({ msg: 'No connection. Try again.', ok: false })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-white">Runner View 🏃</h1>
          <p className="text-xs text-gray-400">{activeRace.name}</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={onSwitchRace} className="text-xs text-gray-500 hover:text-gray-300">
            Switch race
          </button>
          <a href="/" className="text-xs text-gray-500 hover:text-gray-300">Supporter view</a>
        </div>
      </header>

      {feedback && (
        <div className={`px-4 py-2 text-sm text-center font-medium ${feedback.ok ? 'bg-green-700' : 'bg-red-700'}`}>
          {feedback.msg}
        </div>
      )}

      {undoType && (
        <button
          onClick={doUndo}
          className="w-full bg-yellow-500 hover:bg-yellow-400 text-gray-900 font-bold py-3 text-sm transition-colors"
        >
          Undo last {undoType === 'checkin' ? 'check-in' : 'status'} ({undoSeconds}s)
        </button>
      )}

      <div className="h-48">
        <RaceMap checkIns={lastCheckIn ? [{ checkpointId: lastCheckIn }] : []} minimal />
      </div>

      <div className="flex border-b border-gray-800">
        <button
          onClick={() => setActiveTab('checkin')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'checkin' ? 'text-white border-b-2 border-green-500' : 'text-gray-400'}`}
        >
          Check In
        </button>
        <button
          onClick={() => setActiveTab('status')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'status' ? 'text-white border-b-2 border-green-500' : 'text-gray-400'}`}
        >
          Status
        </button>
      </div>

      {activeTab === 'checkin' && (
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
          <p className="text-xs text-gray-500 mb-3">Tap when you reach a checkpoint</p>
          {CHECKPOINTS.map((cp) => {
            const isLast = lastCheckIn === cp.id
            return (
              <button
                key={cp.id}
                onClick={() => doCheckIn(cp.id)}
                disabled={busy}
                className={`w-full flex items-center justify-between px-4 py-4 rounded-xl text-left transition-colors ${isLast ? 'bg-green-700 border border-green-500' : 'bg-gray-800 hover:bg-gray-700 active:bg-gray-600'} ${busy ? 'opacity-50' : ''}`}
              >
                <div>
                  <p className="font-medium text-white">{cp.name}</p>
                  <p className="text-xs text-gray-400">Mile {cp.mile}</p>
                </div>
                {isLast && <span className="text-green-300 text-xs">✓ Last check-in</span>}
              </button>
            )
          })}
        </div>
      )}

      {activeTab === 'status' && (
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <p className="text-xs text-gray-500 mb-3">Tap to update your supporters</p>
          <button
            onClick={() => doStatus('sos', 'SOS — Need help')}
            disabled={busy}
            className="w-full bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-bold py-5 rounded-xl mb-4 text-lg transition-colors"
          >
            🆘 SOS — Need Help
          </button>
          <div className="grid grid-cols-2 gap-2">
            {STATUS_OPTIONS.filter((s) => s.type !== 'sos').map((s) => {
              const isActive = lastStatus === s.type
              return (
                <button
                  key={s.type}
                  onClick={() => doStatus(s.type, s.label)}
                  disabled={busy}
                  className={`flex flex-col items-center justify-center py-4 px-2 rounded-xl transition-colors text-center ${isActive ? 'bg-green-700 border border-green-500' : 'bg-gray-800 hover:bg-gray-700 active:bg-gray-600'} ${busy ? 'opacity-50' : ''}`}
                >
                  <span className="text-2xl mb-1">{s.emoji}</span>
                  <span className="text-xs text-white leading-tight">{s.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
