export default function RecipePlaceholder() {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_28%_22%,#FFE8C4_0%,#F9CFA3_48%,#E9AE86_100%)] dark:bg-[radial-gradient(circle_at_28%_22%,#463A2E_0%,#352C25_50%,#29231F_100%)]"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 320 200"
        className="h-full w-full max-h-[220px] object-contain"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Soft table runner */}
        <path
          d="M0 148 C70 136 122 160 186 148 C242 138 282 150 320 142 L320 200 L0 200 Z"
          fill="#F3C49A"
          opacity="0.45"
        />
        <path
          d="M0 168 C80 158 142 176 214 166 C262 160 292 166 320 162 L320 200 L0 200 Z"
          fill="#E8A878"
          opacity="0.32"
        />

        {/* Plate shadow */}
        <ellipse cx="160" cy="132" rx="92" ry="24" fill="#7A4B2A" opacity="0.16" />

        {/* Plate */}
        <circle cx="160" cy="98" r="76" fill="#FFF9EE" stroke="#EAD6B8" strokeWidth="4" />
        <circle cx="160" cy="98" r="61" fill="#F8E9D2" />

        {/* Leafy greens */}
        <ellipse cx="127" cy="91" rx="31" ry="19" fill="#4E9A63" transform="rotate(-24 127 91)" />
        <ellipse cx="193" cy="94" rx="33" ry="18" fill="#3F8555" transform="rotate(20 193 94)" />
        <ellipse cx="151" cy="76" rx="28" ry="17" fill="#6AB577" transform="rotate(-8 151 76)" />
        <ellipse cx="166" cy="117" rx="26" ry="15" fill="#59A66B" transform="rotate(9 166 117)" />

        {/* Tomato slices */}
        <circle cx="121" cy="115" r="14" fill="#E4584C" />
        <circle cx="121" cy="115" r="9" fill="#F47A6B" />
        <circle cx="121" cy="115" r="4" fill="#FBD7C5" />
        <circle cx="185" cy="70" r="12" fill="#D94B45" />
        <circle cx="185" cy="70" r="8" fill="#F27563" />
        <circle cx="185" cy="70" r="3.5" fill="#FCE0CE" />

        {/* Avocado / cucumber */}
        <ellipse cx="165" cy="94" rx="19" ry="15" fill="#9CCB63" transform="rotate(18 165 94)" />
        <ellipse cx="166" cy="95" rx="13" ry="10" fill="#C7E28F" transform="rotate(18 166 95)" />
        <circle cx="171" cy="91" r="6" fill="#8B6A3E" />
        <circle cx="172.5" cy="89.5" r="2.2" fill="#F4E3C0" />

        {/* Corn / chickpeas */}
        <circle cx="137" cy="68" r="6" fill="#F4C14F" />
        <circle cx="148" cy="61" r="5" fill="#F7CE6A" />
        <circle cx="143" cy="126" r="6" fill="#F1B844" />
        <circle cx="199" cy="112" r="5.5" fill="#F5C95B" />
        <circle cx="206" cy="124" r="4.5" fill="#E9A93B" />

        {/* Purple onion curl */}
        <path
          d="M111 77 C103 84 107 97 119 99"
          fill="none"
          stroke="#B56DA5"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M117 74 C111 81 113 90 122 93"
          fill="none"
          stroke="#D694C5"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Lemon wedge */}
        <path d="M214 87 L239 97 L219 109 Z" fill="#F8D24B" />
        <path d="M219 93 L231 98 L221 104 Z" fill="#FFF1A8" />

        {/* Fork */}
        <g stroke="#D9C6A8" strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M52 73 L52 150" />
          <path d="M42 66 L42 88 C42 94 52 94 52 88" />
          <path d="M52 66 L52 88" />
          <path d="M62 66 L62 88 C62 94 52 94 52 88" />
        </g>

        {/* Knife */}
        <g>
          <path d="M268 66 L268 150" stroke="#C9B89E" strokeWidth="5" strokeLinecap="round" />
          <path d="M268 65 C280 75 282 95 268 112 Z" fill="#E9DDC9" stroke="#CDBA9F" strokeWidth="2" />
          <path d="M268 70 L274 81 L268 103 Z" fill="#F8F1E4" opacity="0.8" />
        </g>

        {/* Napkin corner */}
        <path d="M24 132 L84 132 L70 176 L24 176 Z" fill="#FFF4E4" opacity="0.86" />
        <path d="M30 157 L78 157" stroke="#F2B56F" strokeWidth="3" strokeLinecap="round" />
        <path d="M32 165 L72 165" stroke="#F2B56F" strokeWidth="3" strokeLinecap="round" opacity="0.65" />

        {/* Little sparkles */}
        <g fill="#FFF3D7" opacity="0.9">
          <path d="M72 38 L76 48 L86 52 L76 56 L72 66 L68 56 L58 52 L68 48 Z" />
          <path d="M247 33 L250 41 L258 44 L250 47 L247 55 L244 47 L236 44 L244 41 Z" />
          <circle cx="222" cy="42" r="3" />
          <circle cx="97" cy="62" r="2.5" />
        </g>
      </svg>
    </div>
  )
}
