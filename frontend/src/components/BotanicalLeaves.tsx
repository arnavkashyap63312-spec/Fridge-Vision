import type { CSSProperties } from 'react'

export default function BotanicalLeaves() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Shared watercolor gradients & subtle organic softness */}
      <svg className="absolute h-0 w-0" focusable="false">
        <defs>
          {/* Deeper muted olive leaf gradient */}
          <linearGradient id="fv-olive-deep" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6D775F" stopOpacity="0.88" />
            <stop offset="52%" stopColor="#89937B" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#AEB89E" stopOpacity="0.6" />
          </linearGradient>

          {/* Soft sage leaf gradient */}
          <linearGradient id="fv-olive-sage" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C856E" stopOpacity="0.8" />
            <stop offset="48%" stopColor="#9EA88E" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#C4CCB6" stopOpacity="0.52" />
          </linearGradient>

          {/* Warm gray-green translucent leaf gradient */}
          <linearGradient id="fv-olive-mist" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#8C957F" stopOpacity="0.66" />
            <stop offset="55%" stopColor="#B3BCAA" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#D6DCCB" stopOpacity="0.34" />
          </linearGradient>

          {/* Pale misty background leaf / watercolor bloom */}
          <linearGradient id="fv-olive-pale" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#BAC2AE" stopOpacity="0.56" />
            <stop offset="100%" stopColor="#DDE2D3" stopOpacity="0.28" />
          </linearGradient>

          {/* Subtle blossom / bud cluster gradient */}
          <radialGradient id="fv-bud-glow" cx="38%" cy="35%" r="68%">
            <stop offset="0%" stopColor="#ECEFE6" stopOpacity="0.85" />
            <stop offset="58%" stopColor="#CBD2BF" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#A6B098" stopOpacity="0.24" />
          </radialGradient>

          {/* Subtle watercolor bleed for soft backing layers */}
          <filter id="fv-watercolor-soft" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="0.9" />
          </filter>
        </defs>
      </svg>

      {/* Top-left fuller botanical cluster (tucked into outer corner) */}
      <div className="fv-corner fv-corner-tl absolute -left-5 -top-4 w-[150px] sm:w-[190px] md:w-[215px] lg:w-[240px]">
        <svg
          viewBox="0 0 280 230"
          className="fv-leaf-sway-tl h-auto w-full opacity-55 dark:opacity-28"
          fill="none"
          style={{ transformOrigin: '0% 18%' }}
        >
          {/* Soft misty background leaves (depth layer) */}
          <g filter="url(#fv-watercolor-soft)">
            <path d="M-8 66C24 44 58 26 94 18C68 48 34 70 -8 66Z" fill="url(#fv-olive-pale)" />
            <path d="M-4 114C28 96 62 84 96 86C66 112 30 124 -4 114Z" fill="url(#fv-olive-pale)" />
            <path d="M56 16C74 -6 102 -12 126 -4C102 18 78 24 56 16Z" fill="url(#fv-olive-pale)" />
          </g>

          {/* Delicate organic stems */}
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M-10 92C26 70 68 46 118 28C152 16 184 10 218 12"
            stroke="#7F8871"
            strokeOpacity="0.65"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M-6 102C22 104 54 112 88 124"
            stroke="#89917D"
            strokeOpacity="0.52"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M52 56C64 36 80 18 98 2"
            stroke="#7F8871"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M78 44C104 54 128 68 152 84"
            stroke="#89917D"
            strokeOpacity="0.52"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Layered watercolor olive leaves */}
          {/* Upper arching leaves */}
          <g className="fv-leaf" style={{ '--leaf-delay': `${0}ms` } as CSSProperties} transform="translate(30, 56) rotate(-42)">
            <path d="M0 0C16 -18 44 -20 68 -2C44 16 16 16 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C24 -2 46 -2 65 -2" stroke="#E8ECE1" strokeOpacity="0.5" strokeWidth="0.9" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${35}ms` } as CSSProperties} transform="translate(68, 36) rotate(-52)">
            <path d="M0 0C18 -20 50 -20 76 -1C50 18 18 18 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C24 -3 52 -3 72 -1" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${70}ms` } as CSSProperties} transform="translate(108, 22) rotate(-26)">
            <path d="M0 0C18 -18 48 -18 74 0C48 17 18 17 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C26 -1 50 -1 70 0" stroke="#E8ECE1" strokeOpacity="0.48" strokeWidth="0.9" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${105}ms` } as CSSProperties} transform="translate(148, 15) rotate(8)">
            <path d="M0 0C20 -17 54 -14 78 6C50 19 18 15 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C26 0 52 2 74 5" stroke="#E8ECE1" strokeOpacity="0.42" strokeWidth="0.9" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${140}ms` } as CSSProperties} transform="translate(188, 11) rotate(14)">
            <path d="M0 0C16 -12 38 -10 56 3C36 13 15 11 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C20 0 38 1 53 3" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="0.8" strokeLinecap="round" />
          </g>

          {/* Mid-lower sweeping leaves */}
          <g className="fv-leaf" style={{ '--leaf-delay': `${175}ms` } as CSSProperties} transform="translate(12, 82) rotate(-14)">
            <path d="M0 0C16 -15 44 -14 66 2C42 15 15 14 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C22 -1 44 0 62 2" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${210}ms` } as CSSProperties} transform="translate(76, 48) rotate(22)">
            <path d="M0 0C20 -18 52 -15 76 4C50 19 18 15 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C26 -1 52 1 72 4" stroke="#E8ECE1" strokeOpacity="0.42" strokeWidth="1" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${245}ms` } as CSSProperties} transform="translate(116, 60) rotate(36)">
            <path d="M0 0C18 -14 44 -12 64 4C40 16 15 12 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C22 -1 42 1 60 4" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="0.85" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${280}ms` } as CSSProperties} transform="translate(46, 86) rotate(42)">
            <path d="M0 0C15 -14 38 -12 58 2C36 14 14 12 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C20 -1 38 0 54 2" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="0.8" strokeLinecap="round" />
          </g>

          {/* Soft pale blossom/bud cluster nestled along the left edge (matches Image 2) */}
          <g className="fv-fruit" filter="url(#fv-watercolor-soft)" opacity="0.9">
            <ellipse cx="14" cy="116" rx="18" ry="11" transform="rotate(-18 14 116)" fill="url(#fv-bud-glow)" />
            <ellipse cx="38" cy="126" rx="16" ry="10" transform="rotate(14 38 126)" fill="url(#fv-bud-glow)" />
            <ellipse cx="22" cy="138" rx="15" ry="9" transform="rotate(28 22 138)" fill="url(#fv-bud-glow)" />
            <ellipse cx="52" cy="144" rx="13" ry="8" transform="rotate(8 52 144)" fill="url(#fv-bud-glow)" />
            <ellipse cx="8" cy="150" rx="14" ry="8.5" transform="rotate(-10 8 150)" fill="url(#fv-bud-glow)" />
            <ellipse cx="66" cy="132" rx="10" ry="6.5" transform="rotate(-24 66 132)" fill="url(#fv-olive-pale)" />
          </g>
          {/* Tiny center dots for soft botanical buds */}
          <g fill="#89917D" fillOpacity="0.34">
            <circle cx="24" cy="120" r="2.2" />
            <circle cx="38" cy="132" r="1.9" />
            <circle cx="16" cy="140" r="1.7" />
            <circle cx="52" cy="142" r="1.5" />
          </g>
        </svg>
      </div>

      {/* Top-right larger graceful olive branch curving diagonally down-left */}
      <div className="fv-corner fv-corner-tr absolute -right-6 -top-3 w-[180px] sm:w-[225px] md:w-[255px] lg:w-[290px]">
        <svg
          viewBox="0 0 320 290"
          className="fv-leaf-sway-tr h-auto w-full opacity-55 dark:opacity-26"
          fill="none"
          style={{ transformOrigin: '100% 10%' }}
        >
          {/* Soft misty background leaves (depth layer) */}
          <g filter="url(#fv-watercolor-soft)">
            <path d="M292 6C242 -8 192 4 150 28C194 40 246 32 292 6Z" fill="url(#fv-olive-pale)" />
            <path d="M316 86C272 74 226 84 188 108C230 122 276 114 316 86Z" fill="url(#fv-olive-pale)" />
            <path d="M318 168C284 176 254 202 238 238C276 226 306 200 318 168Z" fill="url(#fv-olive-pale)" />
          </g>

          {/* Main gracefully curving branch & sub-twigs */}
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M326 42C276 58 228 84 184 122C150 152 122 184 96 220"
            stroke="#737D66"
            strokeOpacity="0.62"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M254 70C234 42 208 20 178 4"
            stroke="#7F8871"
            strokeOpacity="0.54"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M236 82C246 118 250 154 246 190"
            stroke="#7F8871"
            strokeOpacity="0.52"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M196 112C170 100 144 92 118 90"
            stroke="#89917D"
            strokeOpacity="0.48"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M168 140C178 166 184 192 184 218"
            stroke="#89917D"
            strokeOpacity="0.48"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Upper sub-branch leaves */}
          <g className="fv-leaf" style={{ '--leaf-delay': `${315}ms` } as CSSProperties} transform="translate(268, 54) rotate(-146)">
            <path d="M0 0C22 -22 58 -22 86 -2C58 19 22 19 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C28 -2 58 -2 82 -2" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${350}ms` } as CSSProperties} transform="translate(232, 42) rotate(-156)">
            <path d="M0 0C20 -20 56 -18 84 2C54 19 20 17 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C28 -1 56 0 80 2" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${385}ms` } as CSSProperties} transform="translate(194, 18) rotate(-172)">
            <path d="M0 0C18 -16 48 -14 70 4C46 17 17 14 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C24 0 46 1 66 3" stroke="#E8ECE1" strokeOpacity="0.42" strokeWidth="0.9" strokeLinecap="round" />
          </g>

          {/* Outer right hanging leaves */}
          <g className="fv-leaf" style={{ '--leaf-delay': `${420}ms` } as CSSProperties} transform="translate(274, 72) rotate(118)">
            <path d="M0 0C22 -20 58 -18 88 2C58 20 22 18 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C28 -1 58 0 84 2" stroke="#E8ECE1" strokeOpacity="0.44" strokeWidth="1" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${455}ms` } as CSSProperties} transform="translate(294, 108) rotate(102)">
            <path d="M0 0C22 -18 56 -16 82 2C54 18 20 16 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C26 -1 54 0 78 2" stroke="#E8ECE1" strokeOpacity="0.44" strokeWidth="0.95" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${490}ms` } as CSSProperties} transform="translate(248, 134) rotate(86)">
            <path d="M0 0C20 -18 54 -15 80 4C52 19 20 15 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C26 -1 52 1 76 3" stroke="#E8ECE1" strokeOpacity="0.42" strokeWidth="0.95" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${525}ms` } as CSSProperties} transform="translate(244, 178) rotate(112)">
            <path d="M0 0C16 -14 42 -12 62 4C40 15 16 12 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C20 -1 40 1 58 3" stroke="#E8ECE1" strokeOpacity="0.46" strokeWidth="0.85" strokeLinecap="round" />
          </g>

          {/* Center-left sweeping leaves (layered fullness like Image 2) */}
          <g className="fv-leaf" style={{ '--leaf-delay': `${560}ms` } as CSSProperties} transform="translate(226, 86) rotate(168)">
            <path d="M0 0C24 -22 64 -20 96 2C64 21 24 19 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C30 -2 64 -1 92 2" stroke="#E8ECE1" strokeOpacity="0.44" strokeWidth="1" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${595}ms` } as CSSProperties} transform="translate(202, 112) rotate(134)">
            <path d="M0 0C22 -20 56 -18 82 2C54 19 20 17 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C26 -1 54 0 78 2" stroke="#E8ECE1" strokeOpacity="0.46" strokeWidth="0.95" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${630}ms` } as CSSProperties} transform="translate(174, 102) rotate(192)">
            <path d="M0 0C18 -16 46 -14 68 2C44 16 18 14 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C22 0 44 1 64 2" stroke="#E8ECE1" strokeOpacity="0.48" strokeWidth="0.85" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${665}ms` } as CSSProperties} transform="translate(166, 138) rotate(116)">
            <path d="M0 0C20 -18 52 -16 78 2C50 18 18 16 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C26 -1 52 0 74 2" stroke="#E8ECE1" strokeOpacity="0.42" strokeWidth="0.95" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${700}ms` } as CSSProperties} transform="translate(174, 174) rotate(94)">
            <path d="M0 0C18 -15 48 -13 70 3C46 16 17 13 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C22 -1 46 0 66 2" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="0.85" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${735}ms` } as CSSProperties} transform="translate(144, 166) rotate(148)">
            <path d="M0 0C18 -16 46 -14 68 2C44 16 18 14 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C22 -1 44 0 64 2" stroke="#E8ECE1" strokeOpacity="0.46" strokeWidth="0.85" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${770}ms` } as CSSProperties} transform="translate(120, 196) rotate(126)">
            <path d="M0 0C16 -13 40 -11 58 2C38 13 15 11 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C18 -1 38 0 54 2" stroke="#E8ECE1" strokeOpacity="0.46" strokeWidth="0.8" strokeLinecap="round" />
          </g>

          {/* Subtle misty bud accents near top-right edge */}
          <g className="fv-fruit" filter="url(#fv-watercolor-soft)" opacity="0.8">
            <ellipse cx="294" cy="148" rx="14" ry="9" transform="rotate(-22 294 148)" fill="url(#fv-bud-glow)" />
            <ellipse cx="280" cy="166" rx="11" ry="7" transform="rotate(12 280 166)" fill="url(#fv-bud-glow)" />
            <ellipse cx="304" cy="182" rx="12" ry="7.5" transform="rotate(-8 304 182)" fill="url(#fv-bud-glow)" />
          </g>
        </svg>
      </div>

      {/* Bottom-left organic olive cluster */}
      <div className="fv-corner fv-corner-bl absolute -bottom-5 -left-5 w-[150px] sm:w-[185px] md:w-[210px] lg:w-[235px]">
        <svg
          viewBox="0 0 260 270"
          className="fv-leaf-sway-bl h-auto w-full opacity-52 dark:opacity-25"
          fill="none"
          style={{ transformOrigin: '8% 100%' }}
        >
          {/* Soft misty background leaves */}
          <g filter="url(#fv-watercolor-soft)">
            <path d="M-8 164C18 130 50 102 86 86C62 124 30 152 -8 164Z" fill="url(#fv-olive-pale)" />
            <path d="M20 264C54 226 98 198 144 186C110 226 68 254 20 264Z" fill="url(#fv-olive-pale)" />
          </g>

          {/* Delicate organic curving stems */}
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M-6 268C24 218 58 168 100 120C124 92 146 68 168 46"
            stroke="#7F8871"
            strokeOpacity="0.62"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M42 198C72 194 102 196 134 206"
            stroke="#89917D"
            strokeOpacity="0.5"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            className="fv-branch-stem"
            pathLength={1}
            d="M66 164C54 134 44 104 38 72"
            stroke="#7F8871"
            strokeOpacity="0.54"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Layered watercolor leaves */}
          <g className="fv-leaf" style={{ '--leaf-delay': `${805}ms` } as CSSProperties} transform="translate(26, 210) rotate(-102)">
            <path d="M0 0C20 -18 52 -16 78 2C50 18 18 16 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C26 -1 52 0 74 2" stroke="#E8ECE1" strokeOpacity="0.44" strokeWidth="0.95" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${840}ms` } as CSSProperties} transform="translate(50, 178) rotate(-112)">
            <path d="M0 0C18 -16 48 -14 70 2C46 16 17 14 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C22 -1 46 0 66 2" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${875}ms` } as CSSProperties} transform="translate(46, 134) rotate(-84)">
            <path d="M0 0C18 -15 48 -13 70 2C46 15 17 13 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C22 -1 46 0 66 2" stroke="#E8ECE1" strokeOpacity="0.46" strokeWidth="0.85" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${910}ms` } as CSSProperties} transform="translate(74, 152) rotate(-42)">
            <path d="M0 0C20 -18 54 -16 82 2C52 18 18 16 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C26 -1 54 0 78 2" stroke="#E8ECE1" strokeOpacity="0.42" strokeWidth="0.95" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${945}ms` } as CSSProperties} transform="translate(100, 120) rotate(-62)">
            <path d="M0 0C18 -16 48 -14 72 2C46 16 17 14 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C24 -1 48 0 68 2" stroke="#E8ECE1" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${980}ms` } as CSSProperties} transform="translate(116, 102) rotate(-18)">
            <path d="M0 0C18 -14 46 -12 66 2C44 15 16 12 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C22 -1 44 0 62 2" stroke="#E8ECE1" strokeOpacity="0.46" strokeWidth="0.85" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${1015}ms` } as CSSProperties} transform="translate(136, 78) rotate(-48)">
            <path d="M0 0C16 -12 40 -10 58 2C38 13 15 11 0 0Z" fill="url(#fv-olive-deep)" />
            <path d="M2 0C18 -1 38 0 54 2" stroke="#E8ECE1" strokeOpacity="0.44" strokeWidth="0.8" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${1050}ms` } as CSSProperties} transform="translate(70, 198) rotate(8)">
            <path d="M0 0C18 -16 48 -14 72 2C46 16 18 14 0 0Z" fill="url(#fv-olive-sage)" />
            <path d="M2 0C24 -1 48 0 68 2" stroke="#E8ECE1" strokeOpacity="0.44" strokeWidth="0.9" strokeLinecap="round" />
          </g>
          <g className="fv-leaf" style={{ '--leaf-delay': `${1085}ms` } as CSSProperties} transform="translate(96, 204) rotate(26)">
            <path d="M0 0C16 -13 40 -11 58 2C38 13 15 11 0 0Z" fill="url(#fv-olive-mist)" />
            <path d="M2 0C18 -1 38 0 54 2" stroke="#E8ECE1" strokeOpacity="0.46" strokeWidth="0.8" strokeLinecap="round" />
          </g>

          {/* Soft pale blossom/bud cluster at the bottom-left edge (matches Image 2) */}
          <g className="fv-fruit" filter="url(#fv-watercolor-soft)" opacity="0.9">
            <ellipse cx="42" cy="236" rx="18" ry="11" transform="rotate(-14 42 236)" fill="url(#fv-bud-glow)" />
            <ellipse cx="68" cy="242" rx="16" ry="10" transform="rotate(16 68 242)" fill="url(#fv-bud-glow)" />
            <ellipse cx="94" cy="246" rx="15" ry="9" transform="rotate(-8 94 246)" fill="url(#fv-bud-glow)" />
            <ellipse cx="56" cy="256" rx="16" ry="9.5" transform="rotate(8 56 256)" fill="url(#fv-bud-glow)" />
            <ellipse cx="116" cy="254" rx="13" ry="8" transform="rotate(18 116 254)" fill="url(#fv-bud-glow)" />
            <ellipse cx="26" cy="252" rx="14" ry="8.5" transform="rotate(-22 26 252)" fill="url(#fv-olive-pale)" />
          </g>
          <g fill="#89917D" fillOpacity="0.32">
            <circle cx="52" cy="240" r="2.1" />
            <circle cx="76" cy="246" r="1.9" />
            <circle cx="96" cy="248" r="1.6" />
            <circle cx="66" cy="256" r="1.6" />
          </g>
        </svg>
      </div>
    </div>
  )
}
