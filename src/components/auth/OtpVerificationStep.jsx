import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Label } from '@/components/ui'
import { AuthCooldownBanner } from './AuthCooldownBanner'
import { TurnstileCaptchaWidget } from './TurnstileCaptchaWidget'

const OTP_LENGTH = 6
const RESEND_COOLDOWN_SECONDS = 60

/**
 * Reusable 6-digit Email OTP verification step for both:
 * - Confirming a newly registered account (`type="signup"`)
 * - Signing in with a passwordless Email OTP (`type="email"`)
 */
export function OtpVerificationStep({
  email,
  type = 'signup',
  title,
  description,
  onVerify,
  onResend,
  onBack,
  backLabel = 'Change email',
  submitLabel,
  footerNote,
}) {
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''))
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState(null)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)
  const [captchaRequired, setCaptchaRequired] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN_SECONDS)

  const inputRefs = useRef([])

  // Focus first digit box on mount
  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [])

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  const code = digits.join('')
  const isCodeComplete = code.length === OTP_LENGTH && /^\d{6}$/.test(code)

  const handleDigitChange = (index, rawValue) => {
    if (isVerifying || isSuccess) return
    const cleaned = rawValue.replace(/\D/g, '')

    // Handle multi-digit paste or autofill inside a single box
    if (cleaned.length > 1) {
      const next = Array(OTP_LENGTH).fill('')
      for (let i = 0; i < OTP_LENGTH; i++) {
        next[i] = cleaned[i] || ''
      }
      setDigits(next)
      setError(null)
      const focusIdx = Math.min(cleaned.length, OTP_LENGTH - 1)
      inputRefs.current[focusIdx]?.focus()
      return
    }

    const next = [...digits]
    next[index] = cleaned
    setDigits(next)
    setError(null)

    if (cleaned && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits]
        next[index] = ''
        setDigits(next)
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus()
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault()
      inputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault()
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    if (isVerifying || isSuccess) return
    const pasted = e.clipboardData?.getData('text')?.replace(/\D/g, '') || ''
    if (!pasted) return
    e.preventDefault()
    const next = Array(OTP_LENGTH).fill('')
    for (let i = 0; i < OTP_LENGTH; i++) {
      next[i] = pasted[i] || ''
    }
    setDigits(next)
    setError(null)
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1)
    inputRefs.current[focusIdx]?.focus()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isCodeComplete) {
      setError('Please enter the 6-digit verification code.')
      return
    }

    setIsVerifying(true)
    setError(null)

    try {
      await onVerify(code, captchaToken || undefined)
      setIsSuccess(true)
      setCooldownSeconds(0)
      setCaptchaRequired(false)
    } catch (err) {
      setError(err.message || 'Invalid or expired verification code.')
      if (err.retryAfterSeconds > 0) {
        setCooldownSeconds(err.retryAfterSeconds)
      }
      if (err.captchaRequired) {
        setCaptchaRequired(true)
        setCaptchaToken('')
      }
      toast.error('Verification failed', {
        description: err.message || 'Please check the code and try again.',
      })
    } finally {
      setIsVerifying(false)
    }
  }

  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return
    setIsResending(true)
    setError(null)

    try {
      await onResend(captchaToken || undefined)
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
      setDigits(Array(OTP_LENGTH).fill(''))
      inputRefs.current[0]?.focus()
      toast.success('Verification code sent!', {
        description: `We sent a new 6-digit code to ${email}. Check your inbox and Spam folder.`,
      })
    } catch (err) {
      setError(err.message || 'Could not resend verification code.')
      if (err.retryAfterSeconds > 0) {
        setCooldownSeconds(err.retryAfterSeconds)
      }
      if (err.captchaRequired) {
        setCaptchaRequired(true)
        setCaptchaToken('')
      }
      toast.error('Could not resend code', {
        description: err.message,
      })
    } finally {
      setIsResending(false)
    }
  }

  const heading =
    title || (type === 'signup' ? 'Verify your email address' : 'Enter your sign-in code')
  const subtitle =
    description ||
    `We sent a 6-digit verification code to ${email}. Enter it below to continue.`
  const buttonText =
    submitLabel || (type === 'signup' ? 'Verify Email & Continue' : 'Verify & Sign In')

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-brand">
          <Mail className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{heading}</h2>
        <p className="text-xs text-muted-foreground leading-relaxed max-w-sm mx-auto">
          {subtitle}
        </p>
      </div>

      {/* Error & Cooldown Banner */}
      <AuthCooldownBanner
        error={error}
        retryAfterSeconds={cooldownSeconds}
        onCooldownEnd={() => {
          setCooldownSeconds(0)
          setError(null)
        }}
      />

      {/* Success Banner */}
      {isSuccess && (
        <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400 animate-in fade-in-50">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="font-medium">Email verified! Redirecting...</span>
        </div>
      )}

      {/* 6-Digit OTP Input Boxes */}
      <div className="space-y-2">
        <Label htmlFor="otp-digit-0" className="block text-center text-xs text-muted-foreground">
          6-Digit Verification Code
        </Label>
        <div
          className="flex items-center justify-center gap-2 sm:gap-2.5"
          onPaste={handlePaste}
        >
          {digits.map((digit, index) => (
            <input
              key={index}
              id={`otp-digit-${index}`}
              ref={(el) => {
                inputRefs.current[index] = el
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              maxLength={OTP_LENGTH}
              value={digit}
              disabled={isVerifying || isSuccess}
              onChange={(e) => handleDigitChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              aria-label={`Verification code digit ${index + 1}`}
              className="h-12 w-10 sm:w-11 rounded-lg border border-input bg-background text-center font-mono text-lg font-semibold text-foreground shadow-sm transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-50"
            />
          ))}
        </div>
      </div>

      {/* Conditional CAPTCHA */}
      <TurnstileCaptchaWidget
        visible={captchaRequired}
        onVerify={(token) => setCaptchaToken(token)}
        onExpire={() => setCaptchaToken('')}
      />

      {/* Verify Button */}
      <Button
        type="submit"
        variant="brand"
        className="w-full"
        size="default"
        isLoading={isVerifying}
        disabled={!isCodeComplete || isSuccess || cooldownSeconds > 0}
        rightIcon={ArrowRight}
      >
        {isVerifying ? 'Verifying...' : buttonText}
      </Button>

      {/* Resend & Back Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 text-xs">
        <button
          type="button"
          onClick={handleResend}
          disabled={resendCooldown > 0 || isResending || isVerifying || isSuccess}
          className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline disabled:text-muted-foreground disabled:no-underline disabled:cursor-not-allowed"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isResending ? 'animate-spin' : ''}`} />
          {resendCooldown > 0
            ? `Resend code in ${resendCooldown}s`
            : isResending
              ? 'Sending code...'
              : 'Resend code'}
        </button>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={isVerifying || isSuccess}
            className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </button>
        )}
      </div>

      {footerNote && (
        <div className="pt-2 border-t border-border/60 text-center text-[11px] text-muted-foreground">
          {footerNote}
        </div>
      )}
    </form>
  )
}
