# Grand Hotel & Resorts — Web Frontend

Ứng dụng web quản lý khách sạn xây dựng bằng **React 18**, **Vite**, **Tailwind CSS v4** (`@tailwindcss/vite`), **Phosphor Icons** (`@phosphor-icons/react`), **Motion**, **Chart.js** và **exceljs**. Mã nguồn tổ chức theo mô hình MVC gồm tầng dữ liệu (`src/models/`), bộ điều khiển (`src/controllers/`) và giao diện (`src/views/`).

## Công nghệ chính

- **Framework & Build:** React 18, Vite 8, Tailwind CSS v4.
- **Font & Biểu tượng:** `@fontsource-variable/geist`, `@fontsource/be-vietnam-pro`, `@fontsource/jetbrains-mono`, `@phosphor-icons/react`.
- **Biểu đồ & Xuất báo cáo:** `chart.js`, `exceljs` (xuất file `.xlsx`).
- **Tương tác & Đồng bộ:** `motion`, REST API & SSE kết nối backend Spring Boot + MongoDB (`../be_project`).

## Cấu trúc thư mục

```text
project_fe/
├── index.html
├── package.json
├── vite.config.js                   # Cấu hình dev/preview server tại 127.0.0.1:2902
├── dev-server.js                    # Static SPA server phục vụ dist/ (cổng PORT || 2902)
└── src/
    ├── main.jsx                     # Entry point nạp font cục bộ, CSS và App
    ├── index.css                    # Tailwind v4 theme tokens & print styles
    ├── App.jsx                      # Kết nối useHotelController với Landing & Admin
    │
    ├── utils/
    │   ├── avatarUtils.js           # Chuẩn hóa tên hiển thị & initials avatar
    │   └── phoneUtils.js            # Kiểm tra định dạng số điện thoại quốc tế
    │
    ├── components/ui/               # Component giao diện dùng chung
    │   ├── BrandMark.jsx
    │   ├── Button.jsx
    │   ├── ConfirmDialog.jsx
    │   ├── EmptyState.jsx
    │   ├── FormField.jsx
    │   ├── ModalShell.jsx
    │   ├── RoomAvailabilityCalendar.jsx
    │   ├── Skeleton.jsx
    │   ├── StatusPill.jsx
    │   └── index.js
    │
    ├── models/                      # Tầng dữ liệu & dịch vụ API
    │   ├── ApiService.js
    │   ├── BookingModel.js
    │   ├── PolicyModel.js
    │   ├── RevenueModel.js
    │   ├── RoomModel.js
    │   ├── StorageService.js
    │   ├── TransactionModel.js
    │   └── UserModel.js
    │
    ├── controllers/
    │   └── useHotelController.js    # Điều phối state, RBAC, SSE và action handlers
    │
    └── views/
        ├── common/
        │   ├── PaginationView.jsx
        │   └── ToastView.jsx
        ├── landing/
        │   ├── AmenitiesBentoView.jsx
        │   ├── FooterView.jsx
        │   ├── HeroView.jsx
        │   ├── LandingRoomsView.jsx
        │   ├── NavbarView.jsx
        │   ├── PolicyDetailView.jsx
        │   └── RoomDetailView.jsx
        ├── admin/
        │   ├── AdminSidebarView.jsx
        │   ├── AdminTopbarView.jsx
        │   ├── AuditLogsView.jsx
        │   ├── BookingsView.jsx
        │   ├── DashboardView.jsx
        │   ├── LedgerView.jsx
        │   ├── PermissionsView.jsx
        │   ├── RoomTimelineView.jsx
        │   ├── RoomsView.jsx
        │   ├── SagaMonitorView.jsx
        │   └── StaffView.jsx
        └── modals/
            ├── ModalsView.jsx       # Dispatcher cho 13 modal
            ├── AdminCccdViewModal.jsx
            ├── AuthModal.jsx
            ├── BookingModal.jsx
            ├── ChangeRoomModal.jsx
            ├── CheckoutModal.jsx
            ├── CustomerProfileModal.jsx
            ├── ManualTxModal.jsx
            ├── MyBookingsModal.jsx
            ├── NewRoleModal.jsx
            ├── NewRoomModal.jsx
            ├── QrPaymentModal.jsx
            ├── RoomDetailModal.jsx
            ├── StaffModal.jsx
            └── imageUploadUtils.js
```

## Cài đặt & chạy dự án

### Yêu cầu
- Node.js `>= 18` và `npm`.
- Backend Spring Boot (`../be_project`) chạy tại `http://127.0.0.1:2402` (có thể ghi đè qua biến môi trường `VITE_API_BASE_URL`).

### Lệnh thường dùng

```bash
cd project_fe
npm install

# Môi trường phát triển (http://127.0.0.1:2902)
npm run dev

# Build production vào thư mục dist/
npm run build

# Xem trước bản build bằng Vite
npm run preview

# Hoặc phục vụ bản build dist/ bằng static server Node.js (PORT mặc định 2902)
node dev-server.js
```

## Biến môi trường

Tạo file `.env.local` (đã được ignore trong `.gitignore`) nếu cần trỏ tới backend khác:

```env
VITE_API_BASE_URL=http://127.0.0.1:2402/api
```

## Tính năng chính

### Khách hàng
- **Trang chủ & danh sách phòng (`HeroView`, `LandingRoomsView`, `AmenitiesBentoView`):** Tìm phòng theo ngày nhận/trả và số khách, lọc hạng phòng, xem tiện ích.
- **Chi tiết phòng & lịch trống (`RoomDetailView`, `RoomDetailModal`, `RoomAvailabilityCalendar`):** Xem thông số phòng, kiểm tra lịch trống/giữ chỗ theo từng ngày, chọn khoảng lưu trú.
- **Trang quy định & chính sách (`PolicyDetailView`, `PolicyModel`):** Quy định lưu trú CCCD, hướng dẫn thanh toán VietQR và chính sách bảo mật.
- **Đặt phòng & tài khoản (`AuthModal`, `CustomerProfileModal`, `BookingModal`, `QrPaymentModal`, `MyBookingsModal`):** Đăng ký/đăng nhập kèm ảnh CCCD, đặt phòng, tạo mã VietQR và theo dõi lịch sử đặt phòng.

### Quản trị (Admin)
- **Tổng quan (`DashboardView`):** Chỉ số ADR, RevPAR, Occupancy, biểu đồ Chart.js, bảng đối soát theo tháng và xuất báo cáo `.xlsx` bằng `exceljs`.
- **Quản lý phòng (`RoomsView`, `NewRoomModal`):** Theo dõi trạng thái phòng (`Trống`, `Đã đặt`, `Đang thuê`, `Đang dọn`), thêm/sửa phòng, check-in nhanh.
- **Lịch phòng 14 ngày (`RoomTimelineView`):** Biểu đồ timeline dạng Gantt/tape chart hiển thị các đơn nối tiếp trên từng phòng.
- **Đặt phòng & CCCD (`BookingsView`, `AdminCccdViewModal`, `CheckoutModal`, `ChangeRoomModal`):** Phân trang đơn đặt phòng, đối chiếu CCCD 2 mặt, đổi phòng và quyết toán/in hóa đơn trả phòng.
- **Sổ cái & giao dịch (`LedgerView`, `ManualTxModal`):** Theo dõi thu chi VietQR/Tiền mặt/POS, duyệt giao dịch và lập phiếu thu thủ công.
- **Nhân sự & phân quyền (`StaffView`, `StaffModal`, `PermissionsView`, `NewRoleModal`):** Quản lý tài khoản nhân sự, khóa/mở khóa và ma trận phân quyền RBAC.
- **Nhật ký & Saga (`AuditLogsView`, `SagaMonitorView`):** Tra cứu lịch sử thao tác hệ thống và theo dõi trạng thái giao dịch phân tán (Saga).
