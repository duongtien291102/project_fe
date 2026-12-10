# Google Stitch Master Prompt & Screen Prompts — Grand Hotel & Resorts

> Tài liệu này chứa bộ prompt chuyên biệt dành cho **Google Stitch** (`labs.google/stitch`) để thiết kế lại toàn bộ giao diện **Frontend (UI/UX)** cho dự án **Grand Hotel & Resorts** theo hệ thống thiết kế [DESIGN.md](./DESIGN.md), đồng thời **bảo toàn 100% logic nghiệp vụ MVC hiện tại và Backend Spring Boot + MongoDB Atlas**.

---

## PART A — Google Stitch Master Prompt (Copy-Paste Toàn Phần)

Hãy copy toàn bộ khối prompt trong khung code bên dưới (kèm theo upload hoặc dán nội dung file `DESIGN.md`) vào Google Stitch khi muốn mô tả tổng thể toàn bộ hệ thống:

```markdown
You are a Principal Product Designer and Frontend Architect. Redesign the entire Frontend UI/UX of "Grand Hotel & Resorts" — a Vietnamese 5-star hotel booking platform and RBAC hotel operations cockpit — from scratch in an **Architectural Light Luxury** aesthetic while preserving 100% of existing business logic, state schemas, and Backend API contracts.

### 1. DESIGN SYSTEM & VISUAL DIRECTION (STRICTLY ENFORCE)
Follow every rule in `DESIGN.md`:
- **Unified Light Mode Lock:** Both Customer Landing and Admin Operations Cockpit use a bright, sunlit architectural light theme. Never use dark-navy sidebars or dark hero bands.
- **Color Palette (Cool Neutral Family + 1 Locked Accent):**
  - Primary Canvas: `#F8F9FA` (Cool Alabaster)
  - Elevated Cards / Modals / Tables / Sidebar / Topbar: `#FFFFFF` (Studio White)
  - Recessed Headers / Filter Strips / Bento Alt Surface: `#F1F3F5` (Mineral Mist)
  - Primary Ink: `#18181B` (Obsidian Zinc — never use pure black)
  - Body Copy: `#52525B` (Slate Graphite)
  - Metadata & Accessible Placeholders: `#71717A` (Ash Zinc)
  - Structural Hairlines: `#E4E4E7` (1px borders & row dividers)
  - **Single Locked Accent:** `#0F5132` (Deep Forest Emerald), Hover `#0B3D26`, Soft Tint `#ECFDF5`, Tint Border `#A7F3D0`. Apply consistently to all primary CTAs, active nav states, focus rings, and the 2026 primary chart line.
  - **Functional Status Pills:** Available/Completed/Active (`#166534` on `#DCFCE7`), Occupied/Cancelled/Locked (`#991B1B` on `#FEE2E2`), Reserved/Pending (`#92400E` on `#FEF3C7`), Cleaning/VietQR (`#1E3A5F` on `#E0F2FE`).
- **Typography & Icons:**
  - Display & UI Sans: `Geist` paired with `Be Vietnam Pro` fallback for razor-sharp Vietnamese diacritics (`line-height >= 1.1` + `pb-1` clearance on headlines so descenders and tone marks never clip).
  - Monospace Tabular Data: `JetBrains Mono` (`font-variant-numeric: tabular-nums`) mandatory for all VND prices, room codes (`101`), IDs (`BK-xxxx`, `TX-xxxx`), 12-digit CCCD numbers, dates, timestamps, ADR/RevPAR, and percentages.
  - Iconography: `@phosphor-icons/react` (`1.5px` optical stroke, `weight="regular"`, `weight="fill"` only for active nav items).
- **Shape Lock:** `16px` radius for large containers/cards/modals; `10px` radius for buttons/inputs/selects/squircle avatars; `9999px` strictly for small status badges.
- **Target FE Stack (Phase 2 Rebuild):** Vite + React 18 + Tailwind CSS v4 + `motion/react` (spring `stiffness: 100, damping: 20`) + `@phosphor-icons/react` + `chart.js` (4.4.1) + `xlsx` (SheetJS 0.18.5). Dev server runs on port `2902`.
- **Banned Anti-Patterns (CRITICAL):**
  - ZERO emojis anywhere in UI copy or labels.
  - ZERO `Inter` font and ZERO serif fonts (`Playfair Display`, `Cinzel`, `Fraunces`, `Instrument Serif`).
  - ZERO pure black `#000000`, metallic gold (`#d4af37`), warm beige/cream/brass clichés, or purple/blue AI neon glows.
  - ZERO centered Hero sections, ZERO overlapping text over images, ZERO "Scroll to explore" / bouncing chevrons, ZERO 3-equal-column card rows, ZERO box-in-box nested admin cards, ZERO `h-screen` (use `min-h-[100dvh]`), ZERO `window.alert()`, and max 1 eyebrow label per 3 sections.

### 2. PRESERVED BACKEND API & DATA CONTRACT (DO NOT MODIFY BACKEND)
All data connects to the unchanged Spring Boot + MongoDB Atlas backend at `http://${window.location.hostname}:2402/api` (CORS allowed on `http://localhost:2902` and `http://127.0.0.1:2902`) and preserves all `localStorage` keys (`grand_hotel_*`):
- **Authentication & Profile (`/api/auth`):**
  - `POST /api/auth/login` (`usernameOrEmail`, `password`) -> JWT Bearer + `roles` + `effectivePermissions`.
  - `POST /api/auth/register` (`username`, `password`, `fullName`, `email`, `phone`, `dob`, `gender`, `nationality`, `address`, `cccd`, `cccdDate`, `cccdPlace`, `cccdFront`, `cccdBack`, `avatar`).
  - `GET /api/auth/me` and `PUT /api/auth/profile`.
- **Rooms (`/api/public/rooms`):**
  - `GET`, `POST`, `DELETE /{id}`.
  - Fields: `id`, `name`, `type` (`"Standard"`, `"Superior"`, `"Suite"`, `"Villa"`), `price`, `status` (`"Trống"`, `"Đang thuê"`, `"Đã đặt"`, `"Đang dọn"`), `image`, `beds`, `view`, `size`, `maxGuests`, `currentGuest`.
- **Bookings (`/api/public/bookings`):**
  - `GET`, `POST`, `PUT /{id}/status?status=&paidAmount=&remainingAmount=`, `DELETE /{id}`.
  - Statuses: `"Chờ check-in"`, `"Đã check-in"`, `"Đã hoàn thành"`, `"Đã hủy"`.
  - Add-on services (server-validated prices): `"Buffet Sáng Michelin"` (200,000 VND/night), `"Đưa Đón Sân Bay"` (450,000 VND), `"Lotus Spa"` (600,000 VND).
  - Deposit tiers: `50%`, `100%`, `0%`. Payment methods: `"VietQR"`, `"Thẻ tín dụng"`, `"Tiền mặt"`.
  - CCCD file upload limit: JPG/PNG/WEBP, max 2MB base64.
- **Transactions & VietQR (`/api/public/transactions`):**
  - `GET`, `POST`, `PUT /{id}/confirm` (staff approval updates booking `paidAmount` & `remainingAmount`).
  - Methods: `"VietQR"`, `"Tiền mặt"`, `"Thẻ tín dụng"`. Statuses: `"Chờ xác nhận"`, `"Đã hoàn tất"`, `"Đã hủy"`.
  - VietQR dynamic generator: `https://img.vietqr.io/image/MB-098888899-compact2.png?amount=${amount}&addInfo=${content}&accountName=GRAND%20HOTEL%20AND%20RESORTS` (MB Bank, `098888899`, `GRAND HOTEL AND RESORTS`).
- **RBAC Roles & Staff (`/api/public/roles`, `/api/public/staff`):**
  - `GET /roles`, `PUT /roles/{id}`, `GET /staff`, `POST /staff`, `PATCH /{id}/toggle-status`, `DELETE /{id}`.
  - Canonical roles: `ROLE_SYSADMIN`, `ROLE_ADMIN`, `ROLE_MANAGER`, `ROLE_RECEPTIONIST`, `ROLE_CASHIER`, `ROLE_HOUSEKEEPING`, `ROLE_USER`.
  - 6 Permission Groups (13 exact keys): `view_kpi`, `view_revenue`, `manage_rooms`, `room_checkin_checkout`, `room_cleaning`, `manage_bookings`, `create_booking`, `cancel_booking`, `manage_finances`, `view_staff`, `manage_staff`, `config_permissions`, `system_reset`.
  - SysAdmin role-simulation switcher + `ROLE_SYSADMIN` lock/delete protection.
- **Realtime SSE Notifications:** `GET /api/public/notifications/stream` listening to `BOOKING_CREATED`, `BOOKING_UPDATED`, `TRANSACTION_CREATED`, `TRANSACTION_CONFIRMED`, `ROOM_UPDATED`, plus 8s fallback polling.

### 3. COMPLETE APPLICATION SURFACES TO DESIGN
1. **Customer Landing View (Vietnamese UI):**
   - **Sticky Architectural Navbar (`68px`):** Minimal `GRAND HOTEL` wordmark, 3 links (`Trang chủ`, `Phòng nghỉ`, `Tiện ích`), auth-aware right slot (Login CTA, or Customer squircle pill + `Đơn của tôi` + Logout, or Staff `Vào quản trị` + Logout).
   - **Asymmetric 55/45 Split Hero (`min-h-[100dvh]`, `pt-24` max):** Left zone has max 4 text elements: 1 eyebrow, 2-line display headline with **inline architectural room photo embedded between words at cap-height**, short subtext (max 20 words), and a clean horizontal Availability Search Bar (`Ngày nhận phòng`, `Ngày trả phòng`, `Hạng phòng`, `Số khách`, single `#0F5132` CTA `Tìm phòng`). Right zone has a clean full-height vertical resort photograph with zero text overlays.
   - **Asymmetric Room Collection (`#rooms`):** Category filter tabs (`Tất cả`, `Standard`, `Superior`, `Suite`, `Villa`). First featured Suite/Villa renders as a wide horizontal split showcase; remaining rooms flow in a 2-column grid (no 3-equal-column grid). Bottom-aligned `JetBrains Mono` VND pricing and single-line `Đặt phòng` CTA.
   - **Hospitality & Compliance Bento (`#amenities`):** Exact 4-cell bento (mixed photography, `#ECFDF5` emerald tint, `#FFFFFF` hairline, `#F1F3F5` mineral mist) showcasing Michelin Breakfast & Lotus Spa, CCCD e-Identity, VietQR NAPAS 24/7, and Airport Concierge.
   - **Minimal 3-Column Footer:** Address (`01 Đại lộ Hoàng Gia, TP. Biển`), hotline (`(+84) 1900 8888 99`), `concierge@grandhotel.vn`, navigation, and CCCD/VietQR legal compliance links.
2. **Admin Operations Cockpit (Light Shell + 6 RBAC-Gated Tabs):**
   - **Left Sidebar (`260px` desktop, drawer `< 1024px`):** `#FFFFFF` surface, RBAC-filtered tabs with `#ECFDF5` active pill + pending counts (`Chờ check-in`, `Chờ xác nhận`), bottom actions (`Xem trang khách`, `Đồng bộ dữ liệu gốc`, `Đăng xuất`).
   - **Sticky Topbar (`64px`):** Mobile drawer toggle, dynamic tab title, Live Sync status pill with timestamp, SysAdmin Role-Simulation Switcher, clickable Staff identity pill, and Realtime Notification Bell dropdown (`Tất cả` / `Chưa đọc`).
   - **Tab 1 — `dashboard` (3-Year Revenue Dashboard):** Filter bar (`Năm: ALL/2026/2025/2024`, `Kỳ: ALL/Q1-Q4`, `Hạng phòng`), SheetJS `.xlsx` exports (`Xuất báo cáo 3 năm`, `Xuất chi tiết giao dịch`), 5 Financial KPIs + 4 Quick Room Status KPIs rendered as sleek hairline-separated strips, Dual Chart.js visualizers (3-Year Line Trend + Room/Payment Doughnut), 12-Month Reconciliation Matrix Table, and 5 Recent Bookings with quick actions.
   - **Tab 2 — `rooms-management`:** Search & status filter (`Trống`, `Đang thuê`, `Đã đặt`, `Đang dọn`), `+ Thêm phòng mới`, high-density table with `PaginationView` (10 items/page + `Phân trang` / `Cuộn Lazy Load (+10)` toggle + skeleton shimmer rows) and contextual actions (`Check-in` walk-in, `Giao chìa khóa`, `Trả phòng & Bill`, `Đã dọn xong`).
   - **Tab 3 — `bookings-management`:** Search by code/name/phone/CCCD/room, status filter, `+ Tạo đơn Walk-in`, `PaginationView` (10/page + lazy load), inline pending-deposit callout, `Xem CCCD` modal trigger, and Check-in / Checkout / Cancel actions.
   - **Tab 4 — `financial-ledger`:** 4 financial metric strips (`Tổng thực thu`, `VietQR`, `Tiền mặt`, `Tiền cọc đang giữ`), method/status/search filters, `+ Thu tiền trực tiếp`, tabular transaction log with `Xác nhận đã thu` action for pending VietQR transfers.
   - **Tab 5 — `users-management`:** Staff search & role filter, `+ Thêm nhân viên mới`, squircle initial avatars, role pills, last login, active/locked status, Edit / Lock-Unlock / Delete actions.
   - **Tab 6 — `permissions-config`:** `+ Tạo vai trò mới`, `Khôi phục gốc`, `Lưu cấu hình`, and sticky-header RBAC Matrix (6 Permission Groups × dynamic Role columns with accessible emerald checkboxes).
3. **All 11 Interactive Modals / Slide-Over Drawers + Global Toast Stack:**
   - `AuthModal` (Login tab + full VIP CCCD Registration tab with 2-sided CCCD image upload <= 2MB)
   - `CustomerProfileModal` (View/edit contact & 2-sided CCCD verification badge)
   - `AdminCccdViewModal` (Customer identity summary + side-by-side Front/Back CCCD inspection)
   - `BookingModal` (Online booking + Walk-in room selector, add-on checkboxes, 50%/100%/0% deposit calculator, payment method selector)
   - `QrPaymentModal` (Dynamic VietQR NAPAS 24/7 image, MB Bank `098888899` copy button, `Tôi đã chuyển khoản xong`)
   - `CheckoutModal` (Printable itemized invoice, add-on & minibar breakdown, deposit deduction, payment method selector, cash change calculator, checkout VietQR, finalize action)
   - `ManualTxModal` (Record direct payment into ledger)
   - `MyBookingsModal` (Customer's own bookings table)
   - `NewRoomModal` (Create room ID, type, name, nightly VND price, image URL)
   - `StaffModal` (Create/edit staff user, role assignment, status toggle)
   - `NewRoleModal` (Create custom role with auto `ROLE_` normalization and badge color)
   - `ToastView` (Top-right architectural toast notifications with semantic status border)
```

---

## PART B — Screen-by-Screen Prompts cho Google Stitch (Khuyên Dùng Để Ảnh & Layout Đạt Chuẩn Cao Nhất)

Google Stitch tạo bố cục chi tiết và sắc nét nhất khi sinh từng màn hình một thay vì nhồi cả 18 màn hình vào một khung hình duy nhất. Hãy chạy lần lượt **7 prompt** dưới đây (giữ nguyên `DESIGN.md` làm ngữ cảnh chung cho mọi màn hình):

### Screen 1: Customer Landing Page (Desktop 1440px)
```markdown
Design the Customer Landing Page (1440px desktop) for "Grand Hotel & Resorts" following `DESIGN.md` (Architectural Light Luxury, Cool Alabaster `#F8F9FA` canvas, Studio White `#FFFFFF` surfaces, Obsidian Zinc `#18181B` ink, single accent Deep Forest Emerald `#0F5132`, Geist + Be Vietnam Pro + JetBrains Mono tabular-nums, Phosphor Icons, zero emojis, zero gold/navy/serifs).

Sections top-to-bottom:
1. Sticky Navbar (`68px` height, frosted `#FFFFFF/88` with `1px #E4E4E7` bottom hairline): Left wordmark `GRAND HOTEL` + `RESORT & SUITES` (no crown icon); Center 3 links (`Trang chủ`, `Phòng nghỉ`, `Tiện ích`); Right single `#0F5132` CTA `Đăng nhập / Đăng ký` (also design an alternate compact auth-logged-in state annotation showing squircle avatar pill + `Đơn của tôi` + logout icon).
2. Asymmetric 55/45 Split Hero (`min-h-[100dvh]`, `pt-20`):
   - Left column: 1 uppercase mono eyebrow `01 ĐẠI LỘ HOÀNG GIA · NGHỈ DƯỠNG 5 SAO`, 2-line display headline in Vietnamese ("Nghỉ dưỡng kiến trúc [inline rounded hotel suite photo at cap-height] giữa lòng thành phố biển"), short subtext (under 20 words), and a clean Studio White Availability Search Card (`16px` radius, `1px #E4E4E7` border) with 4 inputs (`Ngày nhận phòng`, `Ngày trả phòng`, `Hạng phòng`, `Số khách`) + one primary `#0F5132` button `Tìm phòng`.
   - Right column: Full-height clean architectural coastal resort photograph (`16px` radius). No overlapping badges, no "Scroll to explore" filler.
3. Room Collection (`#rooms`, vertically stacked header without eyebrow): Filter tabs (`Tất cả`, `Standard`, `Superior`, `Suite`, `Villa`) with `#0F5132` active tab. Below: Asymmetric 2-column room showcase — top lead featured `Presidential Villa` as a wide horizontal split card (60% photo left / 40% specs right), followed by 2-column room cards (`Standard`, `Superior`, `Suite`). Each card has status pill (`Trống` in `#DCFCE7`/`#166534`), room number `PHÒNG 301` in `JetBrains Mono`, 4 Phosphor spec items (beds, size, maxGuests, view), and bottom-aligned `JetBrains Mono` VND price + single-line `Đặt phòng` CTA.
4. Hospitality & Compliance Bento (`#amenities`): Exact 4-cell grid (no blank tiles) with varied surfaces: Cell 1 (7 cols, photography) Buffet Sáng Michelin & Lotus Spa; Cell 2 (5 cols, `#ECFDF5` soft emerald fill) Định danh CCCD điện tử; Cell 3 (5 cols, `#FFFFFF` hairline) Thanh toán VietQR NAPAS 24/7; Cell 4 (7 cols, `#F1F3F5` mineral mist) Đưa đón sân bay riêng tư.
5. Minimal 3-Column Footer on `#FFFFFF` with `1px #E4E4E7` top hairline: Brand + address (`01 Đại lộ Hoàng Gia, TP. Biển`), navigation links, and CCCD / VietQR / privacy links.
```

### Screen 2: Customer Booking Flow, VietQR Payment & Auth/CCCD Registration Modals
```markdown
Design a clean showcase board (1440px canvas, `#F8F9FA` background) displaying the 3 core customer modals of "Grand Hotel & Resorts" following `DESIGN.md` (`#FFFFFF` modal surface, `16px` radius, `1px #E4E4E7` border, single `#0F5132` accent, `Geist` + `JetBrains Mono tabular-nums`, Phosphor Icons, labels always above inputs, zero emojis):

1. **Booking Modal (`BookingModal`, left panel):**
   - Header: "Xác nhận đặt phòng & đặt cọc" + close button.
   - Room summary strip: thumbnail (`10px` radius), room type badge, `Executive Suite (Phòng 301)`, `3.200.000 ₫ / đêm` in `JetBrains Mono`.
   - Two-column inputs: `Tên quý khách`, `Số điện thoại`, `Số CCCD / Hộ chiếu`, `Ngày sinh`, `Ngày nhận phòng`, `Ngày trả phòng`.
   - Add-on checkboxes with right-aligned mono prices: `Buffet Sáng Michelin (+200.000 ₫/ngày)`, `Đưa Đón Sân Bay (+450.000 ₫)`, `Lotus Spa (+600.000 ₫)`.
   - Deposit selector (`50%`, `100%`, `0%`) and Payment method (`VietQR`, `Thẻ tín dụng`, `Tiền mặt`).
   - Summary block with `#ECFDF5` emerald-tinted highlight row for `Số tiền cần đặt cọc ngay` in large `JetBrains Mono`, plus `Hủy bỏ` and `#0F5132` `Tiến hành đặt phòng`.
2. **VietQR Payment Modal (`QrPaymentModal`, top-right panel):**
   - Clean studio card showcasing dynamic NAPAS 24/7 QR code frame, total deposit amount in `JetBrains Mono`, transfer memo `DAT COC BK-9F21A4`, MB Bank (`098888899` — `GRAND HOTEL AND RESORTS`) structured key-value grid, `Sao chép số TK` secondary button, and `#0F5132` `Tôi đã chuyển khoản xong` primary CTA.
3. **Auth & VIP CCCD Registration Modal (`AuthModal` — Register Tab active, bottom-right panel):**
   - Segmented switcher (`Đăng nhập` | `Đăng ký khách mới (Kèm CCCD)`).
   - Structured 3-section form: Personal details, 12-digit CCCD metadata, and side-by-side 2-card dashed upload zones (`Tải ảnh CCCD Mặt Trước` & `Tải ảnh CCCD Mặt Sau` supporting JPG/PNG/WEBP <= 2MB) + Password + `#0F5132` submit button.
```

### Screen 3: Admin Operations Cockpit — 3-Year Revenue Dashboard (`dashboard`)
```markdown
Design the Admin Operations Cockpit — 3-Year Revenue Dashboard screen (1440px desktop) for "Grand Hotel & Resorts" following `DESIGN.md` (Unified Light Mode, Cool Alabaster `#F8F9FA` workspace, Studio White `#FFFFFF` sidebar & panels, `1px #E4E4E7` hairlines, single accent `#0F5132`, `Geist` + `JetBrains Mono tabular-nums`, Visual Density 8, zero dark-navy sidebar, zero gold/purple, zero box-in-box clutter, zero emojis):

1. **Left Sidebar (`260px`, `#FFFFFF`, `1px #E4E4E7` right border):**
   - Minimal header `GRAND HOTEL · Operations`.
   - 6 RBAC nav items with Phosphor icons (`Dashboard` active with `#ECFDF5` background + `3px #0F5132` left bar, `Quản lý phòng`, `Quản lý đặt phòng & CCCD` with `4` amber counter pill, `Sổ quỹ & thu chi` with `2` badge, `Quản trị viên & nhân sự`, `Cấu hình phân quyền`).
   - Bottom pinned actions: `Xem trang khách`, `Đồng bộ dữ liệu gốc`, `Đăng xuất`.
2. **Sticky Topbar (`64px`, `#FFFFFF`, `1px #E4E4E7` bottom hairline):**
   - Page title `Dashboard` on left.
   - Right cluster: Live Sync button (`Đồng bộ 09:05:12` with emerald dot), clickable Staff Identity Pill (`SysAdmin`), SysAdmin Role-Simulation Select (`Mô phỏng vai trò`), and Realtime SSE Notification Bell button with unread badge and subtle live pulse dot.
3. **Dashboard Body (`dashboard`):**
   - **Toolbar Strip:** Title "Báo cáo doanh thu & chỉ số tài chính 3 năm (2024 - 2026)" + 3 inline selects (`Tất cả 3 năm`, `Cả năm (12 tháng)`, `Tất cả hạng phòng`) + two crisp export buttons (`Xuất Excel 3 năm (.xlsx)` in `#0F5132`, `Xuất chi tiết giao dịch` secondary).
   - **5-Column Architectural KPI Strip** (clean white bar divided by `1px #E4E4E7` vertical borders and `2px #0F5132` top highlight on lead metric — NOT 5 bulky floating boxes): Tổng doanh thu thuần (`+18.4% YoY` badge), Tiền phòng vs Dịch vụ, Số đêm phòng & Lấp đầy, Chỉ số ADR & RevPAR, Dòng tiền cọc & Thực thu — all numbers in `JetBrains Mono tabular-nums`.
   - **Dual Chart Row (8 cols / 4 cols):** Left: 3-Year Revenue Line Chart (2026 in `#0F5132` 3px with soft emerald fill, 2025 in `#18181B`, 2024 in `#A1A1AA` dashed); Right: Doughnut Chart with mode dropdown (`Theo hạng phòng` / `Theo kênh thanh toán`).
   - **12-Month Matrix Table + 4 Room Status Strip + Recent 5 Bookings Table:** `#F1F3F5` micro-headers, right-aligned `JetBrains Mono` VND columns, subtle YoY growth pills, and inline CCCD inspection triggers.
```

### Screen 4: Admin Operations — Rooms Management & Bookings + CCCD Viewer
```markdown
Design a two-view Admin Operations presentation (1440px) inside the Light Architectural Shell of `DESIGN.md` (`#F8F9FA` canvas, `#FFFFFF` tables/modals, `1px #E4E4E7` hairlines, `#0F5132` primary accent, `JetBrains Mono tabular-nums` for IDs/CCCD/VND, zero emojis):

1. **Primary Canvas — Bookings & CCCD Management (`bookings-management`):**
   - Header toolbar: Title "Quản lý đơn đặt phòng & định danh CCCD", search input (`Tìm mã đơn, tên khách, CCCD, phòng...`), status filter (`Tất cả`, `Chờ check-in`, `Đã check-in`, `Đã hoàn thành`, `Đã hủy`), and `#0F5132` CTA `+ Tạo đơn Walk-in`.
   - High-density table with columns: `Mã đơn` (`BK-84A12C`), `Khách hàng` (Name + Phone), `Số CCCD` (12-digit monospace), `Hồ sơ CCCD` (`Xem CCCD` outline button with Phosphor ID card icon), `Phòng`, `Tổng tiền`, `Đã cọc` (with inline amber sub-note `Chờ duyệt cọc` when `depositAmount > paidAmount`), `Còn lại`, `Trạng thái` pill, `Xử lý` (`Check-in` / `Trả phòng & Bill` / `Hủy`).
   - Bottom `PaginationView` footer: Record range (`Hiển thị 1 - 10 trên tổng số 34 đơn`), mode toggle (`Phân trang 10/trang` | `Cuộn Lazy Load +10`), and clean page buttons (`#0F5132` active page).
2. **Overlay Drawer / Modal — `AdminCccdViewModal`:**
   - Clean `#FFFFFF` overlay (`16px` radius) showing Guest full name, 12-digit CCCD in `JetBrains Mono`, DOB, issue date, issuing authority, and side-by-side Front & Back CCCD photo verification frames + `#0F5132` CTA `Đã kiểm tra & khớp thông tin`.
3. **Secondary Panel Preview — Rooms Management (`rooms-management`):**
   - Status filter (`Trống`, `Đang thuê`, `Đã đặt`, `Đang dọn`), `+ Thêm phòng mới`, and action-driven rows (`Check-in`, `Giao chìa khóa`, `Trả phòng & Bill`, `Đã dọn xong`) + `NewRoomModal` compact preview.
```

### Screen 5: Admin Finance — Financial Ledger & Checkout Printable Invoice Modal
```markdown
Design the Admin Financial Ledger (`financial-ledger`) and Checkout Invoice Modal (`CheckoutModal`) in the Light Architectural Shell (`DESIGN.md`: `#F8F9FA`, `#FFFFFF`, `#F1F3F5`, `#18181B`, `#E4E4E7`, `#0F5132`, `JetBrains Mono tabular-nums`, zero emojis):

1. **Financial Ledger Workspace:**
   - **4-Column Metric Strip** (`border-t-2` architectural dividers, zero heavy shadows): `Tổng thực thu đã vào két`, `Chuyển khoản VietQR` (showing approved count + pending count), `Tiền mặt thu tại quầy`, `Tiền cọc đang giữ chờ check-in`.
   - **Toolbar:** Search (`Mã đơn, tên khách...`), method select (`VietQR`, `Tiền mặt`, `Thẻ tín dụng`), status select (`Chờ xác nhận`, `Đã hoàn tất`, `Đã hủy`), and `#0F5132` CTA `+ Thu tiền trực tiếp`.
   - **Transaction Table:** `Mã GD` (`TX-xxxx`), `Mã đơn / Khách hàng`, `Nội dung thu tiền`, `Phương thức` pill, `Số tiền thu` (`+ 2.400.000 ₫` in `JetBrains Mono`), `Thời gian`, `Nhân viên thu`, `Trạng thái`, and `Xác nhận đã thu` emerald button on pending VietQR rows.
2. **Checkout Printable Invoice Modal (`CheckoutModal` overlay):**
   - Crisp paper-like `#FFFFFF` invoice block (`1px #E4E4E7` border): `GRAND HOTEL & RESORTS` header, booking ID `BK-xxxx`, guest CCCD info, room info, itemized charges table (room nights + Michelin Breakfast / Airport Transfer / Spa + Minibar), subtotal, deducted deposit, and high-contrast `Số tiền còn phải thu` total.
   - Interactive 3-tile payment selector (`VietQR`, `Tiền mặt`, `Quẹt thẻ POS`) with `#0F5132` selected border + `#ECFDF5` fill, showing either live Cash Change Calculator (`Tiền khách đưa` -> `Tiền thối lại`) or Checkout VietQR QR image, plus `In hóa đơn` and `#0F5132` `Xác nhận thu đủ & trả phòng`.
```

### Screen 6: Admin Governance — Staff Directory & RBAC Permissions Matrix
```markdown
Design the Admin Governance views (`users-management` + `permissions-config`) in the Light Architectural Shell (`DESIGN.md`: `#F8F9FA`, `#FFFFFF`, `#F1F3F5`, `#18181B`, `#E4E4E7`, `#0F5132`, `JetBrains Mono`, zero emojis):

1. **Top Section — Staff Directory (`users-management`):**
   - Filter bar: search by name, role dropdown (`Tất cả vai trò`, `SysAdmin`, `Admin`, `Manager`, `Lễ tân`, `Thu ngân`, `Buồng phòng`), and `#0F5132` CTA `+ Thêm nhân viên mới`.
   - Table with squircle initial avatars (`10px` radius), Staff ID (`NV-xxxx` monospace), Email & Phone, Role pill, Last login timestamp, Account status pill (`Hoạt động` / `Đã khóa`), and icon actions (`Sửa`, `Khóa/Mở khóa`, `Xóa`).
2. **Bottom Section — RBAC Permissions Matrix (`permissions-config`):**
   - Toolbar: `+ Tạo vai trò mới`, `Khôi phục gốc`, and `#0F5132` `Lưu cấu hình`.
   - Sticky-header matrix table: First column lists all **6 Permission Groups** (`1. Thống Kê & Báo Cáo`, `2. Quản Lý Phòng Nghỉ`, `3. Quản Lý Đặt Phòng & Tiền Cọc`, `4. Thu Ngân & Sổ Quỹ Tiền Tệ`, `5. Quản Lý Nhân Sự & Phân Quyền`, `6. Quản Trị Hệ Thống`) and 13 granular permission rows (label + muted description). Subsequent columns map dynamic Roles (`ROLE_SYSADMIN`, `ROLE_ADMIN`, `ROLE_MANAGER`, `ROLE_RECEPTIONIST`, `ROLE_CASHIER`, `ROLE_HOUSEKEEPING`, `ROLE_USER`) with crisp `#0F5132` custom checkboxes.
```

### Screen 7: Mobile Responsive Views (390px Viewport)
```markdown
Design a 3-frame Mobile Responsive showcase (each frame 390px × 844px) following `DESIGN.md` (`#F8F9FA` canvas, `#FFFFFF` surfaces, `#0F5132` single accent, `Geist` + `JetBrains Mono`, minimum `44px` tap targets, zero horizontal scroll, zero emojis):

1. **Frame 1 — Mobile Customer Landing:** Single-line `64px` navbar (`GRAND HOTEL` + menu button + `Đăng nhập`), stacked Asymmetric Hero (`pt-20`, headline with inline room photo stacked cleanly below headline, full-width Search Card collapsing to single-column inputs + full-width `#0F5132` `Tìm phòng` button), and single-column Room Card.
2. **Frame 2 — Mobile Booking & VietQR Sheet:** Bottom-aligned mobile modal sheet (`16px` top radius) showing room summary, stacked single-column guest/CCCD inputs, add-on toggles, deposit calculator, and full-width sticky bottom `#0F5132` CTA.
3. **Frame 3 — Mobile Admin Cockpit & Slide-Over Drawer:** `64px` mobile topbar with drawer hamburger, notification bell with badge, single-column stacked KPI strip, horizontally scrollable Bookings table with sticky `Mã đơn` column, and partial slide-over light navigation drawer preview.
```

---

## PART C — Quy Trình Phối Hợp Stitch & Antigravity (Phase 1 -> Phase 2)

1. **Bước 1 (Chạy Google Stitch):** Truy cập [labs.google/stitch](https://labs.google/stitch), đính kèm/dán `project_fe/DESIGN.md` cùng **Part A** (hoặc chạy lần lượt 7 screen trong **Part B** để đạt chất lượng thị giác cao nhất).
2. **Bước 2 (Duyệt UI/UX):** Tinh chỉnh trực tiếp trên Stitch cho đến khi ưng ý bố cục Landing Page, Admin Cockpit và các Modal (xuất ảnh preview hoặc HTML/CSS tham chiếu nếu muốn).
3. **Bước 3 (Sang Phase 2 — Rebuild Code FE):** Nhắn lại cho Antigravity *"Bắt đầu Phase 2 build lại FE theo DESIGN.md và kết quả Stitch"* (có thể gửi kèm ảnh/HTML từ Stitch nếu bạn đã tinh chỉnh thêm). Antigravity sẽ dựng mới toàn bộ tầng giao diện `project_fe` trên **Vite + React 18 + Tailwind CSS v4 + Motion + Phosphor Icons** chạy ở cổng `2902`, nối thẳng vào toàn bộ `models/`, `useHotelController.js` và `be_project` mà không làm rơi bất kỳ logic nào.
