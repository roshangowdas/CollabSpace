import { supabase, isSupabaseConfigured } from '@/integrations/supabase'
import { handleDatabaseError } from '@/integrations/supabase/errorHandler'
import { consumeRateLimit, RATE_LIMIT_PRESETS } from '@/utils/rateLimiter'

/**
 * Custom error carrying server-provided brute-force metadata
 * (cooldown seconds, CAPTCHA challenge requirement, HTTP status).
 */
export class AuthGuardError extends Error {
  constructor(message, { status = 400, retryAfterSeconds = 0, captchaRequired = false } = {}) {
    super(message)
    this.name = 'AuthGuardError'
    this.status = status
    this.retryAfterSeconds = retryAfterSeconds
    this.captchaRequired = captchaRequired
  }
}

/**
 * Invokes the server-side `auth-guard` Supabase Edge Function.
 * Returns `{ handled: true, data }` on Edge Function response,
 * or `{ handled: false }` if the Edge Function is not deployed/reachable
 * so local/test environments degrade gracefully without breaking auth.
 *
 * @param {Record<string, unknown>} payload
 * @returns {Promise<{ handled: boolean, data?: any }>}
 */
async function callAuthGuard(payload) {
  if (!supabase?.functions?.invoke) {
    return { handled: false }
  }

  try {
    const { data, error } = await supabase.functions.invoke('auth-guard', {
      body: payload,
    })

    // Edge Function returned an HTTP error (e.g., 401, 403, 429)
    if (error) {
      // FunctionsHttpError attaches context Response
      const context = error.context
      if (context && typeof context.json === 'function') {
        let body = null
        try {
          body = await context.json()
        } catch {
          body = null
        }

        if (body && typeof body.error === 'string') {
          throw new AuthGuardError(body.error, {
            status: context.status || 400,
            retryAfterSeconds: Number(body.retryAfterSeconds || 0),
            captchaRequired: Boolean(body.captchaRequired),
          })
        }
      }

      // Network / Edge Function not deployed -> fall back to direct Supabase Auth
      const msg = String(error.message || '')
      if (
        msg.includes('Failed to send a request') ||
        msg.includes('fetch failed') ||
        msg.includes('FunctionsRelayError') ||
        msg.includes('not found')
      ) {
        return { handled: false }
      }

      throw new AuthGuardError('Unable to process your request. Please try again.', {
        status: 400,
      })
    }

    if (data?.error) {
      throw new AuthGuardError(data.error, {
        status: data.retryAfterSeconds ? 429 : 400,
        retryAfterSeconds: Number(data.retryAfterSeconds || 0),
        captchaRequired: Boolean(data.captchaRequired),
      })
    }

    return { handled: true, data }
  } catch (err) {
    if (err instanceof AuthGuardError) {
      throw err
    }
    return { handled: false }
  }
}

/**
 * Maps raw Supabase Auth errors to generic, non-enumerating messages.
 * Never exposes whether an email exists or internal database details.
 */
function toSafeAuthMessage(err, context = 'login') {
  if (err instanceof AuthGuardError) return err.message

  const raw = String(err?.message || '').toLowerCase()
  if (raw.includes('rate limit') || raw.includes('too many') || err?.status === 429) {
    return 'Too many attempts. Please try again later.'
  }
  if (raw.includes('email not confirmed') || raw.includes('not confirmed')) {
    return 'Please verify your email address before signing in.'
  }
  if (context === 'login') {
    if (raw.includes('invalid login') || raw.includes('invalid credentials')) {
      return 'Invalid email or password.'
    }
    return 'Invalid email or password.'
  }
  if (context === 'otp') {
    return 'Invalid or expired verification code.'
  }
  return 'Unable to process your request. Please try again.'
}

/**
 * Signs up a new user with email and password, setting full_name in user_metadata.
 * Enforces server-side `auth-guard` rate limiting when deployed, plus client guard.
 *
 * @param {string | { email: string, password: string, fullName: string, captchaToken?: string }} emailOrObj
 * @param {string} [password]
 * @param {string} [fullName]
 */
export async function signUp(emailOrObj, password, fullName) {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase credentials are not configured in .env. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    )
  }

  const email = typeof emailOrObj === 'object' ? emailOrObj.email : emailOrObj
  const pass = typeof emailOrObj === 'object' ? emailOrObj.password : password
  const name = typeof emailOrObj === 'object' ? emailOrObj.fullName : fullName
  const captchaToken = typeof emailOrObj === 'object' ? emailOrObj.captchaToken : undefined
  const cleanEmail = email ? email.trim().toLowerCase() : ''

  if (!cleanEmail || !pass) {
    throw new Error('Email and password are required.')
  }

  consumeRateLimit(`auth:signup:${cleanEmail}`, RATE_LIMIT_PRESETS.AUTH_SIGNUP)

  const guard = await callAuthGuard({
    action: 'signup',
    email: cleanEmail,
    password: pass,
    fullName: name?.trim(),
    captchaToken,
  })

  if (guard.handled && guard.data) {
    if (guard.data.session) {
      await supabase.auth.setSession(guard.data.session)
    }
    return {
      user: guard.data.user || null,
      session: guard.data.session || null,
      needsEmailVerification: Boolean(guard.data.needsEmailVerification),
    }
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: pass,
      options: {
        data: {
          full_name: name?.trim(),
        },
      },
    })

    if (error) throw error

    const needsEmailVerification = Boolean(
      data?.user && (!data?.session || !data?.user?.confirmed_at)
    )

    return {
      user: data.user,
      session: data.session,
      needsEmailVerification,
    }
  } catch (err) {
    if (err instanceof AuthGuardError) throw err
    throw new Error(toSafeAuthMessage(err, 'signup'))
  }
}

/**
 * Signs in an existing user with email and password.
 * Enforces server-side brute-force prevention via `auth-guard`.
 *
 * @param {string | { email: string, password: string, captchaToken?: string }} emailOrObj
 * @param {string} [password]
 */
export async function signInWithPassword(emailOrObj, password) {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase credentials are not configured in .env. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    )
  }

  const email = typeof emailOrObj === 'object' ? emailOrObj.email : emailOrObj
  const pass = typeof emailOrObj === 'object' ? emailOrObj.password : password
  const captchaToken = typeof emailOrObj === 'object' ? emailOrObj.captchaToken : undefined
  const cleanEmail = email ? email.trim().toLowerCase() : ''

  if (!cleanEmail || !pass) {
    throw new Error('Invalid email or password.')
  }

  // Client-side pre-check prevents accidental double-clicks; server enforces actual security
  consumeRateLimit(`auth:signin:${cleanEmail}`, RATE_LIMIT_PRESETS.AUTH_SIGNIN)

  const guard = await callAuthGuard({
    action: 'login',
    email: cleanEmail,
    password: pass,
    captchaToken,
  })

  if (guard.handled && guard.data?.session) {
    await supabase.auth.setSession(guard.data.session)
    return {
      user: guard.data.user,
      session: guard.data.session,
    }
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: pass,
    })

    if (error) throw error

    return data
  } catch (err) {
    if (err instanceof AuthGuardError) throw err
    throw new Error(toSafeAuthMessage(err, 'login'))
  }
}

/**
 * Sends a one-time verification code (OTP) to the user's email for passwordless sign-in.
 * Enforces rate limiting and optional Turnstile CAPTCHA via `auth-guard`.
 *
 * @param {{ email: string, shouldCreateUser?: boolean, captchaToken?: string }} params
 */
export async function sendLoginOtp({ email, shouldCreateUser = false, captchaToken } = {}) {
  if (!email) throw new Error('Email address is required.')
  const cleanEmail = email.trim().toLowerCase()

  if (!isSupabaseConfigured) {
    throw new Error('Supabase credentials are not configured in .env.')
  }

  consumeRateLimit(`auth:otp_send:${cleanEmail}`, RATE_LIMIT_PRESETS.OTP_SEND)

  const guard = await callAuthGuard({
    action: 'otp_send',
    email: cleanEmail,
    shouldCreateUser,
    captchaToken,
  })

  if (guard.handled) {
    return guard.data
  }

  try {
    const { data, error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser,
      },
    })

    if (error) throw error
    return {
      success: true,
      message: 'If an account exists for this email, a verification code has been sent.',
      data,
    }
  } catch (err) {
    if (err instanceof AuthGuardError) throw err
    throw new Error(toSafeAuthMessage(err, 'otp'))
  }
}

/**
 * Verifies an OTP code (email / signup / recovery) with brute-force protection.
 *
 * @param {{ email: string, token: string, type?: 'email' | 'signup' | 'recovery', captchaToken?: string }} params
 */
export async function verifyOtpCode({ email, token, type = 'email', captchaToken } = {}) {
  if (!email || !token) {
    throw new Error('Invalid verification code.')
  }
  const cleanEmail = email.trim().toLowerCase()

  if (!isSupabaseConfigured) {
    throw new Error('Supabase credentials are not configured in .env.')
  }

  consumeRateLimit(`auth:otp_verify:${cleanEmail}`, RATE_LIMIT_PRESETS.OTP_VERIFY)

  const guard = await callAuthGuard({
    action: 'otp_verify',
    email: cleanEmail,
    token: token.trim(),
    type,
    captchaToken,
  })

  if (guard.handled && guard.data?.session) {
    await supabase.auth.setSession(guard.data.session)
    return {
      user: guard.data.user,
      session: guard.data.session,
    }
  }

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: token.trim(),
      type,
    })

    if (error) throw error
    return data
  } catch (err) {
    if (err instanceof AuthGuardError) throw err
    throw new Error(toSafeAuthMessage(err, 'otp'))
  }
}

/**
 * Resends an OTP or email verification link with strict rate limiting.
 *
 * @param {{ email: string, type?: 'signup' | 'email_change', captchaToken?: string }} params
 */
export async function resendOtpCode({ email, type = 'signup', captchaToken } = {}) {
  if (!email) throw new Error('Email address is required.')
  const cleanEmail = email.trim().toLowerCase()

  if (!isSupabaseConfigured) {
    throw new Error('Supabase credentials are not configured in .env.')
  }

  consumeRateLimit(`auth:otp_resend:${cleanEmail}`, RATE_LIMIT_PRESETS.OTP_RESEND)

  const guard = await callAuthGuard({
    action: type === 'signup' ? 'email_verification_resend' : 'otp_resend',
    email: cleanEmail,
    captchaToken,
  })

  if (guard.handled) {
    return guard.data
  }

  try {
    const { data, error } = await supabase.auth.resend({
      type,
      email: cleanEmail,
    })

    if (error) throw error
    return data
  } catch (err) {
    if (err instanceof AuthGuardError) throw err
    throw new Error(toSafeAuthMessage(err, 'otp'))
  }
}

/**
 * Resends the signup confirmation email to the user.
 * @param {string} email
 */
export async function resendVerificationEmail(email) {
  return resendOtpCode({ email, type: 'signup' })
}

/**
 * Signs out the current user session from Supabase Auth.
 */
export async function signOut() {
  if (!isSupabaseConfigured) {
    return { error: null }
  }

  try {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    return { error: null }
  } catch (err) {
    if (err.name === 'TypeError' || err.message?.includes('fetch failed')) {
      return { error: null }
    }
    const parsed = handleDatabaseError(err)
    throw new Error(parsed.message)
  }
}

/**
 * Sends a password reset email to the user.
 * Protected against enumeration and flooding via `auth-guard`.
 *
 * @param {string} email
 * @param {string} [captchaToken]
 */
export async function resetPasswordForEmail(email, captchaToken) {
  if (!email) throw new Error('Email address is required.')
  const cleanEmail = email.trim().toLowerCase()

  consumeRateLimit(`auth:reset:${cleanEmail}`, RATE_LIMIT_PRESETS.AUTH_PASSWORD_RESET)

  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase credentials are not configured in .env. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    )
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://collabspace.dev'
  const redirectTo = `${origin}/reset-password`

  const guard = await callAuthGuard({
    action: 'forgot_password',
    email: cleanEmail,
    redirectTo,
    captchaToken,
  })

  if (guard.handled) {
    return guard.data
  }

  try {
    const { data, error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo,
    })

    if (error) throw error
    return data
  } catch (err) {
    if (err instanceof AuthGuardError) throw err
    throw new Error(toSafeAuthMessage(err, 'reset'))
  }
}

/**
 * Updates the user's password using Supabase Auth updateUser.
 * @param {string} newPassword
 */
export async function updatePassword(newPassword) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase credentials are not configured in .env.')
  }

  try {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    })

    if (error) throw error
    return data
  } catch (err) {
    const parsed = handleDatabaseError(err)
    throw new Error(parsed.message)
  }
}

/**
 * Fetches user profile from public.profiles table.
 * @param {string} userId
 */
export async function getProfile(userId) {
  if (!isSupabaseConfigured || !userId) {
    return null
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      console.warn('[CollabSpace Auth] Profile record not found:', error.message)
      return null
    }

    return data
  } catch (err) {
    console.warn('[CollabSpace Auth] Profile fetch error:', err.message)
    return null
  }
}

/**
 * Updates profile in public.profiles and auth user_metadata.
 * @param {string} userId
 * @param {{ fullName?: string, avatarUrl?: string }} updates
 */
export async function updateProfile(userId, { fullName, avatarUrl }) {
  if (!isSupabaseConfigured || !userId) {
    throw new Error('Supabase credentials are not configured in .env.')
  }

  try {
    const payload = {
      updated_at: new Date().toISOString(),
    }

    if (fullName !== undefined) payload.full_name = fullName.trim()
    if (avatarUrl !== undefined) payload.avatar_url = avatarUrl.trim()

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select()
      .single()

    if (error) throw error

    if (fullName !== undefined || avatarUrl !== undefined) {
      await supabase.auth.updateUser({
        data: {
          ...(fullName !== undefined ? { full_name: fullName.trim() } : {}),
          ...(avatarUrl !== undefined ? { avatar_url: avatarUrl.trim() } : {}),
        },
      })
    }

    return data
  } catch (err) {
    const parsed = handleDatabaseError(err)
    throw new Error(parsed.message)
  }
}

/**
 * Retrieves the current session.
 */
export async function getSession() {
  if (!isSupabaseConfigured) {
    return null
  }

  const { data } = await supabase.auth.getSession()
  return data.session
}
