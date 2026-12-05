import React from 'react'
import { cva } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 active:translate-y-[1px] active:shadow-inner border border-primary/20',
        brand:
          'bg-[#E4CBF8] text-[#18181B] border border-[#18181B] shadow-[0_2px_0_#18181B] hover:bg-[#DAB8F5] active:translate-y-[1.5px] active:shadow-none font-semibold',
        destructive:
          'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 active:translate-y-[1px] active:shadow-inner border border-destructive/30',
        outline:
          'border border-input bg-background shadow-subtle hover:bg-accent hover:text-accent-foreground active:translate-y-[1px] active:shadow-inner',
        secondary:
          'bg-secondary text-secondary-foreground shadow-subtle hover:bg-secondary/80 active:translate-y-[1px] border border-border/40',
        ghost:
          'hover:bg-accent hover:text-accent-foreground active:bg-accent/80',
        link:
          'text-primary underline-offset-4 hover:underline p-0 h-auto active:scale-100',
        subtle:
          'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground active:translate-y-[1px]',
        // Skeuomorphic Hardware Variants (Analog studio gear aesthetic)
        skeuo:
          'skeuo-button-tactile text-neutral-800 font-semibold rounded-lg',
        'skeuo-orange':
          'skeuo-button-orange font-bold tracking-wide rounded-lg',
        'skeuo-dark':
          'skeuo-button-dark font-semibold rounded-lg',
      },
      size: {
        default: 'h-9 px-4 py-2',
        xs: 'h-7 rounded px-2.5 text-xs',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-md px-6 text-sm',
        xl: 'h-12 rounded-xl px-7 text-base font-semibold',
        icon: 'h-9 w-9 p-0',
        'icon-sm': 'h-8 w-8 p-0',
        'icon-xs': 'h-6 w-6 p-0 rounded',
        'icon-lg': 'h-11 w-11 p-0 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export const Button = React.forwardRef(
  (
    {
      className,
      variant,
      size,
      isLoading = false,
      leftIcon: LeftIcon,
      rightIcon: RightIcon,
      led = false,
      ledColor = 'green', // 'green' | 'orange' | 'blue'
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : led ? (
          <span
            className={cn(
              'mr-2.5 h-2 w-2 rounded-full inline-block shrink-0',
              ledColor === 'green' && 'skeuo-led-green',
              ledColor === 'orange' && 'skeuo-led-orange',
              ledColor === 'blue' && 'skeuo-led-blue'
            )}
          />
        ) : LeftIcon ? (
          <LeftIcon className={cn('h-4 w-4 shrink-0', children ? 'mr-2' : '')} />
        ) : null}
        {children}
        {!isLoading && RightIcon ? (
          <RightIcon className={cn('h-4 w-4 shrink-0', children ? 'ml-2' : '')} />
        ) : null}
      </button>
    )
  }
)

Button.displayName = 'Button'
export { buttonVariants }
