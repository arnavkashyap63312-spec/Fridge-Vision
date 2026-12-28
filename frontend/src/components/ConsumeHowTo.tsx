import HowToTour, { type HowToStep } from './HowToTour'
import { CONSUME_HOWTO_STORAGE_KEY } from '../utils/howTo'
import { useTranslation } from 'react-i18next'

const FONT = 'Figtree, ui-sans-serif, system-ui, sans-serif'

function SayWhatYouAteIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('consumeHowTo.sayAria', {
        example: t('consumePage.exampleText'),
      })}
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
      <text x="58" y="55" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        {t('consumeHowTo.consume')}
      </text>
      <g className="fv-twinkle" opacity="0.85">
        <path d="M338 42v11M332.5 47.5h11" stroke="var(--primary)" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <path d="M56 68H344" stroke="var(--border)" strokeWidth="1.4" />

      {/* Text box with live typing */}
      <rect
        x="54"
        y="82"
        width="292"
        height="92"
        rx="14"
        fill="var(--bg)"
        stroke="var(--primary)"
        strokeWidth="2.4"
      />
      <clipPath id="fv-ch-typing-clip">
        <rect className="fv-ch-type-reveal" x="70" y="94" width="256" height="68" />
      </clipPath>
      <g
        clipPath="url(#fv-ch-typing-clip)"
        fontFamily={FONT}
        fontSize="12.5"
        fontWeight="500"
        fill="var(--text)"
      >
        <text x="70" y="113">{t('consumeHowTo.sayLine1')}</text>
        <text x="70" y="133">{t('consumeHowTo.sayLine2')}</text>
        <text x="70" y="153">{t('consumeHowTo.sayLine3')}</text>
      </g>
      <rect className="fv-ch-caret" x="126" y="139" width="2.2" height="17" rx="1.1" fill="var(--primary)" />

      {/* Match button */}
      <g className="fv-ch-confirm">
        <rect x="216" y="190" width="130" height="38" rx="13" fill="var(--primary)" />
        <path
          d="M236 201l2.3 4.6 4.6 2.3-4.6 2.3-2.3 4.6-2.3-4.6-4.6-2.3 4.6-2.3Z"
          fill="var(--primary-ink)"
        />
        <text x="249" y="213" fontSize="11.5" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
          {t('consumeHowTo.matchWithAI')}
        </text>
      </g>

      {/* Nothing saved yet hint */}
      <circle cx="63" cy="209" r="8.5" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.3" />
      <path
        d="M63 204.5v5l3 2"
        fill="none"
        stroke="var(--primary-soft-ink)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="78" y="206.5" fontSize="9.5" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        {t('consumeHowTo.nothingSavedYet')}
      </text>
      <text x="78" y="219.5" fontSize="8.5" fill="var(--muted)" fontFamily={FONT}>
        {t('consumeHowTo.youReviewFirst')}
      </text>

      <g className="fv-twinkle fv-twinkle-delay" opacity="0.8">
        <path d="M346 250v10M341 255h10" stroke="var(--green)" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function SmartMatchesIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('consumeHowTo.matchAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />

      <rect
        x="28"
        y="18"
        width="344"
        height="264"
        rx="24"
        fill="var(--surface)"
        stroke="var(--border-strong)"
        strokeWidth="2.2"
      />
      <text x="50" y="48" fontSize="13" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        {t('consumeHowTo.matchedToFridge')}
      </text>

      {/* Row 1: ready match with before/after */}
      <g className="fv-ch-row fv-ch-row-1">
        <rect
          x="46"
          y="60"
          width="308"
          height="56"
          rx="14"
          fill="var(--surface)"
          stroke="var(--primary-border)"
          strokeWidth="1.6"
        />
        <rect x="54" y="69" width="38" height="38" rx="11" fill="var(--primary-soft)" />
        <ellipse
          cx="68"
          cy="89"
          rx="7.5"
          ry="10"
          fill="var(--food-egg)"
          stroke="var(--food-milk-shade)"
          strokeWidth="1.2"
        />
        <ellipse
          cx="79"
          cy="87"
          rx="7.5"
          ry="10"
          fill="var(--food-egg)"
          stroke="var(--food-milk-shade)"
          strokeWidth="1.2"
        />
        <circle cx="66.5" cy="87.5" r="1.1" fill="var(--food-milk-shade)" opacity="0.6" />
        <text x="102" y="80" fontSize="11.5" fontWeight="600" fill="var(--text)" fontFamily={FONT}>
          {t('consumeHowTo.twoEggs')}
        </text>
        <text x="102" y="95" fontSize="9" fill="var(--muted)" fontFamily={FONT}>
          {t('consumeHowTo.organicEggs')}
        </text>
        <text
          x="344"
          y="84"
          textAnchor="end"
          fontSize="9.5"
          fontWeight="600"
          fill="var(--green-soft-ink)"
          fontFamily={FONT}
        >
          {t('consumeHowTo.itemsBeforeAfter')}
        </text>
        <text x="344" y="98" textAnchor="end" fontSize="8" fill="var(--muted)" fontFamily={FONT}>
          {t('consumeHowTo.beforeAfter')}
        </text>
      </g>

      {/* Row 2: vague amount asks instead of guessing */}
      <g className="fv-ch-row fv-ch-row-2">
        <rect
          x="46"
          y="124"
          width="308"
          height="64"
          rx="14"
          fill="var(--surface)"
          stroke="var(--soon-border)"
          strokeWidth="1.6"
        />
        <rect x="54" y="131" width="38" height="38" rx="11" fill="var(--soon-soft)" />
        <path
          d="M62 160l22-15v15Z"
          fill="var(--food-cheese)"
          stroke="var(--food-cheese-shade)"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle cx="74" cy="152" r="1.9" fill="var(--food-cheese-shade)" opacity="0.8" />
        <circle cx="80" cy="152" r="1.4" fill="var(--food-cheese-shade)" opacity="0.65" />
        <circle cx="70" cy="155" r="1.1" fill="var(--food-cheese-shade)" opacity="0.55" />
        <g className="fv-ch-pulse">
          <circle cx="89" cy="136" r="8" fill="var(--soon)" stroke="var(--surface)" strokeWidth="1.5" />
          <text
            x="89"
            y="139.5"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill="var(--surface)"
            fontFamily={FONT}
          >
            ?
          </text>
        </g>
        <text x="102" y="144" fontSize="11.5" fontWeight="600" fill="var(--text)" fontFamily={FONT}>
          {t('consumeHowTo.someCheese')}
        </text>
        <text x="102" y="158" fontSize="9" fill="var(--muted)" fontFamily={FONT}>
          {t('consumeHowTo.cheeseLeft')}
        </text>
        <text x="102" y="176" fontSize="9.5" fontWeight="600" fill="var(--soon-soft-ink)" fontFamily={FONT}>
          {t('consumeHowTo.howMuchDidYouEat')}
        </text>
        <text
          x="344"
          y="150"
          textAnchor="end"
          fontSize="8.5"
          fontWeight="600"
          fill="var(--soon-soft-ink)"
          fontFamily={FONT}
        >
          {t('consumeHowTo.asksFirst')}
        </text>
        <text x="344" y="163" textAnchor="end" fontSize="8" fill="var(--muted)" fontFamily={FONT}>
          {t('consumeHowTo.insteadOfGuessing')}
        </text>
      </g>

      {/* Row 3: not found */}
      <g className="fv-ch-row fv-ch-row-3">
        <rect
          x="46"
          y="196"
          width="308"
          height="68"
          rx="14"
          fill="var(--bg)"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <rect
          x="54"
          y="207"
          width="38"
          height="38"
          rx="11"
          fill="var(--surface)"
          stroke="var(--border-strong)"
          strokeWidth="1.3"
          strokeDasharray="4 3"
        />
        <path
          d="M61 227c1 7 5.5 11 12 11s11-4 12-11Z"
          fill="var(--food-milk)"
          stroke="var(--food-milk-shade)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="67" cy="224" r="3.2" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1" />
        <circle cx="73" cy="221.5" r="3.6" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1" />
        <circle cx="79" cy="224" r="3.1" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1" />
        <path d="M62 227h23" stroke="var(--food-milk-shade)" strokeWidth="1.1" />
        <text x="102" y="221" fontSize="11.5" fontWeight="600" fill="var(--text)" fontFamily={FONT}>
          {t('consumeHowTo.bowlOfRice')}
        </text>
        <text x="102" y="236" fontSize="9" fill="var(--muted)" fontFamily={FONT}>
          {t('consumeHowTo.notInYourFridge')}
        </text>
        <text x="102" y="250" fontSize="8.5" fill="var(--muted)" fontFamily={FONT}>
          {t('consumeHowTo.leftUnchanged')}
        </text>
        <g className="fv-ch-pop fv-ch-pop-3">
          <rect
            x="282"
            y="213"
            width="62"
            height="22"
            rx="11"
            fill="var(--neutral-soft)"
            stroke="var(--neutral-border)"
            strokeWidth="1.2"
          />
          <text
            x="313"
            y="227.5"
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill="var(--neutral-soft-ink)"
            fontFamily={FONT}
          >
            {t('consumeHowTo.notFound')}
          </text>
        </g>
        <text x="313" y="250" textAnchor="middle" fontSize="8" fill="var(--muted)" fontFamily={FONT}>
          {t('consumeHowTo.nothingChanged')}
        </text>
      </g>

      <g className="fv-twinkle" opacity="0.8">
        <path d="M16 110v10M11 115h10" stroke="var(--green)" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function ReviewConfirmIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('consumeHowTo.reviewAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--primary-soft)" />

      <rect
        x="28"
        y="16"
        width="344"
        height="268"
        rx="24"
        fill="var(--surface)"
        stroke="var(--border-strong)"
        strokeWidth="2.2"
      />
      <text x="50" y="46" fontSize="13" fontWeight="600" fill="var(--navy)" fontFamily={FONT}>
        {t('consumeHowTo.reviewThenConfirm')}
      </text>

      {/* Review row */}
      <g className="fv-ch-row fv-ch-row-1">
        <rect
          x="46"
          y="58"
          width="308"
          height="98"
          rx="16"
          fill="var(--bg)"
          stroke="var(--border)"
          strokeWidth="1.5"
        />
        <rect
          x="58"
          y="72"
          width="44"
          height="44"
          rx="12"
          fill="var(--primary-soft)"
          stroke="var(--primary-border)"
          strokeWidth="1.4"
        />
        <path
          d="M70 92l10-13 10 13Z"
          fill="var(--food-milk)"
          stroke="var(--food-milk-shade)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <rect
          x="70"
          y="91"
          width="20"
          height="22"
          rx="4"
          fill="var(--food-milk)"
          stroke="var(--food-milk-shade)"
          strokeWidth="1.5"
        />
        <rect x="76" y="86" width="8" height="6" rx="1.5" fill="var(--food-cap)" />
        <rect x="75" y="100" width="10" height="8" rx="2" fill="var(--food-cap)" opacity="0.85" />

        <text x="114" y="85" fontSize="12" fontWeight="600" fill="var(--text)" fontFamily={FONT}>
          {t('consumeHowTo.milk')}
        </text>
        <text x="114" y="99" fontSize="8.5" fill="var(--muted)" fontFamily={FONT}>
          {t('consumeHowTo.youSaidHalfMilk')}
        </text>

        <rect
          x="114"
          y="112"
          width="70"
          height="28"
          rx="14"
          fill="var(--surface-subtle)"
          stroke="var(--border)"
          strokeWidth="1.3"
        />
        <text
          x="149"
          y="129.5"
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="var(--muted)"
          fontFamily={FONT}
        >
          {t('consumeHowTo.twoGallons')}
        </text>
        <path
          d="M192 126h11M198 121l5 5-5 5"
          fill="none"
          stroke="var(--muted)"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="214"
          y="112"
          width="82"
          height="28"
          rx="14"
          fill="var(--green-soft)"
          stroke="var(--green-border)"
          strokeWidth="1.3"
        />
        <text
          x="255"
          y="129.5"
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="var(--green-soft-ink)"
          fontFamily={FONT}
        >
          {t('consumeHowTo.oneGallon')}
        </text>
        <g className="fv-ch-pop fv-ch-pop-2">
          <circle cx="322" cy="126" r="12" fill="var(--green)" />
          <path
            d="M316.5 126.2l3.6 3.6 6.6-7.4"
            fill="none"
            stroke="var(--surface)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>

      {/* Confirm button */}
      <g className="fv-ch-confirm">
        <rect x="46" y="176" width="136" height="42" rx="14" fill="var(--primary)" />
        <path
          d="M80 197.5l3.8 3.8 7-7.8"
          fill="none"
          stroke="var(--primary-ink)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="98" y="202" fontSize="12" fontWeight="600" fill="var(--primary-ink)" fontFamily={FONT}>
          {t('consumeHowTo.confirm')}
        </text>
      </g>

      {/* Cursor tap */}
      <circle
        className="fv-ch-tap"
        cx="152"
        cy="194"
        r="13"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2"
      />
      <g transform="translate(152 194)">
        <g className="fv-ch-finger">
          <path
            d="M0 0l0 21 5.4-4.8 4 8.8 3.8-1.7-3.8-8.4 7-.5Z"
            fill="var(--surface)"
            stroke="var(--navy)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>
      </g>

      {/* Updated + Undo bar */}
      <g className="fv-ch-toast">
        <rect
          x="46"
          y="232"
          width="308"
          height="42"
          rx="14"
          fill="var(--green-soft)"
          stroke="var(--green-border)"
          strokeWidth="1.5"
        />
        <circle cx="68" cy="253" r="10" fill="var(--green)" />
        <path
          d="M63.5 253.2l3 3 5.5-6.2"
          fill="none"
          stroke="var(--surface)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="86" y="250.5" fontSize="10.5" fontWeight="600" fill="var(--green-soft-ink)" fontFamily={FONT}>
          {t('consumeHowTo.inventoryUpdated')}
        </text>
        <text x="86" y="263.5" fontSize="8.5" fill="var(--green-soft-ink)" opacity="0.82" fontFamily={FONT}>
          {t('consumeHowTo.undoStays')}
        </text>
        <rect
          x="274"
          y="240"
          width="66"
          height="26"
          rx="13"
          fill="var(--surface)"
          stroke="var(--green-border)"
          strokeWidth="1.3"
        />
        <path
          d="M289 250l-5 4 5 4M284 254h11a4 4 0 0 0 0-8h-2"
          fill="none"
          stroke="var(--green-soft-ink)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="304" y="257.5" fontSize="10" fontWeight="600" fill="var(--green-soft-ink)" fontFamily={FONT}>
          {t('consumeHowTo.undo')}
        </text>
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M352 226v11M346.5 231.5h11" stroke="var(--primary)" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  )
}

interface Props {
  onClose: () => void
}

export default function ConsumeHowToTour({ onClose }: Props) {
  const { t } = useTranslation()
  const steps: HowToStep[] = [
    {
      id: 'say',
      title: t('consumeHowTo.sayTitle'),
      body: t('consumeHowTo.sayBody', { example: t('consumePage.exampleText') }),
      illustration: <SayWhatYouAteIllustration />,
    },
    {
      id: 'match',
      title: t('consumeHowTo.matchTitle'),
      body: t('consumeHowTo.matchBody'),
      illustration: <SmartMatchesIllustration />,
    },
    {
      id: 'confirm',
      title: t('consumeHowTo.reviewThenConfirm'),
      body: t('consumeHowTo.confirmBody'),
      illustration: <ReviewConfirmIllustration />,
    },
  ]
  return (
    <HowToTour
      steps={steps}
      storageKey={CONSUME_HOWTO_STORAGE_KEY}
      ariaLabel={t('consumeHowTo.ariaLabel')}
      onClose={onClose}
    />
  )
}
