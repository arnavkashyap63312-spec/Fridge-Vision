import { useTranslation } from 'react-i18next'
import HowToTour, { type HowToStep } from './HowToTour'
import { SETTINGS_HOWTO_STORAGE_KEY } from '../utils/howTo'
import { getCategoryLabel } from '../utils/categories'

function ThemeSwitchIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('settingsHowTo.themeIllustrationAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--navy-soft)" />

      <rect x="30" y="30" width="340" height="240" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
      <text x="54" y="64" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('settingsHowTo.theme')}
      </text>

      {/* Segmented theme control */}
      <rect x="54" y="84" width="292" height="54" rx="15" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
      <rect className="fv-sh-theme-pill" x="249" y="89" width="92" height="44" rx="11" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.6" />

      {/* Light option */}
      <g>
        <circle cx="89" cy="111" r="3.8" fill="var(--primary)" />
        <g stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round">
          <path d="M89 102v3M89 117v3M80 111h3M95 111h3M83 105l2 2M93 115l2 2M95 105l-2 2M85 115l-2 2" />
        </g>
        <text x="106" y="114.5" fontSize="10.5" fontWeight="600" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('settingsHowTo.light')}
        </text>
      </g>

      {/* System option */}
      <g>
        <rect x="174" y="105" width="14" height="10" rx="2.5" fill="none" stroke="var(--muted)" strokeWidth="1.5" />
        <path d="M178 118h6M181 115v3" stroke="var(--muted)" strokeWidth="1.4" strokeLinecap="round" />
        <text x="193" y="114.5" fontSize="10.5" fontWeight="600" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('settingsHowTo.system')}
        </text>
      </g>

      {/* Dark option */}
      <g>
        <path d="M284 103a8 8 0 1 0 5 13 7 7 0 0 1-5-13Z" fill="var(--text)" />
        <text x="298" y="114.5" fontSize="10.5" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {t('settingsHowTo.dark')}
        </text>
      </g>

      {/* Light preview card */}
      <rect x="56" y="156" width="132" height="90" rx="14" fill="#FCFBF7" stroke="#D9DCD1" strokeWidth="1.6" />
      <circle cx="78" cy="178" r="9" fill="#F5E3D9" />
      <circle cx="78" cy="178" r="3.4" fill="#AEB99A" />
      <text x="94" y="182" fontSize="10" fontWeight="600" fill="#2E332A" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('settingsHowTo.light')}
      </text>
      <rect x="68" y="198" width="104" height="6" rx="3" fill="#D9DCD1" />
      <rect x="68" y="212" width="74" height="6" rx="3" fill="#EFECE3" />
      <rect x="68" y="226" width="42" height="12" rx="6" fill="#AEB99A" />

      {/* Dark preview card */}
      <rect x="212" y="156" width="132" height="90" rx="14" fill="#232720" stroke="#4A5243" strokeWidth="1.6" />
      <circle cx="234" cy="178" r="9" fill="#343A2F" />
      <path d="M238 173a6 6 0 1 0 3.5 10.5 5 5 0 0 1-3.5-10.5Z" fill="#E5C5B5" />
      <text x="250" y="182" fontSize="10" fontWeight="600" fill="#F2EFE7" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('settingsHowTo.dark')}
      </text>
      <rect x="224" y="198" width="104" height="6" rx="3" fill="#343A2F" />
      <rect x="224" y="212" width="74" height="6" rx="3" fill="#2B3027" />
      <rect x="224" y="226" width="42" height="12" rx="6" fill="#AEB99A" />
      <g fill="#E5C5B5" opacity="0.85">
        <circle cx="316" cy="172" r="1.4" />
        <circle cx="328" cy="184" r="1.1" />
        <circle cx="310" cy="188" r="1" />
      </g>

      {/* Swap indicator */}
      <g className="fv-sh-swap" style={{ transformOrigin: '200px 201px' }}>
        <circle cx="200" cy="201" r="14" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" />
        <path d="M194 198a8 8 0 0 1 12-2M206 193v5h-5M206 204a8 8 0 0 1-12 2M194 209v-5h5" fill="none" stroke="var(--primary)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M350 60v10M345 65h10" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function CategorySwitchesIllustration() {
  const { t } = useTranslation()
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-auto w-full"
      role="img"
      aria-label={t('settingsHowTo.categoriesIllustrationAria')}
    >
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />

      <rect x="36" y="26" width="328" height="248" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.2" />
      <text x="60" y="60" fontSize="12.5" fontWeight="600" fill="var(--navy)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
        {t('settings.categoriesShown', { active: 2, total: 3 })}
      </text>

      {/* Row 1: Dairy, on */}
      <g>
        <rect x="52" y="78" width="296" height="52" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.3" />
        <circle cx="80" cy="104" r="17" fill="var(--primary-soft)" />
        <path d="M73 100l7-6 7 6Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1" strokeLinejoin="round" />
        <rect x="73" y="100" width="14" height="15" rx="3" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.1" />
        <rect x="76.5" y="96" width="7" height="5" rx="1.5" fill="var(--food-cap)" />
        <text x="106" y="108.5" fontSize="12" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {getCategoryLabel('Dairy')}
        </text>
        <text x="148" y="108.5" fontSize="9.5" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          3
        </text>
        <rect x="284" y="91" width="48" height="26" rx="13" fill="var(--primary)" stroke="var(--primary)" strokeWidth="1.2" />
        <circle cx="318" cy="104" r="9" fill="var(--surface)" />
      </g>

      {/* Row 2: Produce, animates off -> on */}
      <g>
        <rect x="52" y="140" width="296" height="52" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.3" />
        <circle cx="80" cy="166" r="17" fill="var(--urgent-soft)" />
        <circle cx="80" cy="167" r="7.5" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.1" />
        <path d="M80 159v-3M80 159c-2-1.2-4-1.2-5.2 0 2 1.2 4 1.2 5.2 0Zm0 0c2-1.2 4-1.2 5.2 0-2 1.2-4 1.2-5.2 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="0.9" strokeLinecap="round" />
        <text x="106" y="170.5" fontSize="12" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {getCategoryLabel('Produce')}
        </text>
        <text x="160" y="170.5" fontSize="9.5" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          5
        </text>
        <rect x="284" y="153" width="48" height="26" rx="13" fill="var(--surface-subtle)" stroke="var(--line-strong)" strokeWidth="1.2" />
        <rect className="fv-sh-on-fill" x="284" y="153" width="48" height="26" rx="13" fill="var(--primary)" stroke="var(--primary)" strokeWidth="1.2" />
        <circle className="fv-sh-knob-on" cx="318" cy="166" r="9" fill="var(--surface)" />
        <circle className="fv-sh-tap" cx="308" cy="166" r="20" fill="none" stroke="var(--primary)" strokeWidth="2.2" />
      </g>

      {/* Row 3: Bakery, animates on -> off */}
      <g>
        <rect x="52" y="202" width="296" height="52" rx="14" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.3" />
        <circle cx="80" cy="228" r="17" fill="var(--green-soft)" />
        <path d="M70 228c0-7 4-11 10-11s10 4 10 11v5H70Z" fill="var(--food-cheese)" stroke="var(--food-cheese-shade)" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M75 225l5-3M80 232l5-3M85 225l-4-3" stroke="var(--food-cheese-shade)" strokeWidth="1" strokeLinecap="round" opacity="0.75" />
        <text x="106" y="232.5" fontSize="12" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          {getCategoryLabel('Bakery')}
        </text>
        <text x="154" y="232.5" fontSize="9.5" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">
          2
        </text>
        <rect x="284" y="215" width="48" height="26" rx="13" fill="var(--surface-subtle)" stroke="var(--line-strong)" strokeWidth="1.2" />
        <rect className="fv-sh-off-fill" x="284" y="215" width="48" height="26" rx="13" fill="var(--primary)" stroke="var(--primary)" strokeWidth="1.2" />
        <circle className="fv-sh-knob-off" cx="298" cy="228" r="9" fill="var(--surface)" />
      </g>

      <g className="fv-twinkle fv-twinkle-delay" opacity="0.85">
        <path d="M352 56v10M347 61h10" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

interface Props {
  onClose: () => void
}

export default function SettingsHowToTour({ onClose }: Props) {
  const { t } = useTranslation()
  const steps: HowToStep[] = [
    {
      id: 'theme',
      title: t('settingsHowTo.themeStepTitle'),
      body: t('settingsHowTo.themeStepBody'),
      illustration: <ThemeSwitchIllustration />,
    },
    {
      id: 'categories',
      title: t('settingsHowTo.categoriesStepTitle'),
      body: t('settingsHowTo.categoriesStepBody'),
      illustration: <CategorySwitchesIllustration />,
    },
  ]

  return (
    <HowToTour
      steps={steps}
      storageKey={SETTINGS_HOWTO_STORAGE_KEY}
      ariaLabel={t('settingsHowTo.ariaLabel')}
      onClose={onClose}
    />
  )
}
