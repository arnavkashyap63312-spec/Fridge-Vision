export type NavIconType = 'inventory' | 'add' | 'scan' | 'recipes' | 'settings'

interface NavIconProps {
  active?: boolean
  className?: string
}

export function InventoryIcon({ active = false, className = 'w-6 h-6' }: NavIconProps) {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{
        perspective: '90px',
        perspectiveOrigin: '82% 50%',
      }}
      aria-hidden="true"
    >
      {/* Refrigerator Body & Stationary Interior with Shelves, Apple & Cheese */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="fv-f-body-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="28%" stopColor="#38bdf8" />
            <stop offset="85%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
          <linearGradient id="fv-f-cavity-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#075985" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
          <radialGradient id="fv-f-lamp" cx="50%" cy="0%" r="85%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={active ? 0.95 : 0.3} />
            <stop offset="45%" stopColor="#bae6fd" stopOpacity={active ? 0.65 : 0.15} />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft Ground Shadow */}
        <ellipse cx="11.2" cy="22" rx="7.2" ry="1.4" fill="#000000" opacity="0.28" />

        {/* 3D Outer Shell Depth */}
        <rect x="3.5" y="3.2" width="14.5" height="18" rx="3.5" fill="#0369a1" />
        {/* 3D Outer Shell Face */}
        <rect x="3.5" y="2.2" width="14.5" height="18" rx="3.5" fill="url(#fv-f-body-grad)" />

        {/* Specular Highlight on Shell */}
        <path
          d="M6.5 3h8.5c1.4 0 2.2 0.7 2.2 1.8v0.4c0-1.1-0.8-1.8-2.2-1.8H6.5c-1.4 0-2.2 0.7-2.2 1.8V4.8C4.3 3.7 5.1 3 6.5 3z"
          fill="#ffffff"
          opacity={active ? 0.65 : 0.5}
        />

        {/* Top Section (Freezer) */}
        <rect x="11.8" y="4.5" width="4.5" height="2.2" rx="1.1" fill="#0f172a" opacity="0.88" />
        <rect x="12.5" y="5.1" width="1.8" height="1" rx="0.5" fill={active ? '#67e8f9' : '#38bdf8'} />

        {/* Horizontal Divider Ridge between Freezer & Fridge */}
        <line x1="3.5" y1="9.2" x2="18" y2="9.2" stroke="#0369a1" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="3.5" y1="9.8" x2="18" y2="9.8" stroke="#bae6fd" strokeWidth="0.7" opacity="0.8" strokeLinecap="round" />

        {/* FIXED INTERIOR CAVITY (Revealed when lower door swings open) */}
        <rect x="4.6" y="10.2" width="12.4" height="9.4" rx="1.6" fill="url(#fv-f-cavity-grad)" />
        {/* Overhead Light Glow with smooth fade */}
        <rect
          x="4.6"
          y="10.2"
          width="12.4"
          height="6.2"
          rx="1.6"
          fill="url(#fv-f-lamp)"
          className="transition-opacity duration-300"
          style={{ opacity: active ? 1 : 0.2 }}
        />

        {/* Fixed Interior Shelf */}
        <line x1="4.6" y1="14.8" x2="17" y2="14.8" stroke="#ffffff" strokeWidth="0.8" strokeLinecap="round" />
        <line x1="4.6" y1="15.4" x2="17" y2="15.4" stroke="#0284c7" strokeWidth="0.4" strokeLinecap="round" />

        {/* UPPER SHELF: Shiny Red Apple with Green Stem */}
        <circle cx="13.2" cy="12.8" r="1.6" fill="#ef4444" />
        <circle cx="12.7" cy="12.2" r="0.5" fill="#ffffff" opacity="0.75" />
        <path d="M13.2 11.2c0.2-0.5 0.7-0.6 1.1-0.4" stroke="#22c55e" strokeWidth="0.6" strokeLinecap="round" />

        {/* LOWER SHELF: Yellow Cheese Block */}
        <rect x="11.2" y="16.8" width="4.4" height="2.2" rx="0.5" fill="#fbbf24" />
        <rect x="11.5" y="17.1" width="3.8" height="0.5" rx="0.25" fill="#fef08a" opacity="0.85" />
        <circle cx="12.4" cy="18.2" r="0.35" fill="#d97706" opacity="0.45" />
      </svg>

      {/* SINGLE LOWER DOOR (Hinged consistently on the right edge, rotating in 3D) */}
      <div
        className="absolute pointer-events-none fridge-door-flap"
        style={{
          top: '40%',
          left: '14.5%',
          width: '60.4%',
          height: '47.5%',
          transform: active ? 'rotateY(-82deg)' : 'rotateY(0deg)',
        }}
      >
        <svg
          viewBox="0 0 14.5 11.4"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full block overflow-visible"
        >
          <defs>
            <linearGradient id="fv-f-door-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="30%" stopColor="#38bdf8" />
              <stop offset="85%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <linearGradient id="fv-f-handle-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#bae6fd" />
            </linearGradient>
          </defs>
          {/* Door 3D Base */}
          <path
            d="M0 0.6h14.2c0.2 0 0.3 0.2 0.3 0.4v9.2c0 0.7-0.5 1.2-1.2 1.2H2.2C1 11.4 0 10.4 0 9.2V0.6z"
            fill="#0369a1"
          />
          {/* Door Front Face */}
          <path
            d="M0 0h14.2c0.2 0 0.3 0.2 0.3 0.4v9c0 0.7-0.5 1.2-1.2 1.2H2.2C1 10.6 0 9.6 0 8.4V0z"
            fill="url(#fv-f-door-grad)"
          />
          {/* Bottom-Left Specular Highlight */}
          <path
            d="M0 3.8v4.6c0 1.2 0.9 2.2 2.2 2.2H5.2"
            stroke="#ffffff"
            strokeWidth="0.7"
            opacity="0.45"
            strokeLinecap="round"
          />
          {/* Vertical White Pill Handle on Left Edge */}
          <rect
            x="1.8"
            y="1.8"
            width="1.6"
            height="4.8"
            rx="0.8"
            fill="url(#fv-f-handle-grad)"
            filter="drop-shadow(0 1px 1px rgba(0,0,0,0.25))"
          />
          {/* Hinge Edge Depth on Right */}
          <rect x="13.7" y="0.2" width="0.8" height="10.2" fill="#bae6fd" opacity="0.3" />
        </svg>
      </div>
    </div>
  )
}

export function AddItemIcon({ active = false, className = 'w-6 h-6', ...props }: NavIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="fv-bag-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="25%" stopColor="#f59e0b" />
          <stop offset="80%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="fv-badge-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={active ? '#6ee7b7' : '#34d399'} />
          <stop offset="100%" stopColor={active ? '#047857' : '#059669'} />
        </linearGradient>
      </defs>
      {/* Ground Shadow */}
      <ellipse cx="11" cy="21.5" rx="7.5" ry="1.4" fill="#000000" opacity="0.28" />
      {/* Fresh Green Produce peeking out top */}
      <path d="M7 6c-0.6-2 0.3-4 1.3-4.8 0.6 1.4 0.3 3.4-0.4 4.8z" fill="#34d399" />
      <path d="M9.5 6c0-2.4 1-4.2 2-4.8 0.2 1.8-0.3 3.5-1 4.8z" fill="#10b981" />
      <path d="M11.5 6c0.5-1.8 1.4-3 2.4-3.2-0.2 1.5-0.7 2.4-1.2 3.2z" fill="#059669" />
      {/* Apple / Produce top */}
      <circle cx="14.2" cy="5" r="2.2" fill="#ef4444" />
      <circle cx="13.5" cy="4.2" r="0.6" fill="#ffffff" opacity="0.6" />
      <path d="M14.2 2.8c0.3-0.5 0.9-0.7 1.3-0.5" stroke="#15803d" strokeWidth="0.8" strokeLinecap="round" />
      {/* Bag 3D Depth / Base */}
      <path d="M4.5 7.5L5.5 20.2C5.6 21 6.3 21.6 7.1 21.6h9c0.8 0 1.5-0.6 1.6-1.4l1-12.7z" fill="#92400e" />
      {/* Bag Front Face */}
      <path d="M4.5 7L5.5 19.8C5.6 20.6 6.3 21.2 7.1 21.2h9c0.8 0 1.5-0.6 1.6-1.4l1-12.8z" fill="url(#fv-bag-grad)" />
      {/* Bag Folded Top Rim */}
      <path d="M4 7c0-0.6 0.5-1 1.1-1h13.8c0.6 0 1.1 0.4 1.1 1s-0.5 1-1.1 1H5.1C4.5 8 4 7.6 4 7z" fill="#fbbf24" />
      {/* Bag Center Creases */}
      <path d="M11 8.5v11.5M8.2 9l0.8 11M13.8 9l-0.8 11" stroke="#b45309" strokeWidth="0.7" strokeOpacity="0.4" strokeLinecap="round" />
      {/* Plus Badge (3D circular badge with +) */}
      <circle cx="17.2" cy="17.2" r="4.6" fill="#047857" />
      <circle cx="17.2" cy="16.6" r="4.4" fill="url(#fv-badge-grad)" />
      <circle cx="17.2" cy="16.6" r="4.4" fill="none" stroke="#6ee7b7" strokeWidth="0.6" strokeOpacity={active ? 1 : 0.7} />
      <path d="M17.2 14.3v4.6M14.9 16.6h4.6" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

export function ScanIcon({ active = false, className = 'w-6 h-6', ...props }: NavIconProps) {
  const bracketColor = active ? '#34d399' : '#10b981'
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="fv-cam-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="35%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id="fv-lens-bezel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="50%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id="fv-aperture" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor={active ? '#34d399' : '#059669'} />
        </linearGradient>
      </defs>
      {/* Ground Shadow */}
      <ellipse cx="12" cy="21.5" rx="6.5" ry="1.4" fill="#000000" opacity="0.28" />
      {/* Camera Body 3D Depth */}
      <rect x="4.8" y="7.2" width="14.4" height="11.8" rx="2.8" fill="#0f172a" />
      <rect x="7" y="4.8" width="4.2" height="2.5" rx="1.1" fill="#0f172a" />
      {/* Shutter Button & Front Face */}
      <rect x="7" y="4.2" width="4.2" height="2.5" rx="1.1" fill="#94a3b8" />
      <rect x="4.8" y="6.4" width="14.4" height="11.8" rx="2.8" fill="url(#fv-cam-grad)" />
      {/* Top Flash Window */}
      <rect x="15" y="7.8" width="2.4" height="1.6" rx="0.6" fill={active ? '#7dd3fc' : '#38bdf8'} opacity="0.9" />
      {/* Multi-Ring Lens */}
      <circle cx="12" cy="12.4" r="4.6" fill="#0f172a" />
      <circle cx="12" cy="12" r="4.4" fill="url(#fv-lens-bezel)" />
      <circle cx="12" cy="12" r="3.3" fill="#020617" />
      <circle cx="12" cy="12" r="2.1" fill="url(#fv-aperture)" />
      <circle cx="12" cy="12" r="1.1" fill="#020617" />
      <circle cx="10.8" cy="10.8" r="0.7" fill="#ffffff" opacity={active ? 0.9 : 0.75} />
      {/* Glowing Green Scanning Corner Brackets */}
      <path d="M2.8 6.5V4C2.8 3.3 3.3 2.8 4 2.8H6.5" stroke={bracketColor} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17.5 2.8H20c0.7 0 1.2 0.5 1.2 1.2v2.5" stroke={bracketColor} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.8 17.5V20c0 0.7 0.5 1.2 1.2 1.2H6.5" stroke={bracketColor} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17.5 21.2H20c0.7 0 1.2-0.5 1.2-1.2v-2.5" stroke={bracketColor} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function RecipesIcon({ active = false, className = 'w-6 h-6', ...props }: NavIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="fv-book-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={active ? '#93c5fd' : '#60a5fa'} />
          <stop offset="30%" stopColor="#3b82f6" />
          <stop offset="85%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id="fv-hat-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="80%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      {/* Ground Shadow */}
      <ellipse cx="12" cy="21.5" rx="7" ry="1.4" fill="#000000" opacity="0.28" />
      {/* Book Pages Block */}
      <rect x="17" y="4.5" width="2.4" height="15.2" rx="0.8" fill="#f8fafc" />
      <line x1="17.2" y1="8" x2="19" y2="8" stroke="#cbd5e1" strokeWidth="0.6" />
      <line x1="17.2" y1="12" x2="19" y2="12" stroke="#cbd5e1" strokeWidth="0.6" />
      <line x1="17.2" y1="16" x2="19" y2="16" stroke="#cbd5e1" strokeWidth="0.6" />
      {/* Red Ribbon Bookmark */}
      <path d="M10.8 18.5v3.8l1.4-1.1 1.4 1.1v-3.8z" fill={active ? '#f87171' : '#ef4444'} />
      {/* Front Cover 3D Depth */}
      <rect x="4.2" y="3.6" width="13.6" height="16.2" rx="2.5" fill="#1e3a8a" />
      {/* Front Cover */}
      <rect x="4.2" y="2.6" width="13.6" height="16.2" rx="2.5" fill="url(#fv-book-grad)" />
      {/* Spine Highlight */}
      <path d="M4.2 2.6C5.1 2.6 5.8 3.4 5.8 4.6v12.2c0 1.2-0.7 2-1.6 2z" fill="#ffffff" opacity={active ? 0.35 : 0.25} />
      <line x1="6.4" y1="2.6" x2="6.4" y2="18.8" stroke="#1e3a8a" strokeWidth="0.7" opacity="0.5" />
      {/* Embossed White Chef's Hat */}
      <circle cx="9.2" cy="9.8" r="1.6" fill="url(#fv-hat-grad)" />
      <circle cx="11.2" cy="8.6" r="1.9" fill="url(#fv-hat-grad)" />
      <circle cx="13.2" cy="9.8" r="1.6" fill="url(#fv-hat-grad)" />
      <rect x="8.8" y="10" width="4.8" height="2.2" fill="url(#fv-hat-grad)" />
      <rect x="8.8" y="12" width="4.8" height="1.4" rx="0.5" fill="#ffffff" />
      <line x1="9.4" y1="12.7" x2="13" y2="12.7" stroke="#cbd5e1" strokeWidth="0.4" />
    </svg>
  )
}

export function SettingsIcon({ active = false, className = 'w-6 h-6', ...props }: NavIconProps) {
  const ringColor = active ? '#34d399' : '#10b981'
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="fv-gear-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="35%" stopColor="#64748b" />
          <stop offset="85%" stopColor="#475569" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="fv-gear-hub" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>
      {/* Ground Shadow */}
      <ellipse cx="12" cy="21.5" rx="6.8" ry="1.4" fill="#000000" opacity="0.28" />
      {/* 3D Depth / Base */}
      <path
        d="M10.8 2.8h2.4l0.5 2.2c0.6 0.2 1.2 0.6 1.7 1l2-1 1.7 1.7-1 2c0.4 0.5 0.8 1.1 1 1.7l2.2 0.5v2.4l-2.2 0.5c-0.2 0.6-0.6 1.2-1 1.7l1 2-1.7 1.7-2-1c-0.5 0.4-1.1 0.8-1.7 1l-0.5 2.2h-2.4l-0.5-2.2c-0.6-0.2-1.2-0.6-1.7-1l-2 1-1.7-1.7 1-2c-0.4-0.5-0.8-1.1-1-1.7l-2.2-0.5v-2.4l2.2-0.5c0.2-0.6 0.6-1.2 1-1.7l-1-2 1.7-1.7 2 1c0.5-0.4 1.1-0.8 1.7-1z"
        transform="translate(0, 0.8)"
        fill="#1e293b"
      />
      {/* Gear Front Face */}
      <path
        d="M10.8 2.8h2.4l0.5 2.2c0.6 0.2 1.2 0.6 1.7 1l2-1 1.7 1.7-1 2c0.4 0.5 0.8 1.1 1 1.7l2.2 0.5v2.4l-2.2 0.5c-0.2 0.6-0.6 1.2-1 1.7l1 2-1.7 1.7-2-1c-0.5 0.4-1.1 0.8-1.7 1l-0.5 2.2h-2.4l-0.5-2.2c-0.6-0.2-1.2-0.6-1.7-1l-2 1-1.7-1.7 1-2c-0.4-0.5-0.8-1.1-1-1.7l-2.2-0.5v-2.4l2.2-0.5c0.2-0.6 0.6-1.2 1-1.7l-1-2 1.7-1.7 2 1c0.5-0.4 1.1-0.8 1.7-1z"
        fill="url(#fv-gear-grad)"
      />
      {/* Top Tooth Edge Specular Highlight */}
      <path d="M10.8 2.8h2.4l0.5 1.5c-1.1-0.2-2.3-0.2-3.4 0z" fill="#ffffff" opacity={active ? 0.55 : 0.4} />
      {/* Recessed Center Hub */}
      <circle cx="12" cy="12.3" r="4.2" fill="#1e293b" />
      <circle cx="12" cy="11.8" r="3.9" fill="url(#fv-gear-hub)" />
      {/* Glowing Emerald Accent Ring */}
      <circle cx="12" cy="11.8" r="2.3" fill="#0f172a" />
      <circle cx="12" cy="11.8" r="2.3" fill="none" stroke={ringColor} strokeWidth="0.85" strokeOpacity="0.9" />
      <circle cx="11.2" cy="11" r="0.6" fill="#ffffff" opacity="0.6" />
    </svg>
  )
}

export function NavIcon({
  name,
  active = false,
  className = 'w-6 h-6',
}: {
  name: NavIconType
  active?: boolean
  className?: string
}) {
  switch (name) {
    case 'inventory':
      return <InventoryIcon active={active} className={className} />
    case 'add':
      return <AddItemIcon active={active} className={className} />
    case 'scan':
      return <ScanIcon active={active} className={className} />
    case 'recipes':
      return <RecipesIcon active={active} className={className} />
    case 'settings':
      return <SettingsIcon active={active} className={className} />
  }
}

export function NavSparks() {
  return (
    <span
      className="absolute -top-1 -right-1 pointer-events-none select-none animate-nav-sparks z-10"
      aria-hidden="true"
    >
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
        <path d="M2.5 8.5L4.5 2" stroke="#6ee7b7" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6.5 9.5L8.5 3.5" stroke="#a7f3d0" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  )
}
