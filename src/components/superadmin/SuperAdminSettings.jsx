import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { fetchPlatformSettings, updatePlatformSettings } from '@/services/superAdmin'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label, Switch, Skeleton, ErrorState } from '@/components/ui'

export function SuperAdminSettings() {
  const queryClient = useQueryClient()
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['super-admin', 'settings'],
    queryFn: fetchPlatformSettings,
  })

  const [form, setForm] = useState({
    platform_name: 'CollabSpace',
    registration_enabled: true,
    maintenance_mode: false,
    maintenance_message: '',
    require_email_verification: true,
    max_login_failures: 5,
    rate_limit_window_seconds: 900,
  })

  useEffect(() => {
    if (data?.settings) {
      setForm({
        platform_name: data.settings.platform_name || 'CollabSpace',
        registration_enabled: Boolean(data.settings.registration_enabled),
        maintenance_mode: Boolean(data.settings.maintenance_mode),
        maintenance_message: data.settings.maintenance_message || '',
        require_email_verification: Boolean(data.settings.require_email_verification),
        max_login_failures: Number(data.settings.max_login_failures || 5),
        rate_limit_window_seconds: Number(data.settings.rate_limit_window_seconds || 900),
      })
    }
  }, [data])

  const mutation = useMutation({
    mutationFn: updatePlatformSettings,
    onSuccess: () => {
      toast.success('Platform settings saved')
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'settings'] })
    },
    onError: (err) => toast.error(err?.message || 'Failed to save platform settings'),
  })

  if (isLoading) {
    return (
      <Card className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </Card>
    )
  }

  if (isError) {
    return <ErrorState title="Failed to load settings" message={error?.message} onRetry={() => refetch()} />
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-lg font-bold text-foreground">Platform Settings</h2>
        <p className="text-xs text-muted-foreground">
          Global CollabSpace configuration and security policy controls.
        </p>
      </div>

      <Card className="border-border/80">
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Verified Platform Owner
          </CardTitle>
          <CardDescription className="text-xs">
            Authenticated via server-side `platform_admins` authorization: <strong>{data?.adminEmail}</strong>
          </CardDescription>
        </CardHeader>
      </Card>

      <Card className="border-border/80">
        <CardContent className="p-6 space-y-5 text-xs">
          <div className="space-y-1.5">
            <Label htmlFor="platform-name">Platform Name</Label>
            <Input
              id="platform-name"
              value={form.platform_name}
              onChange={(e) => setForm((f) => ({ ...f, platform_name: e.target.value }))}
            />
          </div>

          <div className="flex items-center justify-between py-2 border-b border-border/60">
            <div>
              <p className="font-semibold text-foreground">Public Registration Enabled</p>
              <p className="text-[11px] text-muted-foreground">Allow new users to register accounts</p>
            </div>
            <Switch
              checked={form.registration_enabled}
              onCheckedChange={(val) => setForm((f) => ({ ...f, registration_enabled: val }))}
            />
          </div>

          <div className="flex items-center justify-between py-2 border-b border-border/60">
            <div>
              <p className="font-semibold text-foreground">Maintenance Mode</p>
              <p className="text-[11px] text-muted-foreground">Display maintenance banner across the platform</p>
            </div>
            <Switch
              checked={form.maintenance_mode}
              onCheckedChange={(val) => setForm((f) => ({ ...f, maintenance_mode: val }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="max-login-failures">Max Failed Logins (Window)</Label>
              <Input
                id="max-login-failures"
                type="number"
                min={3}
                max={20}
                value={form.max_login_failures}
                onChange={(e) => setForm((f) => ({ ...f, max_login_failures: Number(e.target.value) }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rate-window">Rate Limit Window (Seconds)</Label>
              <Input
                id="rate-window"
                type="number"
                min={60}
                max={3600}
                value={form.rate_limit_window_seconds}
                onChange={(e) =>
                  setForm((f) => ({ ...f, rate_limit_window_seconds: Number(e.target.value) }))
                }
              />
            </div>
          </div>

          <Button
            variant="brand"
            size="sm"
            leftIcon={Save}
            isLoading={mutation.isPending}
            onClick={() => mutation.mutate(form)}
          >
            Save Platform Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
