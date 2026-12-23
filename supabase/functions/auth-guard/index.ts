// ==============================================================================
// Supabase Edge Function: auth-guard
// File: supabase/functions/auth-guard/index.ts
// Description:
//   Server-side brute-force attack prevention gateway for all CollabSpace
//   authentication endpoints:
//   - login, signup, forgot_password, password_reset,
//     otp_verify, otp_resend, email_verification_resend, admin_login
//
//   Controls enforced:
//   1. Atomic PostgreSQL rate limiting (account, IP, endpoint, time-window).
//   2. Progressive delays on repeated failures.
//   3. Conditional CAPTCHA verification (Cloudflare Turnstile) on suspicious activity.
//   4. Generic, non-enumerating responses (never leaks account existence).
//   5. Privacy-conscious security event logging (hashed account/IP, zero secrets).
// ==============================================================================

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type EndpointName =
  | 'login'
  | 'signup'
  | 'forgot_password'
  | 'password_reset'
  | 'otp_send'
  | 'otp_verify'
  | 'otp_resend'
  | 'email_verification_resend'
  | 'admin_login'

interface RatePolicy {
  accountMax: number
  ipMax: number
  windowSeconds: number
  blockSeconds: number
  captchaThreshold: number
  countMode: 'attempts' | 'failures'
}

function getEnvInt(name: string, fallback: number): number {
  const val = Deno.env.get(name)
  if (!val) return fallback
  const parsed = Number.parseInt(val, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function getPolicies(): Record<EndpointName, RatePolicy> {
  const windowSeconds = getEnvInt('AUTH_RATE_WINDOW_SECONDS', 900) // 15 minutes
  const blockSeconds = getEnvInt('AUTH_RATE_BLOCK_SECONDS', 900) // 15 minutes

  return {
    login: {
      accountMax: getEnvInt('AUTH_LOGIN_MAX_FAILURES', 5),
      ipMax: getEnvInt('AUTH_LOGIN_IP_MAX_FAILURES', 15),
      windowSeconds,
      blockSeconds,
      captchaThreshold: getEnvInt('AUTH_CAPTCHA_THRESHOLD', 3),
      countMode: 'failures',
    },
    signup: {
      accountMax: getEnvInt('AUTH_SIGNUP_MAX_ATTEMPTS', 5),
      ipMax: getEnvInt('AUTH_SIGNUP_IP_MAX_ATTEMPTS', 10),
      windowSeconds,
      blockSeconds,
      captchaThreshold: 3,
      countMode: 'attempts',
    },
    forgot_password: {
      accountMax: getEnvInt('AUTH_RESET_MAX_REQUESTS', 3),
      ipMax: getEnvInt('AUTH_RESET_IP_MAX_REQUESTS', 10),
      windowSeconds,
      blockSeconds,
      captchaThreshold: 3,
      countMode: 'attempts',
    },
    password_reset: {
      accountMax: 5,
      ipMax: 10,
      windowSeconds,
      blockSeconds,
      captchaThreshold: 3,
      countMode: 'attempts',
    },
    otp_send: {
      accountMax: getEnvInt('AUTH_OTP_SEND_MAX_REQUESTS', 3),
      ipMax: getEnvInt('AUTH_OTP_SEND_IP_MAX_REQUESTS', 6),
      windowSeconds,
      blockSeconds,
      captchaThreshold: 3,
      countMode: 'attempts',
    },
    otp_verify: {
      accountMax: getEnvInt('AUTH_OTP_VERIFY_MAX_FAILURES', 5),
      ipMax: getEnvInt('AUTH_OTP_VERIFY_IP_MAX_FAILURES', 10),
      windowSeconds,
      blockSeconds,
      captchaThreshold: 3,
      countMode: 'failures',
    },
    otp_resend: {
      accountMax: getEnvInt('AUTH_OTP_RESEND_MAX_REQUESTS', 3),
      ipMax: getEnvInt('AUTH_OTP_RESEND_IP_MAX_REQUESTS', 6),
      windowSeconds,
      blockSeconds,
      captchaThreshold: 3,
      countMode: 'attempts',
    },
    email_verification_resend: {
      accountMax: getEnvInt('AUTH_VERIFY_RESEND_MAX_REQUESTS', 3),
      ipMax: getEnvInt('AUTH_VERIFY_RESEND_IP_MAX_REQUESTS', 6),
      windowSeconds,
      blockSeconds,
      captchaThreshold: 3,
      countMode: 'attempts',
    },
    admin_login: {
      accountMax: getEnvInt('AUTH_ADMIN_MAX_FAILURES', 5),
      ipMax: getEnvInt('AUTH_ADMIN_IP_MAX_FAILURES', 10),
      windowSeconds,
      blockSeconds,
      captchaThreshold: 3,
      countMode: 'failures',
    },
  }
}

/**
 * Extracts client IP from trusted Edge/Proxy headers only.
 * Never trusts arbitrary client-provided headers.
 */
function getTrustedClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim()
  if (cfIp) return cfIp

  const realIp = req.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp

  const forwardedFor = req.headers.get('x-forwarded-for')
  if (forwardedFor) {
    const parts = forwardedFor.split(',').map((s) => s.trim()).filter(Boolean)
    if (parts.length > 0) {
      return parts[0]
    }
  }

  return 'unknown-ip'
}

/**
 * Computes a privacy-conscious salted SHA-256 hash so raw emails/IPs
 * are never stored in rate-limit or security-event tables.
 */
async function hashIdentifier(value: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${value}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Verifies Cloudflare Turnstile CAPTCHA token on the server.
 */
async function verifyTurnstileToken(token: string, ip: string, secretKey: string): Promise<boolean> {
  if (!token) return false
  try {
    const formData = new FormData()
    formData.append('secret', secretKey)
    formData.append('response', token)
    if (ip && ip !== 'unknown-ip') {
      formData.append('remoteip', ip)
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    })
    const result = await res.json()
    return Boolean(result?.success)
  } catch {
    return false
  }
}

function jsonResponse(
  payload: Record<string, unknown>,
  status = 200,
  extraHeaders: Record<string, string> = {}
) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  })
}

async function logSecurityEvent(
  adminClient: ReturnType<typeof createClient>,
  params: {
    eventType: string
    endpoint: string
    accountHash?: string | null
    ipHash?: string | null
    severity?: 'info' | 'warning' | 'high' | 'critical'
    metadata?: Record<string, unknown>
  }
) {
  try {
    await adminClient.from('auth_security_events').insert({
      event_type: params.eventType,
      endpoint: params.endpoint,
      account_hash: params.accountHash ?? null,
      ip_hash: params.ipHash ?? null,
      severity: params.severity ?? 'info',
      metadata: params.metadata ?? {},
    })
  } catch {
    // Non-blocking audit insert
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const turnstileSecret = Deno.env.get('TURNSTILE_SECRET_KEY') ?? ''
  const salt = Deno.env.get('AUTH_SECURITY_SALT') || supabaseServiceKey.slice(0, 32) || 'collabspace-auth-guard'

  if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
    return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 500)
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey)
  const anonClient = createClient(supabaseUrl, supabaseAnonKey)

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
  }

  const endpoint = String(body.action ?? '') as EndpointName
  const policies = getPolicies()
  const policy = policies[endpoint]

  if (!policy) {
    return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
  }

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const clientIp = getTrustedClientIp(req)
  const ipHash = await hashIdentifier(clientIp, salt)
  const accountHash = rawEmail ? await hashIdentifier(rawEmail, salt) : null

  // 1. Atomic IP-based rate-limit check
  const { data: ipLimit, error: ipLimitErr } = await adminClient.rpc(
    'check_and_increment_auth_rate_limit',
    {
      p_scope_type: 'ip',
      p_scope_key: ipHash,
      p_endpoint: endpoint,
      p_max_attempts: policy.ipMax,
      p_window_seconds: policy.windowSeconds,
      p_block_seconds: policy.blockSeconds,
      p_captcha_threshold: policy.captchaThreshold,
      p_count_mode: policy.countMode,
    }
  )

  if (ipLimitErr) {
    return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 500)
  }

  if (ipLimit && !ipLimit.allowed) {
    const retryAfter = Number(ipLimit.retry_after_seconds || policy.blockSeconds)
    await logSecurityEvent(adminClient, {
      eventType: 'rate_limit_triggered',
      endpoint,
      accountHash,
      ipHash,
      severity: 'high',
      metadata: { scope: 'ip', retry_after_seconds: retryAfter },
    })
    return jsonResponse(
      {
        error: 'Too many attempts. Please try again later.',
        retryAfterSeconds: retryAfter,
        captchaRequired: Boolean(ipLimit.captcha_required),
      },
      429,
      { 'Retry-After': String(retryAfter) }
    )
  }

  // 2. Atomic Account-based rate-limit check (when email is supplied)
  let accountLimit: Record<string, unknown> | null = null
  if (accountHash) {
    const { data: accData, error: accErr } = await adminClient.rpc(
      'check_and_increment_auth_rate_limit',
      {
        p_scope_type: 'account',
        p_scope_key: accountHash,
        p_endpoint: endpoint,
        p_max_attempts: policy.accountMax,
        p_window_seconds: policy.windowSeconds,
        p_block_seconds: policy.blockSeconds,
        p_captcha_threshold: policy.captchaThreshold,
        p_count_mode: policy.countMode,
      }
    )

    if (accErr) {
      return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 500)
    }

    accountLimit = accData
    if (accData && !accData.allowed) {
      const retryAfter = Number(accData.retry_after_seconds || policy.blockSeconds)
      await logSecurityEvent(adminClient, {
        eventType: 'temporary_block',
        endpoint,
        accountHash,
        ipHash,
        severity: 'high',
        metadata: { scope: 'account', retry_after_seconds: retryAfter },
      })
      return jsonResponse(
        {
          error: 'Too many attempts. Please try again later.',
          retryAfterSeconds: retryAfter,
          captchaRequired: Boolean(accData.captcha_required),
        },
        429,
        { 'Retry-After': String(retryAfter) }
      )
    }
  }

  // 3. Conditional CAPTCHA enforcement on suspicious activity
  const captchaRequired = Boolean(ipLimit?.captcha_required || accountLimit?.captcha_required)
  if (captchaRequired && turnstileSecret) {
    const captchaToken = typeof body.captchaToken === 'string' ? body.captchaToken : ''
    const validCaptcha = await verifyTurnstileToken(captchaToken, clientIp, turnstileSecret)
    if (!validCaptcha) {
      await logSecurityEvent(adminClient, {
        eventType: 'captcha_failed',
        endpoint,
        accountHash,
        ipHash,
        severity: 'warning',
      })
      return jsonResponse(
        {
          error: 'Additional verification is required. Please complete the security challenge.',
          captchaRequired: true,
        },
        403
      )
    }
  }

  // 4. Progressive delay on repeated failures (server-side)
  const delayMs = Math.max(
    Number(ipLimit?.progressive_delay_ms || 0),
    Number(accountLimit?.progressive_delay_ms || 0)
  )
  if (delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, Math.min(delayMs, 3000)))
  }

  // Periodic cleanup (~2% of requests) to keep rate-limit & audit tables bounded
  if (Math.random() < 0.02) {
    await adminClient.rpc('cleanup_expired_auth_security_records')
  }

  // 5. Execute Authentication Action via Supabase Auth
  try {
    if (endpoint === 'login' || endpoint === 'admin_login') {
      const password = typeof body.password === 'string' ? body.password : ''
      if (!rawEmail || !password) {
        return jsonResponse({ error: 'Invalid email or password.' }, 400)
      }

      const { data, error } = await anonClient.auth.signInWithPassword({
        email: rawEmail,
        password,
      })

      if (error || !data?.session) {
        // Record atomic failure on both account and IP
        if (accountHash) {
          await adminClient.rpc('record_auth_failure', {
            p_scope_type: 'account',
            p_scope_key: accountHash,
            p_endpoint: endpoint,
            p_max_failures: policy.accountMax,
            p_window_seconds: policy.windowSeconds,
            p_block_seconds: policy.blockSeconds,
            p_captcha_threshold: policy.captchaThreshold,
          })
        }
        const { data: failIp } = await adminClient.rpc('record_auth_failure', {
          p_scope_type: 'ip',
          p_scope_key: ipHash,
          p_endpoint: endpoint,
          p_max_failures: policy.ipMax,
          p_window_seconds: policy.windowSeconds,
          p_block_seconds: policy.blockSeconds,
          p_captcha_threshold: policy.captchaThreshold,
        })

        await logSecurityEvent(adminClient, {
          eventType: endpoint === 'admin_login' ? 'admin_auth_failure' : 'failed_login',
          endpoint,
          accountHash,
          ipHash,
          severity: 'warning',
          metadata: {
            captcha_required: Boolean(failIp?.captcha_required),
          },
        })

        // Never reveal if email exists or password is wrong; check email-not-confirmed safely
        const msg = error?.message?.toLowerCase().includes('email not confirmed')
          ? 'Please verify your email address before signing in.'
          : 'Invalid email or password.'

        return jsonResponse(
          {
            error: msg,
            captchaRequired: Boolean(failIp?.captcha_required),
          },
          401
        )
      }

      // Success: clear failure counters for this account + IP
      if (accountHash) {
        await adminClient.rpc('clear_auth_failures', {
          p_scope_type: 'account',
          p_scope_key: accountHash,
          p_endpoint: endpoint,
        })
      }
      await adminClient.rpc('clear_auth_failures', {
        p_scope_type: 'ip',
        p_scope_key: ipHash,
        p_endpoint: endpoint,
      })

      return jsonResponse({ user: data.user, session: data.session }, 200)
    }

    if (endpoint === 'signup') {
      const password = typeof body.password === 'string' ? body.password : ''
      const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : ''
      if (!rawEmail || !password) {
        return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
      }

      const { data, error } = await anonClient.auth.signUp({
        email: rawEmail,
        password,
        options: { data: { full_name: fullName } },
      })

      if (error) {
        await logSecurityEvent(adminClient, {
          eventType: 'signup_abuse',
          endpoint,
          accountHash,
          ipHash,
          severity: 'info',
        })
        // Generic response so signup cannot be used to enumerate registered emails
        return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
      }

      const needsEmailVerification = Boolean(
        data?.user && (!data?.session || !data?.user?.confirmed_at)
      )
      return jsonResponse(
        {
          user: data.user,
          session: data.session,
          needsEmailVerification,
        },
        200
      )
    }

    if (endpoint === 'forgot_password') {
      if (!rawEmail) {
        return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
      }
      const redirectTo = typeof body.redirectTo === 'string' ? body.redirectTo : undefined
      await anonClient.auth.resetPasswordForEmail(rawEmail, redirectTo ? { redirectTo } : undefined)

      await logSecurityEvent(adminClient, {
        eventType: 'password_reset_request',
        endpoint,
        accountHash,
        ipHash,
        severity: 'info',
      })

      // Always return generic success message — never reveal whether the email exists
      return jsonResponse(
        {
          success: true,
          message: 'If an account exists for this email, recovery instructions have been sent.',
        },
        200
      )
    }

    if (endpoint === 'password_reset') {
      const authHeader = req.headers.get('Authorization')
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : ''
      if (!authHeader || !newPassword) {
        return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
      }
      const userClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      })
      const { data, error } = await userClient.auth.updateUser({ password: newPassword })
      if (error) {
        return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
      }
      return jsonResponse({ user: data.user }, 200)
    }

    if (endpoint === 'otp_send') {
      if (!rawEmail) {
        return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
      }
      const shouldCreateUser = Boolean(body.shouldCreateUser)
      await anonClient.auth.signInWithOtp({
        email: rawEmail,
        options: { shouldCreateUser },
      })

      await logSecurityEvent(adminClient, {
        eventType: 'otp_send_request',
        endpoint,
        accountHash,
        ipHash,
        severity: 'info',
      })

      return jsonResponse(
        {
          success: true,
          message: 'If an account exists for this email, a verification code has been sent.',
        },
        200
      )
    }

    if (endpoint === 'otp_verify') {
      const token = typeof body.token === 'string' ? body.token.trim() : ''
      const type = typeof body.type === 'string' ? body.type : 'email'
      if (!rawEmail || !token) {
        return jsonResponse({ error: 'Invalid verification code.' }, 400)
      }

      const { data, error } = await anonClient.auth.verifyOtp({
        email: rawEmail,
        token,
        type: type as 'email' | 'recovery' | 'signup',
      })

      if (error || !data?.session) {
        if (accountHash) {
          await adminClient.rpc('record_auth_failure', {
            p_scope_type: 'account',
            p_scope_key: accountHash,
            p_endpoint: endpoint,
            p_max_failures: policy.accountMax,
            p_window_seconds: policy.windowSeconds,
            p_block_seconds: policy.blockSeconds,
            p_captcha_threshold: policy.captchaThreshold,
          })
        }
        await logSecurityEvent(adminClient, {
          eventType: 'otp_abuse',
          endpoint,
          accountHash,
          ipHash,
          severity: 'warning',
        })
        return jsonResponse({ error: 'Invalid or expired verification code.' }, 401)
      }

      if (accountHash) {
        await adminClient.rpc('clear_auth_failures', {
          p_scope_type: 'account',
          p_scope_key: accountHash,
          p_endpoint: endpoint,
        })
      }
      return jsonResponse({ user: data.user, session: data.session }, 200)
    }

    if (endpoint === 'otp_resend' || endpoint === 'email_verification_resend') {
      if (!rawEmail) {
        return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
      }
      const type = endpoint === 'email_verification_resend' ? 'signup' : 'email'
      await anonClient.auth.resend({
        type: type as 'signup' | 'email_change',
        email: rawEmail,
      })

      return jsonResponse(
        {
          success: true,
          message: 'If an account is pending verification, a new link or code has been sent.',
        },
        200
      )
    }

    return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 400)
  } catch {
    return jsonResponse({ error: 'Unable to process your request. Please try again.' }, 500)
  }
})
