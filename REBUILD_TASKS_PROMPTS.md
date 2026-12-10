# Bộ Prompt Thực Thi Theo Từng Task — Rebuild FE Grand Hotel & Resorts

> Tài liệu này lưu trữ bản sao sẵn sàng copy-paste của **8 Task tuần tự** để build lại toàn bộ giao diện `project_fe/` theo **20 màn hình Google Stitch** trong `FE_design/` và hệ thống thiết kế [DESIGN.md](./DESIGN.md), đồng thời **giữ nguyên 100% logic MVC (`src/models/*`, `src/controllers/useHotelController.js`) và Backend Spring Boot (`be_project/` port `2402`)**.

---

## Thứ Tự Chạy Tuần Tự (Checklist)

- [ ] **Task 1/8:** Giải nén `FE_design/` + Khởi tạo Vite + React 18 + Tailwind CSS v4 (`@theme` tokens) + Port `2902` + Ảnh cục bộ
- [ ] **Task 2/8:** Hệ thống UI Primitives (`src/components/ui/*`) + Motion Wrappers + `ToastView` + `PaginationView`
- [ ] **Task 3/8:** Customer Landing Page (`NavbarView`, `HeroView`, `LandingRoomsView`, `AmenitiesBentoView`, `FooterView`)
- [ ] **Task 4/8:** 5 Customer Modals (`AuthModal`, `CustomerProfileModal`, `BookingModal`, `QrPaymentModal`, `MyBookingsModal`)
- [ ] **Task 5/8:** Admin Light Shell (`AdminSidebarView`, `AdminTopbarView`) + Dashboard Doanh Thu 3 Năm (`DashboardView`)
- [ ] **Task 6/8:** Admin Front-Desk Operations (`RoomsView`, `BookingsView`, `AdminCccdViewModal`, `NewRoomModal`)
- [ ] **Task 7/8:** Admin Finance (`LedgerView`, `CheckoutModal` hóa đơn in được + VietQR/tiền thối, `ManualTxModal`)
- [ ] **Task 8/8:** Admin Governance (`StaffView`, `PermissionsView`, `StaffModal`, `NewRoleModal`) + Wiring `App.jsx` & QA toàn diện

---

## Prompt Chạy Task 1/8 — Giải Nén `FE_design` & Khởi Tạo Nền Tảng Vite + Tailwind CSS v4

```markdown
Thực hiện **Task 1/8** trong kế hoạch rebuild FE Grand Hotel & Resorts (KHÔNG chỉnh sửa `be_project/`, giữ nguyên 100% logic trong `project_fe/src/models/*` và `project_fe/src/controllers/useHotelController.js`):

1. **Giải nén 20 màn hình Stitch từ `FE_design/`:**
   - Giải nén `FE_design/stitch_grand_hotel_operations_redesign.zip` vào `FE_design/desktop/` và bỏ lớp thư mục bọc `stitch_grand_hotel_operations_redesign/` để có đường dẫn trực tiếp `FE_design/desktop/<screen_name>/code.html`.
   - Giải nén `FE_design/stitch_grand_hotel_operations_redesign (1).zip` vào `FE_design/mobile/` và bỏ lớp thư mục bọc `stitch_grand_hotel_operations_redesign/` để có đường dẫn trực tiếp `FE_design/mobile/<screen_name>/code.html`.
2. **Nâng cấp `project_fe` sang Vite + React 18 + Tailwind CSS v4:**
   - Cập nhật `project_fe/package.json` giữ `react` (`^18.2.0`) và `react-dom` (`^18.2.0`), cập nhật scripts: `"dev": "vite"`, `"build": "vite build"`, `"preview": "vite preview --port 2902"`.
   - Kiểm tra tên gói font hợp lệ trên npm rồi cài đặt dependencies: `motion`, `@phosphor-icons/react`, `chart.js@4.4.1`, `xlsx@0.18.5`, `@fontsource/be-vietnam-pro`, `@fontsource/jetbrains-mono`, và `geist` (hoặc `@fontsource-variable/geist`).
   - Cài đặt devDependencies: `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`.
   - Tạo `project_fe/vite.config.js` dùng `@vitejs/plugin-react` và `@tailwindcss/vite`, cấu hình `server: { host: '127.0.0.1', port: 2902, strictPort: true }` để khớp CORS của `be_project` (`http://127.0.0.1:2902`, `http://localhost:2902`).
3. **Chuyển đổi toàn bộ Design Tokens sang Tailwind CSS v4 (`project_fe/src/index.css`):**
   - Đọc `tailwind.config` trong `FE_design/desktop/grand_hotel_customer_landing/code.html` và `project_fe/DESIGN.md`.
   - Viết `project_fe/src/index.css` dùng `@import "tailwindcss";` và `@theme` chứa đầy đủ: `primary`, `on-primary`, `primary-hover`, `primary-soft`, `on-primary-soft`, `primary-border`, `canvas`, `surface`, `on-surface`, `surface-recessed`, `on-surface-muted`, `on-surface-subtle`, `hairline`, 4 bộ `status-{available,occupied,pending,info}-{bg,text,dot}`, `radius-control: 10px`, `radius-card: 16px`, typography scale (`display-lg`, `headline-lg`, `title-md`, `body-md`, `body-sm`, `label-md`, `mono-md`, `mono-xs`), `.tabular-nums`, smooth scroll, focus outline mặc định màu `#0F5132`, và `@media print` cho `#printableInvoice`.
4. **Cập nhật Entry & Lưu cục bộ ảnh tham chiếu:**
   - Cập nhật `project_fe/index.html` thành entry Vite chuẩn (`lang="vi"`, `<div id="root"></div>`, `<script type="module" src="/src/main.jsx"></script>`, gỡ bỏ CDN Tailwind/FontAwesome/Babel cũ).
   - Cập nhật `project_fe/src/main.jsx` import font self-hosted (`font-display: swap`), `./index.css`, và `./App.jsx`.
   - Tải 3 URL ảnh trong `FE_design/desktop/grand_hotel_customer_landing/code.html` về `project_fe/public/images/` (nếu URL hết hạn thì cung cấp ảnh fallback kiến trúc ổn định, không để link chết).
5. **Quy tắc cấm & Verification:**
   - CẤM dùng emoji, `#000000`, `#d4af37`, `Inter`, `Playfair Display`, `Cinzel`, `h-screen`, hoặc FontAwesome.
   - Chạy `cd project_fe && npm run build` thành công với exit code 0 và kiểm tra không làm hỏng import của `models/` hoặc `useHotelController.js`.
```

---

## Prompt Chạy Task 2/8 — UI Primitives, Motion Wrappers, `ToastView` & `PaginationView`

```markdown
Thực hiện **Task 2/8** trong kế hoạch rebuild FE Grand Hotel & Resorts.
Đọc kỹ trước khi code: `project_fe/DESIGN.md`, `FE_design/desktop/grand_hotel_customer_landing/code.html`, và `FE_design/desktop/admin_qu_n_l_ph_ng/code.html`.

1. **Xây dựng bộ component chuẩn trong `project_fe/src/components/ui/`:**
   - `Button.jsx`: Variants `primary` (`bg-primary text-on-primary hover:bg-primary-hover`), `secondary` (`bg-surface border border-hairline text-on-surface hover:bg-surface-recessed`), `ghost`, `danger`, `danger-solid`. Bắt buộc `rounded-control` (`10px`), `min-h-[44px]` (`min-h-[36px]` cho `size="sm"` trong bảng dense), `whitespace-nowrap`, `active:scale-[0.98]`, focus ring `#0F5132`.
   - `StatusPill.jsx`: Map chuẩn trạng thái phòng (`Trống`, `Đang thuê`, `Đã đặt`, `Đang dọn`), đơn (`Chờ check-in`, `Đã check-in`, `Đã hoàn thành`, `Đã hủy`), giao dịch (`Chờ xác nhận`, `Đã hoàn tất`, `Đã hủy`), nhân sự (`Hoạt động`, `Đã khóa`) và phương thức (`VietQR`, `Tiền mặt`, `Thẻ tín dụng`) sang đúng 4 cặp màu `status-*` trong `DESIGN.md` kèm dot `6px`.
   - `ModalShell.jsx`: Dùng `motion/react` (`AnimatePresence`, spring `stiffness: 100, damping: 20`, tôn trọng `useReducedMotion()`). Trên desktop hiển thị centered modal `rounded-card`; trên `< 768px` hiển thị bottom sheet trượt từ dưới lên `rounded-t-card`. Hỗ trợ ESC, click backdrop để đóng, khóa scroll nền.
   - `FormField.jsx`: Label đặt trên input (`gap-1.5`), helper text tùy chọn, inline error màu `text-status-occupied-text` bên dưới input, chiều cao `min-h-[44px]`, focus ring `#0F5132`, KHÔNG dùng placeholder làm label.
   - `Skeleton.jsx`: `TableSkeletonRows` và `RoomCardSkeleton` dùng shimmer hình học (KHÔNG dùng spinner tròn).
   - `EmptyState.jsx`: Squircle `bg-surface-recessed` chứa icon `@phosphor-icons/react`, tiêu đề và mô tả tiếng Việt ngắn gọn, nút hành động tùy chọn.
   - `ConfirmDialog.jsx`: Thay thế cho `window.confirm()` khi hủy đơn, xóa nhân sự, hoặc reset ma trận quyền.
2. **Viết lại `project_fe/src/views/common/ToastView.jsx`:**
   - Giữ nguyên prop `({ toasts })`.
   - Stack góc trên phải dùng `AnimatePresence` + `motion.div`, nền `#FFFFFF`, viền `#E4E4E7`, dải màu trái theo `type` (`success`/`info`/`warning`/`danger`), dùng `@phosphor-icons/react` (`CheckCircle`, `Info`, `WarningCircle`, `XCircle`), 0 emoji.
3. **Viết lại `project_fe/src/views/common/PaginationView.jsx`:**
   - Giữ nguyên 100% props (`currentPage`, `pageSize`, `totalItems`, `loadedCount`, `onPageChange`, `onLoadMore`, `hasMore`, `isLoadingMore`, `viewMode`, `onToggleViewMode`, `itemLabel`).
   - Matching layout `FE_design/desktop/admin_qu_n_l_ph_ng/code.html`: số liệu `font-mono tabular-nums`, chuyển đổi chế độ `Phân trang (10/trang)` / `Cuộn Lazy Load (+10)`, nút trang active `#0F5132`, responsive sạch trên mobile `390px`.
4. **Rules & Verification:**
   - Chỉ dùng `@phosphor-icons/react`, 0 emoji, 0 FontAwesome, 0 `#000000`/`#d4af37`/`h-screen`.
   - Chạy `cd project_fe && npm run build` thành công với exit code 0.
```

---

## Prompt Chạy Task 3/8 — Customer Landing Page (Desktop + Mobile Responsive)

```markdown
Thực hiện **Task 3/8** — xây dựng toàn bộ Customer Landing Page theo đúng Google Stitch và `project_fe/DESIGN.md`.
Đọc kỹ 2 file Stitch tham chiếu trước khi code:
- Desktop: `FE_design/desktop/grand_hotel_customer_landing/code.html`
- Mobile: `FE_design/mobile/grand_hotel_customer_mobile_app/code.html`

Giữ nguyên toàn bộ props contract kết nối với `App.jsx` và `useHotelController.js`:
1. **`project_fe/src/views/landing/NavbarView.jsx`:**
   - Thanh điều hướng 1 dòng cao `68px`, `sticky top-0 z-40`, `bg-surface/88 backdrop-blur-md border-b border-hairline`, `max-w-[1400px] mx-auto px-4 md:px-8`.
   - Trái: Wordmark `GRAND HOTEL` + `RESORT & SUITES` (KHÔNG dùng icon vương miện).
   - Giữa (`md:flex`): 3 link `Trang chủ` (`#home`), `Phòng nghỉ` (`#rooms`), `Tiện ích` (`#amenities`).
   - Phải (Auth-aware, giữ đúng guard `isAdmin` / `currentUser`):
     - Guest: 1 nút chính `#0F5132` `Đăng nhập`.
     - Customer: Squircle avatar `rounded-control` + tên + icon CCCD (`onOpenCustomerProfile`), nút `Đơn của tôi` (`onOpenMyBookings`), nút icon đăng xuất (`onLogout`).
     - Staff/Admin: nút `#0F5132` `Vào quản trị` (`onEnterAdmin`) + nút `Đăng xuất`.
   - Mobile (`< 768px`): drawer menu sạch sẽ, mọi touch target tối thiểu `44px`.
2. **`project_fe/src/views/landing/HeroView.jsx`:**
   - Bố cục Asymmetric Split 55/45 (`min-h-[calc(100dvh-68px)]`, `pt-10 lg:pt-16`, KHÔNG căn giữa Hero, KHÔNG dùng `h-screen`).
   - Cột trái: 1 mono eyebrow (`01 ĐẠI LỘ HOÀNG GIA · HỆ THỐNG LƯU TRÚ 5 SAO`), tiêu đề H1 tối đa 2 dòng có **inline rounded room photo** ở cap-height giữa câu (trên `< 768px` xếp gọn xuống dưới tiêu đề), subtext <= 20 từ, và khối **Availability Search Card** (`bg-surface rounded-card border border-hairline p-4`) gồm 4 trường (`Ngày nhận phòng`, `Ngày trả phòng`, `Hạng phòng`, `Số lượng khách`) + 1 nút chính `#0F5132` `Tìm phòng` (`onSearch`).
   - Cột phải: Ảnh kiến trúc resort dọc từ `public/images/` (`rounded-card object-cover`), KHÔNG có text/badge chồng lên ảnh, KHÔNG có "Scroll to explore" hay mũi tên nhún.
3. **`project_fe/src/views/landing/LandingRoomsView.jsx`:**
   - Header xếp dọc (KHÔNG dùng eyebrow để tuân thủ giới hạn tối đa 1 eyebrow / 3 section), filter tabs (`Tất cả`, `Standard`, `Superior`, `Suite`, `Villa`) active `#0F5132`.
   - **Bố cục bất đối xứng (KHÔNG 3 cột đều):** Phòng đầu tiên (ưu tiên `Villa` hoặc `Suite`) hiển thị dạng horizontal split card full-width (`lg:grid-cols-12`); các phòng còn lại xếp `grid-cols-1 md:grid-cols-2 gap-8`.
   - Mỗi thẻ phòng có `StatusPill`, mã `PHÒNG {room.id}` bằng `font-mono`, tên phòng, 4 thông số (`beds`, `size`, `maxGuests`, `view`) kèm Phosphor icon, footer căn đáy đồng đều với `formatVND(room.price)` (`font-mono tabular-nums`) + nút `Đặt phòng` (disabled rõ khi không `Trống`).
   - Dùng `RoomCardSkeleton` khi đang tải và `EmptyState` khi lọc không có kết quả. Staggered `whileInView` bằng `motion/react` (tôn trọng `useReducedMotion()`).
4. **`project_fe/src/views/landing/AmenitiesBentoView.jsx`:**
   - Bento Grid **đúng 4 ô** (không ô trống):
     - Ô 1 (`md:col-span-7`): Ảnh ẩm thực/spa + caption `Buffet sáng Michelin & Lotus Spa`.
     - Ô 2 (`md:col-span-5`, `bg-primary-soft border border-primary-border`): `Định danh CCCD điện tử`.
     - Ô 3 (`md:col-span-5`, `bg-surface border border-hairline`): `Thanh toán VietQR NAPAS 24/7`.
     - Ô 4 (`md:col-span-7`, `bg-surface-recessed`): `Đưa đón sân bay & Check-in 24h`.
5. **`project_fe/src/views/landing/FooterView.jsx`:**
   - Footer 3 cột trên `bg-surface border-t border-hairline`: Thương hiệu + địa chỉ (`01 Đại lộ Hoàng Gia, TP. Biển`, `(+84) 1900 8888 99`, `concierge@grandhotel.vn`), Liên kết nhanh, Quy định & Pháp lý (CCCD, VietQR NAPAS, Bảo mật).
6. **Rules & Verification:**
   - Chỉ dùng `@phosphor-icons/react`, 0 emoji, 0 `#000000`/`#d4af37`/`Playfair`/`Cinzel`/`h-screen`, 0 FontAwesome.
   - Chạy `cd project_fe && npm run build` thành công với exit code 0.
```

---

## Prompt Chạy Task 4/8 — 5 Customer Modals (`Auth`, `Profile`, `Booking`, `VietQR`, `MyBookings`)

```markdown
Thực hiện **Task 4/8** — tách và build lại 5 Customer Modals theo đúng thiết kế Stitch và giữ 100% payload kết nối `useHotelController.js` & BE.
Đọc kỹ các file tham chiếu trước khi code:
- Desktop: `FE_design/desktop/kh_ch_h_ng_ng_nh_p_ng_k_cccd/code.html`, `FE_design/desktop/kh_ch_h_ng_t_ph_ng_vietqr/code.html`, và `#profile-modal`, `#my-bookings-modal` trong `FE_design/desktop/grand_hotel_customer_landing/code.html`
- Mobile: `FE_design/mobile/mobile_kh_ch_ng_nh_p_cccd/code.html`, `FE_design/mobile/mobile_kh_ch_t_ph_ng_vietqr/code.html`
- Logic cũ: `project_fe/src/views/modals/ModalsView.jsx` (dòng 1–935 và 1222–1281).

Yêu cầu chi tiết:
1. **`project_fe/src/views/modals/imageUploadUtils.js`:**
   - Validate ảnh `['image/jpeg', 'image/png', 'image/webp']` và dung lượng `<= 2 * 1024 * 1024` (2MB), trả về `{ ok, dataUrl, error }`. Tuyệt đối KHÔNG gọi `window.alert()`, hiển thị lỗi inline ngay tại khung upload.
2. **`project_fe/src/views/modals/AuthModal.jsx`:**
   - Dùng `ModalShell` (`size="lg"`), segmented tab `Đăng nhập` | `Đăng ký khách mới (Kèm CCCD)`.
   - Tab Login: `username` (`usernameOrEmail`) + `password` -> `onLoginSuccess({ username, password })`.
   - Tab Register: Đủ 3 phần (Thông tin cá nhân, Định danh CCCD 12 số + ngày cấp/nơi cấp + 2 khung upload mặt trước/sau có preview, Mật khẩu >= 6 ký tự) -> `onRegisterSuccess(...)` giữ nguyên 100% các field BE (`username, name, fullName, phone, email, password, dob, gender, nationality, address, cccd, cccdDate, cccdPlace, cccdFront, cccdBack, role: 'customer', avatar`).
3. **`project_fe/src/views/modals/CustomerProfileModal.jsx`:**
   - Header hiển thị squircle avatar, tên khách và `StatusPill` xác minh CCCD.
   - Cho phép sửa họ tên, SĐT, ngày sinh, giới tính, địa chỉ, số/ngày/nơi cấp CCCD, ảnh CCCD 2 mặt; giữ email `readOnly` -> `onUpdateProfileSuccess(...)`.
4. **`project_fe/src/views/modals/BookingModal.jsx`:**
   - Hỗ trợ cả **đặt online** và **khách vãng lai Walk-in (`isWalkIn`)** kèm dropdown chọn phòng trống.
   - Đủ 3 dịch vụ gia tăng với tên chính xác khớp BE (`ADDON_PRICES`): `'Buffet Sáng Michelin'` (+200.000 ₫/đêm), `'Đưa Đón Sân Bay'` (+450.000 ₫), `'Lotus Spa'` (+600.000 ₫).
   - Chọn mức đặt cọc (`50`, `100`, `0`) và phương thức (`VietQR`, `Thẻ tín dụng`, `Tiền mặt`).
   - Bảng tóm tắt real-time (`nights`, `roomPriceTotal`, `addonTotal`, `grandTotal`, highlight `bg-primary-soft border border-primary-border` cho `depositNeeded` bằng `font-mono tabular-nums`) -> `onSubmitBooking(...)`.
5. **`project_fe/src/views/modals/QrPaymentModal.jsx`:**
   - Dùng `generateVietQRUrl(amount, 'DAT COC ' + bookingId)` và `HOTEL_BANK_CONFIG` (`MB`, `098888899`, `GRAND HOTEL AND RESORTS`).
   - Ảnh QR trong khung studio trắng, số tiền `font-mono`, grid thông tin thụ hưởng 2 cột, nút `Sao chép số TK` có phản hồi trạng thái `Đã sao chép` (2 giây), và nút `#0F5132` `Tôi đã chuyển khoản xong` (`onConfirmQrPaid`).
6. **`project_fe/src/views/modals/MyBookingsModal.jsx`:**
   - Lọc đơn của `currentUser` (khớp `userId`, `username`, `cccd`), desktop table + mobile card list, có `EmptyState` khi chưa có đơn.
7. **Cập nhật `project_fe/src/views/modals/ModalsView.jsx`:** Import và điều phối 5 modal mới này (giữ tạm các modal admin cũ cho Tasks 6–8).
8. **Rules & Verification:**
   - Chỉ dùng `@phosphor-icons/react`, 0 emoji, 0 `window.alert()`, 0 FontAwesome.
   - Chạy `cd project_fe && npm run build` thành công với exit code 0.
```

---

## Prompt Chạy Task 5/8 — Admin Light Shell (`Sidebar`, `Topbar`) & Dashboard 3 Năm

```markdown
Thực hiện **Task 5/8** — xây dựng khung Admin Operations Light Mode (Sidebar + Topbar + SSE Notification Bell) và Dashboard Doanh Thu 3 Năm theo đúng Google Stitch và `project_fe/DESIGN.md`.
Đọc kỹ các file tham chiếu trước khi code:
- Desktop: `FE_design/desktop/grand_hotel_admin_operations_cockpit/code.html`
- Mobile: `FE_design/mobile/grand_hotel_admin_mobile_app/code.html`
- Logic cũ: `project_fe/src/views/admin/AdminSidebarView.jsx`, `AdminTopbarView.jsx`, `DashboardView.jsx`.

Yêu cầu chi tiết:
1. **`project_fe/src/views/admin/AdminSidebarView.jsx`:**
   - Unified Light Mode (`bg-surface border-r border-hairline w-[260px]`), KHÔNG dùng nền navy tối.
   - Giữ 100% logic lọc RBAC `checkPermission` cho 6 tab (`dashboard`, `rooms-management`, `bookings-management`, `financial-ledger`, `users-management`, `permissions-config`), Phosphor icons (`weight="fill"` khi active), trạng thái active `bg-primary-soft text-primary border-l-[3px] border-primary`.
   - Badge số lượng bằng `font-mono` cho `pendingBookingsCount` và `pendingTransactionsCount`.
   - Đáy sidebar: `Xem trang khách`, `Đồng bộ dữ liệu gốc` (chỉ hiện khi `checkPermission('system_reset')`), `Đăng xuất`.
   - Mobile (`< 1024px`): slide-over drawer mượt + backdrop đóng khi chạm ngoài.
2. **`project_fe/src/views/admin/AdminTopbarView.jsx`:**
   - Sticky topbar `h-16 bg-surface/95 backdrop-blur-md border-b border-hairline`.
   - Trái: Nút mở drawer mobile + tiêu đề `title`.
   - Phải:
     - Nút Live Sync (`Đồng bộ` + timestamp `font-mono` + icon xoay khi `isSyncing`).
     - Thẻ định danh nhân sự (squircle avatar + tên + vai trò, bấm chuyển tới `users-management`).
     - Dropdown `Mô phỏng vai trò` CHỈ hiển thị khi `isSysAdminUser` (giữ nguyên `canSwitchRoles` & `onSwitchActiveStaff`).
     - **Chuông Thông Báo Realtime SSE:** Chấm live pulse màu `#0F5132` / `#16A34A` khi `isRealtimeConnected`, badge đỏ số chưa đọc, dropdown lọc `Tất cả` / `Chưa đọc`, nút làm mới, `Đọc tất cả`, bấm vào item gọi `onNotificationClick(notif)`.
3. **`project_fe/src/views/admin/DashboardView.jsx`:**
   - Import trực tiếp `Chart` từ `'chart.js/auto'` và `* as XLSX` từ `'xlsx'` (thay thế `window.Chart` / `window.XLSX`), giữ nguyên 100% công thức tính KPI, `yoyGrowthText`, `matrixRows`, và cấu trúc 2 sheet Excel (`BaoCao_TongHop_3Nam`, `ChiTiet_GiaoDich`).
   - **Toolbar lọc:** Năm (`ALL`, `2026`, `2025`, `2024`), Kỳ (`ALL`, `Q1`, `Q2`, `Q3`, `Q4`), Hạng phòng + 2 nút xuất Excel (`Xuất Excel 3 năm (.xlsx)` màu `#0F5132`, `Xuất chi tiết giao dịch` secondary).
   - **5-Column Architectural KPI Strip** chuẩn Density 8 (`bg-surface border border-hairline rounded-card divide-y md:divide-y-0 md:divide-x divide-hairline` kèm `border-t-2 border-primary` cho chỉ số doanh thu chính, không tạo 5 thẻ rời rạc), toàn bộ số dùng `font-mono tabular-nums`.
   - **2 Biểu đồ Chart.js:**
     - Line chart 3 năm (8/12 cột): 2026 `#0F5132` (`borderWidth: 3`, fill `rgba(15, 81, 50, 0.08)`), 2025 `#18181B`, 2024 `#A1A1AA` (`borderDash: [4, 4]`), font `Geist` & `JetBrains Mono`.
     - Doughnut chart (4/12 cột): dropdown `Theo hạng phòng` / `Theo kênh thanh toán`, bảng màu kiến trúc desaturated (`#0F5132`, `#18181B`, `#52525B`, `#0284C7`, `#D97706`, `#94A3B8`).
   - **Bảng Ma Trận 12 Tháng** (`overflow-x-auto`, cột Tháng sticky, số căn phải `font-mono tabular-nums`, hàng tổng cộng `bg-surface-recessed`) + **4 chỉ số phòng nhanh** + **5 đơn đặt phòng gần nhất** (giữ nguyên guard `canViewKpi`, `canViewRev`, `canManageBookings`).
4. **Rules & Verification:**
   - Chỉ dùng `@phosphor-icons/react`, 0 emoji, 0 FontAwesome, 0 `var(--gold-primary)` hay `#d4af37`.
   - Chạy `cd project_fe && npm run build` thành công với exit code 0.
```

---

## Prompt Chạy Task 6/8 — Admin Front-Desk Operations (`Rooms`, `Bookings`, `CCCD` & `NewRoom` Modal)

```markdown
Thực hiện **Task 6/8** — xây dựng lại Quản lý Phòng (`RoomsView`), Quản lý Đơn đặt phòng & CCCD (`BookingsView`), `AdminCccdViewModal`, và `NewRoomModal`.
Đọc kỹ các file tham chiếu trước khi code:
- Desktop: `FE_design/desktop/admin_qu_n_l_ph_ng/code.html`, `FE_design/desktop/admin_t_ph_ng_cccd/code.html`, phần kiểm tra CCCD trong `FE_design/desktop/l_t_n_h_a_n_check_out_ki_m_tra_cccd/code.html`, và `#new-room-modal` trong `FE_design/desktop/grand_hotel_admin_operations_cockpit/code.html`
- Mobile: `FE_design/mobile/mobile_admin_qu_n_l_ph_ng/code.html`, `FE_design/mobile/mobile_admin_t_ph_ng_cccd/code.html`, `FE_design/mobile/mobile_l_t_n_check_out_cccd/code.html`
- Logic cũ: `project_fe/src/views/admin/RoomsView.jsx`, `BookingsView.jsx`, `ModalsView.jsx` (dòng 575–649 và 1283–1348).

Yêu cầu chi tiết:
1. **`project_fe/src/views/admin/RoomsView.jsx`:**
   - Giữ nguyên toàn bộ props, RBAC (`manage_rooms`, `room_checkin_checkout`, `create_booking`, `room_cleaning`), lọc từ khóa + trạng thái (`Trống`, `Đang thuê`, `Đã đặt`, `Đang dọn`), cơ chế `PaginationView` (10 mục/trang + `IntersectionObserver` Lazy Load +10 + `TableSkeletonRows`).
   - Desktop table mật độ cao (`hidden md:block`) + Mobile card list (`md:hidden`) khớp `mobile_admin_qu_n_l_ph_ng/code.html`.
   - Đủ 4 nút hành động trực tiếp: `Trống` -> `Check-in` (`onQuickCheckIn`), `Đã đặt` -> `Giao chìa khóa` (`onConfirmCheckIn`), `Đang thuê` -> `Trả phòng & Bill` (`onOpenCheckoutModal`), `Đang dọn` -> `Đã dọn xong` (`onCompleteCleaning`).
2. **`project_fe/src/views/admin/BookingsView.jsx`:**
   - Giữ nguyên toàn bộ props, RBAC (`room_checkin_checkout`, `cancel_booking`, `view_revenue`, `create_booking`), lọc tìm kiếm (mã đơn/tên/SĐT/CCCD/phòng) + trạng thái (`Chờ check-in`, `Đã check-in`, `Đã hoàn thành`, `Đã hủy`), và `PaginationView` (10/trang + Lazy Load).
   - Hiển thị đầy đủ: Mã đơn (`font-mono`), Khách & SĐT, Số CCCD (`font-mono`), nút `Xem CCCD` (`onOpenCccdView`), Phòng, các cột tiền (`Tổng tiền`, `Đã cọc` + cảnh báo `Chờ duyệt cọc` khi `depositAmount > paidAmount`, `Còn lại` — chỉ hiện khi `canViewRev`), `StatusPill`, và nút xử lý (`Check-in`, `Hủy đơn`, `Trả phòng & Thu tiền`).
   - Hỗ trợ responsive mobile card list (`md:hidden`) khớp `mobile_admin_t_ph_ng_cccd/code.html`.
3. **`project_fe/src/views/modals/AdminCccdViewModal.jsx`:**
   - Dùng `ModalShell` (`size="lg"`), hiển thị bảng tóm tắt định danh (Họ tên, Số CCCD/Passport bằng `font-mono` nổi bật `#0F5132`, Ngày sinh, Ngày cấp, Nơi cấp) và 2 khung ảnh CCCD Mặt Trước / Mặt Sau đặt cạnh nhau (`grid-cols-1 sm:grid-cols-2`, có empty state tinh tế nếu chưa có ảnh) + nút `#0F5132` `Đã kiểm tra & khớp thông tin`.
4. **`project_fe/src/views/modals/NewRoomModal.jsx`:**
   - Dùng `ModalShell` + `FormField`, đủ 5 trường (`Số phòng`, `Hạng phòng`: Standard/Superior/Suite/Villa, `Tên phòng hiển thị`, `Giá mỗi đêm (VNĐ)`, `URL ảnh`) -> `onCreateRoom({ id, name, type, price, image })`.
5. **Cập nhật `project_fe/src/views/modals/ModalsView.jsx`:** Nối `AdminCccdViewModal` và `NewRoomModal`.
6. **Rules & Verification:**
   - Chỉ dùng `@phosphor-icons/react`, 0 emoji, 0 FontAwesome.
   - Chạy `cd project_fe && npm run build` thành công với exit code 0.
```

---

## Prompt Chạy Task 7/8 — Admin Finance (`LedgerView`, `CheckoutModal` & `ManualTxModal`)

```markdown
Thực hiện **Task 7/8** — xây dựng lại Sổ Quỹ Thu Chi (`LedgerView`), Phiếu Quyết Toán Trả Phòng In Được (`CheckoutModal`) và Modal Thu Tiền Trực Tiếp (`ManualTxModal`).
Đọc kỹ các file tham chiếu trước khi code:
- Desktop: `FE_design/desktop/admin_s_c_i_vietqr/code.html`, `FE_design/desktop/l_t_n_h_a_n_check_out_ki_m_tra_cccd/code.html`, và `#manual-tx-modal` trong `FE_design/desktop/grand_hotel_admin_operations_cockpit/code.html`
- Mobile: `FE_design/mobile/mobile_admin_s_c_i_vietqr/code.html`, `FE_design/mobile/mobile_l_t_n_check_out_cccd/code.html`
- Logic cũ: `project_fe/src/views/admin/LedgerView.jsx`, `ModalsView.jsx` (dòng 936–1220).

Yêu cầu chi tiết:
1. **`project_fe/src/views/admin/LedgerView.jsx`:**
   - Giữ nguyên props và công thức tính 4 chỉ số (`totalCollected`, `vietQrTxs`, `cashTxs`, `totalDepositHolding`) qua `isConfirmedTransaction`.
   - Hiển thị 4 chỉ số dạng **Architectural KPI Strip** 4 cột (`border-t-2`, ngăn cách bởi `divide-hairline`, số tiền `font-mono tabular-nums`, hiển thị số giao dịch VietQR chờ duyệt).
   - Bộ lọc tìm kiếm (mã GD/mã đơn/tên khách), phương thức (`ALL`, `VietQR`, `Tiền mặt`, `Thẻ tín dụng`), trạng thái (`ALL`, `Chờ xác nhận`, `Đã hoàn tất`, `Đã hủy`), nút `#0F5132` `+ Thu tiền trực tiếp`.
   - Desktop table (`hidden md:block`) + mobile card list (`md:hidden`), giữ nguyên nút `Xác nhận đã thu` (`onConfirmTransaction(t.id)`) cho giao dịch `Chờ xác nhận` (có guard `canConfirmPayment`).
2. **`project_fe/src/views/modals/CheckoutModal.jsx`:**
   - Dùng `ModalShell` (`size="xl"`).
   - Khối `#printableInvoice` sạch như chứng từ giấy (kết hợp `@media print` trong `src/index.css` để `window.print()` chỉ in phần hóa đơn):
     - Header `GRAND HOTEL & RESORTS`, mã đơn, ngày quyết toán, thông tin khách (CCCD) & phòng lưu trú.
     - Bảng kê chi tiết: tiền phòng (`nights x price`), từng `addon` theo `ADDON_PRICES` (tính theo đêm với `'Buffet Sáng Michelin'`), phí `minibar` nếu > 0.
     - Khối tổng kết: Tổng chi phí, Đã đặt cọc (`depositPaid` + cảnh báo nếu có `pendingDeposit > 0`), và **Số tiền còn phải thu** nổi bật bằng `font-mono`.
   - Bộ chọn 3 phương thức (`VietQR`, `Tiền mặt`, `Thẻ tín dụng`) với viền `#0F5132` + nền `#ECFDF5` khi chọn:
     - `Tiền mặt`: Máy tính `Tiền khách đưa` -> tự động tính `Tiền thối lại`.
     - `VietQR`: Hiển thị ảnh QR động `generateVietQRUrl(remaining, 'QUYET TOAN ' + (booking?.id || 'BILL'))`.
   - Footer hành động: `Đóng`, `In hóa đơn` (`window.print()`), và nút `#0F5132` `Xác nhận đã thu đủ tiền & Hoàn tất trả phòng` (`onFinalizeCheckout({ room, booking, remaining, method })`).
3. **`project_fe/src/views/modals/ManualTxModal.jsx`:**
   - Dùng `ModalShell` + `FormField`, đủ 4 trường (`Tên khách hàng`, `Số tiền thu (VNĐ)`, `Hình thức thanh toán`, `Lý do / Nội dung thu`) -> `onCreateManualTx({ customerName: customer.toUpperCase(), amount: parseInt(amount, 10), method, reason })`.
4. **Cập nhật `project_fe/src/views/modals/ModalsView.jsx`:** Nối `CheckoutModal` và `ManualTxModal`.
5. **Rules & Verification:**
   - Chỉ dùng `@phosphor-icons/react`, 0 emoji, 0 FontAwesome.
   - Chạy `cd project_fe && npm run build` thành công với exit code 0.
```

---

## Prompt Chạy Task 8/8 — Admin Governance (`Staff`, `RBAC`, Modals), Wiring `App.jsx` & QA

```markdown
Thực hiện **Task 8/8** — hoàn thiện Admin Governance (`StaffView`, `PermissionsView`, `StaffModal`, `NewRoleModal`), dọn sạch `ModalsView.jsx` & `App.jsx`, cập nhật `README.md`, và chạy QA toàn diện.
Đọc kỹ các file tham chiếu trước khi code:
- Desktop: `FE_design/desktop/admin_qu_n_l_nh_n_s/code.html`, `FE_design/desktop/admin_ph_n_quy_n_rbac/code.html`, `#staff-modal` & `#new-role-modal` trong `FE_design/desktop/grand_hotel_admin_operations_cockpit/code.html`
- Mobile: `FE_design/mobile/mobile_admin_qu_n_l_nh_n_s/code.html`, `FE_design/mobile/mobile_admin_ph_n_quy_n_rbac/code.html`
- Logic cũ: `project_fe/src/views/admin/StaffView.jsx`, `PermissionsView.jsx`, `ModalsView.jsx` (dòng 1350–1494), `App.jsx`.

Yêu cầu chi tiết:
1. **`project_fe/src/views/admin/StaffView.jsx`:**
   - Giữ nguyên props, RBAC `canManageStaff = checkPermission('manage_staff')`, tìm kiếm theo tên/email/mã NV và lọc vai trò.
   - Desktop table (`hidden md:block`) + mobile card list (`md:hidden`): squircle initial avatar (`rounded-control`), tên + `s.id` (`font-mono`), email/SĐT, role badge pill, đăng nhập cuối, `StatusPill` (`Hoạt động` / `Đã khóa`), và 3 nút thao tác (`Sửa`, `Khóa/Mở khóa`, `Xóa`).
2. **`project_fe/src/views/admin/PermissionsView.jsx`:**
   - Toolbar: `+ Tạo vai trò mới`, `Khôi phục gốc`, `#0F5132` `Lưu cấu hình`.
   - Desktop (`hidden md:block`): Bảng ma trận RBAC sticky cột đầu tiên (`PERMISSION_GROUPS`: 6 nhóm / 13 quyền) × các cột vai trò động (`rolesConfig`) với checkbox màu `#0F5132` đạt accessibility.
   - Mobile (`md:hidden`): Bộ chọn vai trò phía trên khớp `mobile_admin_ph_n_quy_n_rbac/code.html` + danh sách 6 nhóm quyền bật/tắt trực tiếp để thao tác thoải mái trên 390px.
3. **`project_fe/src/views/modals/StaffModal.jsx` & `NewRoleModal.jsx`:**
   - `StaffModal.jsx`: Hỗ trợ thêm mới (mật khẩu >= 6 ký tự) và chỉnh sửa (mật khẩu tùy chọn), gán `roleId` chuẩn hóa qua `normalizeRoleId`, trạng thái `active`/`locked` -> `onSaveStaff(...)`.
   - `NewRoleModal.jsx`: Tên vai trò, mã vai trò (chuẩn hóa `ROLE_*`), màu nhận diện, mô tả -> `onCreateRole(...)`.
4. **Hoàn thiện `ModalsView.jsx`, `App.jsx` và `README.md`:**
   - `ModalsView.jsx` chỉ còn là thin dispatcher cho đủ 11 modal đã tách file.
   - `App.jsx` kết nối đầy đủ Landing (`NavbarView`, `HeroView`, `LandingRoomsView`, `AmenitiesBentoView`, `FooterView`) và Admin (`AdminSidebarView`, `AdminTopbarView`, 6 tab Views) trên nền `bg-canvas text-on-surface min-h-[100dvh]`.
   - Cập nhật `project_fe/README.md` hướng dẫn cài đặt & chạy `npm run dev` (cổng `2902`) và `npm run build`.
5. **QA & Pre-Flight Audit Bắt Buộc:**
   - Chạy `cd project_fe && npm run build` -> exit code 0.
   - Quét static toàn bộ `project_fe/src/` đảm bảo: 0 emoji, 0 `fa-solid`/`fa-regular`, 0 `#d4af37`/`Playfair`/`Cinzel`/`#000000`/`h-screen`, và `be_project/` + `models/` + `useHotelController.js` giữ nguyên contract.
   - Chạy dev server `npm run dev` tại `http://127.0.0.1:2902` và kiểm tra trực tiếp trên trình duyệt ở Desktop (`1440×900`) & Mobile (`390×844`), tạo `walkthrough.md` kèm kết quả kiểm thử thực tế.
```
