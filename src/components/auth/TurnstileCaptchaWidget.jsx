import React, { useEffect, useRef } from 'react'
import { ShieldCheck } from 'lucide-react'

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script'
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

/**
 * Conditional Cloudflare Turnstile CAPTCHA widget.
 * Only rendered when server-side brute-force detection sets `captchaRequired = true`.
 * Never displayed on normal login attempts.
 */
export function TurnstileCaptchaWidget({ visible = false, onVerify, onExpire }) {
  const containerRef = useRef(null)
  const widgetIdRef = useRef(null)
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''

  useEffect(() => {
    if (!visible || !siteKey) return

    const renderWidget = () => {
      if (!window.turnstile || !containerRef.current) return
      if (widgetIdRef.current !== null) {
        try {
          window.turnstile.reset(widgetIdRef.current)
        } catch {
          // Ignore reset error
        }
        return
      }

      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        callback: (token) => {
          if (onVerify) onVerify(token)
        },
        'expired-callback': () => {
          if (onExpire) onExpire()
        },
      })
    }

    if (window.turnstile) {
      renderWidget()
      return
    }

    let script = document.getElementById(TURNSTILE_SCRIPT_ID)
    if (!script) {
      script = document.createElement('script')
      script.id = TURNSTILE_SCRIPT_ID
      script.src = TURNSTILE_SRC
      script.async = true
      script.defer = true
      script.onload = renderWidget
      document.head.appendChild(script)
    } else {
      script.addEventListener('load', renderWidget)
      return () => script.removeEventListener('load', renderWidget)
    }
  }, [visible, siteKey, onVerify, onExpire])

  if (!visible || !siteKey) return null

  return (
    <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 space-y-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>Additional Security Verification Required</span>
      </div>
      <div ref={containerRef} className="min-h-[65px] flex items-center justify-center" />
    </div>
  )
}
