import { useTranslation } from 'react-i18next'
import HowToTour, { type HowToStep } from './HowToTour'
import { ESTIMATE_HOWTO_STORAGE_KEY } from '../utils/howTo'

const FONT = 'Figtree, ui-sans-serif, system-ui, sans-serif'

function PickDatesIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('estimateHowTo.pickDatesAria')}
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
        {t('estimateHowTo.pickDatesTitle')}
      </text>
      <path d="M56 66H344" stroke="var(--border)" strokeWidth="1.4" />

      {/* Bulk bar */}
      <rect x="54" y="80" width="292" height="44" rx="12" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
      <rect x="68" y="94" width="16" height="16" rx="4" fill="var(--primary)" />
      <path d="M72 102l3 3 5-6" fill="none" stroke="var(--primary-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="92" y="106" fontSize="10.5" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        {t('estimateHowTo.selectedCount', { n: 2 })}
      </text>
      <rect x="256" y="89" width="76" height="26" rx="13" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.3" />
      <text x="294" y="106" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--primary-soft-ink)" fontFamily={FONT}>
        {t('estimateHowTo.today')}
      </text>

      {/* Item row 1 */}
      <rect x="54" y="138" width="292" height="50" rx="14" fill="var(--surface)" stroke="var(--primary-border)" strokeWidth="1.5" />
      <rect x="68" y="155" width="16" height="16" rx="4" fill="var(--primary)" />
      <path d="M72 163l3 3 5-6" fill="none" stroke="var(--primary-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="96" y="160" fontSize="11.5" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        {t('estimateHowTo.wholeMilk')}
      </text>
      <text x="96" y="175" fontSize="9" fill="var(--muted)" fontFamily={FONT}>
        {t('estimateHowTo.oneGallonNoDate')}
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
        {t('estimateHowTo.sourdoughBread')}
      </text>
      <text x="96" y="237" fontSize="9" fill="var(--muted)" fontFamily={FONT}>
        {t('estimateHowTo.oneLoafNoDate')}
      </text>
      <rect x="234" y="212" width="98" height="26" rx="8" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.2" />
      <text x="283" y="229" textAnchor="middle" fontSize="9.5" fontWeight="500" fill="var(--ink)" fontFamily={FONT}>
        2026-12-25
      </text>
    </svg>
  )
}

function EstimatePreviewIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('estimateHowTo.estimatePreviewAria')}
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
        {t('estimateHowTo.previewEstimates')}
      </text>
      <path d="M56 66H344" stroke="var(--border)" strokeWidth="1.4" />

      <rect x="54" y="84" width="292" height="58" rx="14" fill="var(--bg)" stroke="var(--green-border)" strokeWidth="1.5" />
      <text x="72" y="109" fontSize="12" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        {t('estimateHowTo.wholeMilk')}
      </text>
      <text x="72" y="126" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        {t('estimateHowTo.matchedMilk')}
      </text>
      <rect x="242" y="99" width="90" height="26" rx="13" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.2" />
      <text x="287" y="116" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--green-soft-ink)" fontFamily={FONT}>
        {t('estimateHowTo.estimated')}
      </text>

      <rect x="54" y="156" width="292" height="58" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" strokeDasharray="5 4" />
      <text x="72" y="181" fontSize="12" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        {t('estimateHowTo.mysterySauce')}
      </text>
      <text x="72" y="198" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        {t('estimateHowTo.noConfidentMatch')}
      </text>
      <rect x="242" y="171" width="90" height="26" rx="13" fill="var(--neutral-soft)" stroke="var(--neutral-border)" strokeWidth="1.2" />
      <text x="287" y="188" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--neutral-soft-ink)" fontFamily={FONT}>
        {t('estimateHowTo.noDate')}
      </text>

      <rect x="204" y="226" width="142" height="36" rx="12" fill="var(--primary)" />
      <text x="275" y="248" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        {t('estimateHowTo.estimateButton')}
      </text>
      <text x="58" y="248" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        {t('estimateHowTo.nothingSavedYet')}
      </text>
    </svg>
  )
}

function ReviewSaveIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('estimateHowTo.reviewSaveAria')}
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
        {t('estimateHowTo.reviewThenSave')}
      </text>
      <path d="M56 66H344" stroke="var(--border)" strokeWidth="1.4" />

      <rect x="54" y="88" width="292" height="68" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
      <text x="72" y="114" fontSize="12" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        {t('estimateHowTo.sourdoughBread')}
      </text>
      <text x="72" y="131" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        {t('estimateHowTo.editOrClearBeforeSaving')}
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
        {t('estimateHowTo.onlyUpdatesOnSave')}
      </text>

      <rect x="236" y="238" width="110" height="28" rx="11" fill="var(--primary)" />
      <text x="291" y="256" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        {t('estimateHowTo.saveDates')}
      </text>
    </svg>
  )
}

interface Props {
  onClose: () => void
}

export default function EstimateHowToTour({ onClose }: Props) {
  const { t } = useTranslation()
  const steps: HowToStep[] = [
    {
      id: 'pick-dates',
      title: t('estimateHowTo.pickDatesTitle'),
      body: t('estimateHowTo.pickDatesBody'),
      illustration: <PickDatesIllustration />,
    },
    {
      id: 'estimate',
      title: t('estimateHowTo.estimateTitle'),
      body: t('estimateHowTo.estimateBody'),
      illustration: <EstimatePreviewIllustration />,
    },
    {
      id: 'review-save',
      title: t('estimateHowTo.reviewSaveTitle'),
      body: t('estimateHowTo.reviewSaveBody'),
      illustration: <ReviewSaveIllustration />,
    },
  ]

  return (
    <HowToTour
      steps={steps}
      storageKey={ESTIMATE_HOWTO_STORAGE_KEY}
      ariaLabel={t('estimateHowTo.tourAriaLabel')}
      onClose={onClose}
    />
  )
}
