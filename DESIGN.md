# Design System: Grand Hotel & Resorts (Architectural Light Luxury)

> **Design Read:** Architectural Light Luxury booking landing page and high-density RBAC hotel operations cockpit for Grand Hotel & Resorts (Vietnamese 5-star hospitality), built on cool alabaster surfaces, a single Deep Forest Emerald accent, Geist + JetBrains Mono typography, and Vite + React 18 + Tailwind CSS v4 + Motion + Phosphor Icons.

---

## 1. Visual Theme & Atmosphere

Grand Hotel & Resorts transitions away from heavy dark-navy backdrops and metallic gold gradients toward **Architectural Light Luxury** — clinical yet inviting, structured like a sunlit contemporary gallery paired with a precision Swiss hospitality cockpit.

- **Page Theme Lock:** Unified **Light Mode** across BOTH the Guest Landing experience and the Admin Operations Cockpit. Sections and viewports never invert into random dark-navy sidebars or dark hero blocks. Depth comes from crisp 1px architectural hairlines (`#E4E4E7`), deliberate cool-neutral surface stepping (`#F8F9FA` -> `#FFFFFF` -> `#F1F3F5`), and expansive breathing room.
- **Dual-Surface Configuration Dials:**
  - **Guest Landing Experience:**
    - `DESIGN_VARIANCE: 8` — Offset asymmetric grids, editorial split hero, varied visual density across sections.
    - `MOTION_INTENSITY: 6` — Fluid spring physics (`stiffness: 100, damping: 20`), staggered scroll reveals, tactile micro-interactions.
    - `VISUAL_DENSITY: 3` — Gallery-airy spacing, sharp copy restraint, uncluttered photography zones.
  - **Admin Operations Cockpit:**
    - `DESIGN_VARIANCE: 4` — Structured architectural precision, predictable left-rail + header + high-clarity workspace.
    - `MOTION_INTENSITY: 4` — Restrained functional transitions (drawer slides, modal springs, subtle live SSE indicator dot).
    - `VISUAL_DENSITY: 8` — High-density tabular operations with monospace alignment, compact row cadence, and border-top dividers instead of box-in-box cards.

---

## 2. Color Palette & Functional Roles

Strict single cool-neutral family with **one** locked brand accent (saturation below 80%). Zero warm/cool gray mixing.

### Surface & Neutral Hierarchy
- **Cool Alabaster** (`#F8F9FA`) — Primary page canvas background for both the Landing page and Admin workspace. Zero warm beige, cream, or chalk tints.
- **Studio White** (`#FFFFFF`) — Elevated cards, modals, slide-over drawers, data tables, Admin sidebar, and top navigation bar.
- **Mineral Mist** (`#F1F3F5`) — Recessed surfaces, table header rows, filter toolbars, inactive tab tracks, input hover fills, and alternating bento cells.
- **Obsidian Zinc** (`#18181B`) — Primary headings, key numeric KPI values, strong foreground copy, and high-contrast neutral secondary buttons.
- **Slate Graphite** (`#52525B`) — Primary body paragraphs, form field labels, table cell primary text, and navigation links.
- **Ash Zinc** (`#71717A`) — Metadata, timestamps, helper copy, table sub-rows, and accessible placeholder text (passes WCAG AA against `#FFFFFF` and `#F8F9FA`).
- **Architectural Hairline** (`#E4E4E7` / `rgba(228, 228, 231, 0.85)`) — 1px structural borders, table row dividers, sidebar/topbar boundaries, and horizontal separators.

### Single Locked Brand Accent
- **Deep Forest Emerald** (`#0F5132`, Saturation ~68%) — Locked across the entire application for ALL primary CTAs (`Tìm phòng`, `Đặt phòng`, `Lưu cấu hình`, `Xác nhận`), active sidebar/nav indicators, input focus rings, selected payment cards, and the 2026 primary revenue trend line.
- **Emerald Hover** (`#0B3D26`) — Hover and pressed fill state for primary emerald actions.
- **Emerald Soft Tint** (`#ECFDF5`) — Subtle accent wash for featured bento tiles, active tab pills, and selected deposit highlights.
- **Emerald Tint Border** (`#A7F3D0`) — Hairline framing for highlighted emerald-tinted panels.

### Operational Status Tokens (Strictly Functional, Never Decorative)
- **Available / Completed / Active (`Trống`, `Đã hoàn thành`, `Đã hoàn tất`, `Hoạt động`):**
  - Text `#166534`, Background `#DCFCE7`, Status Dot `#16A34A`
- **Occupied / Cancelled / Locked (`Đang thuê`, `Đã hủy`, `Đã khóa`):**
  - Text `#991B1B`, Background `#FEE2E2`, Status Dot `#DC2626`
- **Reserved / Pending (`Đã đặt`, `Chờ check-in`, `Chờ xác nhận`):**
  - Text `#92400E`, Background `#FEF3C7`, Status Dot `#D97706`
- **Cleaning / VietQR Transfer (`Đang dọn`, `VietQR`):**
  - Text `#1E3A5F`, Background `#E0F2FE`, Status Dot `#0284C7`

---

## 3. Typography Rules & Iconography

- **Display & UI Sans Stack:** `Geist` (`'Geist', 'Be Vietnam Pro', system-ui, sans-serif`) — Self-hosted or `@font-face` with `font-display: swap`. `Be Vietnam Pro` serves strictly as the Vietnamese diacritic glyph fallback so tonal marks remain razor-sharp at every weight (`400`, `500`, `600`, `700`).
- **Data & Monospace Stack:** `JetBrains Mono` (`'JetBrains Mono', monospace`) with `font-variant-numeric: tabular-nums` — **Mandatory** for every VND currency value (`2.500.000 ₫`), room IDs (`101`, `501`), booking IDs (`BK-xxxx`), transaction IDs (`TX-xxxx`), 12-digit CCCD/Passport numbers, dates, timestamps, ADR/RevPAR, occupancy percentages, and all Density-8 Admin tables.
- **Type Scale & Vietnamese Diacritic Clearance:**
  - **Hero Headline (`h1`):** `clamp(2.5rem, 4.5vw, 4.25rem)` (40px–68px), weight `600`/`700`, `letter-spacing: -0.03em`, `line-height: 1.1` minimum with `padding-bottom: 0.25rem` (`pb-1`) clearance so Vietnamese descenders (`g, j, p, q, y`) and stacked tone marks never clip. Maximum 2 lines on desktop.
  - **Section Headlines (`h2`):** `clamp(1.75rem, 2.8vw, 2.5rem)` (28px–40px), weight `600`, `letter-spacing: -0.025em`, `line-height: 1.15`, sentence case (`text-wrap: balance`).
  - **Card / Modal Titles (`h3`):** `1.25rem`–`1.5rem` (20px–24px), weight `600`, `letter-spacing: -0.015em`, `line-height: 1.25`.
  - **Body Copy:** `1rem` (16px), weight `400`, `line-height: 1.65`, `max-width: 65ch`, color `#52525B` (`text-wrap: pretty`).
  - **Emphasis Rule:** Emphasize words inside headlines using **weight or italic of the exact same `Geist` family** — never inject a contrasting serif word mid-sentence.
- **Iconography:** `@phosphor-icons/react` exclusively (`1.5px` optical weight / `weight="regular"`, switching to `weight="fill"` only on active navigation states). Standardized `18px`–`20px` in controls, `16px` in table actions. Zero hand-rolled icon paths and zero mixed icon families.

---

## 4. Hero & Landing Layout Architecture

### 4.1 Sticky Navigation Bar
- Single-line horizontal bar, `68px` height (`max-h-[80px]`), contained to `max-w-[1400px] mx-auto` with `px-6 lg:px-10`.
- Surface: Frosted light architectural bar (`rgba(255, 255, 255, 0.88)` + `backdrop-filter: blur(12px)`) with a `1px solid #E4E4E7` bottom hairline (and `#FFFFFF` solid fallback under `prefers-reduced-transparency`).
- **Left:** Minimal geometric architectural wordmark `GRAND HOTEL` + subtle mono subtitle `RESORT & SUITES` (no crown icon cliché).
- **Center:** 3 clean anchor links (`Trang chủ`, `Phòng nghỉ`, `Tiện ích`).
- **Right (Auth-Aware Slot):**
  - *Guest:* Single primary pill/rounded button `Đăng nhập` (`#0F5132`).
  - *Logged-in Customer:* Squircle avatar (`10px` radius) + user name + verified CCCD icon pill (opens `CustomerProfileModal`), secondary outline button `Đơn của tôi` (opens `MyBookingsModal`), icon button for logout.
  - *Staff / Admin:* Primary `#0F5132` button `Vào quản trị` + outline `Đăng xuất`.

### 4.2 Asymmetric Split Hero (`min-h-[100dvh]`, `pt-24` max top padding)
- **Structure:** 55% Left Editorial & Search Zone / 45% Right Visual Zone (`grid-cols-1 lg:grid-cols-12`, gap `2rem`). Zero centered hero layouts.
- **Hero Stack Discipline (Max 4 text elements):**
  1. **Eyebrow (Optional):** `01 ĐẠI LỘ HOÀNG GIA · HỆ THỐNG LƯU TRÚ 5 SAO` (`JetBrains Mono`, `11px`, uppercase, `letter-spacing: 0.14em`, `#71717A`). *(Note: Hero counts toward the strict max 1 eyebrow per 3 sections rule).*
  2. **Headline (`h1`, max 2 lines):** Short, architectural copy featuring **inline photo punctuation** — a small pill/rounded editorial room thumbnail (`height: 0.9em`, `border-radius: 10px`, `object-fit: cover`) placed inline between headline words at cap-height on desktop (stacking cleanly below the headline on `< 768px`).
  3. **Subtext:** Maximum 20 words, max 3 lines (`max-w-[52ch]`), plain confident Vietnamese describing hospitality, rapid CCCD check-in, and direct VietQR booking.
  4. **Integrated Availability Search Bar:** Clean Studio White (`#FFFFFF`) container (`16px` radius, `1px solid #E4E4E7`, whisper shadow) anchored at the bottom of the left column containing 4 fields (`Ngày nhận phòng`, `Ngày trả phòng`, `Hạng phòng`, `Số khách`) + **1 primary `#0F5132` CTA** (`Tìm phòng`, single-line label, zero secondary "Tìm hiểu thêm" link).
- **Right Column Visual:** Full-bleed vertical editorial architectural hospitality photograph (`16px` radius, `aspect-[4/5]` or `h-full max-h-[78dvh]`, `object-cover`). **Zero overlapping text badges, zero floating metric cards, zero "Scroll to explore" prompts or bouncing arrows.**

### 4.3 Room Collection Section (`#rooms`)
- **Section Header:** Stacked vertically (headline on top, concise 1-line description below; **no eyebrow** since the Hero used one, and **no split left-headline/right-paragraph header**).
- **Filter Strip:** Clean horizontal scrollable tabs (`Tất cả`, `Standard`, `Superior`, `Suite`, `Villa`) with `#0F5132` active state and `1px #E4E4E7` hairline inactive state.
- **Asymmetric Architectural Grid (No 3-equal-column grid):**
  - First available featured room (or `Suite`/`Villa` lead card) spans full width as a **2-column horizontal split showcase** (60% photography left, 40% architectural specs & bottom-aligned pricing/CTA right).
  - Remaining rooms flow in a **2-column CSS Grid** (`grid-cols-1 md:grid-cols-2 gap-8`).
  - Each room card displays: `aspect-[16/10]` clean photograph (room number badge placed in metadata header above title, never stamped loudly over the center of the photo), status badge (`Trống`, `Đã đặt`, `Đang thuê`, `Đang dọn`), room name, 4 concise spec tokens (`Giường`, `Diện tích`, `Số khách`, `Hướng nhìn`) using Phosphor icons, and a **bottom-pinned footer** aligning `JetBrains Mono` nightly price (`2.500.000 ₫ / đêm`) on the left and a single-line `Đặt phòng` CTA on the right.

### 4.4 Hospitality & Compliance Bento (`#amenities`)
- **Exact 4-Cell Bento Grid (Zero blank tiles, varied visual surfaces):**
  1. **Cell 1 (Large Visual Tile, `md:col-span-7`):** Full-bleed architectural dining/spa photograph + clean bottom caption zone (`Buffet sáng Michelin & Lotus Spa`).
  2. **Cell 2 (Emerald Soft Tint Tile `#ECFDF5`, `md:col-span-5`):** `Định danh CCCD điện tử` — explains instant 2-sided CCCD registration & residence compliance without queuing at reception.
  3. **Cell 3 (Studio White Hairline Tile `#FFFFFF`, `md:col-span-5`):** `Thanh toán VietQR NAPAS 24/7` — instant QR settlement to MB Bank (`098888899`) with zero card surcharge.
  4. **Cell 4 (Mineral Mist Tile `#F1F3F5`, `md:col-span-7`):** `Đưa đón sân bay riêng tư & Check-in 24h` — direct concierge logistics paired with live room readiness tracking.

### 4.5 Footer
- Minimal 3-column architectural layout (`max-w-[1400px] mx-auto`), `#FFFFFF` surface with `1px solid #E4E4E7` top border:
  - Col 1: Brand mark, address (`01 Đại lộ Hoàng Gia, TP. Biển`), hotline (`(+84) 1900 8888 99`), email (`concierge@grandhotel.vn`).
  - Col 2: Navigation (`Trang chủ`, `Bộ sưu tập phòng`, `Tiện ích`).
  - Col 3: Legal & Compliance (`Quy định lưu trú CCCD`, `Cổng thanh toán VietQR`, `Chính sách bảo mật`).

---

## 5. Admin Operations Cockpit Architecture (Density 8, Light Mode)

- **Unified Light Shell:**
  - **Left Sidebar (`260px` desktop, collapsible slide-over drawer `< 1024px`):** Studio White (`#FFFFFF`) background with `1px solid #E4E4E7` right border. Clean header wordmark, RBAC-filtered navigation items with `#ECFDF5` + `#0F5132` left bar active state, tabular badge counters for pending check-ins and pending VietQR confirmations, and bottom utility cluster (`Xem trang khách`, `Đồng bộ dữ liệu gốc` when `system_reset`, and `Đăng xuất`).
  - **Sticky Topbar (`64px` height):** `#FFFFFF` with `1px solid #E4E4E7` bottom hairline. Displays mobile menu toggle, current tab title, Live Sync button (`Đồng bộ` + timestamp in `JetBrains Mono`), SysAdmin Role-Simulation Switcher dropdown (visible exclusively to `ROLE_SYSADMIN`), clickable current staff pill (navigates to `users-management`), and Realtime SSE Notification Bell with unread counter badge and interactive dropdown (`Tất cả` / `Chưa đọc`).
- **Density-8 Data & KPI Rules:**
  - Replace heavy box-in-box KPI cards with **Architectural KPI Strips**: clean white or alabaster strip separated by `1px solid #E4E4E7` vertical rules and a `2px` `#0F5132` top indicator bar on primary financial metrics.
  - All tables (`Rooms`, `Bookings`, `Ledger`, `Staff`, `12-Month Matrix`, `Permissions Matrix`) enforce `#F1F3F5` uppercase micro-headers (`11px`, `letter-spacing: 0.06em`, `#52525B`), `1px solid #E4E4E7` row borders, comfortable `48px–54px` row density, and `JetBrains Mono tabular-nums` on every numeric/ID/date cell.
  - **Charts (`Chart.js` 4.4.1):**
    - 3-Year Revenue Trend Line: Year 2026 in `#0F5132` (`3px`, soft emerald area gradient `rgba(15, 81, 50, 0.08)`), Year 2025 in `#18181B` (`2px`), Year 2024 in `#A1A1AA` (`1.5px` dashed). Clean `#E4E4E7` horizontal gridlines only.
    - Revenue/Room Mix Doughnut: Desaturated architectural palette (`#0F5132`, `#18181B`, `#52525B`, `#0284C7`, `#D97706`, `#94A3B8`).

---

## 6. Component Stylings & Shape Consistency Lock

- **Shape Consistency Lock (Mandatory):**
  - Large containers, room cards, bento tiles, modals, drawers: `16px` (`1rem`).
  - Interactive buttons, form inputs, select controls, squircle user avatars, pagination buttons: `10px` (`0.625rem`).
  - Operational status pills & live badges: `9999px` (full pill).
  - Never mix sharp `0px` buttons with `24px` pill cards.
- **Buttons:**
  - Primary: `#0F5132` fill, `#FFFFFF` text, hover `#0B3D26`, active `scale-[0.98] -translate-y-[1px]`.
  - Secondary: `#FFFFFF` fill, `1px solid #E4E4E7`, `#18181B` text, hover `#F1F3F5`.
  - Destructive: `#FEE2E2` fill with `#991B1B` text (or `#DC2626` solid with `#FFFFFF` text for irreversible confirmation).
  - **Contrast & Wrap Audit:** All CTAs must pass WCAG AA (≥ 4.5:1) and stay strictly single-line at desktop (`whitespace-nowrap`, max 1–3 words for primary CTAs). Never place two CTAs with identical intent on the same view.
- **Forms & Inputs:**
  - Label ALWAYS sits above the input (`gap-2`), never placeholder-as-label.
  - Input surface `#FFFFFF`, `1px solid #E4E4E7`, `44px` minimum height, `10px` radius, `2px solid #0F5132` focus ring (`outline-offset: 2px`).
  - Inline error text (`#DC2626`, `13px`) renders directly below the invalid field; never use native `window.alert()` for validation errors.
- **Shadows:**
  - Cool-tinted whisper shadows only (`0 8px 24px -12px rgba(24, 24, 27, 0.08)` for cards; `0 24px 48px -12px rgba(24, 24, 27, 0.16)` for modals). Zero pure black drop shadows and zero neon/colored button glows.
- **Interactive Lifecycle States:**
  - **Loading:** Geometric skeleton shimmer blocks matching the exact layout of room cards, KPI strips, and table rows (zero circular spinners).
  - **Empty States:** Composed empty panels with a Phosphor icon inside a `#F1F3F5` squircle, clear Vietnamese headline, and a direct reset-filter or create-item action.
  - **Errors:** Inline field validation + global Toast stack (`ToastView`) anchored top-right with `#FFFFFF` surface, `1px #E4E4E7` border, and left semantic status stripe.

---

## 7. Responsive & Motion Specifications

- **Responsive Breakpoints (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`):**
  - All multi-column grids collapse explicitly to `grid-cols-1` below `768px`.
  - Hero inline punctuation image stacks cleanly below the headline on `< 768px`.
  - All interactive tap targets (buttons, table actions, nav links, checkboxes) maintain minimum `44px` hit area.
  - Data tables wrap inside `overflow-x-auto` containers with clear horizontal scroll affordance and zero page-level horizontal overflow.
  - Vertical section rhythm scales smoothly via `padding-block: clamp(3rem, 7vw, 6rem)`.
- **Motion & Performance (`motion/react`):**
  - Default spring: `{ type: "spring", stiffness: 100, damping: 20 }`.
  - Animate exclusively via GPU-composited `transform` and `opacity` — never animate `top`, `left`, `width`, or `height`.
  - Staggered `whileInView` entrance (`viewport={{ once: true, amount: 0.15 }}`, `40ms`–`60ms` cascade) for room cards and bento tiles.
  - Only **one** perpetual micro-interaction on screen: the subtle status pulse on the Admin Topbar SSE realtime connection dot.
  - Mandatory `useReducedMotion()` support disabling spatial translations when reduced motion is enabled.

---

## 8. Anti-Patterns (Strictly Banned)

- **ZERO emojis** anywhere in UI copy, navigation labels, button text, modals, or code comments visible in UI.
- **NO `Inter` font** and **NO serif fonts** (`Playfair Display`, `Cinzel`, `Georgia`, `Times New Roman`, `Fraunces`, `Instrument Serif`) anywhere in Landing or Admin.
- **NO pure `#000000` black** anywhere; use `#18181B` (`Obsidian Zinc`).
- **NO metallic gold gradients (`#d4af37`), NO warm beige/cream/brass/ochre clichés** (`#f5f1ea`, `#b08947`, `#1a1714`), and **NO AI purple/blue neon glows** (`#8b5cf6` button glows).
- **NO dark-navy sidebar or dark hero blocks** breaking the unified Light Mode lock.
- **NO centered Hero layout**, **NO text overlapping images**, and **NO filler UX copy** ("Cuộn để khám phá", bouncing down-arrows, trust-logo strips inside the hero).
- **NO 3-equal-column card rows** on the Landing page and **NO box-in-box nested cards** in Admin.
- **NO eyebrow overuse** (maximum 1 eyebrow per 3 sections).
- **NO split left-headline + right-paragraph section headers** (stack vertically).
- **NO `h-screen`** (`100vh`) — always `min-h-[100dvh]`.
- **NO `lucide-react` or hand-rolled SVG icon paths** — use `@phosphor-icons/react` exclusively.
- **NO div-based fake product screenshots** or **broken external image URLs** — use genuine photography (`picsum.photos` seeded architectural hospitality images when room `image` is empty, plus clean architectural placeholder states).
- **NO AI copywriting clichés** ("Đỉnh cao xa hoa tột bậc", "Trải nghiệm liền mạch", "Elevate", "Seamless", "Next-Gen") or fake round numbers (`99.99%`).
