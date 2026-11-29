import React, { useState, useRef, useEffect } from 'react'
import { cn } from '@/utils/cn'

/**
 * SkeuoFader: Tactile Horizontal Hardware Fader Slider
 * Matches GAIN, MIX, LPASS, HPASS studio console sliders.
 */
export function SkeuoFader({
  value = 50,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  label = 'GAIN',
  unit = '',
  disabled = false,
  className,
}) {
  const [currentVal, setCurrentVal] = useState(value)
  const trackRef = useRef(null)
  const isDragging = useRef(false)

  useEffect(() => {
    setCurrentVal(value)
  }, [value])

  const valRange = max - min || 1
  const percentage = Math.min(Math.max(((currentVal - min) / valRange) * 100, 0), 100)

  const updateFromPointer = (clientX) => {
    if (!trackRef.current) return
    const rect = trackRef.current.getBoundingClientRect()
    const x = Math.min(Math.max(clientX - rect.left, 0), rect.width)
    const ratio = x / rect.width
    let newVal = min + ratio * valRange
    newVal = Math.round(newVal / step) * step
    newVal = Math.min(Math.max(newVal, min), max)
    setCurrentVal(newVal)
    if (onChange) onChange(newVal)
  }

  const handlePointerDown = (e) => {
    if (disabled) return
    isDragging.current = true
    e.target.setPointerCapture(e.pointerId)
    updateFromPointer(e.clientX)
  }

  const handlePointerMove = (e) => {
    if (!isDragging.current || disabled) return
    updateFromPointer(e.clientX)
  }

  const handlePointerUp = (e) => {
    isDragging.current = false
    try {
      e.target.releasePointerCapture(e.pointerId)
    } catch {}
  }

  return (
    <div className={cn('flex flex-col select-none group w-full', className)}>
      {/* Label and Value Header */}
      {label && (
        <div className="flex items-center justify-between mb-1.5 px-0.5">
          <span className="text-[10px] font-bold tracking-widest text-neutral-600 dark:text-neutral-400 uppercase">
            {label}
          </span>
          <span className="text-[10px] font-mono font-medium text-neutral-500">
            {currentVal}
            {unit}
          </span>
        </div>
      )}

      {/* Recessed Track Container */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={cn(
          'relative h-6 flex items-center cursor-pointer px-1 rounded-sm',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        {/* Sunken Groove Slit */}
        <div className="w-full h-1.5 rounded-full bg-gradient-to-b from-[#0a0b0d] via-[#121417] to-[#1e2025] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8),0_1px_0_rgba(255,255,255,0.2)] border border-black/60 relative">
          {/* Subtle Center Notch Line */}
          <div className="absolute left-1/2 -top-1 w-[1px] h-3.5 bg-neutral-500/40 pointer-events-none" />
        </div>

        {/* Tactile Fader Cap Thumb */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-6 rounded-[3px] cursor-grab active:cursor-grabbing transition-transform"
          style={{
            left: `${percentage}%`,
          }}
        >
          {/* Fader Cap 3D Body */}
          <div className="w-full h-full rounded-[3px] bg-gradient-to-b from-[#404348] via-[#2a2c30] to-[#1b1c1e] border border-black/60 shadow-[0_3px_6px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.4),inset_0_-1px_2px_rgba(0,0,0,0.6)] flex flex-col items-center justify-center">
            {/* Center White Notch Marker */}
            <div className="w-full h-[1.5px] bg-white/90 shadow-[0_0_2px_white]" />
            {/* Grip Ridges */}
            <div className="flex flex-col gap-[2px] mt-1 opacity-40">
              <div className="w-2.5 h-[1px] bg-black" />
              <div className="w-2.5 h-[1px] bg-black" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
