import HowToTour, { type HowToStep } from './HowToTour'
import { ADD_HOWTO_STORAGE_KEY } from '../utils/howTo'

function TypeMilkIllustration() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label="Typing Milk into the item name field"
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--primary-soft)" />

      <rect x="36" y="24" width="328" height="252" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
      <text x="62" y="60" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        Add Item
      </text>
      <path d="M54 74H346" stroke="var(--border)" strokeWidth="1.4" />

      <text x="144" y="106" fontSize="10.5" fontWeight="600" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        Item Name
      </text>

      {/* Empty icon slot waiting for the food */}
      <rect x="62" y="122" width="64" height="64" rx="18" fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="1.8" strokeDasharray="6 5" />
      <path d="M94 142v22M83 153h22" stroke="var(--border-strong)" strokeWidth="2.4" strokeLinecap="round" />

      {/* Focused input with live typing */}
      <rect x="140" y="124" width="200" height="60" rx="14" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2.5" />
      <clipPath id="fv-ah-type-clip">
        <rect className="fv-ah-type-reveal" x="156" y="134" width="76" height="44" />
      </clipPath>
      <g clipPath="url(#fv-ah-type-clip)">
        <text x="160" y="162" fontSize="19" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          Milk
        </text>
      </g>
      <rect className="fv-ah-caret" x="204" y="142" width="2.5" height="26" rx="1.25" fill="var(--primary)" />

      {/* Matching hint */}
      <rect x="140" y="202" width="200" height="34" rx="12" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.3" />
      <path d="M158 212l2.4 4.6 4.6 2.4-4.6 2.4-2.4 4.6-2.4-4.6-4.6-2.4 4.6-2.4Z" fill="var(--primary)" />
      <text x="172" y="223" fontSize="10" fontWeight="600" fill="var(--primary-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        Milk matches a food icon
      </text>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M352 116v10M347 121h10" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function IconAppearsIllustration() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label="A colorful Milk food icon appears in the icon preview"
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />

      <rect x="36" y="28" width="328" height="244" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />

      {/* Filled name chip */}
      <rect x="64" y="48" width="272" height="44" rx="13" fill="var(--bg)" stroke="var(--primary)" strokeWidth="2" />
      <text x="82" y="76" fontSize="13.5" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        Milk
      </text>
      <rect x="120" y="62" width="2" height="17" rx="1" fill="var(--primary)" />

      {/* Large icon tile */}
      <g className="fv-ah-icon-pop">
        <rect x="134" y="106" width="132" height="132" rx="30" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="2.2" />
        <path d="M168 153L200 126L232 153Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="168" y="151" width="64" height="67" rx="9" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="2.2" />
        <rect x="188" y="139" width="24" height="15" rx="3" fill="var(--food-cap)" />
        <rect x="183" y="176" width="34" height="26" rx="6" fill="var(--food-cap)" opacity="0.9" />
        <path d="M200 184c-4 5-6.5 8.5-6.5 11.5a6.5 6.5 0 0 0 13 0c0-3-2.5-6.5-6.5-11.5Z" fill="var(--food-milk)" />
        <path d="M176 158v44" stroke="var(--surface)" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
      </g>

      {/* Matched chip */}
      <g className="fv-ah-match">
        <rect x="258" y="102" width="86" height="26" rx="13" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.4" />
        <circle cx="272" cy="115" r="6.5" fill="var(--green)" />
        <path d="M269.2 115l1.9 2 3.9-4.2" fill="none" stroke="var(--surface)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="284" y="118.5" fontSize="9.5" fontWeight="600" fill="var(--green-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          Matched
        </text>
      </g>

      {/* Sparkles */}
      <g className="fv-twinkle" opacity="0.9">
        <path d="M114 124v12M108 130h12" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="fv-twinkle fv-twinkle-delay" opacity="0.85">
        <path d="M292 218v12M286 224h12" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="fv-twinkle" opacity="0.8">
        <path d="M108 218v8M104 222h8" stroke="var(--food-cheese)" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function PickDateIllustration() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label="Choosing an expiration date from a December calendar"
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--navy-soft)" />

      <rect x="30" y="20" width="340" height="260" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
      <text x="58" y="52" fontSize="10.5" fontWeight="600" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        Expires On
      </text>

      {/* Date field */}
      <rect x="56" y="64" width="288" height="48" rx="13" fill="var(--bg)" stroke="var(--primary)" strokeWidth="2.2" />
      <rect x="72" y="82" width="16" height="15" rx="3" fill="none" stroke="var(--primary)" strokeWidth="1.7" />
      <path d="M72 88h16M77 79v6M83 79v6" stroke="var(--primary)" strokeWidth="1.6" strokeLinecap="round" />
      <text x="98" y="94" fontSize="13.5" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        Dec 24, 2026
      </text>
      <g className="fv-ah-date-check">
        <circle cx="326" cy="88" r="11" fill="var(--green)" />
        <path d="M321 88l3.4 3.4 6.2-7" fill="none" stroke="var(--surface)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Calendar popover */}
      <g className="fv-ah-cal">
        <rect x="146" y="122" width="204" height="136" rx="16" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" />
        <text x="164" y="146" fontSize="11" fontWeight="600" fill="var(--navy)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          December 2026
        </text>

        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
          <text
            key={`weekday-${index}`}
            x={172 + index * 26}
            y={164}
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="600"
            fill="var(--muted)"
            fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif"
          >
            {day}
          </text>
        ))}

        {[
          [30, 1, 2, 3, 4, 5, 6],
          [7, 8, 9, 10, 11, 12, 13],
          [14, 15, 16, 17, 18, 19, 20],
          [21, 22, 23, 24, 25, 26, 27],
        ].map((week, rowIndex) =>
          week.map((day, colIndex) => {
            if (day === 24) return null
            return (
              <text
                key={`day-${day}`}
                x={172 + colIndex * 26}
                y={183 + rowIndex * 18}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="500"
                fill={day === 30 ? 'var(--muted)' : 'var(--text)'}
                opacity={day === 30 ? 0.45 : 1}
                fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif"
              >
                {day}
              </text>
            )
          })
        )}

        {/* Selected date */}
        <g className="fv-ah-day-pop">
          <circle cx="250" cy="234" r="9.5" fill="var(--primary)" />
          <text x="250" y="237" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--primary-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
            24
          </text>
        </g>
        <circle className="fv-ah-day-ring" cx="250" cy="234" r="12" fill="none" stroke="var(--primary)" strokeWidth="2.2" />
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M352 64v10M347 69h10" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

const ADD_HOWTO_STEPS: HowToStep[] = [
  {
    id: 'type',
    title: 'Type the item name',
    body: 'Start with what it is, like Milk.',
    illustration: <TypeMilkIllustration />,
  },
  {
    id: 'icon',
    title: 'Its icon appears',
    body: 'A matching food icon shows up as you type.',
    illustration: <IconAppearsIllustration />,
  },
  {
    id: 'date',
    title: 'Pick a date',
    body: 'Choose the expiry date so reminders stay accurate.',
    illustration: <PickDateIllustration />,
  },
]

interface Props {
  onClose: () => void
}

export default function AddHowToTour({ onClose }: Props) {
  return (
    <HowToTour
      steps={ADD_HOWTO_STEPS}
      storageKey={ADD_HOWTO_STORAGE_KEY}
      ariaLabel="Add item how-to guide"
      onClose={onClose}
    />
  )
}
