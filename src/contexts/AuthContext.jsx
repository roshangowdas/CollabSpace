import React, { createContext, useContext, useState, useEffect } from 'react'
import { toast } from 'sonner'
import { supabase, isSupabaseConfigured } from '@/integrations/supabase'
import {
  signInWithPassword,
  signUp,
  sendLoginOtp as authSendLoginOtp,
  verifyOtpCode,
  resendOtpCode,
  signOut as authSignOut,
  resetPasswordForEmail,
  updatePassword as authUpdatePassword,
  getSession,
} from '@/services/auth'
import {
  getProfile,
  updateProfile as profileUpdateProfile,
  uploadAvatar as profileUploadAvatar,
  removeAvatar as profileRemoveAvatar,
  checkUsernameAvailability,
} from '@/services/profiles'
import { clearPrivateCache } from '@/lib/queryClient'
import { logUserActivity } from '@/services/activity'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isDemoUser, setIsDemoUser] = useState(false)
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)

  // Verify server-side Platform Super Admin status (never hardcoded on client)
  const checkSuperAdminStatus = async (currentUser) => {
    if (!currentUser || !isSupabaseConfigured || currentUser.id?.startsWith('demo-')) {
      setIsSuperAdmin(false)
      return false
    }
    try {
      const { data, error } = await supabase.rpc('is_super_admin')
      const verified = !error && data === true
      setIsSuperAdmin(verified)
      return verified
    } catch {
      setIsSuperAdmin(false)
      return false
    }
  }

  // Load user profile from Supabase profiles table
  const loadProfile = async (currentUser) => {
    if (!currentUser) {
      setProfile(null)
      return
    }

    try {
      const data = await getProfile(currentUser.id)
      if (data) {
        setProfile({
          ...data,
          job_title: data.job_title || currentUser.user_metadata?.job_title || '',
        })
      } else {
        // Fallback to user metadata if database row has not yet propagated
        const defaultUsername =
          currentUser.user_metadata?.username ||
          currentUser.email?.split('@')[0]?.toLowerCase().replace(/[^a-z0-9_]/g, '') ||
          'user'

        setProfile({
          id: currentUser.id,
          email: currentUser.email,
          full_name:
            currentUser.user_metadata?.full_name ||
            currentUser.email?.split('@')[0] ||
            'User',
          username: defaultUsername,
          avatar_url: currentUser.user_metadata?.avatar_url || '',
          job_title: currentUser.user_metadata?.job_title || '',
          bio: currentUser.user_metadata?.bio || '',
          role: 'Member',
          created_at: currentUser.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
      }
    } catch (err) {
      console.warn('[CollabSpace AuthContext] Profile load issue:', err.message)
      setProfile({
        id: currentUser.id,
        email: currentUser.email,
        full_name:
          currentUser.user_metadata?.full_name ||
          currentUser.email?.split('@')[0] ||
          'User',
        username: currentUser.email?.split('@')[0]?.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'user',
        avatar_url: currentUser.user_metadata?.avatar_url || '',
        job_title: currentUser.user_metadata?.job_title || '',
        bio: '',
        role: 'Member',
        created_at: currentUser.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
    }
  }

  useEffect(() => {
    let isMounted = true

    // 0. Check saved demo session for session persistence across reloads
    try {
      const savedDemo = localStorage.getItem('collabspace-demo-session')
      if (savedDemo) {
        const parsed = JSON.parse(savedDemo)
        if (parsed?.user) {
          setUser(parsed.user)
          setProfile(parsed.profile)
          setSession({ access_token: 'demo-token', user: parsed.user })
          setIsDemoUser(true)
          setIsLoading(false)
          return
        }
      }
    } catch {
      // Ignore
    }

    if (!isSupabaseConfigured) {
      setIsLoading(false)
      return
    }

    // 1. Initial session hydration
    getSession().then(async (initialSession) => {
      if (!isMounted) return

      if (initialSession?.user) {
        setSession(initialSession)
        setUser(initialSession.user)
        try {
          await Promise.all([
            loadProfile(initialSession.user),
            checkSuperAdminStatus(initialSession.user),
          ])
        } finally {
          if (isMounted) setIsLoading(false)
        }
      } else {
        setIsSuperAdmin(false)
        setIsLoading(false)
      }
    })

    // 2. Auth state change listener (handles SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED, PASSWORD_RECOVERY)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (!isMounted) return

      if (event === 'TOKEN_REFRESHED') {
        setSession(currentSession)
      } else if (event === 'SIGNED_OUT') {
        setSession(null)
        setUser(null)
        setProfile(null)
        setIsDemoUser(false)
        setIsSuperAdmin(false)
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        setSession(currentSession)
        setUser(currentSession?.user || null)
        if (currentSession?.user) {
          await Promise.all([
            loadProfile(currentSession.user),
            checkSuperAdminStatus(currentSession.user),
          ])
        }
      } else if (event === 'PASSWORD_RECOVERY') {
        setSession(currentSession)
        setUser(currentSession?.user || null)
        toast.info('Password recovery mode active', {
          description: 'Please set your new password below.',
        })
      }

      setIsLoading(false)
    })

    return () => {
      isMounted = false
      subscription?.unsubscribe()
    }
  }, [])

  /**
   * 1. Register with email, password, and full name
   */
  const register = async (email, password, fullName, captchaToken) => {
    if (!isSupabaseConfigured) {
      loginAsDemo('Owner')
      return {
        user: { id: 'demo-user', email },
        session: { access_token: 'demo-token' },
        needsEmailVerification: false,
      }
    }

    try {
      localStorage.removeItem('collabspace-demo-session')
      localStorage.removeItem('collabspace_current_workspace_id')
    } catch {
      // Ignore
    }

    const result = await signUp({ email, password, fullName, captchaToken })
    setIsDemoUser(false)

    if (result.session?.user) {
      setSession(result.session)
      setUser(result.session.user)
      await loadProfile(result.session.user)
      logUserActivity({
        action: 'signup',
        entityType: 'user',
        entityId: result.session.user.id,
        entityTitle: result.session.user.email || email,
        details: { full_name: fullName || '' },
      })
    }

    return result
  }

  /**
   * 2. Sign in with email and password
   */
  const login = async (email, password, captchaToken) => {
    if (!isSupabaseConfigured) {
      loginAsDemo('Owner')
      return { user: { id: 'demo-user', email }, session: { access_token: 'demo-token' } }
    }

    try {
      localStorage.removeItem('collabspace-demo-session')
      localStorage.removeItem('collabspace_current_workspace_id')
    } catch {
      // Ignore
    }

    const data = await signInWithPassword({ email, password, captchaToken })
    setIsDemoUser(false)
    setSession(data.session)
    setUser(data.user)
    const [, isAdmin] = await Promise.all([
      loadProfile(data.user),
      checkSuperAdminStatus(data.user),
    ])
    logUserActivity({
      action: 'login',
      entityType: 'session',
      entityId: data.user?.id,
      entityTitle: data.user?.email || email,
      details: { method: 'password' },
    })
    return { ...data, isSuperAdmin: isAdmin }
  }

  /**
   * 2b. Send a login OTP code to email
   */
  const sendLoginOtp = async (email, captchaToken) => {
    if (!isSupabaseConfigured) {
      return {
        success: true,
        message: 'Demo mode: enter any 6-digit code (e.g. 123456) to continue.',
      }
    }

    return await authSendLoginOtp({ email, shouldCreateUser: false, captchaToken })
  }

  /**
   * 2c. Verify an OTP code (signup confirmation or email login)
   */
  const verifyOtp = async (email, token, type = 'email', captchaToken) => {
    if (!isSupabaseConfigured) {
      loginAsDemo('Owner')
      return {
        user: { id: 'demo-user', email },
        session: { access_token: 'demo-token' },
        isSuperAdmin: false,
      }
    }

    try {
      localStorage.removeItem('collabspace-demo-session')
      localStorage.removeItem('collabspace_current_workspace_id')
    } catch {
      // Ignore
    }

    const data = await verifyOtpCode({ email, token, type, captchaToken })
    setIsDemoUser(false)

    if (data?.session && data?.user) {
      setSession(data.session)
      setUser(data.user)
      const [, isAdmin] = await Promise.all([
        loadProfile(data.user),
        checkSuperAdminStatus(data.user),
      ])
      logUserActivity({
        action: type === 'signup' ? 'email_verified' : 'login',
        entityType: 'session',
        entityId: data.user.id,
        entityTitle: data.user.email || email,
        details: { method: type === 'signup' ? 'signup_otp' : 'email_otp' },
      })
      return { ...data, isSuperAdmin: isAdmin }
    }

    return { ...data, isSuperAdmin: false }
  }

  /**
   * 2d. Resend an OTP code (signup or email login)
   */
  const resendOtp = async (email, type = 'signup', captchaToken) => {
    if (!isSupabaseConfigured) {
      return { success: true }
    }
    if (type === 'email') {
      return await authSendLoginOtp({ email, shouldCreateUser: false, captchaToken })
    }
    return await resendOtpCode({ email, type, captchaToken })
  }

  /**
   * 3. Sign out
   */
  const logout = async () => {
    try {
      localStorage.removeItem('collabspace-demo-session')
    } catch {
      // Ignore
    }
    // Security: Purge all private in-memory query cache data immediately
    clearPrivateCache()

    if (isDemoUser) {
      setUser(null)
      setSession(null)
      setProfile(null)
      setIsDemoUser(false)
      toast.success('Signed out from demo session')
      return
    }

    if (user?.id && !isDemoUser) {
      await logUserActivity({
        action: 'logout',
        entityType: 'session',
        entityId: user.id,
        entityTitle: user.email || 'User',
      })
    }

    await authSignOut()
    setUser(null)
    setSession(null)
    setProfile(null)
    setIsSuperAdmin(false)
    toast.success('Signed out successfully')
  }

  /**
   * 4. Forgot password recovery email
   */
  const resetPassword = async (email, captchaToken) => {
    if (!isSupabaseConfigured) {
      return { success: true }
    }
    return await resetPasswordForEmail(email, captchaToken)
  }

  /**
   * 5. Password update
   */
  const updateUserPassword = async (newPassword) => {
    if (isDemoUser) {
      return { success: true }
    }
    return await authUpdatePassword(newPassword)
  }

  /**
   * 6. Update current profile data (fullName, username, bio, avatarUrl)
   */
  const updateProfileData = async (updates) => {
    if (isDemoUser) {
      const updated = {
        ...profile,
        ...updates,
        updated_at: new Date().toISOString(),
      }
      setProfile(updated)
      return updated
    }

    if (!user) throw new Error('No authenticated user')
    const updated = await profileUpdateProfile(user.id, updates)
    setProfile(updated)
    return updated
  }

  /**
   * 7. Upload avatar file to Supabase Storage
   */
  const uploadAvatarFile = async (file) => {
    if (isDemoUser) {
      const localPreviewUrl = URL.createObjectURL(file)
      const updated = {
        ...profile,
        avatar_url: localPreviewUrl,
        updated_at: new Date().toISOString(),
      }
      setProfile(updated)
      toast.success('Avatar updated for demo session')
      return { publicUrl: localPreviewUrl, path: 'demo/avatar.png' }
    }

    if (!user) throw new Error('No authenticated user')
    const result = await profileUploadAvatar(user.id, file)
    setProfile((prev) => ({
      ...prev,
      avatar_url: result.publicUrl,
      updated_at: new Date().toISOString(),
    }))
    return result
  }

  /**
   * 8. Remove avatar
   */
  const removeAvatarFile = async () => {
    if (isDemoUser) {
      setProfile((prev) => ({ ...prev, avatar_url: null }))
      toast.success('Avatar removed')
      return
    }

    if (!user) throw new Error('No authenticated user')
    await profileRemoveAvatar(user.id)
    setProfile((prev) => ({ ...prev, avatar_url: null }))
    toast.success('Avatar removed')
  }

  /**
   * 9. Check username availability
   */
  const checkUsername = async (candidateUsername) => {
    return await checkUsernameAvailability(candidateUsername, user?.id)
  }

  /**
   * Demo Mode Login Helper:
   * Rule: "Demo data must be clearly separated from real data."
   */
  const loginAsDemo = (role = 'Owner') => {
    const demoUser = {
      id: 'demo-user-collabspace-uuid',
      email: 'alex.rivera@collabspace.demo',
      user_metadata: {
        full_name: 'Alex Rivera (Demo)',
        username: 'alex_rivera',
        bio: 'Lead product architect & collaborative systems engineer.',
        avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=256&h=256&fit=crop&crop=faces',
      },
      created_at: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
    }
    const demoProfile = {
      id: demoUser.id,
      email: demoUser.email,
      full_name: 'Alex Rivera (Demo)',
      username: 'alex_rivera',
      bio: 'Lead product architect & collaborative systems engineer.',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=256&h=256&fit=crop&crop=faces',
      role,
      created_at: demoUser.created_at,
      updated_at: new Date().toISOString(),
    }
    setUser(demoUser)
    setProfile(demoProfile)
    setSession({ access_token: 'demo-token', user: demoUser })
    setIsDemoUser(true)
    try {
      localStorage.setItem(
        'collabspace-demo-session',
        JSON.stringify({ user: demoUser, profile: demoProfile, role })
      )
    } catch {
      // Ignore
    }
  }

  const value = {
    user,
    session,
    profile,
    isLoading,
    isAuthenticated: Boolean(user),
    isConfigured: isSupabaseConfigured,
    isDemoUser,
    isSuperAdmin,
    login,
    register,
    sendLoginOtp,
    verifyOtp,
    resendOtp,
    logout,
    resetPassword,
    updateUserPassword,
    updateProfile: updateProfileData,
    uploadAvatarFile,
    removeAvatarFile,
    checkUsername,
    refreshProfile: () => loadProfile(user),
    loginAsDemo,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
