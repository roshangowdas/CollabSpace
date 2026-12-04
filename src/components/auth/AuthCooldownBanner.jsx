import React, { useEffect, useState } from 'react'
import { AlertCircle, Clock } from 'lucide-react'

/**
 * Formats seconds as MM:SS for user-friendly cooldown display.
 * @param {number} totalSeconds
 */
function formatCountdown(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/**
 * Displays a safe authentication error and an optional server-provided
 * cooldown countdown timer. Re-enables the form automatically when expired.
 */
export function AuthCooldownBanner({
  error,
  retryAfterSeconds = 0,
  onCooldownEnd,
  children,
}) {
  const [remaining, setRemaining] = useState(retryAfterSeconds)

  useEffect(() => {
    setRemaining(retryAfterSeconds > 0 ? retryAfterSeconds : 0)
  }, [retryAfterSeconds])

  useEffect(() => {
    if (remaining <= 0) return

    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          if (onCooldownEnd) onCooldownEnd()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [remaining, onCooldownEnd])

  if (!error && remaining <= 0) return null

  return (
    <div
      role="alert"
      aria-live="polite"
      className="flex items-start gap-2.5 p-3.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive animate-in fade-in-50"
    >
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
      <div className="space-y-2 flex-1">
        <div>
          <span className="font-semibold">
            {remaining > 0 ? 'Too Many Attempts' : 'Authentication Notice'}
          </span>
          <p className="leading-relaxed mt-0.5">{error}</p>
        </div>

        {remaining > 0 && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-destructive/15 border border-destructive/20 font-mono text-[11px] font-semibold">
            <Clock className="h-3.5 w-3.5" />
            <span>Try again in {formatCountdown(remaining)}</span>
          </div>
        )}

        {children}
      </div>
    </div>
  )
}
