import HowToTour, { type HowToStep } from './HowToTour'
import { ADD_HOWTO_STORAGE_KEY } from '../utils/howTo'

const FONT = 'Figtree, ui-sans-serif, system-ui, sans-serif'

function ChooseMethodIllustration() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label="Three options at the top of the Add tab: Fridge / Cart, Receipt, and Manual"
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--peach)" />
      <rect
        x="34"
        y="24"
        width="332"
        height="252"
        rx="24"
        fill="var(--surface)"
        stroke="var(--border-strong)"
        strokeWidth="2.2"
      />
      <text x="58" y="58" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        Add
      </text>
      <path d="M56 70H344" stroke="var(--border)" strokeWidth="1.4" />

      {/* Three-way segmented switch */}
      <rect x="54" y="88" width="292" height="44" rx="12" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
      <rect x="59" y="93" width="94" height="34" rx="9" fill="var(--primary)" />
      <text x="106" y="114" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        Fridge / Cart
      </text>
      <text x="200" y="114" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--muted)" fontFamily={FONT}>
        Receipt
      </text>
      <text x="294" y="114" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--muted)" fontFamily={FONT}>
        Manual
      </text>

      {/* Drop zone preview */}
      <rect
        x="54"
        y="150"
        width="292"
        height="100"
        rx="14"
        fill="var(--bg)"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
        strokeDasharray="6 5"
      />
      <circle cx="200" cy="186" r="18" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.4" />
      <path
        d="M200 193v-14M194 185l6-6 6 6"
        fill="none"
        stroke="var(--navy)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="200" y="224" textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ink)" fontFamily={FONT}>
        Scan a photo or switch to Manual
      </text>
    </svg>
  )
}

function ReviewPackageIllustration() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label="Reviewing scanned eggs with quantity, package size 12 eggs per carton, and expiration date before saving"
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />
      <rect
        x="34"
        y="24"
        width="332"
        height="252"
        rx="24"
        fill="var(--surface)"
        stroke="var(--border-strong)"
        strokeWidth="2.2"
      />
      <text x="58" y="58" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        Review before saving
      </text>
      <path d="M56 70H344" stroke="var(--border)" strokeWidth="1.4" />

      <rect x="54" y="88" width="292" height="114" rx="16" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
      <text x="74" y="116" fontSize="12.5" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        Large Eggs
      </text>
      <text x="74" y="136" fontSize="10" fill="var(--muted)" fontFamily={FONT}>
        1 carton · Package size: 12 eggs
      </text>
      <rect x="74" y="152" width="116" height="32" rx="9" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.2" />
      <text x="132" y="172" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--ink)" fontFamily={FONT}>
        12 eggs / carton
      </text>
      <rect x="202" y="152" width="124" height="32" rx="9" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.2" />
      <text x="264" y="172" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--muted)" fontFamily={FONT}>
        Expiry date
      </text>

      <rect x="218" y="218" width="128" height="38" rx="12" fill="var(--primary)" />
      <text x="282" y="241" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        Add all
      </text>
      <text x="58" y="241" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        Nothing saved until you confirm
      </text>
    </svg>
  )
}

function ManualEntryIllustration() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label="Adding an item manually with a food icon preview, quantity, unit, and optional package size"
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--primary-soft)" />
      <rect
        x="34"
        y="24"
        width="332"
        height="252"
        rx="24"
        fill="var(--surface)"
        stroke="var(--border-strong)"
        strokeWidth="2.2"
      />
      <text x="58" y="58" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        Manual entry
      </text>
      <path d="M56 70H344" stroke="var(--border)" strokeWidth="1.4" />

      <rect x="54" y="88" width="48" height="48" rx="14" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.4" />
      <circle cx="78" cy="112" r="12" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.3" />
      <rect x="114" y="96" width="232" height="36" rx="10" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
      <text x="128" y="118" fontSize="11" fontWeight="500" fill="var(--ink)" fontFamily={FONT}>
        Whole Milk
      </text>

      <rect x="54" y="152" width="138" height="36" rx="10" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
      <text x="68" y="174" fontSize="10.5" fill="var(--muted)" fontFamily={FONT}>
        1 bottle
      </text>
      <rect x="208" y="152" width="138" height="36" rx="10" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
      <text x="222" y="174" fontSize="10.5" fill="var(--muted)" fontFamily={FONT}>
        = 1 gallon
      </text>

      <rect x="196" y="214" width="150" height="38" rx="12" fill="var(--primary)" />
      <text x="271" y="237" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        Add to Inventory
      </text>
    </svg>
  )
}

const ADD_HOWTO_STEPS: HowToStep[] = [
  {
    id: 'method',
    title: 'Choose how to add',
    body: 'Pick Fridge / Cart to scan a photo, Receipt to read a grocery receipt, or Manual to type an item yourself.',
    illustration: <ChooseMethodIllustration />,
  },
  {
    id: 'review',
    title: 'Review before saving',
    body: 'Scans never save straight to your fridge. Fix names, quantities, package sizes (like 12 eggs per carton), or expiration dates first.',
    illustration: <ReviewPackageIllustration />,
  },
  {
    id: 'manual',
    title: 'Manual entry & smart units',
    body: 'Add optional package sizes so Consume and Recipes can do exact unit math. Leave the expiration date blank to estimate from USDA FoodKeeper.',
    illustration: <ManualEntryIllustration />,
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
      ariaLabel="Add items how-to guide"
      onClose={onClose}
    />
  )
}
