import React from 'react'
import { cn } from '@/utils/cn'

export const Switch = React.forwardRef(
  (
    {
      className,
      checked = false,
      onCheckedChange,
      disabled,
      label,
      description,
      id,
      variant = 'skeuo', // 'skeuo' | 'minimal'
      size = 'default',   // 'default' | 'lg' | 'sm'
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId()
    const inputId = id || generatedId

    const toggle = () => {
      if (!disabled && onCheckedChange) {
        onCheckedChange(!checked)
      }
    }

    const isSkeuo = variant === 'skeuo'

    return (
      <div className="flex items-center justify-between space-x-3 select-none">
        {(label || description) && (
          <div className="grid gap-0.5 leading-none cursor-pointer" onClick={toggle}>
            {label && (
              <label
                htmlFor={inputId}
                className={cn(
                  'text-sm font-semibold tracking-wide cursor-pointer transition-colors',
                  checked ? 'text-foreground' : 'text-muted-foreground',
                  disabled && 'cursor-not-allowed opacity-50'
                )}
              >
                {label}
              </label>
            )}
            {description && (
              <p className="text-xs text-muted-foreground">{description}</p>
            )}
          </div>
        )}

        {isSkeuo ? (
          /* Skeuomorphic Hardware Pill Switch (as in analog synthesizer / audio console screenshot) */
          <button
            ref={ref}
            type="button"
            role="switch"
            id={inputId}
            aria-checked={checked}
            disabled={disabled}
            onClick={toggle}
            className={cn(
              'group relative inline-flex items-center shrink-0 cursor-pointer rounded-full transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
              size === 'lg' ? 'h-8 w-16 p-1' : size === 'sm' ? 'h-5 w-10 p-0.5' : 'h-6 w-12 p-0.5',
              // Recessed deep track socket
              'bg-gradient-to-b from-[#0b1016] via-[#141b24] to-[#1c2430] border border-black/40',
              'shadow-[inset_0_3px_5px_rgba(0,0,0,0.8),inset_0_1px_2px_rgba(0,0,0,0.9),0_1px_1px_rgba(255,255,255,0.15)]',
              className
            )}
            {...props}
          >
            {/* Background LED glow indicator inside track socket */}
            <span
              className={cn(
                'absolute rounded-full transition-opacity duration-300 pointer-events-none',
                size === 'lg' ? 'left-2.5 h-3.5 w-3.5' : 'left-1.5 h-2 w-2',
                checked ? 'bg-[#00E5FF] opacity-90 shadow-[0_0_8px_#00E5FF]' : 'bg-black/50 opacity-0'
              )}
            />

            {/* Tactile Cyan / Aqua Pill Slider Thumb with 3 Embossed Grip Ridges */}
            <span
              className={cn(
                'pointer-events-none relative flex items-center justify-center rounded-full transition-transform duration-200 ease-out',
                size === 'lg'
                  ? 'h-6 w-8 translate-x-0'
                  : size === 'sm'
                  ? 'h-4 w-5 translate-x-0'
                  : 'h-5 w-6 translate-x-0',
                checked
                  ? size === 'lg' ? 'translate-x-7' : size === 'sm' ? 'translate-x-4' : 'translate-x-5'
                  : 'translate-x-0',
                // Tactile physical finish: glossy metallic cyan gradient + drop shadow + specular rim
                checked
                  ? 'bg-gradient-to-b from-[#38e1e7] via-[#00b4d8] to-[#0077b6] text-white shadow-[0_2px_6px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.8),inset_0_-1px_1px_rgba(0,0,0,0.4)] border border-[#00e5ff]/50'
                  : 'bg-gradient-to-b from-[#4b5563] via-[#374151] to-[#1f2937] text-neutral-400 shadow-[0_2px_5px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.4),inset_0_-1px_1px_rgba(0,0,0,0.5)] border border-white/10'
              )}
            >
              {/* 3 Vertical Embossed Grip Ridges (|||) */}
              <span className="flex items-center space-x-[2px] opacity-80 group-hover:opacity-100 transition-opacity">
                <span className="w-[1.5px] h-2.5 bg-black/40 rounded-full shadow-[0.5px_0_0_rgba(255,255,255,0.4)]" />
                <span className="w-[1.5px] h-2.5 bg-black/40 rounded-full shadow-[0.5px_0_0_rgba(255,255,255,0.4)]" />
                <span className="w-[1.5px] h-2.5 bg-black/40 rounded-full shadow-[0.5px_0_0_rgba(255,255,255,0.4)]" />
              </span>
            </span>
          </button>
        ) : (
          /* Minimal flat fallback */
          <button
            ref={ref}
            type="button"
            role="switch"
            id={inputId}
            aria-checked={checked}
            disabled={disabled}
            onClick={toggle}
            className={cn(
              'inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
              checked ? 'bg-primary' : 'bg-muted-foreground/30 dark:bg-muted',
              className
            )}
            {...props}
          >
            <span
              className={cn(
                'pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform duration-200 ease-in-out',
                checked ? 'translate-x-4' : 'translate-x-0'
              )}
            />
          </button>
        )}
      </div>
    )
  }
)

Switch.displayName = 'Switch'
