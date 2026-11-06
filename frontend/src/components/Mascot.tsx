import { useState, useRef, useEffect } from 'react'

interface Props {
  mood?: 'happy' | 'excited' | 'thinking' | 'waving'
  size?: 'sm' | 'md' | 'lg'
  speech?: string
  interactive?: boolean
}

export default function Mascot({
  mood = 'happy',
  size = 'md',
  speech,
  interactive = true,
}: Props) {
  const [bouncing, setBouncing] = useState(false)
  const [showSpeech, setShowSpeech] = useState(false)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const sizeClasses = {
    sm: 'w-8 h-8 text-xl',
    md: 'w-12 h-12 text-3xl',
    lg: 'w-20 h-20 text-5xl',
  }

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    }
  }, [])

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!interactive) return

    setBouncing(true)
    setTimeout(() => setBouncing(false), 700)

    if (speech) {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)

      setShowSpeech(true)
      // Disappear on its own after exactly 0.75 seconds (750ms)
      hideTimerRef.current = setTimeout(() => {
        setShowSpeech(false)
      }, 750)
    }
  }

  return (
    <div className="relative inline-flex flex-col items-center select-none">
      {/* Cartoon Thought / Speech Bubble - Pops up on click and disappears after 0.75s */}
      {speech && showSpeech && (
        <div className="animate-jelly-pop absolute -top-8.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-black text-white shadow-lg dark:bg-emerald-500 z-30 pointer-events-none">
          {speech}
          {/* Speech bubble tail */}
          <div className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-emerald-600 dark:bg-emerald-500" />
        </div>
      )}

      {/* Mascot Body */}
      <button
        type="button"
        onClick={handleClick}
        className={`relative flex items-center justify-center rounded-2xl bg-gradient-to-b from-sky-300 via-sky-400 to-cyan-500 shadow-[0_4px_0_#0284c7] transition-all duration-150 active:translate-y-1 active:shadow-none focus:outline-none cursor-pointer ${
          sizeClasses[size]
        } ${bouncing ? 'animate-duo-wiggle' : 'animate-duo-float hover:scale-105'}`}
        title={speech ? "Click me to see what I'm thinking!" : "Tap to say hi!"}
        aria-label="Fridge Vision Mascot"
      >
        {/* Ice shine reflection */}
        <div className="absolute top-1 left-1.5 h-2 w-3 rounded-full bg-white/70" />

        {/* Playful cartoon face */}
        <span className="relative z-10 leading-none drop-shadow-xs filter">
          {mood === 'excited' ? '🧊✨' : mood === 'waving' ? '🧊' : mood === 'thinking' ? '🤔' : '🧊'}
        </span>

        {/* Rosy cheeks */}
        <span className="absolute bottom-1 left-1.5 h-1.5 w-1.5 rounded-full bg-pink-400/60" />
        <span className="absolute bottom-1 right-1.5 h-1.5 w-1.5 rounded-full bg-pink-400/60" />
      </button>
    </div>
  )
}
