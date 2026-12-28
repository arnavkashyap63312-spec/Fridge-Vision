import { useTranslation } from 'react-i18next'
import HowToTour, { type HowToStep } from './HowToTour'
import { ADD_HOWTO_STORAGE_KEY } from '../utils/howTo'

const FONT = 'Figtree, ui-sans-serif, system-ui, sans-serif'

function ChooseMethodIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('addHowTo.chooseMethodAria')}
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
        {t('addHowTo.illustrationAdd')}
      </text>
      <path d="M56 70H344" stroke="var(--border)" strokeWidth="1.4" />

      {/* Three-way segmented switch */}
      <rect x="54" y="88" width="292" height="44" rx="12" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
      <rect x="59" y="93" width="94" height="34" rx="9" fill="var(--primary)" />
      <text x="106" y="114" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        {t('addHowTo.methodFridgeCart')}
      </text>
      <text x="200" y="114" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--muted)" fontFamily={FONT}>
        {t('addHowTo.methodReceipt')}
      </text>
      <text x="294" y="114" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--muted)" fontFamily={FONT}>
        {t('addHowTo.methodManual')}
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
        {t('addHowTo.scanPhotoOrManual')}
      </text>
    </svg>
  )
}

function ReviewPackageIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('addHowTo.reviewPackageAria')}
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
        {t('addHowTo.reviewTitle')}
      </text>
      <path d="M56 70H344" stroke="var(--border)" strokeWidth="1.4" />

      <rect x="54" y="88" width="292" height="114" rx="16" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
      <text x="74" y="116" fontSize="12.5" fontWeight="600" fill="var(--ink)" fontFamily={FONT}>
        {t('addHowTo.largeEggs')}
      </text>
      <text x="74" y="136" fontSize="10" fill="var(--muted)" fontFamily={FONT}>
        {t('addHowTo.cartonPackageSize')}
      </text>
      <rect x="74" y="152" width="116" height="32" rx="9" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.2" />
      <text x="132" y="172" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--ink)" fontFamily={FONT}>
        {t('addHowTo.eggsPerCarton')}
      </text>
      <rect x="202" y="152" width="124" height="32" rx="9" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.2" />
      <text x="264" y="172" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--muted)" fontFamily={FONT}>
        {t('addHowTo.expiryDate')}
      </text>

      <rect x="218" y="218" width="128" height="38" rx="12" fill="var(--primary)" />
      <text x="282" y="241" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        {t('addHowTo.addAll')}
      </text>
      <text x="58" y="241" fontSize="9.5" fill="var(--muted)" fontFamily={FONT}>
        {t('addHowTo.nothingSavedUntilConfirm')}
      </text>
    </svg>
  )
}

function ManualEntryIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('addHowTo.manualEntryAria')}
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
        {t('addHowTo.manualEntryTitle')}
      </text>
      <path d="M56 70H344" stroke="var(--border)" strokeWidth="1.4" />

      <rect x="54" y="88" width="48" height="48" rx="14" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.4" />
      <circle cx="78" cy="112" r="12" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.3" />
      <rect x="114" y="96" width="232" height="36" rx="10" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
      <text x="128" y="118" fontSize="11" fontWeight="500" fill="var(--ink)" fontFamily={FONT}>
        {t('addHowTo.wholeMilk')}
      </text>

      <rect x="54" y="152" width="138" height="36" rx="10" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
      <text x="68" y="174" fontSize="10.5" fill="var(--muted)" fontFamily={FONT}>
        {t('addHowTo.oneBottle')}
      </text>
      <rect x="208" y="152" width="138" height="36" rx="10" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
      <text x="222" y="174" fontSize="10.5" fill="var(--muted)" fontFamily={FONT}>
        {t('addHowTo.equalsOneGallon')}
      </text>

      <rect x="196" y="214" width="150" height="38" rx="12" fill="var(--primary)" />
      <text x="271" y="237" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
        {t('addHowTo.addToInventory')}
      </text>
    </svg>
  )
}

interface Props {
  onClose: () => void
}

export default function AddHowToTour({ onClose }: Props) {
  const { t } = useTranslation()
  const steps: HowToStep[] = [
    {
      id: 'method',
      title: t('addHowTo.methodTitle'),
      body: t('addHowTo.methodBody'),
      illustration: <ChooseMethodIllustration />,
    },
    {
      id: 'review',
      title: t('addHowTo.reviewTitle'),
      body: t('addHowTo.reviewBody'),
      illustration: <ReviewPackageIllustration />,
    },
    {
      id: 'manual',
      title: t('addHowTo.manualTitle'),
      body: t('addHowTo.manualBody'),
      illustration: <ManualEntryIllustration />,
    },
  ]

  return (
    <HowToTour
      steps={steps}
      storageKey={ADD_HOWTO_STORAGE_KEY}
      ariaLabel={t('addHowTo.tourAriaLabel')}
      onClose={onClose}
    />
  )
}
