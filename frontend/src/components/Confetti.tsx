import { useEffect, useState } from 'react'

interface Particle {
  id: number
  x: number
  y: number
  color: string
  size: number
  rotation: number
  shape: 'circle' | 'star' | 'square' | 'diamond'
  dx: number
  dy: number
}

interface Props {
  trigger: boolean
  onComplete?: () => void
}

const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#3B82F6', '#EC4899', '#FBBF24']

export default function Confetti({ trigger, onComplete }: Props) {
  const [particles, setParticles] = useState<Particle[]>([])

  useEffect(() => {
    if (!trigger) return

    // Generate 36 joyful colorful particles radiating from center
    const newParticles: Particle[] = Array.from({ length: 36 }).map((_, i) => {
      const angle = (i / 36) * 2 * Math.PI + (Math.random() - 0.5) * 0.4
      const speed = 70 + Math.random() * 90
      const shapes: Particle['shape'][] = ['star', 'circle', 'diamond', 'square']

      return {
        id: Math.random(),
        x: 0,
        y: 0,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed - 20, // slight upward bias
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: 7 + Math.random() * 8,
        rotation: Math.random() * 360,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
      }
    })

    setParticles(newParticles)

    const timer = setTimeout(() => {
      setParticles([])
      onComplete?.()
    }, 1200)

    return () => clearTimeout(timer)
  }, [trigger, onComplete])

  if (particles.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      {particles.map((p) => (
        <span
          key={p.id}
          className="absolute inline-block transition-transform duration-1000 ease-out"
          style={{
            transform: `translate(${p.dx}px, ${p.dy}px) rotate(${p.rotation + 360}deg)`,
            opacity: 0,
            animation: 'confetti-burst 1.1s cubic-bezier(0.12, 0.8, 0.32, 1) forwards',
            '--tw-translate-x': `${p.dx}px`,
            '--tw-translate-y': `${p.dy}px`,
          } as React.CSSProperties}
        >
          {p.shape === 'star' ? (
            <svg
              width={p.size}
              height={p.size}
              viewBox="0 0 24 24"
              fill={p.color}
              className="drop-shadow-xs"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          ) : p.shape === 'diamond' ? (
            <div
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                transform: 'rotate(45deg)',
              }}
              className="rounded-xs shadow-xs"
            />
          ) : p.shape === 'circle' ? (
            <div
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
              }}
              className="rounded-full shadow-xs"
            />
          ) : (
            <div
              style={{
                width: p.size,
                height: p.size * 0.6,
                backgroundColor: p.color,
              }}
              className="rounded-xs shadow-xs"
            />
          )}
        </span>
      ))}
    </div>
  )
}
