import { useTranslation } from 'react-i18next'
import HowToTour, { type HowToStep } from './HowToTour'
import { INVENTORY_HOWTO_STORAGE_KEY } from '../utils/howTo'

const DISPLAY_FONT = 'Bricolage Grotesque Variable, Figtree, ui-sans-serif, sans-serif'
const BODY_FONT = 'Figtree, ui-sans-serif, sans-serif'

function ExpirySortIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('inventoryHowTo.expiryIllustrationAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />

      <rect x="30" y="22" width="340" height="256" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
      <text x="52" y="55" fontSize="16" fontWeight="600" fill="var(--navy)" fontFamily={DISPLAY_FONT}>
        {t('inventoryHowTo.useTheseFirst')}
      </text>
      <text x="52" y="71" fontSize="10" fill="var(--muted)" fontFamily={BODY_FONT}>
        {t('inventoryHowTo.closestToExpiring')}
      </text>

      {/* Shelf depth and lip */}
      <rect x="42" y="248" width="316" height="9" rx="4.5" fill="var(--border)" opacity="0.4" />
      <rect x="40" y="250" width="320" height="3.5" rx="1.75" fill="var(--border-strong)" />

      {/* Tile 1: urgent/red */}
      <g className="fv-ih-row fv-ih-row-1">
        <rect x="44" y="88" width="94" height="158" rx="16" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
        <circle cx="91" cy="124" r="22" fill="var(--urgent-soft)" />
        <circle cx="91" cy="125" r="10" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.4" />
        <path d="M91 115v-4M91 115c-2.4-1.4-4.8-1.4-6.4 0 2.4 1.4 4.8 1.4 6.4 0Zm0 0c2.4-1.4 4.8-1.4 6.4 0-2.4 1.4-4.8 1.4-6.4 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="1.1" strokeLinecap="round" />
        <ellipse cx="87.5" cy="121.5" rx="2" ry="3.4" fill="var(--food-milk)" opacity="0.25" />
        <text x="91" y="167" textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--text)" fontFamily={DISPLAY_FONT}>
          {t('inventoryHowTo.itemTomato')}
        </text>
        <text x="91" y="181" textAnchor="middle" fontSize="9.5" fill="var(--muted)" fontFamily={BODY_FONT}>
          {t('inventoryHowTo.twoItems')}
        </text>
        <g className="fv-ih-badge fv-ih-badge-1">
          <rect x="54" y="203" width="74" height="21" rx="10.5" fill="var(--urgent-soft)" stroke="var(--urgent-border)" strokeWidth="1.3" />
          <circle cx="65" cy="213.5" r="2.8" fill="var(--urgent)" />
          <text x="72" y="217" fontSize="9" fontWeight="600" fill="var(--urgent-soft-ink)" fontFamily={BODY_FONT}>
            {t('inventoryHowTo.today')}
          </text>
        </g>
      </g>

      {/* Tile 2: soon/orange */}
      <g className="fv-ih-row fv-ih-row-2">
        <rect x="153" y="88" width="94" height="158" rx="16" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
        <circle cx="200" cy="124" r="22" fill="var(--primary-soft)" />
        <path d="M191 118l9-8 9 8Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.2" strokeLinejoin="round" />
        <rect x="191" y="118" width="18" height="21" rx="3" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.3" />
        <rect x="196" y="114" width="8" height="7" rx="2" fill="var(--food-cap)" />
        <rect x="195" y="127" width="10" height="5" rx="1.5" fill="var(--food-cap)" opacity="0.8" />
        <text x="200" y="167" textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--text)" fontFamily={DISPLAY_FONT}>
          {t('inventoryHowTo.itemMilk')}
        </text>
        <text x="200" y="181" textAnchor="middle" fontSize="9.5" fill="var(--muted)" fontFamily={BODY_FONT}>
          {t('inventoryHowTo.oneCarton')}
        </text>
        <g className="fv-ih-badge fv-ih-badge-2">
          <rect x="163" y="203" width="74" height="21" rx="10.5" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.3" />
          <circle cx="174" cy="213.5" r="2.8" fill="var(--primary)" />
          <text x="181" y="217" fontSize="9" fontWeight="600" fill="var(--primary-soft-ink)" fontFamily={BODY_FONT}>
            {t('inventoryHowTo.threeDaysLeft')}
          </text>
        </g>
      </g>

      {/* Tile 3: fresh/green */}
      <g className="fv-ih-row fv-ih-row-3">
        <rect x="262" y="88" width="94" height="158" rx="16" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.4" />
        <circle cx="309" cy="124" r="22" fill="var(--green-soft)" />
        <path d="M309 120c-5-.5-8.8 3.4-7.9 7.7.8 4.2 4.1 6.6 7.9 6.6s7.1-2.4 7.9-6.6c.9-4.3-2.9-8.2-7.9-7.7Z" fill="var(--food-apple)" stroke="var(--food-apple-shade)" strokeWidth="1.4" />
        <path d="M309 120c0-3.2.9-5.4 2.5-7.2" fill="none" stroke="var(--food-apple-shade)" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M311.5 114.5c2-2 4.3-2 5.8-.4-1.5 2-3.4 2.7-5.8.4Z" fill="var(--food-leaf)" />
        <text x="309" y="167" textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--text)" fontFamily={DISPLAY_FONT}>
          {t('inventoryHowTo.itemApple')}
        </text>
        <text x="309" y="181" textAnchor="middle" fontSize="9.5" fill="var(--muted)" fontFamily={BODY_FONT}>
          {t('inventoryHowTo.fourItems')}
        </text>
        <g className="fv-ih-badge fv-ih-badge-3">
          <rect x="272" y="203" width="74" height="21" rx="10.5" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.3" />
          <circle cx="283" cy="213.5" r="2.8" fill="var(--green)" />
          <text x="290" y="217" fontSize="9" fontWeight="600" fill="var(--green-soft-ink)" fontFamily={BODY_FONT}>
            {t('inventoryHowTo.twentyFourDaysLeft')}
          </text>
        </g>
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M352 58v10M347 63h10" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function ConsumeTapIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('inventoryHowTo.consumeIllustrationAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--primary-soft)" />

      <rect x="30" y="24" width="340" height="252" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
      <text x="54" y="56" fontSize="15" fontWeight="600" fill="var(--navy)" fontFamily={DISPLAY_FONT}>
        {t('inventoryHowTo.inventory')}
      </text>

      {/* Milk tile */}
      <rect x="44" y="88" width="102" height="156" rx="16" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
      <circle cx="95" cy="125" r="24" fill="var(--primary-soft)" />
      <path d="M85 118l10-9 10 9Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.3" strokeLinejoin="round" />
      <rect x="85" y="118" width="20" height="25" rx="4" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.3" />
      <rect x="91" y="113" width="8" height="7" rx="2" fill="var(--food-cap)" />
      <rect x="89" y="129" width="12" height="6" rx="2" fill="var(--food-cap)" opacity="0.82" />
      <text x="95" y="168" textAnchor="middle" fontSize="13.5" fontWeight="600" fill="var(--text)" fontFamily={DISPLAY_FONT}>
        {t('inventoryHowTo.itemMilk')}
      </text>
      <text x="95" y="182" textAnchor="middle" fontSize="10" fill="var(--muted)" fontFamily={BODY_FONT}>
        {t('inventoryHowTo.oneCarton')}
      </text>
      <rect x="55" y="200" width="80" height="21" rx="10.5" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.3" />
      <circle cx="66" cy="210.5" r="2.8" fill="var(--primary)" />
      <text x="73" y="214" fontSize="9" fontWeight="600" fill="var(--primary-soft-ink)" fontFamily={BODY_FONT}>
        {t('inventoryHowTo.threeDaysLeft')}
      </text>

      {/* Tile-to-sheet cue */}
      <path d="M156 164h12m-4-4 4 4-4 4" fill="none" stroke="var(--muted)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

      {/* Action sheet */}
      <rect x="176" y="82" width="176" height="172" rx="18" fill="var(--border)" opacity="0.35" />
      <rect x="172" y="76" width="176" height="172" rx="18" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" />

      <circle cx="194" cy="104" r="15" fill="var(--primary-soft)" />
      <path d="M188 100l6-5.5 6 5.5Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1" strokeLinejoin="round" />
      <rect x="188" y="100" width="12" height="15" rx="2.5" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1" />
      <rect x="191.5" y="97" width="5" height="4.5" rx="1.5" fill="var(--food-cap)" />
      <text x="216" y="102" fontSize="13.5" fontWeight="600" fill="var(--text)" fontFamily={DISPLAY_FONT}>
        {t('inventoryHowTo.itemMilk')}
      </text>
      <text x="216" y="116" fontSize="9.5" fill="var(--muted)" fontFamily={BODY_FONT}>
        {t('inventoryHowTo.oneCarton')}
      </text>
      <path d="M184 130h152" stroke="var(--border)" strokeWidth="1.3" />

      {/* Edit button */}
      <rect x="184" y="144" width="64" height="36" rx="11" fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="1.3" />
      <text x="216" y="166" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted)" fontFamily={BODY_FONT}>
        {t('common.edit')}
      </text>

      {/* Consume button */}
      <rect x="256" y="144" width="82" height="36" rx="11" fill="var(--green)" />
      <path d="M265 162l2.6 2.8 4.6-5.2" fill="none" stroke="var(--surface)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <text x="278" y="165.5" fontSize="10.5" fontWeight="600" fill="var(--surface)" fontFamily={BODY_FONT}>
        {t('inventoryHowTo.consume')}
      </text>

      {/* Tap ripple */}
      <circle className="fv-ih-tap" cx="330" cy="162" r="17" fill="none" stroke="var(--green)" strokeWidth="2.5" />

      {/* Consumed toast */}
      <g className="fv-ih-toast">
        <rect x="204" y="194" width="126" height="34" rx="17" fill="var(--surface)" stroke="var(--green-border)" strokeWidth="1.6" />
        <circle cx="224" cy="211" r="9.5" fill="var(--green)" />
        <path d="M219.8 211l2.8 2.8 4.9-5.4" fill="none" stroke="var(--surface)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <text x="239" y="215" fontSize="10.5" fontWeight="600" fill="var(--green-soft-ink)" fontFamily={BODY_FONT}>
          {t('inventoryHowTo.consumed')}
        </text>
      </g>

      {/* Tapping finger */}
      <g transform="translate(330 163) rotate(-52)">
        <g className="fv-ih-finger">
          <rect x="-13" y="-11" width="26" height="92" rx="13" fill="var(--food-milk)" stroke="var(--border-strong)" strokeWidth="2.4" />
          <ellipse cx="0" cy="7" rx="6.5" ry="9" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.3" />
          <path d="M-7.5 43q7.5 4 15 0" fill="none" stroke="var(--border-strong)" strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
        </g>
      </g>

      <g className="fv-twinkle fv-twinkle-delay" opacity="0.85">
        <path d="M352 58v10M347 63h10" stroke="var(--green)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

interface Props {
  onClose: () => void
}

export default function InventoryHowToTour({ onClose }: Props) {
  const { t } = useTranslation()
  const steps: HowToStep[] = [
    {
      id: 'expiry',
      title: t('inventoryHowTo.expiryTitle'),
      body: t('inventoryHowTo.expiryBody'),
      illustration: <ExpirySortIllustration />,
    },
    {
      id: 'consume',
      title: t('inventoryHowTo.consumeTitle'),
      body: t('inventoryHowTo.consumeBody'),
      illustration: <ConsumeTapIllustration />,
    },
  ]

  return (
    <HowToTour
      steps={steps}
      storageKey={INVENTORY_HOWTO_STORAGE_KEY}
      ariaLabel={t('inventoryHowTo.ariaLabel')}
      onClose={onClose}
    />
  )
}
