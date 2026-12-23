import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import {
  Layers,
  Mail,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'
import { forgotPasswordSchema } from '@/utils/validators'
import { useAuth } from '@/hooks/useAuth'
import { AuthCooldownBanner, TurnstileCaptchaWidget } from '@/components/auth'
import {
  Button,
  Input,
  Label,
  Card,
  CardContent,
  CardFooter
} from '@/components/ui'

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState('')
  const [formError, setFormError] = useState(null)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)
  const [captchaRequired, setCaptchaRequired] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
    defaultValues: {
      email: '',
    },
  })

  const onSubmit = async (values) => {
    setIsLoading(true)
    setFormError(null)

    try {
      await resetPassword(values.email, captchaToken || undefined)

      setSubmittedEmail(values.email)
      setIsSubmitted(true)
      setCooldownSeconds(0)
      setCaptchaRequired(false)
      toast.success('Request processed', {
        description: 'If an account exists for this email, recovery instructions have been sent.',
      })
    } catch (err) {
      setFormError(err.message || 'Unable to process your request. Please try again.')
      if (err.retryAfterSeconds > 0) {
        setCooldownSeconds(err.retryAfterSeconds)
      }
      if (err.captchaRequired) {
        setCaptchaRequired(true)
        setCaptchaToken('')
      }
      toast.error('Reset request failed', {
        description: err.message,
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-gradient-to-b from-muted/30 via-background to-background text-foreground">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-brand/10 rounded-full blur-[120px] pointer-events-none -z-10" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md space-y-6"
      >
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-subtle transition-transform group-hover:scale-105">
              <Layers className="h-5 w-5" />
            </div>
            <span className="font-bold text-xl tracking-tight text-foreground">
              Collab<span className="text-brand">Space</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Reset your password
          </h1>
          <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
            Enter your work email address and we will generate a recovery link.
          </p>
        </div>

        {/* Main Card */}
        <Card className="border-border/80 shadow-elevated bg-card">
          {isSubmitted ? (
            <CardContent className="p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                Reset Instructions Sent
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                If an account exists for{' '}
                <strong className="text-foreground">{submittedEmail}</strong>, a password recovery link has been sent. Please check your inbox and spam folder.
              </p>

              <div className="pt-3 space-y-2">
                <Button
                  type="button"
                  variant="brand"
                  className="w-full"
                  isLoading={isLoading}
                  disabled={cooldownSeconds > 0}
                  leftIcon={RefreshCw}
                  onClick={async () => {
                    setIsLoading(true)
                    try {
                      await resetPassword(submittedEmail, captchaToken || undefined)
                      toast.success('Recovery link resent!', {
                        description: `Check ${submittedEmail} (including Spam) for the reset link.`,
                      })
                    } catch (err) {
                      toast.error('Could not resend link', {
                        description: err.message,
                      })
                    } finally {
                      setIsLoading(false)
                    }
                  }}
                >
                  Resend Recovery Link
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setIsSubmitted(false)}
                >
                  Try another email address
                </Button>

                <Link to="/login" className="block w-full pt-1">
                  <Button variant="ghost" className="w-full" leftIcon={ArrowLeft}>
                    Back to Sign In
                  </Button>
                </Link>
              </div>
            </CardContent>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <CardContent className="p-6 sm:p-8 space-y-4">
                <AuthCooldownBanner
                  error={formError}
                  retryAfterSeconds={cooldownSeconds}
                  onCooldownEnd={() => {
                    setCooldownSeconds(0)
                    setFormError(null)
                  }}
                />

                <div className="space-y-1.5">
                  <Label htmlFor="forgot-email">Account Work Email</Label>
                  <Input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    placeholder="alex@acme.inc"
                    leftIcon={Mail}
                    disabled={isLoading}
                    error={errors.email?.message}
                    {...register('email')}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    We will send a one-time verification link to this address.
                  </p>
                </div>

                <TurnstileCaptchaWidget
                  visible={captchaRequired}
                  onVerify={(token) => setCaptchaToken(token)}
                  onExpire={() => setCaptchaToken('')}
                />

                <Button
                  type="submit"
                  variant="brand"
                  className="w-full mt-2"
                  size="default"
                  isLoading={isLoading}
                  disabled={cooldownSeconds > 0}
                  rightIcon={ArrowRight}
                >
                  {isLoading ? 'Sending Link...' : 'Send Recovery Link'}
                </Button>
              </CardContent>

              <CardFooter className="px-6 py-4 border-t border-border/60 bg-muted/20 flex items-center justify-center text-xs text-muted-foreground">
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground font-medium transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Sign In</span>
                </Link>
              </CardFooter>
            </form>
          )}
        </Card>
      </motion.div>
    </div>
  )
}
