'use client'

import { useState, useEffect } from 'react'
import { IRace } from '@/types/race'

interface Props {
  pin: string
  onRaceSelected: (race: IRace) => void
  onUnauthorized: () => void
}

export default function RaceSelectView({ pin, onRaceSelected, onUnauthorized }: Props) {
  const [races, setRaces] = useState<IRace[]>([])
  const [newRaceName, setNewRaceName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => { loadRaces() }, [])

  async function loadRaces() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/races')
      const allRaces: IRace[] = await res.json()
      setRaces(allRaces)
    } catch {
      setError('Could not connect. Check your connection.')
    } finally {
      setBusy(false)
    }
  }

  async function startNewRace() {
    if (!newRaceName.trim()) { setError('Please give the race a name'); return }
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/race', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-runner-pin': pin },
        body: JSON.stringify({ name: newRaceName.trim() }),
      })
      if (res.status === 401) { onUnauthorized(); return }
      const race: IRace = await res.json()
      setNewRaceName('')
      onRaceSelected(race)
    } catch {
      setError('Failed to start race')
    } finally {
      setBusy(false)
    }
  }

  async function selectRace(id: string) {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/races/${id}`, {
        method: 'PATCH',
        headers: { 'x-runner-pin': pin },
      })
      if (res.status === 401) { onUnauthorized(); return }
      const race: IRace = await res.json()
      onRaceSelected(race)
    } catch {
      setError('Failed to load race')
    } finally {
      setBusy(false)
    }
  }

  async function deleteRace(id: string) {
    setBusy(true)
    try {
      await fetch(`/api/races/${id}`, {
        method: 'DELETE',
        headers: { 'x-runner-pin': pin },
      })
      setRaces((prev) => prev.filter((r) => r._id !== id))
    } catch {
      setError('Failed to delete')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-950">
      <header className="bg-gray-900 border-b border-gray-800 px-4 py-3">
        <h1 className="font-bold text-white">Run Dave Run 🏃</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {!isDeleting && (
          <div>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Start New Race
            </h2>
            <input
              type="text"
              placeholder="Race name (e.g. June 13 Race Day)"
              value={newRaceName}
              onChange={(e) => setNewRaceName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && startNewRace()}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white mb-3 focus:outline-none focus:border-green-500"
            />
            <button
              onClick={startNewRace}
              disabled={busy}
              className="w-full bg-green-600 hover:bg-green-500 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50"
            >
              Start New Race
            </button>
          </div>
        )}

        {races.length > 0 && (
          <div>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
              {isDeleting ? 'Delete a Race' : 'Load Existing Race'}
            </h2>
            <div className="space-y-2">
              {races.map((r) => (
                <div key={r._id} className="flex items-center gap-2">
                  <button
                    onClick={() => isDeleting ? deleteRace(r._id) : selectRace(r._id)}
                    disabled={busy}
                    className={`flex-1 flex items-center justify-between px-4 py-3 rounded-xl text-left transition-colors disabled:opacity-50 ${
                      isDeleting
                        ? 'bg-red-900 hover:bg-red-800 border border-red-700'
                        : r.status === 'active'
                        ? 'bg-green-800 border border-green-600 hover:bg-green-700'
                        : 'bg-gray-800 hover:bg-gray-700'
                    }`}
                  >
                    <div>
                      <p className="font-medium text-white">{r.name}</p>
                      <p className="text-xs text-gray-400">{formatDate(new Date(r.startedAt))}</p>
                    </div>
                    {!isDeleting && r.status === 'active' && (
                      <span className="text-xs text-green-300 bg-green-900 px-2 py-0.5 rounded-full">Active</span>
                    )}
                    {isDeleting && <span className="text-red-400 text-lg">✕</span>}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && <p className="text-red-400 text-sm text-center">{error}</p>}

        <div className="pt-4 border-t border-gray-800">
          {isDeleting ? (
            <button
              onClick={() => setIsDeleting(false)}
              className="w-full text-gray-500 hover:text-gray-300 text-sm py-2 transition-colors"
            >
              Done deleting
            </button>
          ) : (
            <button
              onClick={() => setIsDeleting(true)}
              className="w-full text-gray-600 hover:text-red-400 text-xs py-2 transition-colors"
            >
              Delete a race...
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function formatDate(date: Date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}
