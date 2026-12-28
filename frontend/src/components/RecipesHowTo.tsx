import { useTranslation } from 'react-i18next'
import HowToTour, { type HowToStep } from './HowToTour'
import { RECIPES_HOWTO_STORAGE_KEY } from '../utils/howTo'

function TypeCravingIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('recipesHowTo.typeCravingAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--navy-soft)" />

      <rect x="32" y="26" width="336" height="248" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
      <text x="58" y="62" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('recipesHowTo.titleRecipes')}
      </text>

      {/* Prompt field */}
      <rect x="54" y="92" width="196" height="50" rx="14" fill="var(--bg)" stroke="var(--primary)" strokeWidth="2.4" />
      <clipPath id="fv-rh-type-clip">
        <rect className="fv-rh-type-reveal" x="68" y="102" width="104" height="34" />
      </clipPath>
      <g clipPath="url(#fv-rh-type-clip)">
        <text x="74" y="124" fontSize="14.5" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.examplePrompt')}
        </text>
      </g>
      <rect className="fv-rh-caret" x="154" y="108" width="2.2" height="22" rx="1.1" fill="var(--primary)" />

      {/* Generate button */}
      <rect x="258" y="92" width="88" height="50" rx="14" fill="var(--primary)" />
      <path d="M277 108l2.4 5.2 5.2 2.4-5.2 2.4-2.4 5.2-2.4-5.2-5.2-2.4 5.2-2.4Z" fill="var(--primary-ink)" />
      <text x="287" y="122" fontSize="10.5" fontWeight="600" fill="var(--primary-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('recipesHowTo.generate')}
      </text>

      <text x="56" y="174" fontSize="9.5" fontWeight="600" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('recipesHowTo.ideas')}
      </text>

      {/* Suggestion chips */}
      <g className="fv-rh-chip fv-rh-chip-1">
        <rect x="54" y="184" width="140" height="28" rx="14" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.3" />
        <text x="124" y="201.5" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--primary-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.chipQuickDinner')}
        </text>
      </g>
      <g className="fv-rh-chip fv-rh-chip-2">
        <rect x="202" y="184" width="144" height="28" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.3" />
        <text x="274" y="201.5" textAnchor="middle" fontSize="9.5" fontWeight="500" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.chipHighProtein')}
        </text>
      </g>
      <g className="fv-rh-chip fv-rh-chip-3">
        <rect x="54" y="220" width="160" height="28" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.3" />
        <text x="134" y="237.5" textAnchor="middle" fontSize="9.5" fontWeight="500" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.chipExpiring')}
        </text>
      </g>
      <g className="fv-rh-chip fv-rh-chip-4">
        <rect x="222" y="220" width="124" height="28" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.3" />
        <text x="284" y="237.5" textAnchor="middle" fontSize="9.5" fontWeight="500" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.chipBreakfast')}
        </text>
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M348 148v10M343 153h10" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function RecipeCardsIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('recipesHowTo.recipeCardsAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />

      {/* Card 1: Tomato pasta */}
      <g className="fv-rh-card fv-rh-card-1">
        <rect x="38" y="38" width="154" height="224" rx="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
        <rect x="48" y="48" width="134" height="104" rx="14" fill="var(--primary-soft)" />

        {/* Pasta bowl */}
        <ellipse cx="115" cy="104" rx="42" ry="9" fill="var(--food-milk)" stroke="var(--border-strong)" strokeWidth="1.4" />
        <path d="M76 98h78c0 22-17 38-39 38s-39-16-39-38Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M86 95c8-8 18-8 26 0s18 8 26 0 18-8 26 0" fill="none" stroke="var(--food-cheese)" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M88 102c8-7 17-7 25 0s17 7 25 0 17-7 25 0" fill="none" stroke="var(--food-juice)" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="106" cy="94" r="5" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="0.9" />
        <circle cx="127" cy="98" r="4.2" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="0.8" />
        <path d="M121 87c2.5-2.5 5.5-2.8 8-1-2 2.5-4.8 3-8 1Z" fill="var(--food-leaf)" />

        <text x="58" y="175" fontSize="11.5" fontWeight="600" fill="var(--navy)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.tomatoPasta')}
        </text>
        <circle cx="64" cy="189" r="4.5" fill="none" stroke="var(--muted)" strokeWidth="1.3" />
        <path d="M64 186.5v3l2 1.2" fill="none" stroke="var(--muted)" strokeWidth="1.2" strokeLinecap="round" />
        <text x="74" y="192" fontSize="9" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.minutes', { minutes: 20 })}
        </text>
        <text x="58" y="212" fontSize="9" fontWeight="600" fill="var(--green-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.haveMissing', { have: 5, missing: 0 })}
        </text>

        <rect x="50" y="222" width="130" height="28" rx="10" fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="1.4" />
        <path d="M62 231h9v13l-4.5-3.5-4.5 3.5Z" fill="none" stroke="var(--text)" strokeWidth="1.4" strokeLinejoin="round" />
        <text x="78" y="240" fontSize="9.5" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.save')}
        </text>
      </g>

      {/* Card 2: Garden salad */}
      <g className="fv-rh-card fv-rh-card-2">
        <rect x="208" y="38" width="154" height="224" rx="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
        <rect x="218" y="48" width="134" height="104" rx="14" fill="var(--urgent-soft)" />

        {/* Salad bowl */}
        <ellipse cx="285" cy="104" rx="42" ry="9" fill="var(--food-milk)" stroke="var(--border-strong)" strokeWidth="1.4" />
        <path d="M247 98h76c0 22-16 37-38 37s-38-15-38-37Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M257 97c0-11 8-19 17-20-1 10-5 17-17 20Z" fill="var(--food-leaf)" stroke="var(--food-broccoli-shade)" strokeWidth="1" strokeLinejoin="round" />
        <path d="M286 94c4-11 14-15 23-14-3 10-9 16-23 14Z" fill="var(--food-broccoli)" stroke="var(--food-broccoli-shade)" strokeWidth="1" strokeLinejoin="round" />
        <path d="M270 101c4-9 12-12 20-11-2 9-8 13-20 11Z" fill="var(--food-broccoli-shade)" opacity="0.85" />
        <circle cx="305" cy="94" r="7" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1" />
        <circle cx="268" cy="100" r="5.5" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1" />
        <ellipse cx="290" cy="101" rx="9" ry="5" fill="var(--food-egg)" stroke="var(--food-milk-shade)" strokeWidth="1" />
        <circle cx="290" cy="101" r="2.6" fill="var(--food-yolk)" />
        <rect x="276" y="88" width="8" height="4" rx="2" fill="var(--food-carrot)" transform="rotate(-24 280 90)" />
        <rect x="300" y="102" width="8" height="4" rx="2" fill="var(--food-carrot)" transform="rotate(18 304 104)" />

        <text x="228" y="175" fontSize="11.5" fontWeight="600" fill="var(--navy)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.gardenSalad')}
        </text>
        <circle cx="234" cy="189" r="4.5" fill="none" stroke="var(--muted)" strokeWidth="1.3" />
        <path d="M234 186.5v3l2 1.2" fill="none" stroke="var(--muted)" strokeWidth="1.2" strokeLinecap="round" />
        <text x="244" y="192" fontSize="9" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.minutes', { minutes: 15 })}
        </text>
        <text x="228" y="212" fontSize="9" fontWeight="600" fill="var(--green-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.haveMissing', { have: 7, missing: 1 })}
        </text>

        <rect x="220" y="222" width="130" height="28" rx="10" fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="1.4" />
        <path d="M232 231h9v13l-4.5-3.5-4.5 3.5Z" fill="none" stroke="var(--text)" strokeWidth="1.4" strokeLinejoin="round" />
        <text x="248" y="240" fontSize="9.5" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.save')}
        </text>
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M28 74v10M23 79h10" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <g className="fv-twinkle fv-twinkle-delay" opacity="0.85">
        <path d="M374 84v10M369 89h10" stroke="var(--green)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function TapSaveIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('recipesHowTo.tapSaveAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--primary-soft)" />

      {/* Recipe card */}
      <rect x="84" y="14" width="232" height="272" rx="22" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
      <rect x="98" y="28" width="204" height="104" rx="14" fill="var(--green-soft)" />

      {/* Pasta bowl */}
      <ellipse cx="200" cy="88" rx="56" ry="12" fill="var(--food-milk)" stroke="var(--border-strong)" strokeWidth="1.6" />
      <path d="M148 80h104c0 27-22 45-52 45s-52-18-52-45Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M160 76c10-11 24-11 34 0s24 11 34 0 24-11 34 0" fill="none" stroke="var(--food-cheese)" strokeWidth="5" strokeLinecap="round" />
      <path d="M162 84c10-9 22-9 32 0s22 9 32 0 22-9 32 0" fill="none" stroke="var(--food-juice)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="183" cy="79" r="7" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1" />
      <circle cx="216" cy="84" r="6" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1" />
      <circle cx="198" cy="89" r="4.5" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="0.9" />
      <path d="M201 70c3.5-3.5 8-3.8 11.5-1.2-2.8 3.3-6.8 4-11.5 1.2Z" fill="var(--food-leaf)" />
      <g className="fv-twinkle" opacity="0.7">
        <path d="M132 52v10M127 57h10" stroke="var(--primary)" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      <text x="102" y="160" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('recipesHowTo.tomatoPasta')}
      </text>
      <circle cx="108" cy="176" r="4.5" fill="none" stroke="var(--muted)" strokeWidth="1.3" />
      <path d="M108 173.5v3l2 1.2" fill="none" stroke="var(--muted)" strokeWidth="1.2" strokeLinecap="round" />
      <text x="118" y="179" fontSize="10" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('recipesHowTo.minutesMeal', { minutes: 20, meal: t('recipesHowTo.mealDinner') })}
      </text>
      <text x="102" y="198" fontSize="9.5" fontWeight="600" fill="var(--green-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('recipesHowTo.haveMissing', { have: 5, missing: 0 })}
      </text>

      {/* Initial Save button (fades away after tap) */}
      <g className="fv-rh-save-initial">
        <rect x="102" y="212" width="196" height="44" rx="14" fill="var(--primary)" />
        <path d="M177 226h10v15l-5-4-5 4Z" fill="none" stroke="var(--primary-ink)" strokeWidth="1.6" strokeLinejoin="round" />
        <text x="193" y="239" fontSize="12.5" fontWeight="600" fill="var(--primary-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.save')}
        </text>
      </g>

      {/* Saved button (final state) */}
      <g className="fv-rh-saved-btn">
        <rect x="102" y="212" width="196" height="44" rx="14" fill="var(--green)" />
        <path d="M177 226h10v15l-5-4-5 4Z" fill="var(--surface)" stroke="var(--surface)" strokeWidth="1.4" strokeLinejoin="round" />
        <text x="193" y="239" fontSize="12.5" fontWeight="600" fill="var(--surface)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.saved')}
        </text>
      </g>

      {/* Tap ripple */}
      <circle className="fv-rh-tap" cx="250" cy="234" r="25" fill="none" stroke="var(--green)" strokeWidth="2.4" />

      {/* Tapping finger */}
      <g transform="translate(250 232) rotate(-45)">
        <g className="fv-rh-finger">
          <rect x="-18" y="-10" width="36" height="90" rx="18" fill="var(--food-milk)" stroke="var(--border-strong)" strokeWidth="2.6" />
          <ellipse cx="0" cy="6" rx="8" ry="11" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.4" />
        </g>
      </g>

      {/* Saved notification */}
      <g className="fv-rh-toast">
        <rect x="252" y="14" width="86" height="28" rx="14" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.5" />
        <circle cx="268" cy="28" r="7" fill="var(--green)" />
        <path d="M264.8 28l2.1 2.2 4.4-4.6" fill="none" stroke="var(--surface)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <text x="280" y="32" fontSize="10" fontWeight="600" fill="var(--green-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('recipesHowTo.saved')}
        </text>
      </g>

      <g className="fv-twinkle fv-twinkle-delay" opacity="0.85">
        <path d="M52 240v10M47 245h10" stroke="var(--green)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

interface Props {
  onClose: () => void
}

export default function RecipesHowToTour({ onClose }: Props) {
  const { t } = useTranslation()
  const steps: HowToStep[] = [
    {
      id: 'craving',
      title: t('recipesHowTo.stepCravingTitle'),
      body: t('recipesHowTo.stepCravingBody'),
      illustration: <TypeCravingIllustration />,
    },
    {
      id: 'cards',
      title: t('recipesHowTo.stepCardsTitle'),
      body: t('recipesHowTo.stepCardsBody'),
      illustration: <RecipeCardsIllustration />,
    },
    {
      id: 'save',
      title: t('recipesHowTo.stepSaveTitle'),
      body: t('recipesHowTo.stepSaveBody'),
      illustration: <TapSaveIllustration />,
    },
  ]

  return (
    <HowToTour
      steps={steps}
      storageKey={RECIPES_HOWTO_STORAGE_KEY}
      ariaLabel={t('recipesHowTo.tourAria')}
      onClose={onClose}
    />
  )
}
