import React, { useState, useRef, useEffect, useCallback } from 'react'
import { cn } from '@/utils/cn'

/**
 * SkeuoKnob: Authentic 3D Tactile Rotary Knob
 * Inspired by analog audio synthesizers and studio console hardware.
 */
export function SkeuoKnob({
  value = 50,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  label = 'KNOB',
  sublabel = '',
  unit = '',
  size = 'md', // 'sm' | 'md' | 'lg'
  chassis = 'light', // 'light' | 'orange' | 'dark'
  showArc = true,
  disabled = false,
  className,
}) {
  const [currentVal, setCurrentVal] = useState(value)
  const [isDragging, setIsDragging] = useState(false)
  const knobRef = useRef(null)
  const dragStartY = useRef(0)
  const startVal = useRef(value)

  useEffect(() => {
    setCurrentVal(value)
  }, [value])

  // Map value to angle (-135deg to +135deg = 270 deg total range)
  const valRange = max - min || 1
  const normalized = Math.min(Math.max((currentVal - min) / valRange, 0), 1)
  const angle = -135 + normalized * 270

  const handlePointerDown = (e) => {
    if (disabled) return
    setIsDragging(true)
    dragStartY.current = e.clientY
    startVal.current = currentVal
    e.target.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e) => {
    if (!isDragging || disabled) return
    const deltaY = dragStartY.current - e.clientY
    const deltaVal = (deltaY / 120) * valRange
    let newVal = startVal.current + deltaVal
    newVal = Math.round(newVal / step) * step
    newVal = Math.min(Math.max(newVal, min), max)
    setCurrentVal(newVal)
    if (onChange) onChange(newVal)
  }

  const handlePointerUp = (e) => {
    if (!isDragging) return
    setIsDragging(false)
    try {
      e.target.releasePointerCapture(e.pointerId)
    } catch {}
  }

  const handleWheel = (e) => {
    if (disabled) return
    e.preventDefault()
    const dir = e.deltaY < 0 ? 1 : -1
    const delta = dir * step * (e.shiftKey ? 5 : 1)
    let newVal = currentVal + delta
    newVal = Math.min(Math.max(newVal, min), max)
    setCurrentVal(newVal)
    if (onChange) onChange(newVal)
  }

  // Size configurations
  const dimensions = {
    sm: { dish: 'w-16 h-16', knob: 'w-11 h-11', pointer: 'h-2 w-1 -top-0.5' },
    md: { dish: 'w-24 h-24', knob: 'w-16 h-16', pointer: 'h-3 w-1.5 -top-1' },
    lg: { dish: 'w-32 h-32', knob: 'w-22 h-22', pointer: 'h-3.5 w-2 -top-1.5' },
  }[size] || dimensions.md

  // Tick marks around the dial (approx 11 ticks from -135 to +135)
  const ticks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

  return (
    <div className={cn('flex flex-col items-center select-none group', className)}>
      {/* Outer Rotary Control Housing */}
      <div
        ref={knobRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className={cn(
          'relative flex items-center justify-center rounded-full cursor-grab active:cursor-grabbing transition-transform',
          dimensions.dish,
          chassis === 'orange'
            ? 'skeuo-knob-dish-orange'
            : chassis === 'dark'
            ? 'skeuo-knob-dish-dark'
            : 'skeuo-knob-dish-light',
          disabled && 'opacity-60 cursor-not-allowed'
        )}
      >
        {/* Subtle Radial Tick Ring */}
        <div className="absolute inset-0 rounded-full pointer-events-none">
          {ticks.map((t) => {
            const tickAngle = -135 + (t / 10) * 270
            const isLit = tickAngle <= angle
            return (
              <span
                key={t}
                className={cn(
                  'absolute top-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full transition-colors',
                  isLit
                    ? chassis === 'orange'
                      ? 'bg-white shadow-[0_0_4px_white]'
                      : 'bg-[#00E5FF] shadow-[0_0_4px_#00E5FF]'
                    : chassis === 'dark'
                    ? 'bg-neutral-600/60'
                    : 'bg-neutral-400/60'
                )}
                style={{
                  transformOrigin: '50% 48px',
                  transform: `translateX(-50%) rotate(${tickAngle}deg)`,
                }}
              />
            )
          })}
        </div>

        {/* 3D Cylindrical Knob Body */}
        <div
          className={cn(
            'relative rounded-full skeuo-knob-cylinder transition-transform duration-75 ease-out flex items-center justify-center',
            dimensions.knob
          )}
          style={{
            transform: `rotate(${angle}deg)`,
          }}
        >
          {/* Top Notch / Indicator Marker */}
          <div
            className={cn(
              'absolute rounded-full shadow-[0_0_3px_rgba(255,255,255,0.8)]',
              dimensions.pointer,
              chassis === 'orange' ? 'bg-white' : 'bg-[#00E5FF]'
            )}
          />

          {/* Central Concentric Texture Rings */}
          <div className="w-1/2 h-1/2 rounded-full border border-white/10 bg-gradient-to-b from-white/10 to-black/30 pointer-events-none" />
        </div>
      </div>

      {/* Hardware Labeling */}
      {label && (
        <div className="mt-2.5 text-center">
          <div
            className={cn(
              'text-[11px] font-bold tracking-widest uppercase',
              chassis === 'orange' ? 'text-white/90' : 'text-neutral-700 dark:text-neutral-300'
            )}
          >
            {label}
          </div>
          <div
            className={cn(
              'text-[10px] font-mono font-medium',
              chassis === 'orange' ? 'text-white/70' : 'text-neutral-500 dark:text-neutral-400'
            )}
          >
            {currentVal}
            {unit}
            {sublabel ? ` • ${sublabel}` : ''}
          </div>
        </div>
      )}
    </div>
  )
}
