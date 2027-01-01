import { useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Camera,
  ChefHat,
  Play,
  Volume2,
  VolumeX,
  type LucideIcon,
} from 'lucide-react'
import { Button } from './ui'
import BrandMark from './BrandMark'
import AppIconPicker from './AppIconPicker'
import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES } from '../i18n'
import { useSoundEffects } from '../context/useSoundEffects'

export type OnboardingDestination = 'inventory' | 'scan'

interface Props {
  onComplete: (destination: OnboardingDestination) => void
  onWatchTour: () => void
}

interface Slide {
  title: string
  body: string
  icon: LucideIcon
  illustration: ReactNode
}

const TOTAL_STEPS = 5
const FINAL_STEP = TOTAL_STEPS - 1

function ScanIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full max-w-[420px]"
      role="img"
      aria-label={t('onboardingExtra.scanIllustrationAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />

      {/* Fridge body */}
      <rect x="98" y="28" width="120" height="250" rx="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" />

      {/* Freezer section on top */}
      <rect x="108" y="38" width="100" height="40" rx="10" fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
      <rect x="186" y="50" width="5" height="16" rx="2.5" fill="var(--border-strong)" />
      <g stroke="var(--navy)" strokeWidth="1.6" strokeLinecap="round">
        <path d="M124 50v16M117 58h14M120 53l8 10M128 53l-8 10" />
      </g>

      {/* Interior and warm light */}
      <rect x="108" y="88" width="100" height="176" rx="10" fill="var(--food-fridge-interior)" />
      <g className="fv-light-on">
        <rect x="108" y="88" width="100" height="176" rx="10" fill="var(--food-warm-light)" />
      </g>
      <rect x="143" y="91" width="30" height="4" rx="2" fill="var(--surface)" />

      {/* Three evenly spaced shelves */}
      <rect x="112" y="144" width="92" height="4" rx="2" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1" />
      <rect x="112" y="198" width="92" height="4" rx="2" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1" />
      <rect x="112" y="252" width="92" height="4" rx="2" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1" />

      {/* Top shelf: milk, orange juice, yogurt, cheese */}
      <g className="fv-food-pop fv-d1">
        <path d="M116 119l9-9 9 9Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="116" y="119" width="18" height="25" rx="3" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.4" />
        <rect x="120" y="127" width="10" height="8" rx="2" fill="var(--food-cap)" />
        <rect x="119" y="139" width="12" height="3" rx="1.5" fill="var(--food-cap)" opacity="0.65" />
      </g>

      <g className="fv-food-pop fv-d2">
        <rect x="143" y="111" width="6" height="5" rx="1.5" fill="var(--food-juice-shade)" />
        <rect x="140" y="115" width="12" height="10" rx="2" fill="var(--food-juice)" stroke="var(--food-juice-shade)" strokeWidth="1.3" />
        <rect x="138" y="123" width="16" height="21" rx="3" fill="var(--food-juice)" stroke="var(--food-juice-shade)" strokeWidth="1.3" />
        <circle cx="146" cy="133" r="5" fill="var(--food-milk)" />
        <circle cx="146" cy="133" r="2.8" fill="var(--food-juice)" />
        <path d="M146 130.2v5.6M143.2 133h5.6" stroke="var(--food-juice-shade)" strokeWidth="0.9" opacity="0.55" />
      </g>

      <g className="fv-food-pop fv-d3">
        <path d="M159 127h16l-1.8 15a2 2 0 0 1-2 2h-8.4a2 2 0 0 1-2-2Z" fill="var(--food-yogurt)" stroke="var(--food-berry)" strokeWidth="1.4" />
        <rect x="157" y="122" width="20" height="5" rx="2.5" fill="var(--food-berry)" />
        <circle cx="167" cy="136" r="3" fill="var(--food-berry)" opacity="0.85" />
        <path d="M164.5 136c1.3-1.8 3.7-1.8 5 0" stroke="var(--food-milk)" strokeWidth="1" strokeLinecap="round" fill="none" />
      </g>

      <g className="fv-food-pop fv-d4">
        <path d="M180 144l21-17v17Z" fill="var(--food-cheese)" stroke="var(--food-cheese-shade)" strokeWidth="1.4" strokeLinejoin="round" />
        <circle cx="192" cy="137" r="2.1" fill="var(--food-cheese-shade)" opacity="0.8" />
        <circle cx="196" cy="132" r="1.5" fill="var(--food-cheese-shade)" opacity="0.65" />
        <circle cx="198" cy="139" r="1.3" fill="var(--food-cheese-shade)" opacity="0.55" />
      </g>

      {/* Middle shelf: leftovers container, greens, eggs */}
      <g className="fv-food-pop fv-d5">
        <rect x="115" y="178" width="28" height="20" rx="4" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.4" />
        <rect x="113" y="173" width="32" height="6" rx="3" fill="var(--primary)" />
        <circle cx="123" cy="188" r="4" fill="var(--food-broccoli)" />
        <circle cx="131" cy="187" r="4.5" fill="var(--food-broccoli)" />
        <circle cx="136" cy="192" r="2.6" fill="var(--food-tomato)" />
        <circle cx="124" cy="193" r="2.4" fill="var(--food-carrot)" />
      </g>

      <g className="fv-food-pop fv-d6">
        <path d="M152 198c-6-11-4-22 3-29 4 7 4 19 1 29Z" fill="var(--food-broccoli)" stroke="var(--food-broccoli-shade)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M158 198c-1-12 2-21 9-26 3 8-1 18-6 26Z" fill="var(--food-leaf)" stroke="var(--food-broccoli-shade)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M164 198c1-10 5-17 10-20 2 7-1 14-6 20Z" fill="var(--food-broccoli)" stroke="var(--food-broccoli-shade)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M154 188c-1-5 0-10 1-14M164 185c1-5 3-9 5-12M170 188c1-4 3-7 5-9" fill="none" stroke="var(--food-milk)" strokeWidth="1" strokeLinecap="round" opacity="0.5" />
      </g>

      <g className="fv-food-pop fv-d7">
        <rect x="178" y="190" width="24" height="8" rx="3" fill="var(--food-milk-shade)" />
        <ellipse cx="185.5" cy="187" rx="4.5" ry="7" fill="var(--food-egg)" stroke="var(--food-milk-shade)" strokeWidth="1.2" />
        <ellipse cx="194.5" cy="187" rx="4.5" ry="7" fill="var(--food-egg)" stroke="var(--food-milk-shade)" strokeWidth="1.2" />
        <ellipse cx="184" cy="183.5" rx="1.3" ry="2" fill="var(--food-milk)" opacity="0.85" />
      </g>

      {/* Bottom shelf: carrots, tomato, broccoli, apple */}
      <g className="fv-food-pop fv-d8">
        <path d="M120 222C117 220 115 217 113 215C115 220 117 223 122 224Z" fill="var(--food-carrot-top)" />
        <path d="M122 222C122 218 124 215 127 213C128 217 126 220 123 224Z" fill="var(--food-carrot-top)" />
        <path d="M131 221C132 219 134 217 137 216C136 220 134 222 130 223Z" fill="var(--food-carrot-top)" />
        <path d="M116 222L125 223L121.5 250Q120 253.5 118.5 250Z" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M128 223L137 222L132.5 250Q131 253.5 129.5 250Z" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M119 232l4 .3M118 241l3.5 .3M131 233l4-.3M130 242l3.5-.3" stroke="var(--food-carrot-shade)" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />
      </g>

      <g className="fv-food-pop fv-d9">
        <circle cx="148" cy="242" r="10" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.4" />
        <path d="M148 232v-5M148 232c-3-2-6-2-8 0 3 2 6 2 8 0Zm0 0c3-2 6-2 8 0-3 2-6 2-8 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="1.3" strokeLinecap="round" />
        <ellipse cx="143.5" cy="238" rx="2.5" ry="4" fill="var(--food-milk)" opacity="0.26" />
      </g>

      <g className="fv-food-pop fv-d10">
        <path d="M172.5 249v-15" stroke="var(--food-broccoli-shade)" strokeWidth="6" strokeLinecap="round" />
        <circle cx="166" cy="233" r="6.5" fill="var(--food-broccoli)" />
        <circle cx="172.5" cy="227" r="7.5" fill="var(--food-broccoli)" />
        <circle cx="179" cy="232.5" r="6" fill="var(--food-broccoli)" />
        <circle cx="172.5" cy="238" r="6" fill="var(--food-broccoli)" />
        <circle cx="169" cy="224" r="2" fill="var(--food-broccoli-shade)" opacity="0.5" />
        <circle cx="176" cy="235" r="1.7" fill="var(--food-broccoli-shade)" opacity="0.45" />
      </g>

      <g className="fv-food-pop fv-d11">
        <path d="M195 238c-5-.5-8 3.5-7 7.5 1 4.5 4.5 7 7 7s6-2.5 7-7c1-4-2-8-7-7.5Z" fill="var(--food-apple)" stroke="var(--food-apple-shade)" strokeWidth="1.4" />
        <path d="M195 238c0-3.5 1-6 2.5-8" fill="none" stroke="var(--food-apple-shade)" strokeWidth="2" strokeLinecap="round" />
        <path d="M197 232c2-2 4.5-2 6-.5-1.5 2-3.5 3-6 .5Z" fill="var(--food-leaf)" />
        <ellipse cx="190.5" cy="245" rx="2" ry="4" fill="var(--food-milk)" opacity="0.22" />
      </g>

      {/* Scan overlay */}
      <g className="fv-scan-frame" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round">
        <path d="M114 106V94h12M190 94h12v12M202 246v12h-12M126 258h-12v-12" />
      </g>
      <rect className="fv-scan-line" x="114" y="96" width="88" height="3" rx="1.5" fill="var(--primary)" />

      {/* Detection check marks */}
      <g className="fv-check-pop fv-check-1">
        <circle cx="133" cy="115" r="6.5" fill="var(--green)" stroke="var(--surface)" strokeWidth="1.5" />
        <path d="M130.2 115l1.9 2 3.9-4" fill="none" stroke="var(--surface)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g className="fv-check-pop fv-check-2">
        <circle cx="196" cy="125" r="6.5" fill="var(--green)" stroke="var(--surface)" strokeWidth="1.5" />
        <path d="M193.2 125l1.9 2 3.9-4" fill="none" stroke="var(--surface)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g className="fv-check-pop fv-check-3">
        <circle cx="186" cy="176" r="6.5" fill="var(--green)" stroke="var(--surface)" strokeWidth="1.5" />
        <path d="M183.2 176l1.9 2 3.9-4" fill="none" stroke="var(--surface)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g className="fv-check-pop fv-check-4">
        <circle cx="197" cy="229" r="6.5" fill="var(--green)" stroke="var(--surface)" strokeWidth="1.5" />
        <path d="M194.2 229l1.9 2 3.9-4" fill="none" stroke="var(--surface)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Closed front shown at the start, swings away as the door opens */}
      <g className="fv-door-closed">
        <rect x="98" y="28" width="120" height="250" rx="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" />
        <path d="M98 84h120" stroke="var(--border)" strokeWidth="2.5" />
        <rect x="204" y="44" width="5" height="18" rx="2.5" fill="var(--border-strong)" />
        <rect x="204" y="100" width="5" height="46" rx="2.5" fill="var(--border-strong)" />
        <rect x="106" y="36" width="104" height="234" rx="14" fill="none" stroke="var(--border)" strokeWidth="1.5" opacity="0.5" />
      </g>

      {/* Open door hinged on the left, angled outward */}
      <g className="fv-door">
        <path d="M36 24L98 34V272L36 282Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M42 35L92 43V264L42 272Z" fill="none" stroke="var(--border)" strokeWidth="1.4" opacity="0.7" />

        {/* Upper door bin with bottle */}
        <path d="M44 142L94 149V172L44 165Z" fill="var(--border)" opacity="0.22" />
        <rect x="61" y="103" width="6" height="6" rx="1.5" fill="var(--food-juice-shade)" />
        <rect x="59" y="109" width="10" height="10" rx="2" fill="var(--food-juice)" stroke="var(--food-juice-shade)" strokeWidth="1.1" />
        <rect x="56" y="118" width="16" height="44" rx="4" fill="var(--food-juice)" stroke="var(--food-juice-shade)" strokeWidth="1.2" />
        <rect x="56" y="131" width="16" height="12" fill="var(--food-milk)" opacity="0.9" />
        <circle cx="64" cy="137" r="3" fill="var(--food-juice)" />
        <path d="M42 156L94 163V174L42 167Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinejoin="round" />

        {/* Lower door bin with jam jar */}
        <path d="M44 196L94 203V226L44 219Z" fill="var(--border)" opacity="0.22" />
        <rect x="70" y="181" width="22" height="8" rx="3" fill="var(--food-cheese)" stroke="var(--food-cheese-shade)" strokeWidth="1.1" />
        <rect x="72" y="188" width="18" height="31" rx="5" fill="var(--food-berry)" stroke="var(--food-strawberry-shade)" strokeWidth="1.3" />
        <rect x="75" y="198" width="12" height="11" rx="2" fill="var(--food-milk)" opacity="0.9" />
        <path d="M81 201c-2.6 0-4 2-3.4 5 .5 2.5 2 4 3.4 4s2.9-1.5 3.4-4c.6-3-.8-5-3.4-5Z" fill="var(--food-strawberry)" />
        <path d="M42 210L94 217V228L42 221Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinejoin="round" />
      </g>

      {/* Receipt tucked behind the phone */}
      <g transform="rotate(7 342 196)">
        <rect x="314" y="148" width="56" height="96" rx="8" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2" />
        <rect x="324" y="160" width="24" height="5" rx="2.5" fill="var(--border-strong)" />
        <rect x="324" y="172" width="34" height="4" rx="2" fill="var(--border)" />
        <rect x="324" y="181" width="26" height="4" rx="2" fill="var(--border)" />
        <rect x="324" y="190" width="30" height="4" rx="2" fill="var(--border)" />
        <rect x="324" y="199" width="20" height="4" rx="2" fill="var(--border)" />
        <path d="M322 210h40" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="3 3" />
        <rect x="322" y="218" width="30" height="14" rx="7" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.2" />
        <circle cx="330" cy="225" r="3" fill="var(--green)" />
        <rect x="336" y="223" width="11" height="4" rx="2" fill="var(--green-soft-ink)" opacity="0.75" />
      </g>

      {/* Phone scanner on the right */}
      <rect x="238" y="56" width="74" height="154" rx="20" fill="var(--surface)" stroke="var(--navy)" strokeWidth="2.5" />
      <rect x="246" y="72" width="58" height="120" rx="12" fill="var(--bg)" stroke="var(--border)" strokeWidth="2" />
      <rect x="264" y="64" width="22" height="4" rx="2" fill="var(--navy)" opacity="0.55" />

      {/* Camera preview */}
      <rect x="252" y="82" width="46" height="56" rx="8" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.5" />
      <g fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round">
        <path d="M261 95v-6h6M289 89h6v6M295 125v6h-6M255 131h-6v-6" />
      </g>
      <rect x="261" y="106" width="8" height="14" rx="2" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1" />
      <rect x="263" y="103" width="4" height="4" rx="1" fill="var(--food-cap)" />
      <circle cx="278" cy="113" r="5.5" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1" />
      <path d="M278 107v-2M278 107l-2-1M278 107l2-1" stroke="var(--food-leaf)" strokeWidth="1" strokeLinecap="round" />
      <circle cx="287" cy="120" r="4" fill="var(--food-broccoli)" />
      <circle cx="284" cy="124" r="3.5" fill="var(--food-broccoli)" />

      {/* Scan result badge */}
      <circle cx="294" cy="134" r="7" fill="var(--green)" stroke="var(--surface)" strokeWidth="1.5" />
      <path d="M290.8 134l2.2 2.2 4.2-4.4" fill="none" stroke="var(--surface)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />

      {/* Result rows */}
      <rect x="254" y="148" width="30" height="5" rx="2.5" fill="var(--border-strong)" />
      <rect x="254" y="158" width="42" height="4" rx="2" fill="var(--border)" />
      <rect x="252" y="170" width="46" height="14" rx="7" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.2" />
      <circle cx="260" cy="177" r="3" fill="var(--green)" />
      <rect x="266" y="175" width="24" height="4" rx="2" fill="var(--primary-soft-ink)" opacity="0.75" />
      <rect x="266" y="199" width="18" height="3" rx="1.5" fill="var(--navy)" opacity="0.35" />

      {/* Sparkles */}
      <g className="fv-twinkle" opacity="0.85">
        <path d="M382 44v12M376 50h12" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="fv-twinkle fv-twinkle-delay" opacity="0.8">
        <path d="M22 238v10M17 243h10" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function ExpiryIllustration() {
  const { t } = useTranslation()
  return (
    <svg viewBox="0 0 400 300" className="h-auto w-full max-w-[420px]" role="img" aria-label={t('onboardingExtra.expiryIllustrationAria')}>
      <rect x="24" y="34" width="352" height="232" rx="48" fill="var(--green-soft)" />

      {/* Calendar */}
      <rect x="52" y="60" width="138" height="166" rx="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" />
      <path d="M72 60h98a20 20 0 0 1 20 20v18H52V80a20 20 0 0 1 20-20Z" fill="var(--primary-soft)" />
      <rect x="78" y="48" width="8" height="24" rx="4" fill="var(--primary)" />
      <rect x="156" y="48" width="8" height="24" rx="4" fill="var(--primary)" />

      {[
        [78, 120], [100, 120], [122, 120], [144, 120], [166, 120],
        [78, 144], [100, 144], [122, 144], [144, 144], [166, 144],
        [78, 168], [100, 168], [122, 168],
        [78, 192], [100, 192], [122, 192],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5" fill="var(--border)" />
      ))}
      <circle cx="144" cy="192" r="13" fill="var(--urgent-soft)" stroke="var(--urgent)" strokeWidth="2.2" />
      <path d="M144 184v9l6 4" fill="none" stroke="var(--urgent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Clock badge with moving hand */}
      <circle cx="174" cy="210" r="30" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" />
      <g transform="translate(174 210)">
        <circle r="21" fill="var(--bg)" />
        <rect x="-1.5" y="-8" width="3" height="8" rx="1.5" fill="var(--navy)" />
        <g className="fv-clock-hand">
          <rect x="-1.5" y="-15" width="3" height="15" rx="1.5" fill="var(--urgent)" />
        </g>
        <circle r="2.5" fill="var(--urgent)" />
      </g>

      {/* Expiry card: milk, 7d */}
      <g className="fv-card-row fv-row-1">
        <rect x="208" y="68" width="138" height="54" rx="16" fill="var(--surface)" stroke="var(--border)" strokeWidth="2" />
        <circle cx="238" cy="95" r="16" fill="var(--green-soft)" />
        <path d="M233 86l5-6 5 6" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.2" strokeLinejoin="round" />
        <rect x="231" y="86" width="14" height="22" rx="3" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.2" />
        <rect x="235" y="92" width="6" height="8" rx="1.5" fill="var(--food-cap)" />
        <rect x="258" y="86" width="34" height="6" rx="3" fill="var(--border)" />
        <rect x="258" y="98" width="22" height="5" rx="2.5" fill="var(--border)" opacity="0.7" />
        <rect x="302" y="86" width="30" height="18" rx="9" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.5" />
        <text x="317" y="98.5" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--green-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('onboardingExtra.daysShort', { count: 7 })}</text>
      </g>

      {/* Expiry card: cheese, 2d */}
      <g className="fv-card-row fv-row-2">
        <rect x="208" y="132" width="138" height="54" rx="16" fill="var(--surface)" stroke="var(--border)" strokeWidth="2" />
        <circle cx="238" cy="159" r="16" fill="var(--primary-soft)" />
        <path d="M228 170l20-15v15Z" fill="var(--food-cheese)" stroke="var(--food-cheese-shade)" strokeWidth="1.3" strokeLinejoin="round" />
        <circle cx="238" cy="164" r="1.8" fill="var(--food-cheese-shade)" opacity="0.8" />
        <circle cx="243" cy="161" r="1.4" fill="var(--food-cheese-shade)" opacity="0.65" />
        <rect x="258" y="150" width="34" height="6" rx="3" fill="var(--border)" />
        <rect x="258" y="162" width="22" height="5" rx="2.5" fill="var(--border)" opacity="0.7" />
        <rect x="302" y="150" width="30" height="18" rx="9" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.5" />
        <text x="317" y="162.5" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--primary-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('onboardingExtra.daysShort', { count: 2 })}</text>
      </g>

      {/* Expiry card: strawberries, Today */}
      <g className="fv-card-row fv-row-3">
        <rect x="208" y="196" width="138" height="54" rx="16" fill="var(--surface)" stroke="var(--border)" strokeWidth="2" />
        <circle cx="238" cy="223" r="16" fill="var(--urgent-soft)" />
        <path d="M238 212c-6 0-9 5-8 12 1 7 5 12 8 12s7-5 8-12c1-7-2-12-8-12Z" fill="var(--food-strawberry)" stroke="var(--food-strawberry-shade)" strokeWidth="1.2" />
        <path d="M232 213l6-4 6 4-6 2Z" fill="var(--food-leaf)" />
        <circle cx="235" cy="220" r="0.9" fill="var(--food-seed)" />
        <circle cx="240" cy="219" r="0.9" fill="var(--food-seed)" />
        <circle cx="237" cy="226" r="0.9" fill="var(--food-seed)" />
        <circle cx="242" cy="225" r="0.9" fill="var(--food-seed)" />
        <rect x="258" y="214" width="22" height="6" rx="3" fill="var(--border)" />
        <rect x="258" y="226" width="14" height="5" rx="2.5" fill="var(--border)" opacity="0.7" />
        <g className="fv-today-pulse">
          <rect x="288" y="214" width="44" height="18" rx="9" fill="var(--urgent-soft)" stroke="var(--urgent-border)" strokeWidth="1.5" />
          <text x="310" y="226.5" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--urgent-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('onboardingExtra.today')}</text>
        </g>
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <circle cx="356" cy="58" r="7" fill="var(--primary)" />
      </g>
      <g className="fv-twinkle fv-twinkle-delay" opacity="0.8">
        <circle cx="44" cy="250" r="5" fill="var(--green)" />
      </g>
    </svg>
  )
}

function RecipesIllustration() {
  const { t } = useTranslation()
  return (
    <svg viewBox="0 0 400 300" className="h-auto w-full max-w-[420px]" role="img" aria-label={t('onboardingExtra.recipesIllustrationAria')}>
      <rect x="24" y="34" width="352" height="232" rx="48" fill="var(--navy-soft)" />

      {/* Recipe card slides in */}
      <g transform="rotate(-3 132 148)">
        <g className="fv-recipe-slide">
          <rect x="58" y="60" width="148" height="178" rx="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" />

          {/* Salad bowl on card */}
          <circle cx="132" cy="100" r="24" fill="var(--primary-soft)" />
          <path d="M118 100c0 9 6 15 14 15s14-6 14-15Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.2" />
          <circle cx="125" cy="97" r="5.5" fill="var(--food-broccoli)" />
          <circle cx="134" cy="94" r="5.5" fill="var(--food-broccoli)" />
          <circle cx="141" cy="100" r="4.5" fill="var(--food-tomato)" />
          <circle cx="130" cy="102" r="3.5" fill="var(--food-carrot)" />

          {/* Card text lines */}
          <rect x="92" y="140" width="80" height="7" rx="3.5" fill="var(--border-strong)" />
          <rect x="104" y="154" width="56" height="5" rx="2.5" fill="var(--border)" />

          {/* Mini ingredients: tomato, carrot, broccoli */}
          <circle cx="97" cy="184" r="7" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.2" />
          <path d="M97 177v-4M97 177c-2-2-4-2-6 0 2 1 4 1 6 0Zm0 0c2-2 4-2 6 0-2 1-4 1-6 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M115 191l7-14 6 3-7 13Z" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M122 177c1-4 3-6 5-7 0 3-1 5-3 8ZM125 179c3-3 5-4 8-4-2 3-4 5-7 6Z" fill="var(--food-carrot-top)" />
          <circle cx="142" cy="184" r="6" fill="var(--food-broccoli)" />
          <circle cx="148" cy="181" r="5" fill="var(--food-broccoli)" />
          <circle cx="146" cy="187" r="5" fill="var(--food-broccoli)" />

          {/* Time pill */}
          <rect x="86" y="204" width="92" height="20" rx="10" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
          <circle cx="103" cy="214" r="4" fill="none" stroke="var(--green)" strokeWidth="1.5" />
          <path d="M103 212v2l1.5 1" fill="none" stroke="var(--green)" strokeWidth="1.3" strokeLinecap="round" />
          <text x="132" y="217.5" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('onboardingExtra.minutesShort', { minutes: 20 })}</text>
        </g>
      </g>

      {/* Pan handle and pan */}
      <rect x="322" y="126" width="60" height="14" rx="7" transform="rotate(-42 322 126)" fill="var(--border-strong)" />
      <circle cx="292" cy="172" r="66" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" />
      <circle cx="292" cy="172" r="50" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="2" />

      {/* Ingredients drop into pan */}
      <g className="fv-drop fv-drop-1">
        <path d="M274 181v-12" stroke="var(--food-broccoli-shade)" strokeWidth="6" strokeLinecap="round" />
        <circle cx="266" cy="162" r="9" fill="var(--food-broccoli)" />
        <circle cx="278" cy="157" r="10" fill="var(--food-broccoli)" />
        <circle cx="288" cy="166" r="8" fill="var(--food-broccoli)" />
        <circle cx="276" cy="170" r="9" fill="var(--food-broccoli)" />
        <circle cx="271" cy="158" r="2.4" fill="var(--food-broccoli-shade)" opacity="0.5" />
        <circle cx="283" cy="164" r="2" fill="var(--food-broccoli-shade)" opacity="0.45" />
      </g>

      <g className="fv-drop fv-drop-2">
        <circle cx="317" cy="157" r="13" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.5" />
        <ellipse cx="312" cy="145" rx="4" ry="2" transform="rotate(-25 312 145)" fill="var(--food-leaf)" />
        <ellipse cx="321" cy="144" rx="4" ry="2" transform="rotate(25 321 144)" fill="var(--food-leaf)" />
        <path d="M317 144v-4" stroke="var(--food-leaf)" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="312" cy="153" rx="3" ry="4.5" fill="var(--food-milk)" opacity="0.24" />
      </g>

      <g className="fv-drop fv-drop-3">
        <circle cx="294" cy="190" r="8" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.2" />
        <circle cx="294" cy="190" r="3.5" fill="var(--food-carrot-shade)" opacity="0.4" />
        <circle cx="310" cy="190" r="7" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.2" />
        <circle cx="310" cy="190" r="3" fill="var(--food-carrot-shade)" opacity="0.4" />
        <circle cx="304" cy="204" r="6" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.2" />
        <circle cx="304" cy="204" r="2.5" fill="var(--food-carrot-shade)" opacity="0.4" />
      </g>

      <g className="fv-drop fv-drop-4">
        <rect x="301" y="166" width="11" height="11" rx="2.5" fill="var(--food-cheese)" stroke="var(--food-cheese-shade)" strokeWidth="1.2" />
        <circle cx="305" cy="170" r="1.2" fill="var(--food-cheese-shade)" opacity="0.75" />
        <rect x="311" y="176" width="10" height="10" rx="2.5" fill="var(--food-cheese)" stroke="var(--food-cheese-shade)" strokeWidth="1.2" />
        <circle cx="315" cy="180" r="1.1" fill="var(--food-cheese-shade)" opacity="0.75" />
      </g>

      {/* Steam rises */}
      <path className="fv-steam fv-steam-1" d="M268 102c-5-8 5-12 0-20s5-12 0-20" fill="none" stroke="var(--navy)" strokeWidth="3" strokeLinecap="round" />
      <path className="fv-steam fv-steam-2" d="M292 98c-5-8 5-12 0-20s5-12 0-20" fill="none" stroke="var(--navy)" strokeWidth="3" strokeLinecap="round" />
      <path className="fv-steam fv-steam-3" d="M316 102c-5-8 5-12 0-20s5-12 0-20" fill="none" stroke="var(--navy)" strokeWidth="3" strokeLinecap="round" />

      <g className="fv-twinkle" opacity="0.85">
        <path d="M54 254v10M49 259h10" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="fv-twinkle fv-twinkle-delay" opacity="0.85">
        <path d="M358 58v12M352 64h12" stroke="var(--navy)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}

const SLIDES: Slide[] = [
  {
    title: 'onboarding.scanTitle',
    body: 'onboarding.scanBody',
    icon: Camera,
    illustration: <ScanIllustration />,
  },
  {
    title: 'onboarding.expiryTitle',
    body: 'onboarding.expiryBody',
    icon: CalendarClock,
    illustration: <ExpiryIllustration />,
  },
  {
    title: 'onboarding.recipesTitle',
    body: 'onboarding.recipesBody',
    icon: ChefHat,
    illustration: <RecipesIllustration />,
  },
]

export default function Onboarding({ onComplete, onWatchTour }: Props) {
  const { i18n, t } = useTranslation()
  const { enabled: soundsEnabled, setEnabled: setSoundsEnabled } = useSoundEffects()
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  const [soundChosen, setSoundChosen] = useState(false)

  const goNext = () => {
    setDirection('forward')
    setStep((prev) => Math.min(prev + 1, FINAL_STEP))
  }

  const goBack = () => {
    setDirection('back')
    setStep((prev) => Math.max(prev - 1, 0))
  }

  const transitionClass =
    direction === 'forward' ? 'animate-step-forward' : 'animate-step-back'

  const slide = step >= 1 && step <= 3 ? SLIDES[step - 1] : null
  const SlideIcon = slide?.icon

  return (
    <div className="fv-onboarding flex min-h-[100dvh] flex-col overflow-x-hidden bg-bg text-ink transition-colors duration-200">
      <header className="fv-onboarding-header fv-onboarding-x mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between gap-2 pb-3 pt-[max(0.75rem,env(safe-area-inset-top,0px))] sm:gap-3 sm:pb-4 sm:pt-[max(1rem,env(safe-area-inset-top,0px))]">
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[11px] border border-primary-border bg-surface shadow-[var(--shadow-card)]">
            <BrandMark className="h-full w-full object-cover" />
          </span>
          <span className="hidden text-[15px] font-semibold tracking-tight text-navy sm:inline">
            Fridge Vision
          </span>
        </div>

        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
          <select
            value={i18n.language}
            onChange={(e) => {
              i18n.changeLanguage(e.target.value)
              localStorage.setItem('fv_language', e.target.value)
            }}
            aria-label={t('onboarding.language')}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-surface px-3 py-2.5 text-sm font-medium text-muted shadow-[var(--shadow-card)] transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>{lang.native}</option>
            ))}
          </select>
          <button
            type="button"
            data-sound="none"
            onClick={onWatchTour}
            aria-label={t('onboarding.watchTour')}
            title={t('onboarding.watchTour')}
            className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-muted shadow-[var(--shadow-card)] transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <Play size={14} fill="currentColor" />
            <span className="hidden sm:inline">{t('onboarding.watchTour')}</span>
          </button>
          {step < FINAL_STEP ? (
            <button
              type="button"
              data-sound="none"
              onClick={() => onComplete('inventory')}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-medium text-muted shadow-[var(--shadow-card)] transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:px-5"
            >
              {t('onboarding.skip')}
            </button>
          ) : null}
        </div>
      </header>

      <main className="fv-onboarding-main fv-onboarding-x mx-auto flex min-h-0 w-full max-w-5xl flex-1 items-center justify-center pb-3 pt-1 sm:pb-4 sm:pt-2">
        {step === 0 ? (
          <div
            key="welcome"
            className="animate-step-forward mx-auto flex max-w-xl flex-col items-center text-center"
          >
            <div className="fv-logo-in fv-welcome-logo relative mb-7">
              <span
                aria-hidden="true"
                className="absolute -inset-4 rounded-[32px] bg-primary-soft"
              />
              <span className="relative inline-flex h-20 w-20 items-center justify-center overflow-hidden rounded-[24px] border border-primary-border bg-surface shadow-[var(--shadow-soft)]">
                <BrandMark className="h-full w-full object-cover" />
              </span>
            </div>
            <p className="text-sm font-medium text-muted">
              {t('onboarding.welcome')}
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-navy sm:text-5xl">
              {t('onboarding.appName')}
            </h1>
            <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
              {t('onboarding.tagline')}
            </p>
            <div className="mt-6 flex flex-col items-center gap-2">
              <p
                id="onboarding-sound-prompt"
                className="text-sm font-medium text-ink"
              >
                {t('onboarding.soundPrompt')}
              </p>
              <div
                role="radiogroup"
                aria-labelledby="onboarding-sound-prompt"
                className="inline-grid grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1 shadow-[var(--shadow-card)]"
              >
                {([true, false] as const).map((enabled) => {
                  const active = soundsEnabled === enabled
                  return (
                    <button
                      key={String(enabled)}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setSoundsEnabled(enabled)
                        setSoundChosen(true)
                      }}
                      className={[
                        'inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/35 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
                        active
                          ? 'bg-primary text-primary-ink shadow-[var(--shadow-card)]'
                          : 'text-muted hover:text-ink',
                      ].join(' ')}
                    >
                      {enabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                      <span>{t(enabled ? 'onboarding.soundOn' : 'onboarding.soundOff')}</span>
                    </button>
                  )
                })}
              </div>
              {soundChosen ? (
                <p role="status" className="text-xs text-muted">
                  {t('onboarding.soundNote')}
                </p>
              ) : null}
            </div>
            <Button
              variant="primary"
              className="mt-7 px-5"
              onClick={goNext}
            >
              <span>{t('onboarding.getStarted')}</span>
              <ArrowRight size={16} />
            </Button>
          </div>
        ) : slide ? (
          <div
            key={step}
            className={`${transitionClass} fv-slide-grid grid w-full items-center gap-5 md:grid-cols-2 md:gap-10`}
          >
            <div className="fv-illustration mx-auto flex w-full items-center justify-center rounded-[24px] border border-line bg-surface p-3 shadow-[var(--shadow-soft)] sm:p-5">
              {slide.illustration}
            </div>
            <div className="fv-slide-text text-center md:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-border bg-primary-soft px-3 py-1 text-xs font-medium text-primary-soft-ink">
                {SlideIcon ? <SlideIcon size={13} strokeWidth={2} /> : null}
                <span>{t('onboarding.stepOf', { current: step, total: 3 })}</span>
              </span>
              <h1 className="mt-4 font-display text-3xl font-semibold tracking-[-0.02em] text-navy sm:text-4xl">
                {t(slide.title)}

              </h1>
              <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-muted md:mx-0">
                {t(slide.body)}

              </p>
            </div>
          </div>
        ) : (
          <div
            key="finish"
            className={`${transitionClass} mx-auto flex max-w-lg flex-col items-center text-center`}
          >
            <span className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-[20px] border border-forest-border bg-forest-soft text-forest-soft-ink">
              <svg viewBox="0 0 32 32" className="h-8 w-8 overflow-visible" aria-hidden="true">
                <path
                  className="fv-check-draw"
                  d="M7 17.5l6 6L25 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength="1"
                />
              </svg>
            </span>
            <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-navy sm:text-4xl">
              {t('onboarding.finishTitle')}
            </h1>
            <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
              {t('onboarding.finishBody')}
            </p>
            <div className="mt-6 w-full max-w-md rounded-[18px] border border-line bg-surface px-4 py-3 text-left shadow-[var(--shadow-card)]">
              <p className="text-sm font-medium text-ink">{t('pwa.appIcon')}</p>
              <p className="mt-0.5 text-xs text-muted">{t('pwa.appIconDesc')}</p>
              <AppIconPicker className="mt-2.5" />
              <p className="mt-2 text-xs leading-relaxed text-muted">{t('pwa.appIconIosNote')}</p>
            </div>
            <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              <Button
                variant="primary"
                data-sound="none"
                className="w-full sm:w-auto"
                onClick={() => onComplete('scan')}
              >
                <Camera size={16} />
                <span>{t('onboarding.scanFirstItem')}</span>
              </Button>
              <Button
                variant="secondary"
                data-sound="none"
                className="w-full sm:w-auto"
                onClick={() => onComplete('inventory')}
              >
                <span>{t('onboarding.exploreOnMyOwn')}</span>
              </Button>
            </div>
          </div>
        )}
      </main>

      <footer className="fv-onboarding-footer fv-onboarding-x mx-auto grid w-full max-w-5xl shrink-0 grid-cols-3 items-center gap-2 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] pt-2">
        <div className="justify-self-start">
          {step > 0 ? (
            <Button variant="ghost" onClick={goBack}>
              <ArrowLeft size={16} />
              <span>{t('onboarding.back')}</span>
            </Button>
          ) : null}
        </div>

        <div
          className="flex items-center justify-center gap-1.5"
          role="status"
          aria-label={t('onboarding.stepOf', { current: step + 1, total: TOTAL_STEPS })}
        >
          {Array.from({ length: TOTAL_STEPS }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={[
                'h-1.5 rounded-full transition-all duration-200',
                index === step ? 'w-5 bg-primary' : 'w-1.5 bg-line-strong',
              ].join(' ')}
            />
          ))}
        </div>

        <div className="justify-self-end">
          {step >= 1 && step < FINAL_STEP ? (
            <Button variant="primary" onClick={goNext}>
              <span>{t('onboarding.next')}</span>
              <ArrowRight size={16} />
            </Button>
          ) : null}
        </div>
      </footer>
    </div>
  )
}
