import { useState, useEffect, useRef } from 'react'

export type NavIconType = 'inventory' | 'add' | 'scan' | 'recipes' | 'settings'

interface NavIconProps {
  active?: boolean
  className?: string
  animKey?: number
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

export function AddItemIcon({
  active = false,
  className = 'w-6 h-6',
  animKey,
}: NavIconProps) {
  const [isTossing, setIsTossing] = useState(false)
  const [tossId, setTossId] = useState(0)
  const prevActive = useRef(active)

  useEffect(() => {
    const was = prevActive.current
    prevActive.current = active

    // Trigger animation when tab becomes active
    if (active && !was) {
      setIsTossing(true)
      setTossId((prev) => prev + 1)
    }
  }, [active])

  // Also trigger when tab is clicked again while already active
  useEffect(() => {
    if (animKey !== undefined && active) {
      setIsTossing(true)
      setTossId((prev) => prev + 1)
    }
  }, [animKey, active])

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ overflow: 'visible' }}
      aria-hidden="true"
    >
      <svg
        key={tossId}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full block overflow-visible"
        onAnimationEnd={() => setIsTossing(false)}
      >
        <defs>
          <linearGradient id="fv-bag-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="25%" stopColor="#f59e0b" />
            <stop offset="80%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="fv-carrot-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
        </defs>

        {/* Ground Soft Shadow */}
        <ellipse cx="11" cy="21.5" rx="7.5" ry="1.4" fill="#000000" opacity="0.28" />

        {/* ── CARROT (launches & curves to right, lands inside basket) ── */}
        <g
          className={isTossing ? 'additem-carrot-toss' : ''}
          style={{ transformOrigin: '8.2px 4.6px' }}
        >
          {/* Carrot Body */}
          <path d="M7.1 4.3 L9.3 4.3 L8.4 8.5 C8.3 8.8 8.1 8.8 8.0 8.5 Z" fill="url(#fv-carrot-body)" />
          {/* Texture ridges */}
          <line x1="7.4" y1="5.4" x2="8.8" y2="5.4" stroke="#c2410c" strokeWidth="0.4" strokeOpacity="0.7" strokeLinecap="round" />
          <line x1="7.6" y1="6.6" x2="8.6" y2="6.6" stroke="#c2410c" strokeWidth="0.4" strokeOpacity="0.7" strokeLinecap="round" />
          {/* Carrot Leaves / Fronds */}
          <path d="M8.2 4.3 C7.8 2.7 6.6 2.3 6.3 3.1 C7.0 3.6 7.6 4.0 8.2 4.3 Z" fill="#22c55e" />
          <path d="M8.2 4.3 C8.2 2.2 9.3 1.9 9.7 2.9 C9.1 3.5 8.6 3.9 8.2 4.3 Z" fill="#16a34a" />
          <path d="M8.2 4.3 C8.0 2.1 8.7 1.4 9.0 2.1 C8.9 2.9 8.7 3.6 8.2 4.3 Z" fill="#15803d" />
        </g>

        {/* ── APPLE (launches & curves to left, lands inside basket) ── */}
        <g
          className={isTossing ? 'additem-apple-toss' : ''}
          style={{ transformOrigin: '14.2px 5.0px' }}
        >
          <circle cx="14.2" cy="5.2" r="2.3" fill="#ef4444" />
          <circle cx="13.4" cy="4.3" r="0.65" fill="#ffffff" opacity="0.65" />
          <path d="M14.2 3.1c0.3-0.6 0.9-0.8 1.3-0.5" stroke="#15803d" strokeWidth="0.8" strokeLinecap="round" />
        </g>

        {/* ── BASKET BODY & FRONT RIM (renders in front of groceries so they fall INSIDE) ── */}
        <g
          className={isTossing ? 'additem-basket-toss' : ''}
          style={{ transformOrigin: '11px 21px' }}
        >
          {/* Bag 3D Depth / Base */}
          <path d="M4.5 7.5L5.5 20.2C5.6 21 6.3 21.6 7.1 21.6h9c0.8 0 1.5-0.6 1.6-1.4l1-12.7z" fill="#92400e" />
          {/* Bag Front Face */}
          <path d="M4.5 7L5.5 19.8C5.6 20.6 6.3 21.2 7.1 21.2h9c0.8 0 1.5-0.6 1.6-1.4l1-12.8z" fill="url(#fv-bag-grad)" />
          {/* Bag Folded Top Rim */}
          <path d="M4 7c0-0.6 0.5-1 1.1-1h13.8c0.6 0 1.1 0.4 1.1 1s-0.5 1-1.1 1H5.1C4.5 8 4 7.6 4 7z" fill="#fbbf24" />
          {/* Bag Center Creases */}
          <path d="M11 8.5v11.5M8.2 9l0.8 11M13.8 9l-0.8 11" stroke="#b45309" strokeWidth="0.7" strokeOpacity="0.4" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  )
}

export function ScanIcon({
  active = false,
  className = 'w-6 h-6',
  animKey,
}: NavIconProps) {
  const [isFlashing, setIsFlashing] = useState(false)
  const [flashId, setFlashId] = useState(0)
  const prevActive = useRef(active)

  useEffect(() => {
    const was = prevActive.current
    prevActive.current = active

    if (active && !was) {
      setIsFlashing(true)
      setFlashId((c) => c + 1)
    }
  }, [active])

  useEffect(() => {
    if (animKey !== undefined && active) {
      setIsFlashing(true)
      setFlashId((c) => c + 1)
    }
  }, [animKey, active])

  const bracketColor = active ? '#34d399' : '#10b981'

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ overflow: 'visible' }}
      aria-hidden="true"
    >
      <svg
        key={flashId}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full block overflow-visible"
        onAnimationEnd={() => setIsFlashing(false)}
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
          <radialGradient id="fv-flash-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="25%" stopColor="#e0f2fe" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="85%" stopColor="#0284c7" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Camera Assembly (wiggles with tactile shutter recoil on flash) */}
        <g
          className={isFlashing ? 'animate-scan-wiggle' : ''}
          style={{ transformOrigin: '12px 13px' }}
        >
          {/* Ground Shadow */}
          <ellipse cx="12" cy="21.5" rx="6.5" ry="1.4" fill="#000000" opacity="0.28" />

          {/* Camera Body 3D Depth */}
          <rect x="4.8" y="7.2" width="14.4" height="11.8" rx="2.8" fill="#0f172a" />
          <rect x="7" y="4.8" width="4.2" height="2.5" rx="1.1" fill="#0f172a" />

          {/* Shutter Button & Front Face */}
          <rect x="7" y="4.2" width="4.2" height="2.5" rx="1.1" fill="#94a3b8" />
          <rect x="4.8" y="6.4" width="14.4" height="11.8" rx="2.8" fill="url(#fv-cam-grad)" />

          {/* Camera Top Bevel Highlight (glares during flash) */}
          {isFlashing && (
            <path
              d="M13.5 6.4 h5.2"
              stroke="#ffffff"
              strokeWidth="0.8"
              strokeLinecap="round"
              className="animate-scan-bevel-glint"
            />
          )}

          {/* Top Flash Window */}
          <rect
            x="15"
            y="7.8"
            width="2.4"
            height="1.6"
            rx="0.6"
            fill={isFlashing ? '#ffffff' : active ? '#7dd3fc' : '#38bdf8'}
            opacity={isFlashing ? 1 : 0.9}
            className={isFlashing ? 'animate-scan-flash-window' : ''}
          />

          {/* Multi-Ring Lens */}
          <circle cx="12" cy="12.4" r="4.6" fill="#0f172a" />
          <circle cx="12" cy="12" r="4.4" fill="url(#fv-lens-bezel)" />
          <circle cx="12" cy="12" r="3.3" fill="#020617" />
          <circle cx="12" cy="12" r="2.1" fill="url(#fv-aperture)" />
          <circle cx="12" cy="12" r="1.1" fill="#020617" />
          <circle cx="10.8" cy="10.8" r="0.7" fill="#ffffff" opacity={active ? 0.9 : 0.75} />

          {/* Lens Rim Reflection during flash */}
          {isFlashing && (
            <path
              d="M14.4 9.4 A4.4 4.4 0 0 0 11.4 7.6"
              stroke="#ffffff"
              strokeWidth="0.85"
              strokeLinecap="round"
              className="animate-scan-lens-glint"
            />
          )}

          {/* ── CAMERA FLASH OVERLAY (Centered at Flash Window: cx=16.2, cy=8.6) ── */}
          {isFlashing && (
            <g transform="translate(16.2, 8.6)">
              {/* Soft Cyan-White Radial Halo Bloom */}
              <circle cx="0" cy="0" r="9" fill="url(#fv-flash-halo)" className="animate-scan-halo" />

              {/* Radiant Starburst Light Rays */}
              <g className="animate-scan-starburst" style={{ transformOrigin: '0px 0px' }}>
                {/* Primary Cardinal Rays */}
                <path d="M0 -11 L0.7 0 L0 11 L-0.7 0 Z" fill="#ffffff" opacity="0.95" />
                <path d="M-11 0 L0 0.7 L11 0 L0 -0.7 Z" fill="#ffffff" opacity="0.95" />

                {/* Diagonal 45-degree Rays */}
                <g transform="rotate(45)">
                  <path d="M0 -8.2 L0.6 0 L0 8.2 L-0.6 0 Z" fill="#ffffff" opacity="0.88" />
                  <path d="M-8.2 0 L0 0.6 L8.2 0 L0 -0.6 Z" fill="#ffffff" opacity="0.88" />
                </g>

                {/* Intermediate Cyan Frills */}
                <g transform="rotate(22.5)">
                  <path d="M0 -5.2 L0.4 0 L0 5.2 L-0.4 0 Z" fill="#bae6fd" opacity="0.65" />
                  <path d="M-5.2 0 L0 0.4 L5.2 0 L0 -0.4 Z" fill="#bae6fd" opacity="0.65" />
                </g>
                <g transform="rotate(67.5)">
                  <path d="M0 -5.2 L0.4 0 L0 5.2 L-0.4 0 Z" fill="#bae6fd" opacity="0.65" />
                  <path d="M-5.2 0 L0 0.4 L5.2 0 L0 -0.4 Z" fill="#bae6fd" opacity="0.65" />
                </g>

                {/* Brilliant Center Disks */}
                <circle cx="0" cy="0" r="3.2" fill="#bae6fd" opacity="0.6" />
                <circle cx="0" cy="0" r="2.0" fill="#ffffff" />
                <circle cx="0" cy="0" r="1.1" fill="#ffffff" />
              </g>
            </g>
          )}
        </g>

        {/* Glowing Green Scanning Corner Brackets */}
        <path d="M2.8 6.5V4C2.8 3.3 3.3 2.8 4 2.8H6.5" stroke={bracketColor} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M17.5 2.8H20c0.7 0 1.2 0.5 1.2 1.2v2.5" stroke={bracketColor} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2.8 17.5V20c0 0.7 0.5 1.2 1.2 1.2H6.5" stroke={bracketColor} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M17.5 21.2H20c0.7 0 1.2-0.5 1.2-1.2v-2.5" stroke={bracketColor} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

export function RecipesIcon({
  active = false,
  className = 'w-6 h-6',
  animKey,
}: NavIconProps) {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{
        perspective: '140px',
        perspectiveOrigin: '30% 50%',
      }}
      aria-hidden="true"
    >
      <svg
        key={active ? `recipes-open-${animKey ?? 0}` : 'recipes-closed'}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full block overflow-visible"
      >
        <defs>
          <linearGradient id="fv-book-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93c5fd" />
            <stop offset="30%" stopColor="#3b82f6" />
            <stop offset="85%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
          <linearGradient id="fv-hat-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="80%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
          <linearGradient id="fv-page-l" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="25%" stopColor="#ffffff" />
            <stop offset="92%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="fv-page-r" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="8%" stopColor="#ffffff" />
            <stop offset="85%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f1f5f9" />
          </linearGradient>
        </defs>

        {/* Soft Ground Shadow */}
        <ellipse cx="12" cy="19.2" rx="6.2" ry="1.3" fill="#000000" opacity="0.25" />

        {active ? (
          /* ── SMOOTH PAGES UNFOLD (Open pages smoothly fan open outward with spring settle) ── */
          <g className="animate-cookbook-unfold origin-center">
              {/* Blue Outer Cover Base */}
              <path
                d="M4.8 5.2 L12 5.8 L19.2 5.2 C19.5 5.2 19.8 5.5 19.8 5.8 L19.8 16.4 C19.8 16.7 19.5 17.0 19.2 17.0 L12 16.5 L4.8 17.0 C4.5 17.0 4.2 16.7 4.2 16.4 L4.2 5.8 C4.2 5.5 4.5 5.2 4.8 5.2 Z"
                fill="#1e3a8a"
              />

              {/* Left Page (Curved open page) */}
              <path
                d="M5.2 5.6 C7.4 5.9 9.6 5.7 12 6.0 L12 16.2 C9.6 15.9 7.4 16.1 5.2 15.8 Z"
                fill="url(#fv-page-l)"
              />

              {/* Right Page (Curved open page) */}
              <path
                d="M12 6.0 C14.4 5.7 16.6 5.9 18.8 5.6 L18.8 15.8 C16.6 16.1 14.4 15.9 12 16.2 Z"
                fill="url(#fv-page-r)"
              />

              {/* Center Spine Fold / Gutter Shadow */}
              <line x1="12" y1="6.0" x2="12" y2="16.2" stroke="#94a3b8" strokeWidth="0.6" />

              {/* Left Page Recipe Writing Lines */}
              <line x1="6.8" y1="7.8" x2="10.4" y2="7.8" stroke="#3b82f6" strokeWidth="0.75" strokeLinecap="round" />
              <line x1="6.8" y1="9.6" x2="10.8" y2="9.6" stroke="#94a3b8" strokeWidth="0.55" strokeLinecap="round" />
              <line x1="6.8" y1="11.2" x2="10.5" y2="11.2" stroke="#94a3b8" strokeWidth="0.55" strokeLinecap="round" />
              <line x1="6.8" y1="12.8" x2="10.0" y2="12.8" stroke="#94a3b8" strokeWidth="0.55" strokeLinecap="round" />
              <line x1="6.8" y1="14.4" x2="10.6" y2="14.4" stroke="#94a3b8" strokeWidth="0.55" strokeLinecap="round" />

              {/* Right Page Recipe Writing Lines */}
              <line x1="13.2" y1="7.8" x2="17.2" y2="7.8" stroke="#94a3b8" strokeWidth="0.55" strokeLinecap="round" />
              <line x1="13.2" y1="9.6" x2="17.2" y2="9.6" stroke="#94a3b8" strokeWidth="0.55" strokeLinecap="round" />
              <line x1="13.2" y1="11.2" x2="16.8" y2="11.2" stroke="#94a3b8" strokeWidth="0.55" strokeLinecap="round" />
              <line x1="13.2" y1="12.8" x2="17.0" y2="12.8" stroke="#94a3b8" strokeWidth="0.55" strokeLinecap="round" />
              <line x1="13.2" y1="14.4" x2="16.2" y2="14.4" stroke="#94a3b8" strokeWidth="0.55" strokeLinecap="round" />

              {/* Red Ribbon Bookmark hanging from center spine */}
              <path
                d="M11.2 16.0 v3.0 l0.8 -0.7 l0.8 0.7 v-3.0 z"
                fill="#ef4444"
                className="animate-cookbook-ribbon"
              />
            </g>
        ) : (
          /* ── CLOSED COOKBOOK (Inactive state: Classic icon with chef's hat emblem) ── */
          <g className="origin-center">
            {/* Back Cover 3D Depth */}
            <rect x="5.8" y="4.2" width="12.4" height="14.4" rx="2.2" fill="#1e3a8a" />

            {/* White Pages Block Edge (visible on right) */}
            <path d="M6.0 4.5 h11.2 c1.0 0 1.8 0.7 1.8 1.8 v10.8 c0 1.0 -0.8 1.8 -1.8 1.8 H6.0 z" fill="#f8fafc" />
            <line x1="18.0" y1="6.5" x2="18.0" y2="17.0" stroke="#cbd5e1" strokeWidth="0.7" />
            <line x1="16.6" y1="5.5" x2="16.6" y2="18.0" stroke="#e2e8f0" strokeWidth="0.7" />

            {/* Red Ribbon Bookmark */}
            <path d="M10.8 17.5 v3.4 l1.2 -0.9 l1.2 0.9 v-3.4 z" fill="#ef4444" />

            {/* Front Cover 3D Depth */}
            <rect x="4.6" y="4.6" width="12.4" height="14.4" rx="2.2" fill="#1e3a8a" />

            {/* Front Cover Face */}
            <rect x="4.6" y="3.6" width="12.4" height="14.4" rx="2.2" fill="url(#fv-book-grad)" />

            {/* Spine Highlight */}
            <path
              d="M4.6 3.6 C5.4 3.6 6.0 4.3 6.0 5.4 v10.8 c0 1.1 -0.6 1.8 -1.4 1.8 z"
              fill="#ffffff"
              opacity="0.32"
            />
            <line x1="6.6" y1="3.6" x2="6.6" y2="18.0" stroke="#1e3a8a" strokeWidth="0.6" opacity="0.5" />

            {/* Embossed White Chef's Hat Emblem */}
            <circle cx="9.2" cy="10.0" r="1.4" fill="url(#fv-hat-grad)" />
            <circle cx="11.0" cy="8.9" r="1.7" fill="url(#fv-hat-grad)" />
            <circle cx="12.8" cy="10.0" r="1.4" fill="url(#fv-hat-grad)" />
            <rect x="8.8" y="10.2" width="4.4" height="2.0" fill="url(#fv-hat-grad)" />
            <rect x="8.8" y="11.9" width="4.4" height="1.2" rx="0.4" fill="#ffffff" />
            <line x1="9.3" y1="12.5" x2="12.7" y2="12.5" stroke="#cbd5e1" strokeWidth="0.35" />
          </g>
        )}
      </svg>
    </div>
  )
}

export function SettingsIcon({
  active = false,
  className = 'w-6 h-6',
  animKey,
}: NavIconProps) {
  const [isSpinning, setIsSpinning] = useState(false)
  const [spinId, setSpinId] = useState(0)
  const prevActive = useRef(active)

  useEffect(() => {
    const was = prevActive.current
    prevActive.current = active
    if (active && !was) {
      setIsSpinning(true)
      setSpinId((n) => n + 1)
    }
  }, [active])

  useEffect(() => {
    if (animKey !== undefined && active) {
      setIsSpinning(true)
      setSpinId((n) => n + 1)
    }
  }, [animKey, active])

  const ringColor = active ? '#34d399' : '#10b981'

  return (
    <svg
      key={spinId}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      onAnimationEnd={() => setIsSpinning(false)}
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
        <radialGradient id="fv-gear-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#34d399" stopOpacity={isSpinning ? 0.5 : 0} />
          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ground Shadow */}
      <ellipse cx="12" cy="21.5" rx="6.8" ry="1.4" fill="#000000" opacity="0.28" />

      {/* Spinning gear group — rotates around center (12, 11.8) */}
      <g
        className={isSpinning ? 'animate-gear-spin' : ''}
        style={{ transformOrigin: '12px 11.8px' }}
      >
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
      </g>


      {/* Hub stays centered (not part of spin group to avoid warping) */}
      {/* Glow halo during spin */}
      {isSpinning && (
        <circle cx="12" cy="11.8" r="6" fill="url(#fv-gear-glow)" className="animate-gear-glow" />
      )}
      {/* Recessed Center Hub */}
      <circle cx="12" cy="12.3" r="4.2" fill="#1e293b" />
      <circle cx="12" cy="11.8" r="3.9" fill="url(#fv-gear-hub)" />
      {/* Glowing Emerald Accent Ring */}
      <circle cx="12" cy="11.8" r="2.3" fill="#0f172a" />
      <circle
        cx="12"
        cy="11.8"
        r="2.3"
        fill="none"
        stroke={ringColor}
        strokeWidth="0.85"
        strokeOpacity="0.9"
        className={isSpinning ? 'animate-gear-ring-pulse' : ''}
      />
      <circle cx="11.2" cy="11" r="0.6" fill="#ffffff" opacity="0.6" />
    </svg>
  )
}

export function NavIcon({
  name,
  active = false,
  className = 'w-6 h-6',
  animKey,
}: {
  name: NavIconType
  active?: boolean
  className?: string
  animKey?: number
}) {
  switch (name) {
    case 'inventory':
      return <InventoryIcon active={active} className={className} />
    case 'add':
      return <AddItemIcon active={active} className={className} animKey={animKey} />
    case 'scan':
      return <ScanIcon active={active} className={className} animKey={animKey} />
    case 'recipes':
      return <RecipesIcon active={active} className={className} animKey={animKey} />
    case 'settings':
      return <SettingsIcon active={active} className={className} animKey={animKey} />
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
