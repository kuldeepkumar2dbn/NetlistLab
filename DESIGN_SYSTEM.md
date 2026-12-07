# Design System — Universal Project Showcase Platform

**Version:** 1.0 (Phase 0 Baseline)  
**Design Philosophy:** Clean, modern, light-first technology platform combining the clarity of a developer portfolio, a structured project discovery hub, and a trustworthy engineering community.

---

## 1. Visual Direction & Anti-Patterns

### Do
- Crisp white cards (`#FFFFFF`) on soft off-white canvas (`#F8FAFC`).
- High-contrast dark navy/charcoal typography (`#0F172A`, `#334155`).
- Confident, restrained blue primary accent (`#2563EB`).
- Subtle `1px` borders (`#E2E8F0`) and gentle elevation (`shadow-sm` on hover).
- Generous whitespace, clear typographic hierarchy, and accessible focus rings.

### Avoid (Strict Rules)
- No ultra-futuristic / sci-fi / cyberpunk aesthetics.
- No neon colors, glowing borders, or heavy multi-stop gradients.
- No excessive glassmorphism (`backdrop-blur` overlays everywhere).
- No distracting animations or overloaded dashboards.
- No tiny unreadable text (`< 12px` for body/labels).

---

## 2. Color Tokens (Tailwind CSS Mapping)

| Token | Hex | Tailwind Utility | Usage |
| :--- | :--- | :--- | :--- |
| **Background Primary** | `#F8FAFC` | `bg-slate-50` | Page canvas |
| **Surface / Card** | `#FFFFFF` | `bg-white` | Cards, modals, inputs, navbar |
| **Surface Secondary** | `#F1F5F9` | `bg-slate-100` | Secondary panels, code headers, subtle pills |
| **Text Primary** | `#0F172A` | `text-slate-900` | Headings, primary titles |
| **Text Secondary** | `#475569` | `text-slate-600` | Descriptions, metadata |
| **Text Muted** | `#64748B` | `text-slate-500` | Timestamps, helper text |
| **Border Default** | `#E2E8F0` | `border-slate-200` | Card borders, dividers, inputs |
| **Primary Accent** | `#2563EB` | `bg-blue-600` / `text-blue-600` | Primary CTAs, active links, focus rings |
| **Primary Hover** | `#1D4ED8` | `hover:bg-blue-700` | Button hover state |
| **Success** | `#16A34A` | `text-green-600` / `bg-green-50` | Published status, approvals |
| **Warning** | `#D97706` | `text-amber-600` / `bg-amber-50` | Pending review, intermediate tags |
| **Danger** | `#DC2626` | `text-red-600` / `bg-red-50` | Rejected status, errors, destructive actions |

*(Optional dark mode may be added later as a clean slate/charcoal theme, never neon.)*

---

## 3. Typography

- **Primary Font:** `Inter`, system-ui, -apple-system, sans-serif.
- **Monospace Font:** `JetBrains Mono`, ui-monospace, SFMono-Regular, monospace (for code snippets, pinouts, slugs).
- **Type Scale:**
  - Page H1: `text-3xl sm:text-4xl font-bold tracking-tight text-slate-900`
  - Section H2: `text-xl sm:text-2xl font-semibold text-slate-900`
  - Card Title H3: `text-lg font-semibold text-slate-900`
  - Body: `text-base leading-relaxed text-slate-700`
  - Metadata / Caption: `text-sm text-slate-500`

---

## 4. Layout & Navigation

- **Max Container Width:** `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- **Top Navbar (Sticky, `h-16`, `bg-white border-b border-slate-200`):**
  - Left: Brand mark + *Project Showcase*
  - Center Links: `Home` | `Explore Projects` | `Engineering` | `Websites & Apps` | `AI Projects` | `Community`
  - Right Account Actions:
    - Visitor: `Log in` (ghost button) + `Sign up` (primary button)
    - Authenticated: `+ Submit Project` + User Avatar dropdown (`Dashboard`, `Public Profile`, `Admin Dashboard` if admin, `Log out`)
  - Mobile: Clean hamburger drawer menu.

---

## 5. Core Reusable Components

1. **ProjectCard:** 16:9 thumbnail, category badge, project type pill, title (2-line clamp), 2-line summary, tech stack chips (max 3 + `+N`), author avatar + name, rating + difficulty badge.
2. **Button:** Variants (`primary`, `secondary`, `outline`, `ghost`, `danger`), sizes (`sm`, `md`, `lg`), loading spinner state.
3. **FormField / Input / Select / Textarea:** Consistent label, required asterisk, helper text, inline error message (`aria-describedby`).
4. **Badge / StatusPill:** Semantic colors for `draft`, `pending_review`, `published`, `rejected`, `beginner`, `intermediate`, `advanced`.
5. **EmptyState & ErrorState:** Clear icon, concise explanation, and recovery CTA.
6. **SkeletonLoader:** Clean pulse placeholders for cards and detail pages.
7. **Modal / ConfirmDialog:** Accessible focus-trapped dialog for destructive actions (delete, reject, suspend).

---

## 6. Accessibility & Responsiveness

- WCAG 2.1 AA color contrast minimum.
- Full keyboard navigation (`Tab`, `Escape` to close modals/menus, visible `focus-visible:ring-2 focus-visible:ring-blue-600`).
- Semantic HTML (`<header>`, `<nav>`, `<main>`, `<article>`, `<footer>`).
- Responsive grid: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6` for project discovery.
