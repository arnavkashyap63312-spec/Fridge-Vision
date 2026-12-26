import HowToTour, { type HowToStep } from './HowToTour'
import { ESTIMATE_HOWTO_STORAGE_KEY } from '../utils/howTo'

const FONT = 'Figtree, ui-sans-serif, system-ui, sans-serif'

function PickDatesIllustration() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label="Selecting undated fridge items and setting a bought or stored date using the Today shortcut"
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--peach)" />
      <rect
        x="34"
        y="22"
        width="332"
        height="252"
        rx="24"
        fill="var(--surface)"
        stroke="var(--border-strong)"
        strokeWidth="2.2"
      />
      <text x="58" y="54" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        Add bought or stored dates
      </text>
      <path d="M56 66H344" stroke="var(--border)" strokeWidth="1.4" />

      {/* Bulk bar */}
      <rect x="54" y="80" width="292" height="44" rx="12" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
      <rect x="68" y="94" width="16" height="16" rx="4" fill="var(--primary)" />
      <path d="M72 102l3 3 5-6" fill="none" stroke="var(--primary-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="92" y="106" fontSize="10.5" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        2 selected
      </text>
      <rect x="256" y="89" width="76" height="26" rx="13" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.3" />
      <text x="294" y="106" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--primary-soft-ink)" fontFamily={FONT}>
        Today
      </text>

      {/* Item row 1 */}
      <rect x="54" y="138" width="292" height="50" rx="14" fill="var(--surface)" stroke="var(--primary-border)" strokeWidth="1.5" />
      <rect x="68" y="155" width="16" height="16" rx="4" fill="var(--primary)" />
      <path d="M72 163l3 3 5-6" fill="none" stroke="var(--primary-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="96" y="160" fontSize="11.5" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        Whole Milk
      </text>
      <text x="96" y="175" fontSize="9" fill="var(--muted)" fontFamily={FONT}>
        1 gallon · no date yet
      </text>
      <rect x="234" y="150" width="98" height="26" rx="8" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.2" />
      <text x="283" y="167" textAnchor="middle" fontSize="9.5" fontWeight="500" fill="var(--ink)" fontFamily={FONT}>
        2026-12-25
      </text>

      {/* Item row 2 */}
      <rect x="54" y="200" width="292" height="50" rx="14" fill="var(--surface)" stroke="var(--primary-border)" strokeWidth="1.5" />
      <rect x="68" y="217" width="16" height="16" rx="4" fill="var(--primary)" />
      <path d="M72 225l3 3 5-6" fill="none" stroke="var(--primary-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="96" y="222" fontSize="11.5" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        Sourdough Bread
      </text>
      <text x="96" y="237" fontSize="9" fill="var(--muted)" fontFamily={FONT}>
        1 loaf · no date yet
      </text>
      <rect x="234" y="212" width="98" height="26" rx="8" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.2" />
      <text x="283" y="229" textAnchor="middle" fontSize="9.5" fontWeight="500" fill="var(--ink)" fontFamily={FONT}>
        2026-12-25
      </text>
    </svg>
  )
}

function EstimatePreviewIllustration() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label="Pressing Estimate to preview USDA FoodKeeper expiration dates without saving yet"
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />
      <rect
        x="34"
        y="22"
        width="332"
        height="252"
        rx="24"
        fill="var(--surface)"
        stroke="var(--border-strong)"
        strokeWidth="2.2"
      />
      <text x="58" y="54" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        Preview estimates
      </text>
      <path d="M56 66H344" stroke="var(--border)" strokeWidth="1.4" />

      <rect x="54" y="84" width="292" height="58" rx="14" fill="var(--bg)" stroke="var(--green-border)" strokeWidth="1.5" />
      <text x="72" y="109" fontSize="12" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        Whole Milk
      </text>
      <text x="72" y="126" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        Matched: Milk — plain or flavored
      </text>
      <rect x="242" y="99" width="90" height="26" rx="13" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.2" />
      <text x="287" y="116" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--green-soft-ink)" fontFamily={FONT}>
        Estimated
      </text>

      <rect x="54" y="156" width="292" height="58" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" strokeDasharray="5 4" />
      <text x="72" y="181" fontSize="12" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        Mystery Sauce
      </text>
      <text x="72" y="198" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        No confident FoodKeeper match
      </text>
      <rect x="242" y="171" width="90" height="26" rx="13" fill="var(--neutral-soft)" stroke="var(--neutral-border)" strokeWidth="1.2" />
      <text x="287" y="188" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--neutral-soft-ink)" fontFamily={FONT}>
        No date
      </text>

      <rect x="204" y="226" width="142" height="36" rx="12" fill="var(--primary)" />
      <text x="275" y="248" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        Estimate
      </text>
      <text x="58" y="248" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        Nothing saved yet
      </text>
    </svg>
  )
}

function ReviewSaveIllustration() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label="Adjusting or clearing an estimated date before pressing Save"
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--primary-soft)" />
      <rect
        x="34"
        y="22"
        width="332"
        height="252"
        rx="24"
        fill="var(--surface)"
        stroke="var(--border-strong)"
        strokeWidth="2.2"
      />
      <text x="58" y="54" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        Review, then save
      </text>
      <path d="M56 66H344" stroke="var(--border)" strokeWidth="1.4" />

      <rect x="54" y="88" width="292" height="68" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
      <text x="72" y="114" fontSize="12" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        Sourdough Bread
      </text>
      <text x="72" y="131" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        Edit or clear before saving
      </text>
      <rect x="206" y="106" width="96" height="30" rx="9" fill="var(--surface)" stroke="var(--primary)" strokeWidth="1.8" />
      <text x="254" y="125" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        2027-01-04
      </text>
      <circle cx="322" cy="121" r="12" fill="var(--surface-subtle)" />
      <path d="M318 117l8 8M326 117l-8 8" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" />

      <rect x="54" y="182" width="292" height="46" rx="14" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.5" />
      <circle cx="78" cy="205" r="10" fill="var(--green)" />
      <path d="M74 205l3 3 5-6" fill="none" stroke="var(--surface)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="98" y="209" fontSize="11" fontWeight="600" fill="var(--green-soft-ink)" fontFamily={FONT}>
        Only updates when you press Save
      </text>

      <rect x="236" y="238" width="110" height="28" rx="11" fill="var(--primary)" />
      <text x="291" y="256" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        Save dates
      </text>
    </svg>
  )
}

const ESTIMATE_HOWTO_STEPS: HowToStep[] = [
  {
    id: 'pick-dates',
    title: 'Add bought or stored dates',
    body: 'Only items without an expiration date appear here. Set dates one by one, or select several items and apply the same date (with a quick Today shortcut).',
    illustration: <PickDatesIllustration />,
  },
  {
    id: 'estimate',
    title: 'Press Estimate to preview',
    body: 'Nothing is calculated or saved until you press Estimate. Items without a confident USDA FoodKeeper match stay as “No date”.',
    illustration: <EstimatePreviewIllustration />,
  },
  {
    id: 'review-save',
    title: 'Review, adjust, then Save',
    body: 'Edit any estimated date or clear it back to “No date”. Your inventory only updates once you press Save.',
    illustration: <ReviewSaveIllustration />,
  },
]

interface Props {
  onClose: () => void
}

export default function EstimateHowToTour({ onClose }: Props) {
  return (
    <HowToTour
      steps={ESTIMATE_HOWTO_STEPS}
      storageKey={ESTIMATE_HOWTO_STORAGE_KEY}
      ariaLabel="Estimate dates how-to guide"
      onClose={onClose}
    />
  )
}
