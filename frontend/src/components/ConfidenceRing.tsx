import { useTranslation } from 'react-i18next'

interface Props {
  score: number | null | undefined
  size?: number
}

/**
 * Circular SVG progress ring for AI confidence (0–100).
 * - Sage green when high (85–100), shading smoothly to warm yellow as it drops.
 * - Shows "?" inside a neutral ring when no score was returned.
 */
function ringColor(score: number): string {
  const clamped = Math.max(0, Math.min(100, score))
  // Interpolate HSL hue from warm yellow (44deg at <=50%) to sage green (98deg at 100%)
  const t = Math.max(0, Math.min(1, (clamped - 40) / 60))
  const hue = Math.round(42 + t * 58)
  const sat = Math.round(68 - t * 34)
  const light = Math.round(48 - t * 6)
  return `hsl(${hue} ${sat}% ${light}%)`
}

export default function ConfidenceRing({ score, size = 38 }: Props) {
  const { t } = useTranslation()
  const hasScore = typeof score === 'number' && Number.isFinite(score)
  const clamped = hasScore ? Math.max(0, Math.min(100, Math.round(score))) : 0
  const strokeWidth = 3.2
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = hasScore ? circumference * (1 - clamped / 100) : circumference
  const strokeColor = hasScore ? ringColor(clamped) : 'var(--border-strong)'

  const title = hasScore
    ? t('confidenceRing.withScore', { score: clamped })
    : t('confidenceRing.unknown')

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      title={title}
      aria-label={title}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
        />
        {hasScore && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        )}
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold leading-none tabular-nums"
        style={{ color: hasScore ? strokeColor : 'var(--muted)' }}
      >
        {hasScore ? `${clamped}%` : '?'}
      </span>
    </div>
  )
}
