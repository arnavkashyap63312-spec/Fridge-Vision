import { useTranslation } from 'react-i18next'
import HowToTour, { type HowToStep } from './HowToTour'
import { SCAN_HOWTO_STORAGE_KEY } from '../utils/howTo'

function PhoneInFrontIllustration() {
  const { t } = useTranslation()
  return (
    <svg viewBox="0 0 400 300" className="h-auto w-full" role="img" aria-label={t('scanHowTo.phoneAria')}>
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />

      {/* Open fridge door */}
      <path d="M18 36L78 46V272L18 282Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M25 47L72 55V264L25 272Z" fill="none" stroke="var(--border)" strokeWidth="1.4" opacity="0.7" />
      <path d="M28 150L73 156V178L28 172Z" fill="var(--border)" opacity="0.22" />
      <rect x="48" y="112" width="11" height="6" rx="2" fill="var(--food-juice-shade)" />
      <rect x="46" y="118" width="15" height="12" rx="3" fill="var(--food-juice)" stroke="var(--food-juice-shade)" strokeWidth="1.1" />
      <rect x="44" y="130" width="19" height="38" rx="4" fill="var(--food-juice)" stroke="var(--food-juice-shade)" strokeWidth="1.2" />
      <rect x="44" y="142" width="19" height="11" fill="var(--food-milk)" opacity="0.9" />
      <path d="M28 160L73 166V177L28 171Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="48" y="210" width="17" height="10" rx="4" fill="var(--food-cheese)" stroke="var(--food-cheese-shade)" strokeWidth="1.1" />
      <rect x="46" y="219" width="21" height="30" rx="5" fill="var(--food-berry)" stroke="var(--food-strawberry-shade)" strokeWidth="1.3" />
      <rect x="50" y="228" width="13" height="10" rx="2" fill="var(--food-milk)" opacity="0.9" />
      <path d="M28 252L73 246V258L28 265Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinejoin="round" />

      {/* Fridge body */}
      <rect x="78" y="28" width="148" height="252" rx="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" />
      <rect x="88" y="38" width="128" height="36" rx="10" fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
      <rect x="196" y="48" width="5" height="16" rx="2.5" fill="var(--border-strong)" />
      <rect x="90" y="80" width="124" height="188" rx="10" fill="var(--food-fridge-interior)" />
      <rect className="fv-ht-glow" x="90" y="80" width="124" height="188" rx="10" fill="var(--food-warm-light)" />
      <rect x="128" y="84" width="48" height="4" rx="2" fill="var(--surface)" />

      {/* Shelves */}
      <rect x="94" y="142" width="116" height="4" rx="2" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="0.8" />
      <rect x="94" y="200" width="116" height="4" rx="2" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="0.8" />
      <rect x="94" y="252" width="116" height="4" rx="2" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="0.8" />

      {/* Top shelf food */}
      <rect x="102" y="108" width="18" height="30" rx="3" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.2" />
      <path d="M102 110l9-8 9 8Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.1" strokeLinejoin="round" />
      <rect x="106" y="116" width="10" height="8" rx="2" fill="var(--food-cap)" />
      <rect x="128" y="105" width="5" height="4" rx="1" fill="var(--food-juice-shade)" />
      <rect x="125" y="109" width="11" height="8" rx="2" fill="var(--food-juice)" stroke="var(--food-juice-shade)" strokeWidth="1" />
      <rect x="123" y="116" width="15" height="22" rx="3" fill="var(--food-juice)" stroke="var(--food-juice-shade)" strokeWidth="1.1" />
      <circle cx="130.5" cy="126" r="4" fill="var(--food-milk)" />
      <circle cx="130.5" cy="126" r="2.2" fill="var(--food-juice)" />
      <path d="M146 121h17l-1.6 14a2 2 0 0 1-2 1.7h-9.8a2 2 0 0 1-2-1.7Z" fill="var(--food-yogurt)" stroke="var(--food-berry)" strokeWidth="1.2" />
      <rect x="144" y="117" width="21" height="5" rx="2.5" fill="var(--food-berry)" />
      <circle cx="154.5" cy="130" r="2.6" fill="var(--food-berry)" opacity="0.85" />
      <path d="M174 138l20-19v19Z" fill="var(--food-cheese)" stroke="var(--food-cheese-shade)" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="188" cy="130" r="1.8" fill="var(--food-cheese-shade)" opacity="0.8" />
      <circle cx="196" cy="127" r="1.3" fill="var(--food-cheese-shade)" opacity="0.65" />

      {/* Middle shelf food */}
      <path d="M104 198v-11" stroke="var(--food-broccoli-shade)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="187" r="5.5" fill="var(--food-broccoli)" />
      <circle cx="105" cy="183" r="6" fill="var(--food-broccoli)" />
      <circle cx="110" cy="187" r="5" fill="var(--food-broccoli)" />
      <circle cx="105" cy="191" r="5" fill="var(--food-broccoli)" />
      <circle cx="122" cy="190" r="10" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.2" />
      <path d="M122 180v-4M122 180c-2.5-1.5-5-1.5-6.5 0 2.5 1.5 5 1.5 6.5 0Zm0 0c2.5-1.5 5-1.5 6.5 0-2.5 1.5-5 1.5-6.5 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="1" strokeLinecap="round" />
      <ellipse cx="119" cy="187" rx="2" ry="3.5" fill="var(--food-milk)" opacity="0.25" />
      <rect x="140" y="188" width="27" height="8" rx="3" fill="var(--food-milk-shade)" />
      <ellipse cx="148" cy="184" rx="5" ry="8" fill="var(--food-egg)" stroke="var(--food-milk-shade)" strokeWidth="1.1" />
      <ellipse cx="159" cy="184" rx="5" ry="8" fill="var(--food-egg)" stroke="var(--food-milk-shade)" strokeWidth="1.1" />
      <ellipse cx="147" cy="180" rx="1.4" ry="2.2" fill="var(--food-milk)" opacity="0.9" />
      <path d="M177 198c0-8 1-15 5-20 4 5 5 12 5 20Z" fill="var(--food-broccoli)" stroke="var(--food-broccoli-shade)" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M188 198c1-7 4-12 8-15 2 5 0 11-4 15Z" fill="var(--food-leaf)" stroke="var(--food-broccoli-shade)" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M182 186c0-5 1-9 2-12" fill="none" stroke="var(--food-milk)" strokeWidth="1" strokeLinecap="round" opacity="0.45" />

      {/* Bottom shelf food */}
      <path d="M100 216c-3-2-5-5-7-7 2 5 3 7 8 9ZM103 216c0-4 2-7 5-9 1 4-1 7-4 10ZM112 215c1-3 3-5 6-6-1 4-3 6-6 7Z" fill="var(--food-carrot-top)" />
      <path d="M103 216l9 1-3.5 27-1.5 3.5-1.5-3.5Z" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M105 226l4 .3M104 236l3.5 .3" stroke="var(--food-carrot-shade)" strokeWidth="1" strokeLinecap="round" opacity="0.65" />
      <path d="M133 231c-5-.5-9 3-8 7.5.8 4 4.2 6.5 8 6.5s7.2-2.5 8-6.5c1-4.5-3-8-8-7.5Z" fill="var(--food-apple)" stroke="var(--food-apple-shade)" strokeWidth="1.2" />
      <path d="M133 231c0-3 1-5 2.5-7" fill="none" stroke="var(--food-apple-shade)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M135 226c2-2 4-2 5.5-.5-1.5 2-3.5 2.5-5.5.5Z" fill="var(--food-leaf)" />
      <ellipse cx="129.5" cy="237" rx="1.8" ry="3.5" fill="var(--food-milk)" opacity="0.22" />
      <path d="M157 250v-14" stroke="var(--food-broccoli-shade)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="152" cy="235" r="6" fill="var(--food-broccoli)" />
      <circle cx="158" cy="230" r="6.5" fill="var(--food-broccoli)" />
      <circle cx="164" cy="235" r="5.5" fill="var(--food-broccoli)" />
      <circle cx="158" cy="240" r="5.5" fill="var(--food-broccoli)" />
      <circle cx="155" cy="227" r="1.8" fill="var(--food-broccoli-shade)" opacity="0.5" />
      <circle cx="161" cy="237" r="1.6" fill="var(--food-broccoli-shade)" opacity="0.45" />
      <circle cx="181" cy="241" r="9" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.2" />
      <circle cx="181" cy="241" r="3.8" fill="var(--food-carrot-shade)" opacity="0.4" />

      {/* Flash beam and burst */}
      <g className="fv-ht-beam">
        <path d="M206 68L104 92V238L206 208Z" fill="var(--food-warm-light)" />
      </g>
      <g transform="translate(190 62)">
        <g className="fv-ht-flash">
          <circle r="20" fill="var(--food-warm-light)" opacity="0.55" />
          <path d="M0-19 5-6 18-10 8 0 18 10 5 6 0 19-5 6-18 10-8 0-18-10-5-6Z" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" />
          <circle r="4.5" fill="var(--primary)" />
        </g>
      </g>

      {/* Phone sliding into place */}
      <g className="fv-ht-phone">
        <rect x="206" y="46" width="108" height="194" rx="27" fill="var(--surface)" stroke="var(--navy)" strokeWidth="2.5" />
        <rect x="216" y="72" width="88" height="142" rx="17" fill="var(--bg)" stroke="var(--border)" strokeWidth="2" />
        <rect x="254" y="58" width="28" height="5" rx="2.5" fill="var(--navy)" opacity="0.55" />

        {/* Camera preview */}
        <rect x="224" y="86" width="72" height="76" rx="12" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.5" />
        <rect x="238" y="96" width="36" height="54" rx="8" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.6" />
        <rect x="243" y="112" width="26" height="33" rx="4" fill="var(--food-fridge-interior)" />
        <rect x="243" y="123" width="26" height="2" rx="1" fill="var(--surface)" opacity="0.8" />
        <rect x="243" y="134" width="26" height="2" rx="1" fill="var(--surface)" opacity="0.8" />
        <rect x="249" y="116" width="5" height="9" rx="1.5" fill="var(--food-milk)" />
        <circle cx="258" cy="119" r="3.2" fill="var(--food-tomato)" />
        <circle cx="249" cy="131" r="4" fill="var(--food-broccoli)" />
        <circle cx="263" cy="141" r="3.6" fill="var(--food-carrot)" />
        <g fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round">
          <path d="M232 98v-6h6M288 92h6v6M294 150v6h-6M238 156h-6v-6" />
        </g>
        <g className="fv-ht-badge">
          <circle cx="281" cy="148" r="8" fill="var(--green)" stroke="var(--surface)" strokeWidth="1.5" />
          <path d="M277.7 148l2.1 2.2 4.4-4.6" fill="none" stroke="var(--surface)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <rect x="226" y="174" width="42" height="5" rx="2.5" fill="var(--border-strong)" />
        <rect x="226" y="184" width="60" height="4" rx="2" fill="var(--border)" />
        <rect x="222" y="196" width="76" height="16" rx="8" fill="var(--primary-soft)" stroke="var(--primary-border)" strokeWidth="1.2" />
        <circle cx="232" cy="204" r="3.2" fill="var(--green)" />
        <rect x="239" y="201.5" width="38" height="4" rx="2" fill="var(--primary-soft-ink)" opacity="0.72" />
        <rect x="254" y="222" width="12" height="4" rx="2" fill="var(--navy)" opacity="0.3" />
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M352 56v12M346 62h12" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="fv-twinkle fv-twinkle-delay" opacity="0.8">
        <path d="M348 232v10M343 237h10" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function ScanPassIllustration() {
  const { t } = useTranslation()
  return (
    <svg viewBox="0 0 400 300" className="h-auto w-full" role="img" aria-label={t('scanHowTo.scanPassAria')}>
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--green-soft)" />

      {/* Open fridge door */}
      <path d="M14 36L74 46V272L14 282Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M21 47L68 55V264L21 272Z" fill="none" stroke="var(--border)" strokeWidth="1.4" opacity="0.7" />
      <path d="M24 150L69 156V178L24 172Z" fill="var(--border)" opacity="0.22" />
      <rect x="43" y="118" width="15" height="44" rx="4" fill="var(--food-juice)" stroke="var(--food-juice-shade)" strokeWidth="1.2" />
      <rect x="43" y="132" width="15" height="11" fill="var(--food-milk)" opacity="0.9" />
      <rect x="40" y="117" width="10" height="7" rx="2" fill="var(--food-juice-shade)" />
      <path d="M24 160L69 166V177L24 171Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="43" y="222" width="19" height="28" rx="5" fill="var(--food-berry)" stroke="var(--food-strawberry-shade)" strokeWidth="1.3" />
      <rect x="47" y="230" width="11" height="9" rx="2" fill="var(--food-milk)" opacity="0.9" />
      <path d="M24 252L69 246V258L24 265Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinejoin="round" />

      {/* Fridge body */}
      <rect x="74" y="28" width="170" height="252" rx="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" />
      <rect x="84" y="38" width="150" height="32" rx="10" fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
      <rect x="214" y="48" width="5" height="14" rx="2.5" fill="var(--border-strong)" />
      <rect x="86" y="80" width="146" height="188" rx="10" fill="var(--food-fridge-interior)" />
      <rect className="fv-ht-glow" x="86" y="80" width="146" height="188" rx="10" fill="var(--food-warm-light)" />
      <rect x="136" y="84" width="46" height="4" rx="2" fill="var(--surface)" />

      {/* Shelves */}
      <rect x="90" y="148" width="138" height="4" rx="2" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="0.8" />
      <rect x="90" y="206" width="138" height="4" rx="2" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="0.8" />
      <rect x="90" y="258" width="138" height="4" rx="2" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="0.8" />

      {/* Top shelf food */}
      <rect x="98" y="112" width="19" height="32" rx="3" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.2" />
      <path d="M98 114l9.5-8 9.5 8Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1.1" strokeLinejoin="round" />
      <rect x="102" y="121" width="10" height="9" rx="2" fill="var(--food-cap)" />
      <path d="M140 115l30-16v16Z" fill="var(--food-cheese)" stroke="var(--food-cheese-shade)" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="158" cy="108" r="1.7" fill="var(--food-cheese-shade)" opacity="0.75" />
      <circle cx="163" cy="107" r="1.3" fill="var(--food-cheese-shade)" opacity="0.6" />
      <path d="M186 126h17l-1.6 18a2 2 0 0 1-2 1.7h-9.8a2 2 0 0 1-2-1.7Z" fill="var(--food-yogurt)" stroke="var(--food-berry)" strokeWidth="1.2" />
      <rect x="184" y="122" width="21" height="5" rx="2.5" fill="var(--food-berry)" />
      <circle cx="194.5" cy="137" r="2.8" fill="var(--food-berry)" opacity="0.85" />
      <circle cx="216" cy="126" r="8" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.2" />
      <path d="M216 117v-3M216 117c-2-1.5-4-1.5-5.5 0 2 1.5 4 1.5 5.5 0Zm0 0c2-1.5 4-1.5 5.5 0-2 1.5-4 1.5-5.5 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="1" strokeLinecap="round" />

      {/* Middle shelf food */}
      <path d="M106 204v-12" stroke="var(--food-broccoli-shade)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="101" cy="192" r="6" fill="var(--food-broccoli)" />
      <circle cx="107" cy="187" r="6.5" fill="var(--food-broccoli)" />
      <circle cx="113" cy="192" r="5.5" fill="var(--food-broccoli)" />
      <circle cx="107" cy="196" r="5.5" fill="var(--food-broccoli)" />
      <circle cx="130" cy="196" r="10.5" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.2" />
      <path d="M130 185v-4M130 185c-2.5-1.5-5-1.5-6.5 0 2.5 1.5 5 1.5 6.5 0Zm0 0c2.5-1.5 5-1.5 6.5 0-2.5 1.5-5 1.5-6.5 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="1" strokeLinecap="round" />
      <ellipse cx="127" cy="193" rx="2" ry="3.5" fill="var(--food-milk)" opacity="0.25" />
      <rect x="150" y="194" width="28" height="8" rx="3" fill="var(--food-milk-shade)" />
      <ellipse cx="158" cy="190" rx="5" ry="8" fill="var(--food-egg)" stroke="var(--food-milk-shade)" strokeWidth="1.1" />
      <ellipse cx="170" cy="190" rx="5" ry="8" fill="var(--food-egg)" stroke="var(--food-milk-shade)" strokeWidth="1.1" />
      <ellipse cx="157" cy="186" rx="1.4" ry="2.2" fill="var(--food-milk)" opacity="0.9" />
      <path d="M190 204c0-9 2-16 7-21 5 5 7 12 7 21Z" fill="var(--food-leaf)" stroke="var(--food-broccoli-shade)" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M194 204c0-8 1-14 3-18" fill="none" stroke="var(--food-milk)" strokeWidth="1" strokeLinecap="round" opacity="0.45" />
      <circle cx="216" cy="196" r="8" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.2" />
      <circle cx="216" cy="196" r="3" fill="var(--food-carrot-shade)" opacity="0.4" />

      {/* Bottom shelf food */}
      <path d="M103 221c-3-2-5-5-7-7 2 5 3 7 8 9ZM106 221c0-4 2-7 5-9 1 4-1 7-4 10ZM115 220c1-3 3-5 6-6-1 4-3 6-6 7Z" fill="var(--food-carrot-top)" />
      <path d="M106 221l9 1-3.5 27-1.5 3.5-1.5-3.5Z" fill="var(--food-carrot)" stroke="var(--food-carrot-shade)" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M108 231l4 .3M107 241l3.5 .3" stroke="var(--food-carrot-shade)" strokeWidth="1" strokeLinecap="round" opacity="0.65" />
      <path d="M136 236c-5-.5-9 3-8 7.5.8 4 4.2 6.5 8 6.5s7.2-2.5 8-6.5c1-4.5-3-8-8-7.5Z" fill="var(--food-apple)" stroke="var(--food-apple-shade)" strokeWidth="1.2" />
      <path d="M136 236c0-3 1-5 2.5-7" fill="none" stroke="var(--food-apple-shade)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M138 231c2-2 4-2 5.5-.5-1.5 2-3.5 2.5-5.5.5Z" fill="var(--food-leaf)" />
      <path d="M164 256v-15" stroke="var(--food-broccoli-shade)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="159" cy="240" r="6.5" fill="var(--food-broccoli)" />
      <circle cx="165" cy="235" r="7" fill="var(--food-broccoli)" />
      <circle cx="172" cy="240" r="6" fill="var(--food-broccoli)" />
      <circle cx="165" cy="246" r="6" fill="var(--food-broccoli)" />
      <circle cx="162" cy="232" r="2" fill="var(--food-broccoli-shade)" opacity="0.5" />
      <circle cx="168" cy="242" r="1.7" fill="var(--food-broccoli-shade)" opacity="0.45" />
      <circle cx="190" cy="242" r="11" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.2" />
      <path d="M190 231v-4M190 231c-2.5-1.5-5-1.5-6.5 0 2.5 1.5 5 1.5 6.5 0Zm0 0c2.5-1.5 5-1.5 6.5 0-2.5 1.5-5 1.5-6.5 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="1" strokeLinecap="round" />
      <circle cx="213" cy="246" r="9" fill="var(--food-strawberry)" stroke="var(--food-strawberry-shade)" strokeWidth="1.2" />
      <path d="M207 239l6-3 6 3-6 2Z" fill="var(--food-leaf)" />
      <circle cx="210" cy="247" r="1" fill="var(--food-seed)" />
      <circle cx="215" cy="245" r="1" fill="var(--food-seed)" />
      <circle cx="213" cy="251" r="1" fill="var(--food-seed)" />

      {/* Scan frame + moving scan line */}
      <g fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" opacity="0.88">
        <path d="M96 104V94h12M222 94h12v10M234 250v12h-12M108 262H96v-12" />
      </g>
      <g className="fv-ht-scan">
        <rect x="88" y="84" width="142" height="18" rx="9" fill="var(--primary)" opacity="0.16" />
        <rect x="88" y="91" width="142" height="4" rx="2" fill="var(--primary)" />
      </g>

      {/* Detected item labels + leaders */}
      <g className="fv-ht-link fv-ht-link-1" fill="none" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="3 4" strokeLinecap="round">
        <path d="M278 73C252 73 240 98 224 112C216 119 212 126 206 132" />
        <circle cx="205" cy="133" r="3" fill="var(--primary)" stroke="none" />
      </g>
      <g className="fv-ht-link fv-ht-link-2" fill="none" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="3 4" strokeLinecap="round">
        <path d="M278 143C252 143 240 166 224 179C214 187 202 191 192 191" />
        <circle cx="190" cy="191" r="3" fill="var(--primary)" stroke="none" />
      </g>
      <g className="fv-ht-link fv-ht-link-3" fill="none" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="3 4" strokeLinecap="round">
        <path d="M278 213C252 213 238 230 224 238C214 244 198 245 186 245" />
        <circle cx="184" cy="245" r="3" fill="var(--primary)" stroke="none" />
      </g>

      <g className="fv-ht-label fv-ht-label-1">
        <rect x="278" y="58" width="98" height="30" rx="15" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" />
        <circle cx="294" cy="73" r="11" fill="var(--green-soft)" />
        <path d="M290 62l4-3 4 3Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="0.9" strokeLinejoin="round" />
        <rect x="290" y="62" width="8" height="15" rx="2" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="0.9" />
        <rect x="292" y="66" width="4" height="6" rx="1" fill="var(--food-cap)" />
        <text x="310" y="77" fontSize="11" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.milk')}</text>
      </g>
      <g className="fv-ht-label fv-ht-label-2">
        <rect x="278" y="128" width="98" height="30" rx="15" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" />
        <circle cx="294" cy="143" r="11" fill="var(--urgent-soft)" />
        <circle cx="294" cy="144" r="6" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1" />
        <path d="M294 137v-2M294 137c-1.5-1-3-1-4 0 1.5 1 3 1 4 0Zm0 0c1.5-1 3-1 4 0-1.5 1-3 1-4 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="0.8" strokeLinecap="round" />
        <text x="310" y="147" fontSize="11" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.tomato')}</text>
      </g>
      <g className="fv-ht-label fv-ht-label-3">
        <rect x="278" y="198" width="98" height="30" rx="15" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" />
        <circle cx="294" cy="213" r="11" fill="var(--green-soft)" />
        <circle cx="290" cy="214" r="4" fill="var(--food-broccoli)" />
        <circle cx="295" cy="211" r="4.5" fill="var(--food-broccoli)" />
        <circle cx="298" cy="216" r="3.8" fill="var(--food-broccoli)" />
        <rect x="293" y="216" width="4" height="6" rx="2" fill="var(--food-broccoli-shade)" />
        <text x="310" y="217" fontSize="11" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.broccoli')}</text>
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M356 42v10M351 47h10" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="fv-twinkle fv-twinkle-delay" opacity="0.8">
        <path d="M24 250v10M19 255h10" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}

function ReviewSavedIllustration() {
  const { t } = useTranslation()
  return (
    <svg viewBox="0 0 400 300" className="h-auto w-full" role="img" aria-label={t('scanHowTo.reviewSavedAria')}>
      <rect x="8" y="14" width="384" height="272" rx="48" fill="var(--navy-soft)" />

      {/* Review card */}
      <g className="fv-ht-review-card">
        <rect x="46" y="22" width="288" height="252" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2.5" />
        <text x="70" y="52" fontSize="14" fontWeight="600" fill="var(--navy)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.reviewItemsTitle', { n: 3 })}</text>
        <path d="M70 64H310" stroke="var(--border)" strokeWidth="1.5" />

        {/* Row 1: Milk */}
        <g className="fv-ht-row fv-ht-row-1">
          <rect x="66" y="74" width="248" height="42" rx="13" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
          <circle cx="92" cy="95" r="15" fill="var(--green-soft)" />
          <path d="M86 82l6-5 6 5Z" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1" strokeLinejoin="round" />
          <rect x="86" y="82" width="12" height="23" rx="3" fill="var(--food-milk)" stroke="var(--food-milk-shade)" strokeWidth="1" />
          <rect x="89" y="89" width="6" height="9" rx="1.5" fill="var(--food-cap)" />
          <text x="116" y="94" fontSize="12" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.milk')}</text>
          <rect x="116" y="101" width="42" height="4" rx="2" fill="var(--border)" />
          <rect x="278" y="85" width="24" height="20" rx="10" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.2" />
          <text x="290" y="99" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.qtyOne')}</text>
        </g>

        {/* Row 2: Tomato */}
        <g className="fv-ht-row fv-ht-row-2">
          <rect x="66" y="122" width="248" height="42" rx="13" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
          <circle cx="92" cy="143" r="15" fill="var(--urgent-soft)" />
          <circle cx="92" cy="144" r="8" fill="var(--food-tomato)" stroke="var(--food-tomato-shade)" strokeWidth="1.1" />
          <path d="M92 135v-3M92 135c-2-1.2-4-1.2-5.5 0 2 1.2 4 1.2 5.5 0Zm0 0c2-1.2 4-1.2 5.5 0-2 1.2-4 1.2-5.5 0Z" fill="var(--food-leaf)" stroke="var(--food-leaf)" strokeWidth="0.9" strokeLinecap="round" />
          <ellipse cx="89" cy="141" rx="1.7" ry="3" fill="var(--food-milk)" opacity="0.25" />
          <text x="116" y="142" fontSize="12" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.tomato')}</text>
          <rect x="116" y="149" width="54" height="4" rx="2" fill="var(--border)" />
          <rect x="278" y="133" width="24" height="20" rx="10" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.2" />
          <text x="290" y="147" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.qtyThree')}</text>
        </g>

        {/* Row 3: Broccoli */}
        <g className="fv-ht-row fv-ht-row-3">
          <rect x="66" y="170" width="248" height="42" rx="13" fill="var(--bg)" stroke="var(--border)" strokeWidth="1.5" />
          <circle cx="92" cy="191" r="15" fill="var(--green-soft)" />
          <path d="M92 201v-8" stroke="var(--food-broccoli-shade)" strokeWidth="4" strokeLinecap="round" />
          <circle cx="87" cy="187" r="5" fill="var(--food-broccoli)" />
          <circle cx="93" cy="183" r="5.5" fill="var(--food-broccoli)" />
          <circle cx="98" cy="188" r="4.5" fill="var(--food-broccoli)" />
          <circle cx="92" cy="192" r="4.5" fill="var(--food-broccoli)" />
          <text x="116" y="190" fontSize="12" fontWeight="600" fill="var(--text)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.broccoli')}</text>
          <rect x="116" y="197" width="46" height="4" rx="2" fill="var(--border)" />
          <rect x="278" y="181" width="24" height="20" rx="10" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.2" />
          <text x="290" y="195" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--muted)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.qtyOne')}</text>
        </g>

        {/* Add all button */}
        <g className="fv-ht-cta">
          <rect x="66" y="226" width="248" height="30" rx="15" fill="var(--primary)" />
          <text x="190" y="245.5" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--primary-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.addAllCount', { n: 3 })}</text>
        </g>

        {/* Saved chip */}
        <g className="fv-ht-chip">
          <rect x="266" y="32" width="52" height="22" rx="11" fill="var(--green-soft)" stroke="var(--green-border)" strokeWidth="1.5" />
          <text x="292" y="46.5" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--green-soft-ink)" fontFamily="Figtree, ui-sans-serif, system-ui, sans-serif">{t('scanHowTo.saved')}</text>
        </g>
      </g>

      {/* Confirmation check mark */}
      <g className="fv-ht-check-badge">
        <circle cx="326" cy="242" r="31" fill="var(--green)" stroke="var(--surface)" strokeWidth="4" />
        <path className="fv-ht-check-draw" pathLength={1} d="M311 242l10 10 20-22" fill="none" stroke="var(--surface)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      <g className="fv-twinkle" opacity="0.85">
        <path d="M30 42v10M25 47h10" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="fv-twinkle fv-twinkle-delay" opacity="0.8">
        <path d="M356 242v10M351 247h10" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}

interface Props {
  onClose: () => void
}

export default function ScanHowToTour({ onClose }: Props) {
  const { t } = useTranslation()
  const steps: HowToStep[] = [
    {
      id: 'aim',
      title: t('scanHowTo.snapTitle'),
      body: t('scanHowTo.snapBody'),
      illustration: <PhoneInFrontIllustration />,
    },
    {
      id: 'scan',
      title: t('scanHowTo.scanTitle'),
      body: t('scanHowTo.scanBody'),
      illustration: <ScanPassIllustration />,
    },
    {
      id: 'save',
      title: t('scanHowTo.saveTitle'),
      body: t('scanHowTo.saveBody'),
      illustration: <ReviewSavedIllustration />,
    },
  ]

  return (
    <HowToTour
      steps={steps}
      storageKey={SCAN_HOWTO_STORAGE_KEY}
      ariaLabel={t('scanHowTo.tourAriaLabel')}
      onClose={onClose}
    />
  )
}
