import fs from 'fs'
import path from 'path'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  signInWithPassword,
  resetPasswordForEmail,
  verifyOtpCode,
  resendOtpCode,
  AuthGuardError,
} from '@/services/auth'
import { supabase } from '@/integrations/supabase'
import {
  RATE_LIMIT_PRESETS,
  consumeRateLimit,
  checkRateLimit,
  resetRateLimits,
} from '@/utils/rateLimiter'

function mockAuthGuard(impl) {
  const invokeMock = vi.fn(impl)
  vi.spyOn(supabase, 'functions', 'get').mockReturnValue({ invoke: invokeMock })
  return invokeMock
}

describe('Brute-Force Attack Prevention & Security Suite', () => {
  beforeEach(() => {
    resetRateLimits()
    vi.restoreAllMocks()
  })

  it('1. Normal successful login succeeds cleanly', async () => {
    const invokeSpy = mockAuthGuard(async () => ({
      data: {
        user: { id: 'user-1', email: 'alice@collabspace.dev' },
        session: { access_token: 'jwt-valid', refresh_token: 'ref-valid' },
      },
      error: null,
    }))
    vi.spyOn(supabase.auth, 'setSession').mockResolvedValue({ data: {}, error: null })

    const res = await signInWithPassword('alice@collabspace.dev', 'StrongPass123!')
    expect(res.user.email).toBe('alice@collabspace.dev')
    expect(res.session.access_token).toBe('jwt-valid')
    expect(invokeSpy).toHaveBeenCalledWith('auth-guard', {
      body: expect.objectContaining({ action: 'login', email: 'alice@collabspace.dev' }),
    })
  })

  it('2. Incorrect password repeatedly returns generic non-enumerating errors', async () => {
    mockAuthGuard(async () => ({
      data: { error: 'Invalid email or password.', captchaRequired: false },
      error: null,
    }))

    await expect(signInWithPassword('alice@collabspace.dev', 'Wrong1')).rejects.toThrow(
      'Invalid email or password.'
    )
    await expect(signInWithPassword('alice@collabspace.dev', 'Wrong2')).rejects.toThrow(
      'Invalid email or password.'
    )
  })

  it('3. Repeated attempts against the same account trigger temporary rate-limit block', async () => {
    let callCount = 0
    mockAuthGuard(async () => {
      callCount++
      if (callCount <= 5) {
        return {
          data: {
            error: 'Invalid email or password.',
            captchaRequired: callCount >= 3,
          },
          error: null,
        }
      }
      return {
        data: {
          error: 'Too many attempts. Please try again later.',
          retryAfterSeconds: 900,
          captchaRequired: true,
        },
        error: null,
      }
    })

    for (let i = 0; i < 5; i++) {
      await expect(signInWithPassword('target@collabspace.dev', 'bad')).rejects.toThrow(
        'Invalid email or password.'
      )
    }

    await expect(signInWithPassword('target@collabspace.dev', 'bad')).rejects.toThrow(
      /rate limit exceeded|Too many attempts/i
    )
  })

  it('4 & 5. Repeated IP attempts and multiple accounts from one IP are isolated fairly', () => {
    const sharedIp = '203.0.113.42'
    const userAKey = 'auth:signin:usera@acme.com'
    const userBKey = 'auth:signin:userb@acme.com'
    const ipKey = `ip:signin:${sharedIp}`

    for (let i = 0; i < 5; i++) {
      consumeRateLimit(userAKey, RATE_LIMIT_PRESETS.AUTH_SIGNIN)
      consumeRateLimit(ipKey, { maxRequests: 15, windowMs: 15 * 60 * 1000 })
    }

    expect(checkRateLimit(userAKey, RATE_LIMIT_PRESETS.AUTH_SIGNIN).allowed).toBe(false)
    expect(checkRateLimit(userBKey, RATE_LIMIT_PRESETS.AUTH_SIGNIN).allowed).toBe(true)
    expect(checkRateLimit(ipKey, { maxRequests: 15, windowMs: 15 * 60 * 1000 }).allowed).toBe(true)
  })

  it('6. Password-reset request flooding is blocked after 3 requests in 15 minutes', async () => {
    mockAuthGuard(async () => ({
      data: {
        success: true,
        message: 'If an account exists for this email, recovery instructions have been sent.',
      },
      error: null,
    }))

    for (let i = 0; i < 3; i++) {
      const res = await resetPasswordForEmail('flood@collabspace.dev')
      expect(res.success).toBe(true)
    }

    await expect(resetPasswordForEmail('flood@collabspace.dev')).rejects.toThrow(
      /rate limit exceeded/i
    )
  })

  it('7. OTP verification (5 max) and OTP resend (3 max) flooding are blocked', async () => {
    mockAuthGuard(async () => ({
      data: { error: 'Invalid or expired verification code.' },
      error: null,
    }))

    for (let i = 0; i < 5; i++) {
      await expect(
        verifyOtpCode({ email: 'otp@collabspace.dev', token: '000000' })
      ).rejects.toThrow('Invalid or expired verification code.')
    }
    await expect(
      verifyOtpCode({ email: 'otp@collabspace.dev', token: '000000' })
    ).rejects.toThrow(/rate limit exceeded/i)

    mockAuthGuard(async () => ({
      data: { success: true },
      error: null,
    }))
    for (let i = 0; i < 3; i++) {
      await resendOtpCode({ email: 'otp2@collabspace.dev', type: 'signup' })
    }
    await expect(resendOtpCode({ email: 'otp2@collabspace.dev', type: 'signup' })).rejects.toThrow(
      /rate limit exceeded/i
    )
  })

  it('8. Concurrent requests attempting to bypass limits are enforced atomically', async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () =>
        Promise.resolve().then(() =>
          consumeRateLimit('concurrent:user@collabspace.dev', RATE_LIMIT_PRESETS.AUTH_SIGNIN)
        )
      )
    )

    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter((r) => r.status === 'rejected')
    expect(fulfilled.length).toBe(5)
    expect(rejected.length).toBe(5)
  })

  it('9. Legitimate login succeeds after cooldown expires', async () => {
    const key = 'cooldown:test@collabspace.dev'
    const shortPolicy = { maxRequests: 2, windowMs: 40, label: 'Test login' }

    consumeRateLimit(key, shortPolicy)
    consumeRateLimit(key, shortPolicy)
    expect(() => consumeRateLimit(key, shortPolicy)).toThrow(/rate limit exceeded/i)

    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(() => consumeRateLimit(key, shortPolicy)).not.toThrow()
  })

  it('10. Two different users logging in do not affect each other limits', async () => {
    mockAuthGuard(async () => ({
      data: {
        user: { id: 'u2', email: 'bob@collabspace.dev' },
        session: { access_token: 'jwt-bob', refresh_token: 'ref-bob' },
      },
      error: null,
    }))
    vi.spyOn(supabase.auth, 'setSession').mockResolvedValue({ data: {}, error: null })

    for (let i = 0; i < 5; i++) {
      consumeRateLimit('auth:signin:attacker@collabspace.dev', RATE_LIMIT_PRESETS.AUTH_SIGNIN)
    }

    const bobRes = await signInWithPassword('bob@collabspace.dev', 'BobPass123!')
    expect(bobRes.user.email).toBe('bob@collabspace.dev')
  })

  it('11. Direct server-side Edge Function metadata carries AuthGuardError cooldown & CAPTCHA state', async () => {
    mockAuthGuard(async () => ({
      data: {
        error: 'Too many attempts. Please try again later.',
        retryAfterSeconds: 900,
        captchaRequired: true,
      },
      error: null,
    }))

    try {
      await signInWithPassword('directapi@collabspace.dev', 'badpass')
      expect.unreachable('Should have thrown AuthGuardError')
    } catch (err) {
      expect(err).toBeInstanceOf(AuthGuardError)
      expect(err.message).toBe('Too many attempts. Please try again later.')
      expect(err.retryAfterSeconds).toBe(900)
      expect(err.captchaRequired).toBe(true)
    }
  })

  it('12. Security logs and rate-limit tables enforce strict deny-all RLS for ordinary users', () => {
    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/20240119000000_brute_force_protection.sql'
    )
    const sql = fs.readFileSync(migrationPath, 'utf-8').toLowerCase()

    expect(sql).toContain('alter table public.auth_rate_limits enable row level security')
    expect(sql).toContain('alter table public.auth_security_events enable row level security')
    expect(sql).toContain('revoke all on public.auth_rate_limits from anon, authenticated')
    expect(sql).toContain('revoke all on public.auth_security_events from anon, authenticated')
    expect(sql).toContain('using (false)')
    expect(sql).toContain('with check (false)')
    expect(sql).toContain('on conflict (scope_type, scope_key, endpoint) do update')
    expect(sql).toContain('grant execute on function public.check_and_increment_auth_rate_limit')
    expect(sql).toContain('to service_role')
  })
})
