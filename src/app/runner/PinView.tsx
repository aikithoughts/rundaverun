'use client'

import { useState, useRef } from 'react'

interface Props {
  onSuccess: (pin: string) => void
  error?: string
}

export default function PinView({ onSuccess, error }: Props) {
  const [digits, setDigits] = useState<string[]>(['', '', '', ''])
  const digitRefs = useRef<(HTMLInputElement | null)[]>([])
  const pin = digits.join('')

  function handleSubmit() {
    if (pin.length >= 4) onSuccess(pin)
  }

  function handleDigitChange(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[index] = digit
    setDigits(next)
    if (digit && index < 3) {
      digitRefs.current[index + 1]?.focus()
    } else if (digit && index === 3 && next.every((d) => d !== '')) {
      onSuccess(next.join(''))
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits]
      next[index - 1] = ''
      setDigits(next)
      digitRefs.current[index - 1]?.focus()
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
    if (pasted.length > 0) {
      const next = ['', '', '', '']
      pasted.split('').forEach((d, i) => { next[i] = d })
      setDigits(next)
      digitRefs.current[Math.min(pasted.length, 3)]?.focus()
      if (pasted.length === 4) onSuccess(pasted)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gray-950">
      <h1 className="text-2xl font-bold mb-1">Run Dave Run</h1>
      <p className="text-gray-400 mb-8 text-sm">Runner access</p>
      <div className="w-full max-w-xs">
        <div className="flex gap-3 justify-center mb-3">
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { digitRefs.current[i] = el }}
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={digit}
              autoFocus={i === 0}
              autoComplete="off"
              className="w-16 h-16 bg-gray-800 border border-gray-700 rounded-xl text-center text-2xl font-bold focus:outline-none focus:border-green-500 caret-transparent"
              onChange={(e) => handleDigitChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={i === 0 ? handlePaste : undefined}
            />
          ))}
        </div>
        {error && <p className="text-red-400 text-sm text-center mb-3">{error}</p>}
        <button
          onClick={handleSubmit}
          disabled={pin.length < 4}
          className="w-full bg-green-600 hover:bg-green-500 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50"
        >
          Unlock
        </button>
      </div>
    </div>
  )
}
