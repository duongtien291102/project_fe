# Grand Hotel & Resorts — Frontend (React 18 + Vite + Tailwind CSS v4)

Giao diện hệ thống quản lý khách sạn & lưu trú 5 sao theo mô hình **MVC (Model - View - Controller)**, sử dụng **React 18**, **Vite**, **Tailwind CSS v4** (`@tailwindcss/vite`), **Phosphor Icons** (`@phosphor-icons/react`), **Motion**, **Chart.js** và **SheetJS (`xlsx`)**.

---

## Hệ Thống Thiết Kế & Công Nghệ

- **Ngôn ngữ thị giác:** Swiss Minimalist Architectural Daylight (nền canvas `#F8F9FA`, bề mặt `#FFFFFF`, viền hairline `#E4E4E7`, nhấn thương hiệu Emerald `#0F5132`). Xem chi tiết tại [`DESIGN.md`](DESIGN.md).
- **Typography:** `@fontsource-variable/geist`, `@fontsource/be-vietnam-pro` (tiếng Việt), `@fontsource/jetbrains-mono` (`tabular-nums` cho giá phòng, mã đơn, số liệu tài chính).
- **Iconography:** 100% `@phosphor-icons/react`.
- **Kiến trúc MVC tách lớp:**
  - `src/models/`: Schema, logic nghiệp vụ thuần túy, `ApiService` kết nối Backend Spring Boot + MongoDB Atlas, `StorageService`.
  - `src/controllers/`: `useHotelController.js` điều phối state toàn cục, RBAC, đồng bộ thời gian thực (SSE) và action handlers.
  - `src/views/`: Các component giao diện Landing Page, Admin Cockpit và 11 modal tương tác qua thin dispatcher `ModalsView.jsx`.
  - `src/components/ui/`: Design System primitives (`Button`, `StatusPill`, `ModalShell`, `FormField`, `Skeleton`, `EmptyState`, `ConfirmDialog`).

---

## Cấu Trúc Thư Mục `src/`

```text
project_fe/
├── index.html
├── package.json
├── vite.config.js               # Cấu hình Vite dev/preview server tại 127.0.0.1:2902
├── DESIGN.md                    # Design system tokens & quy chuẩn giao diện
└── src/
    ├── main.jsx                 # Entry point nạp font cục bộ, Tailwind CSS v4 và App
    ├── index.css                # Tailwind v4 @theme tokens & print invoice styles
    ├── App.jsx                  # Root View kết nối useHotelController với Landing & Admin
    │
    ├── components/ui/           # UI Primitives dùng chung
    │   ├── Button.jsx
    │   ├── ConfirmDialog.jsx
    │   ├── EmptyState.jsx
    │   ├── FormField.jsx
    │   ├── ModalShell.jsx
    │   ├── Skeleton.jsx
    │   ├── StatusPill.jsx
    │   └── index.js
    │
    ├── models/                  # Model Layer
    │   ├── ApiService.js
    │   ├── BookingModel.js
    │   ├── RevenueModel.js
    │   ├── RoomModel.js
    │   ├── StorageService.js
    │   ├── TransactionModel.js
    │   └── UserModel.js
    │
    ├── controllers/             # Controller Layer
    │   └── useHotelController.js
    │
    └── views/                   # View Layer
        ├── common/
        │   ├── PaginationView.jsx
        │   └── ToastView.jsx
        ├── landing/
        │   ├── NavbarView.jsx
        │   ├── HeroView.jsx
        │   ├── LandingRoomsView.jsx
        │   ├── AmenitiesBentoView.jsx
        │   └── FooterView.jsx
        ├── admin/
        │   ├── AdminSidebarView.jsx
        │   ├── AdminTopbarView.jsx
        │   ├── DashboardView.jsx
        │   ├── RoomsView.jsx
        │   ├── BookingsView.jsx
        │   ├── LedgerView.jsx
        │   ├── StaffView.jsx
        │   └── PermissionsView.jsx
        └── modals/
            ├── ModalsView.jsx          # Thin dispatcher cho 11 modal
            ├── AuthModal.jsx
            ├── CustomerProfileModal.jsx
            ├── BookingModal.jsx
            ├── QrPaymentModal.jsx
            ├── MyBookingsModal.jsx
            ├── AdminCccdViewModal.jsx
            ├── NewRoomModal.jsx
            ├── CheckoutModal.jsx
            ├── ManualTxModal.jsx
            ├── StaffModal.jsx
            ├── NewRoleModal.jsx
            └── imageUploadUtils.js
```

---

## Hướng Dẫn Cài Đặt & Chạy Dự Án

### 1. Yêu cầu môi trường
- **Node.js** `>= 18` và `npm`.
- (Tùy chọn) Backend Spring Boot + MongoDB Atlas (`../be_project`) chạy tại `http://127.0.0.1:2402` để đồng bộ dữ liệu đăng nhập, đặt phòng, VietQR và RBAC.

### 2. Cài đặt dependencies
```bash
cd project_fe
npm install
```

### 3. Chạy máy chủ phát triển (cổng `2902`)
```bash
npm run dev
```
Ứng dụng khởi chạy tại: **`http://127.0.0.1:2902`**

### 4. Build sản phẩm & xem trước bản build
```bash
npm run build
npm run preview
```
- `npm run build` xuất bundle tối ưu vào thư mục `project_fe/dist/`.
- `npm run preview` phục vụ bản build tại `http://127.0.0.1:2902`.

---

## Tính Năng Chính

1. **Trang khách hàng (Landing Page):** Tìm kiếm phòng trống theo ngày/khách, lọc hạng phòng, xem chi tiết tiện ích Bento Grid, đăng ký/đăng nhập kèm khai báo CCCD 2 mặt.
2. **Đặt phòng & Thanh toán VietQR:** Tính tiền cọc linh hoạt, sinh mã VietQR NAPAS 24/7, quản lý lịch sử đặt phòng cá nhân (`MyBookingsModal`).
3. **Admin Operations Cockpit (6 phân hệ RBAC):**
   - **Tổng quan 3 năm (`DashboardView`):** KPI tài chính (ADR, RevPAR, Occupancy), 2 biểu đồ Chart.js, bảng đối soát 12 tháng và xuất báo cáo Excel `.xlsx`.
   - **Quản lý phòng (`RoomsView`):** Theo dõi trạng thái phòng (`Trống`, `Đã đặt`, `Đang thuê`, `Đang dọn`), thêm phòng mới, check-in nhanh, trả phòng.
   - **Đặt phòng & CCCD (`BookingsView`):** Phân trang 10 đơn/trang & lazy load, đối chiếu ảnh CCCD 2 mặt (`AdminCccdViewModal`), quyết toán trả phòng & in hóa đơn (`CheckoutModal`).
   - **Sổ cái & VietQR (`LedgerView`):** Thống kê thu chi VietQR/Tiền mặt/Thẻ POS, duyệt giao dịch chờ xác nhận và ghi phiếu thu trực tiếp (`ManualTxModal`).
   - **Quản lý nhân sự (`StaffView`):** Tìm kiếm, lọc vai trò, thêm/sửa tài khoản (`StaffModal`), khóa/mở khóa và xóa nhân sự theo quyền `manage_staff`.
   - **Phân quyền RBAC (`PermissionsView`):** Ma trận 6 nhóm / 13 quyền trên desktop (sticky cột đầu tiên) và giao diện chọn vai trò tối ưu mobile, tạo vai trò mới (`NewRoleModal`).
