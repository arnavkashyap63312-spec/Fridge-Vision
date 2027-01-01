# Fridge Vision — Design System (`design.md`)

## 1. Framework Identification

> **Important:** This repository does **not** use a Python UI framework (no Streamlit, Gradio, NiceGUI, Reflex, Dash, or Jinja/HTML templates).
>
> - **Backend (`app/`)**: Pure **FastAPI** (`0.128.8`) JSON REST API with Uvicorn, SQLAlchemy, Pydantic, and `google-genai`.
> - **Frontend (`frontend/`)**: **React 19 + TypeScript + Vite 8 + Tailwind CSS v4** (`@tailwindcss/vite`), packaged as an installable PWA with `vite-plugin-pwa`.

Because the UI lives in `frontend/`, this design system is built around **Tailwind CSS v4 (`@theme inline`)** utility classes and **custom CSS variables/rules** in [`frontend/src/index.css`](frontend/src/index.css), paired with shared React primitives in [`frontend/src/components/ui.tsx`](frontend/src/components/ui.tsx).

---

## 2. Design Direction: Botanical Minimal

Warm cream surfaces, muted olive/sage botanical accents, soft hairline borders, gentle shadows, and generous breathing room. Light mode is the default; dark mode activates via the `.dark` class on `<html>` (`@custom-variant dark (&:where(.dark, .dark *));`).

---

## 3. Color Palette (CSS Custom Properties)

Defined on `:root` (light) and `.dark` (dark) in `frontend/src/index.css`, then mapped to Tailwind tokens via `@theme inline`.

### Core Surfaces & Ink

| Token | Tailwind Alias | Light | Dark | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--bg` | `bg-bg` | `#F7F4ED` | `#171B18` | App canvas & status-bar theme color |
| `--surface` | `bg-surface` | `#FCFBF7` | `#202621` | Cards, inputs, modals, bottom dock |
| `--surface-subtle` | `bg-surface-subtle` | `#EFECE3` | `#29312A` | Disabled states, switch tracks, wells |
| `--surface-hover` | `bg-surface-hover` | `#F5E3D9` | `#323D33` | Hover states on interactive surfaces |
| `--text` | `text-ink` | `#2E332A` | `#F3F1E8` | Primary body text |
| `--text-muted` | `text-muted` | `#6E7665` | `#B0B9AA` | Captions, placeholders, inactive tabs |
| `--border` | `border-line` | `#D9DCD1` | `#3A463B` | Subtle hairline borders |
| `--border-strong` | `border-line-strong` | `#B9BFB0` | `#526151` | Emphasized borders & hover outlines |

### Brand & Semantic Accents

| Token | Light | Dark | Usage |
| :--- | :--- | :--- | :--- |
| `--primary` | `#AEB99A` | `#B9C99F` | Primary buttons, active nav pill, switches |
| `--primary-hover` | `#9FAA8B` | `#C9D7B1` | Primary hover |
| `--primary-ink` | `#2E3626` | `#20271D` | Text on `--primary` |
| `--primary-soft` | `#E8ECE1` | `rgba(185, 201, 159, 0.14)` | Soft highlight badges & notices |
| `--primary-border` | `#C4CEB4` | `rgba(185, 201, 159, 0.34)` | Borders around soft highlights |
| `--green` / `--navy` | `#59664B` | `#A9C28F` / `#D2DCC2` | Headings (`text-navy`), focus rings, links |
| `--urgent` | `#A65242` | `#F09A86` | Expired / danger accents |
| `--urgent-soft` | `#F3DDD5` | `rgba(240, 154, 134, 0.14)` | Expired / "Check this" background |
| `--urgent-border` | `#DFB6A9` | `rgba(240, 154, 134, 0.34)` | Expired / danger borders |
| `--soon` | `#C9826E` | `#F0C08D` | Expiring soon warnings |
| `--soon-soft` | `#F5E3D9` | `rgba(240, 192, 141, 0.13)` | Soon-to-expire background |
| `--soon-border` | `#E5C5B5` | `rgba(240, 192, 141, 0.30)` | Soon-to-expire border |
| `--neutral-soft` | `#ECECE5` | `rgba(232, 237, 225, 0.07)` | No-date / neutral badges |

---

## 4. Typography & Hierarchy

Loaded locally via Fontsource (no external CDN dependency, works offline in the PWA):

- **Display (`font-display`)**: `"Bricolage Grotesque Variable"`, fallback `"Figtree"`, system sans
- **Body (`font-sans`)**: `"Figtree"`, system sans

| Role | Mobile (`< 640px`) | Desktop (`>= 640px`) | Weight | Tracking / Leading |
| :--- | :--- | :--- | :--- | :--- |
| Page title (`h1`) | `26px` | `30px`–`36px` (`text-3xl`/`text-4xl`) | `600` (Semibold) | `-0.02em`, `leading-none` |
| Section heading (`h2`) | `16px`–`18px` | `18px`–`24px` (`text-lg`/`text-2xl`) | `600` (Semibold) | `-0.01em` |
| Card title / primary label | `14px`–`15px` | `14px`–`16px` | `500`–`600` | Default |
| Body / controls | `14px` (`text-sm`) | `14px` (`text-sm`) | `400`–`500` | Relaxed |
| Metadata / badges / captions | `11px`–`12px` | `12px` (`text-xs`) | `500`–`600` | `tabular-nums` for counts |
| Bottom tab labels | `10.5px`–`11px` | N/A (floating pill nav) | `500` (`600` active) | `-0.01em`, `leading-none` |

---

## 5. Radii, Borders, Padding & Elevation

### Radii
- `--radius-sm`: `10px` (compact buttons, small controls)
- `--radius-md`: `12px` (inputs, selects, default buttons, notices)
- `--radius-lg`: `16px` (cards, native dialogs on desktop)
- Bottom sheets (mobile modals/dialogs): `22px 22px 0 0`
- Bottom dock (`.fv-mobile-nav`): `24px 24px 0 0`
- Pills, chips, avatars, nav tab indicators: `rounded-full` / `20px`

### Borders
- Always use **1px hairline borders** (`border-line`), stepping up to `border-line-strong` on hover or focus-adjacent states.
- Avoid heavy colored outlines or nested double borders.

### Shadows
- **Card (`--shadow-card`)**:
  - Light: `0 1px 3px rgba(46, 51, 42, 0.04)`
  - Dark: `0 1px 2px rgba(0, 0, 0, 0.22)`
- **Soft (`--shadow-soft`)**:
  - Light: `0 1px 2px rgba(46, 51, 42, 0.04), 0 4px 12px rgba(46, 51, 42, 0.05)`
  - Dark: `0 2px 10px rgba(0, 0, 0, 0.28)`
- **Float (`--shadow-float`)**:
  - Light: `0 12px 32px rgba(46, 51, 42, 0.11), 0 2px 6px rgba(46, 51, 42, 0.05)`
  - Dark: `0 14px 36px rgba(0, 0, 0, 0.45), 0 2px 6px rgba(0, 0, 0, 0.3)`
- **Modal (`--shadow-modal`)**:
  - Light: `0 16px 40px rgba(46, 51, 42, 0.16)`
  - Dark: `0 20px 48px rgba(0, 0, 0, 0.55)`

### Spacing & Padding
- **Page horizontal padding (`.fv-safe-x`)**: `max(1rem, env(safe-area-inset-left/right))` on phones, `1.5rem` on `sm`, `2rem` on `md`.
- **Page vertical rhythm**: `space-y-3` on phones, `sm:space-y-6` / `sm:space-y-7` on desktop.
- **Cards**: `p-3.5` to `p-5` (`14px`–`20px`) on phones; `sm:p-5` to `sm:p-6` on desktop.
- **Tap targets**: At least `40px`–`44px` (`max-md:min-h-10` / `max-md:min-h-11`, `touch-manipulation`) for mobile buttons, chips, inputs, and switches.

---

## 6. Navigation, PWA & Responsive Rules

- **Desktop (`>= 768px`)**: Floating translucent pill header centered at the top with brand mark, wordmark, and all 6 tabs.
- **Phone (`< 768px`)**:
  - No top brand bar — page title sits directly below `env(safe-area-inset-top)` with a subtle theme-matched top safe-area scrim (`bg-bg/92 backdrop-blur-md`).
  - Settings lives in a circular `40px` gear button (`MobileSettingsButton`) aligned with each page's `<h1>` title.
  - Bottom navigation dock (`.fv-mobile-nav`) holds 5 primary tabs (`Inventory`, `Expiration`, `Add`, `Consume`, `Recipes`) with rounded top corners (`24px 24px 0 0`), solid opaque `var(--surface)` background, soft upward shadow, and `env(safe-area-inset-bottom)` padding.
  - `.fv-main` keeps `padding-bottom: calc(6.75rem + env(safe-area-inset-bottom, 0px))` so the last item scrolls fully above the dock.
  - Filter chip rows use `.fv-scrollbar-none` for clean single-row horizontal swiping.
  - Modals and native `<dialog>` elements transform into bottom sheets sliding from the bottom edge.
  - Corner botanical SVGs soften (`0.14` light / `0.085` dark) so they never compete with content.
- **Motion & Accessibility**:
  - Use opacity-only page transitions (`calm-fade-in`, `backwards` fill) so `<main>` never holds a persistent `transform` containing block on iOS Safari.
  - Use crisp non-overshooting easing (`cubic-bezier(0.25, 0.9, 0.3, 1)`) for the nav pill and bottom sheets.
  - Respect `prefers-reduced-motion: reduce` across all animations.
  - Visible focus ring: `:focus-visible { outline: 2px solid var(--navy); }`.

---

## 7. Core UI Primitives (`frontend/src/components/ui.tsx`)

- **`Button`**: Variants `primary`, `secondary`, `ghost`, `danger`, `forest`; sizes `sm` (`rounded-[10px]`) and `md` (`rounded-[12px]`).
- **`Card`**: `rounded-[16px] border border-line bg-surface shadow-[var(--shadow-card)]`.
- **`Badge`**: `rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap`.
- **`Switch`**: Accessible `role="switch"` pill toggle with generous touch hit area (`after:-inset-2.5`).
- **`inputClassName` / `selectClassName`**: Full-width `rounded-[12px]` controls with `focus:border-navy focus:ring-2 focus:ring-navy/15`.
- **`MobileSettingsButton`**: Phone-only (`md:hidden`) gear button rendered inline with page titles.

---

## 8. Theme Sync & Status Bar Setup

To keep browser chrome and iOS home-screen status bars matched to the active theme with no flash:
- [`frontend/index.html`](frontend/index.html) sets `viewport-fit=cover`, `apple-mobile-web-app-status-bar-style="black-translucent"`, and runs an inline pre-paint script to apply `.dark`, `color-scheme`, `html` background, and `<meta name="theme-color">`.
- [`frontend/src/context/SettingsProvider.tsx`](frontend/src/context/SettingsProvider.tsx) syncs those values in `useLayoutEffect` whenever the theme changes (`#F7F4ED` light, `#171B18` dark).
