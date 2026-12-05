# DESIGN_SYSTEM.md — Nedal Elabid OS

Source of truth: **https://nedalmarketing.com/** as served on **2026-12-05**.
Every brand value below was read from the live site's HTML and its stylesheet
`/_next/static/css/548fd2fb4181ee45.css` (73,654 bytes). Nothing in the
**Brand** sections was invented. Values the product needs but the site does not
define are listed separately under **Functional (non-brand)** and are labelled as such.

The tokens are implemented in `src/app/globals.css`.

---

## 1. Extraction method & evidence

| Item | How it was obtained |
|---|---|
| HTML | `GET https://nedalmarketing.com/` → 200, 256,198 bytes, `<html lang="ar" dir="rtl">` |
| CSS | `GET /_next/static/css/548fd2fb4181ee45.css` → tokens parsed from `:root` and component classes |
| Favicon | `GET /favicon.ico` → 200, `image/x-icon`, 6 frames: 16, 32, 48, 64, 128, 256 px (PNG inside ICO). SHA-256 `8a30680779ef91547eec5807cf981a242b3f39c18da7b2994922701713ff464d` |
| Site stack (informational) | Next.js (`/_next/` assets) + Supabase Storage for media |

Probed and **not found** on the site (HTTP 404): `/icon.png`, `/icon.svg`,
`/apple-icon.png`, `/apple-touch-icon.png`, `/manifest.json`,
`/manifest.webmanifest`, `/site.webmanifest`, `/logo.svg`, `/images/logo.svg`.
The `og:image` is hosted on `gmaldnysgcqcdapnkwds.supabase.co`, which this
build environment's network does not allow, so it was **not inspected** (see KNOWN_ISSUES KI-003).

## 2. Logo, monogram, favicon

| Element | Finding | Used in this project |
|---|---|---|
| **Brand mark / monogram** | The favicon is a calligraphic Arabic **«ن»** in lime on solid black. Pixel sampling of the 256 px frame: background `#000000`, mark ≈ `#B5FA18` (antialiased range `#B5FA18`–`#B7FB19`). | `public/brand/original/favicon-{16..256}.png` (frames extracted byte-for-byte from the ICO) |
| **Favicon** | `/favicon.ico` (6 sizes) | `src/app/favicon.ico` — **identical file** (same SHA-256) |
| **Logo (image)** | **None exists.** The site has no logo file. Header and footer render the name as live text: `نضال الأبيض` (footer `.display`, header pill link). | Wordmark rendered as text in the brand fonts (`BrandLockup`), plus the original monogram image |
| **App icon / PWA** | Derived from the original 256 px frame only: `src/app/icon.png` (256, unchanged), `src/app/apple-icon.png` (180, Lanczos downscale), `public/icons/icon-192.png` (192, downscale). | Browser tab, login page, app header, iOS home screen, manifest |

Not done on purpose: no redraw, no vectorisation, no AI-generated alternative, no
upscaled 512 px icon (would degrade the mark; KI-002).

Note on accent mismatch: the favicon lime (`≈#B5FA18`) is slightly different
from the CSS accent (`#BEF532`). Both are original. UI uses the CSS value; the
icon is never recoloured.

## 3. Colour tokens

### 3.1 Brand surfaces (exact site values, `:root`)

| Token | HEX | Use in the app |
|---|---|---|
| `--color-void` | `#000000` | Page background (site `html`/`body` background) |
| `--color-ink` | `#0A0A0A` | Cards, sidebar, inputs |
| `--color-graphite` | `#111111` | Hover rows, inset blocks |
| `--color-graphite-soft` | `#181818` | Active nav item, icon chips |
| `--color-graphite-hard` | `#222222` | Avatars, progress tracks, neutral badge |
| `--color-offwhite` | `#FFFFFF` | Primary text |
| `--color-paper` | `#F5F5F5` | Reserved (defined on site, light surfaces / print) |
| `--color-muted` | `#9A9A9A` | Secondary text, labels |
| `--color-dim` | `#5F5F5F` | Tertiary text, disabled, placeholders (**not** for body text; see §8) |
| `--color-line` | `#FFFFFF1F` (white 12%) | Hairline borders, dividers |
| `--color-line-strong` | `#FFFFFF42` (white 26%) | Emphasised borders, outline buttons |
| theme-color meta | `#08090B` | Site `<meta name="theme-color">`. App uses `#000000` to match the actual page background. |

### 3.2 Brand accent (exact site values)

| Token | HEX | Use |
|---|---|---|
| `--accent` | `#BEF532` | Primary CTA, active nav icon, focus ring, selection, key counters |
| `--accent-ink` | `#000000` | Text on accent |
| `--accent-hover` | `#D6FF7A` | Observed in site CSS (hover/highlight variant) |
| `--accent-press` | `#A9E024` | Observed in site CSS (pressed/darker variant) |
| `--accent-wash` | `#BEF53224` | Accent at 14% for subtle backgrounds (observed) |
| `::selection` | accent / accent-ink | As on the site |

The site sets `--accent-from` = `--accent-to` = `#BEF532`, so there is **no
brand gradient**. The app uses no gradients except the site's own button
"shine" sweep (§6).

### 3.3 Functional (non-brand) status colours

The site has no status palette (only Tailwind's emerald-400/500 appear, used
decoratively). A work-management system needs a few functional colours, used
**only** to convey state, at low saturation on the dark surface:

| Token | HEX | Meaning |
|---|---|---|
| `--status-danger` | `#FF6B5E` | Overdue, blocked, destructive |
| `--status-warning` | `#F5B83D` | Needs revisions, renewal soon, workload high, DEMO tag |
| `--status-success` | `#34D399` | Approved / delivered (= emerald-400, present in site CSS) |
| `--status-info` | `#7CB8FF` | In progress |
| `*-wash` | same at 12% alpha | Badge backgrounds |

"In review" uses the brand accent (it is the owner's main call to action).
Owner may veto these four values; replacing them is a one-file change.

## 4. Typography

| Role | Family | Source on site | Weights loaded on site |
|---|---|---|---|
| Arabic UI + body (default for `lang=ar`) | **IBM Plex Sans Arabic** | `--font-arabic`, `[lang=ar]{--font-display: var(--font-arabic), …}` | 300, 400, 500, 600, 700 |
| Latin display / labels / numbers | **JetBrains Mono** (variable) | `--font-mono`, default font for the English site | 100–800 |

App rules:
- `body` → IBM Plex Sans Arabic (it also contains Latin glyphs, so mixed text stays in one face).
- `.num` → JetBrains Mono + `tabular-nums` for IDs (`T-1002`), counts, money, times in tables.
- English brand line "Nedal Elabid" → JetBrains Mono, uppercase, `tracking 0.22em`, as the site's labels.
- Fonts are **self-hosted** from npm (`@fontsource/ibm-plex-sans-arabic`, `@fontsource-variable/jetbrains-mono`), the same OFL fonts the site self-hosts, so there are no runtime requests to Google Fonts.

Type scale (site uses Tailwind defaults; app adopts the same):

| Token | Size / line-height | Typical use |
|---|---|---|
| `text-xs` | 12 / 16 | meta, badges |
| `text-sm` | 14 / 20 | table rows, secondary text |
| `text-base` | 16 / 24 | body, **all form inputs** (prevents iOS zoom) |
| `text-lg` | 18 / 28 | — |
| `text-2xl` | 24 / 32 | page titles (mobile) |
| `text-3xl` | 30 / 36 | page titles (desktop), KPI numbers |
| `.label` | 11 px, `0.22em`, uppercase, muted. **Arabic: 12 px, letter-spacing 0** (site rule `[lang=ar] .label{letter-spacing:0}`) | section labels |
| `.display` (site) | 700, `-0.04em`, line-height .9; Arabic: letter-spacing 0, line-height 1.4 | reserved for brand moments (login) |

## 5. Shape, spacing, layout

| Token | Value (site) | App usage |
|---|---|---|
| Spacing unit | `--spacing: .25rem` (4 px) | All spacing is multiples of 4 |
| `--radius-md` | 6 px | small chips |
| `--radius-lg` | 8 px | — |
| `--radius-xl` | 12 px | inputs, rows, inner blocks |
| `--radius-2xl` | 16 px | cards |
| `rounded-full` | pill | **all buttons, nav pills, badges** (site buttons are pills) |
| Container | site `max-w-[1400px]`, padding `px-4 sm:px-8 lg:px-12` | app pages `max-w-6xl/7xl`, padding `px-4 sm:px-6 lg:px-8` |
| Grid | site `lg:grid-cols-12` | app uses 2-column dashboard on `lg`, single column below |
| Borders | 1 px `--color-line` | everything |
| Shadows | site uses Tailwind's ring/shadow utilities, none custom | **no shadows**; depth comes from surface steps (void → ink → graphite) and hairlines |

Touch targets: minimum **44 px** height for buttons/inputs (`min-h-11`/`min-h-12`), bottom nav items 64 px.

## 6. Components (patterns taken from the site)

| Pattern | Site evidence | App implementation |
|---|---|---|
| Primary button | `.btn-accent{background:var(--accent);color:var(--accent-ink)}` + `hover{filter:brightness(1.06)}` + `.btn-shine` sweep | `Button variant="accent"` |
| Shine sweep | `.btn-shine:before` linear-gradient `100deg, #0000 20%, #ffffff38 50%, #0000 80%`, 0.75 s `--ease-premium` | identical in `globals.css` |
| Outline / icon button | `rounded-full border border-[var(--color-line)] text-muted hover:border-accent hover:bg-accent hover:text-accent-ink` | `Button variant="outline"` (hover → accent border/text) |
| Nav pill | `rounded-full px-4 py-2 text-[0.6875rem] uppercase tracking-[0.18em]`, active = `text-accent` + accent underline | sidebar items (active = accent icon + soft surface), tabs |
| "Glass" header | `.glass{background: color-mix(graphite 72%, transparent); backdrop-filter: blur(14px) saturate(120%); border: 1px line}` | **Not used.** The master prompt forbids glassmorphism; it appears on the site only on the floating nav. The app header is a solid `void/95` bar with a light 4 px blur strictly for legibility over scrolled content. |
| Grain overlay | `.grain:after` SVG noise at 5% × intensity | **Not used** in the app (decorative; hurts dense UI legibility). |
| Focus | `focus-visible:outline-accent outline-1` | global `:focus-visible{outline:1px solid accent; offset 2px}` |
| Icons | **Lucide** (`class="lucide lucide-…"`, stroke 2, round caps) | `lucide-react`, 16–20 px |

App-specific components (built from the tokens above): Card, SectionTitle,
StatusBadge, OverdueBadge, PriorityLabel (3-bar), DemoTag, MockBanner,
OwnerShell (collapsible sidebar + mobile bottom nav), TeamShell.

## 7. Motion

| Token | Value (site) |
|---|---|
| `--ease-premium` | `cubic-bezier(.22, 1, .36, 1)` |
| default transition | `.15s cubic-bezier(.4, 0, .2, 1)` |
| durations seen | .15 s, .2 s, .3 s, .5 s, .7 s, 900 ms (image zoom) |
| keyframes on site | `rise-in`, `slide-in-start`, `drop-in`, `mask-up`, `ken-burns`, `pulse-tick`, `marquee`, `ring-pulse`, `spin` |

App uses only `rise-in` (12 px instead of the site's 30 px; less travel suits an
everyday tool) on page entry, colour transitions on hover, and the sidebar
width transition. `prefers-reduced-motion` disables all of it.

## 8. Accessibility notes (WCAG contrast, computed)

| Foreground | on `#000` | on `#0A0A0A` (cards) | Verdict |
|---|---|---|---|
| `#FFFFFF` | 21.0 | 19.8 | AAA |
| `#BEF532` accent (and `#000` text on accent) | 16.3 | 15.4 | AAA |
| `#9A9A9A` muted | 7.5 | 7.0 | AAA body text |
| `#5F5F5F` dim | 3.3 | 3.1 | **Only** disabled / placeholder / non-essential text |
| `#FF6B5E` danger | 7.5 | 7.1 | AAA |
| `#F5B83D` warning | 11.8 | 11.1 | AAA |
| `#34D399` success | 10.9 | 10.3 | AAA |
| `#7CB8FF` info | 10.2 | 9.6 | AAA |

Status is never conveyed by colour alone: every badge carries a text label.

## 9. Localisation & bidi rules

- `<html lang="ar" dir="rtl">`, logical CSS properties only (`ms-`, `me-`, `ps-`, `start`, `end`).
- Mixed strings: wrap LTR fragments (sizes `240 KB`, emails, URLs, `Ctrl K`, the English brand name) in `dir="ltr"`.
- Dates/times: `Intl` with `ar-SA-u-ca-gregory-nu-latn` and `timeZone: Asia/Riyadh` (Gregorian calendar, Western digits, as on the site).
- Currency: SAR, formatted server-side from decimal strings (Phase 03).

## 10. Open design questions for the owner

1. **Dark only?** The brand is dark-only. The app follows it. A light theme (using `--color-paper`) can be added later if wanted for long reading sessions or printing.
2. **High-resolution monogram**: a 512 px PNG or an SVG of the «ن» mark is needed for crisp PWA splash/maskable icons (KI-002).
3. Functional status colours (§3.3): approve or replace.
