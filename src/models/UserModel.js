/**
 * Định nghĩa thực thể người dùng, nhân sự, nhóm quyền và ma trận phân quyền (RBAC)
 */

import { getLocale, isEnglish } from '../i18n/localeStore.js';

export const PERMISSION_GROUPS = [
    {
        groupName: '1. Thống Kê & Báo Cáo',
        permissions: [
            { key: 'view_kpi', label: 'Xem bảng tổng quan KPI khách sạn', desc: 'Xem số phòng trống, đang thuê, tỷ lệ lấp đầy' },
            { key: 'view_revenue', label: 'Xem báo cáo doanh thu & sổ quỹ tiền tệ', desc: 'Xem tổng tiền tích lũy và dòng tiền thu chi' }
        ]
    },
    {
        groupName: '2. Quản Lý Phòng Nghỉ',
        permissions: [
            { key: 'manage_rooms', label: 'Thêm / Sửa thông tin danh mục phòng', desc: 'Tạo phòng mới, đổi giá phòng' },
            { key: 'room_checkin_checkout', label: 'Thực hiện Check-in & Trả phòng (Bill)', desc: 'Giao nhận chìa khóa và xuất hóa đơn' },
            { key: 'room_cleaning', label: 'Cập nhật trạng thái buồng phòng dọn dẹp', desc: 'Đổi trạng thái phòng đang dọn sang sẵn sàng' }
        ]
    },
    {
        groupName: '3. Quản Lý Đặt Phòng & Tiền Cọc',
        permissions: [
            { key: 'manage_bookings', label: 'Xem danh sách tất cả đơn đặt phòng & CCCD', desc: 'Xem thông tin khách, tiền cọc và kiểm tra ảnh CCCD' },
            { key: 'create_booking', label: 'Tạo đơn đặt phòng trực tiếp (Walk-in)', desc: 'Lập đơn đặt mới cho khách đến nhận phòng ngay' },
            { key: 'cancel_booking', label: 'Hủy bỏ đơn đặt phòng của khách', desc: 'Hủy đơn và hoàn cọc/hủy phòng' }
        ]
    },
    {
        groupName: '4. Thu Ngân & Sổ Quỹ Tiền Tệ',
        permissions: [
            { key: 'manage_finances', label: 'Quản lý thu ngân & ghi nhận giao dịch', desc: 'Xem nhật ký thu tiền, thu tiền cọc và tiền mặt' },
            { key: 'approve_refund', label: 'Duyệt hoàn tiền & điều chỉnh phí phạt', desc: 'Quản lý duyệt yêu cầu hoàn cọc/hoàn tiền hoặc miễn phí hủy/No-Show' },
            { key: 'process_refund', label: 'Xác nhận chi hoàn tiền (Kế toán/Thu ngân)', desc: 'Chuyển khoản hoàn trả khách và nhập mã giao dịch ngân hàng (UNC)' }
        ]
    },
    {
        groupName: '5. Quản Lý Nhân Sự & Phân Quyền',
        permissions: [
            { key: 'view_staff', label: 'Xem danh sách tài khoản nhân sự', desc: 'Xem danh sách nhân viên nội bộ' },
            { key: 'manage_staff', label: 'Thêm, sửa, khóa tài khoản nhân viên', desc: 'Gán vai trò và quản lý tài khoản nhân viên' },
            { key: 'config_permissions', label: 'Cấu hình chi tiết ma trận quyền hạn', desc: 'Bật/tắt các quyền của từng vai trò' }
        ]
    },
    {
        groupName: '6. Quản Lý Khách Hàng & CSKH',
        permissions: [
            { key: 'view_customers', label: 'Xem danh bạ & Thông tin khách hàng', desc: 'Xem lịch sử đặt phòng, chi tiêu, hạng và thông tin chăm sóc khách hàng' },
            { key: 'manage_customer_notes', label: 'Cập nhật sở thích & ghi chú CSKH', desc: 'Gắn tag sở thích phòng, kênh liên hệ, thông tin VAT và ghi chú ca trực' },
            { key: 'manage_customers', label: 'Gắn cờ cảnh báo & xóa ghi chú CSKH', desc: 'Gắn cờ Ưu tiên đặc biệt / Cần lưu ý (Watchlist) và xóa ghi chú' },
            { key: 'manage_customer_tier', label: 'Điều chỉnh hạng khách hàng thủ công', desc: 'Chỉ Giám đốc / Admin: nâng/hạ hạng Priority hoặc đặt lại chế độ tự động' }
        ]
    }
];

export const PERMISSION_GROUPS_EN = [
    {
        groupName: '1. Analytics & Reports',
        permissions: [
            { key: 'view_kpi', label: 'View hotel KPI dashboard', desc: 'Inspect vacant/occupied rooms and occupancy rate' },
            { key: 'view_revenue', label: 'View revenue reports & financial ledger', desc: 'Inspect cumulative revenue and cash flow' }
        ]
    },
    {
        groupName: '2. Rooms Management',
        permissions: [
            { key: 'manage_rooms', label: 'Add / Edit room catalog', desc: 'Create new rooms and adjust nightly rates' },
            { key: 'room_checkin_checkout', label: 'Check-in & Check-out billing', desc: 'Hand over keys and issue checkout invoices' },
            { key: 'room_cleaning', label: 'Update housekeeping status', desc: 'Mark cleaning rooms as ready for guests' }
        ]
    },
    {
        groupName: '3. Bookings & Deposits',
        permissions: [
            { key: 'manage_bookings', label: 'View all bookings & guest IDs', desc: 'Inspect guest details, deposits, and ID photos' },
            { key: 'create_booking', label: 'Create walk-in bookings', desc: 'Register new reservations for arriving guests' },
            { key: 'cancel_booking', label: 'Cancel guest bookings', desc: 'Cancel bookings and process deposit refunds' }
        ]
    },
    {
        groupName: '4. Cashier & Financial Ledger',
        permissions: [
            { key: 'manage_finances', label: 'Manage cashier & log transactions', desc: 'View payment logs, collect deposits and cash' },
            { key: 'approve_refund', label: 'Approve refunds & override penalty fees', desc: 'Manager approval of refund requests or fee waivers for cancellation/no-show' },
            { key: 'process_refund', label: 'Execute refund payouts (Cashier/Finance)', desc: 'Confirm bank transfer payout with reference code (UNC)' }
        ]
    },
    {
        groupName: '5. Staff & RBAC Administration',
        permissions: [
            { key: 'view_staff', label: 'View staff accounts', desc: 'View internal employee directory' },
            { key: 'manage_staff', label: 'Add, edit, lock staff accounts', desc: 'Assign roles and manage staff profiles' },
            { key: 'config_permissions', label: 'Configure permission matrix', desc: 'Toggle granular permissions per role' }
        ]
    },
    {
        groupName: '6. Customers & CRM',
        permissions: [
            { key: 'view_customers', label: 'View customer directory & profiles', desc: 'Inspect stay history, spend, loyalty tier, and CRM details' },
            { key: 'manage_customer_notes', label: 'Update preferences & CRM notes', desc: 'Tag room preferences, contact channels, VAT info, and shift notes' },
            { key: 'manage_customers', label: 'Manage flags & delete CRM notes', desc: 'Set Priority Attention / Watchlist flags and remove notes' },
            { key: 'manage_customer_tier', label: 'Manually adjust loyalty tier', desc: 'Director / Admin only: upgrade/downgrade tier or reset auto mode' }
        ]
    }
];

export function getPermissionGroups(locale = getLocale()) {
    return isEnglish(locale) ? PERMISSION_GROUPS_EN : PERMISSION_GROUPS;
}

const CANONICAL_ROLE_ORDER = [
    'ROLE_SYSADMIN',
    'ROLE_ADMIN',
    'ROLE_MANAGER',
    'ROLE_RECEPTIONIST',
    'ROLE_CASHIER',
    'ROLE_HOUSEKEEPING',
    'ROLE_USER'
];

export function normalizeRoleId(roleId) {
    if (!roleId) return '';
    const cleaned = String(roleId)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_]+/g, '_')
        .replace(/^_+|_+$/g, '');
    if (!cleaned) return '';
    return cleaned.startsWith('ROLE_') ? cleaned : `ROLE_${cleaned}`;
}

export function dedupeRoles(roles) {
    if (!Array.isArray(roles)) return [];
    const byCanonicalId = new Map();

    roles.forEach((role, idx) => {
        if (!role || !role.id) return;
        const rawId = String(role.id);
        const canonicalId = normalizeRoleId(rawId);
        if (!canonicalId) return;

        const existing = byCanonicalId.get(canonicalId);
        if (!existing) {
            byCanonicalId.set(canonicalId, {
                role: { ...role, id: canonicalId, permissions: { ...(role.permissions || {}) } },
                isPrefixed: rawId.startsWith('ROLE_'),
                order: idx
            });
            return;
        }

        const mergedPermissions = { ...(role.permissions || {}), ...(existing.role.permissions || {}) };
        if (!existing.isPrefixed && rawId.startsWith('ROLE_')) {
            byCanonicalId.set(canonicalId, {
                role: {
                    ...role,
                    id: canonicalId,
                    permissions: { ...(existing.role.permissions || {}), ...(role.permissions || {}) }
                },
                isPrefixed: true,
                order: existing.order
            });
        } else {
            existing.role.permissions = mergedPermissions;
        }
    });

    return Array.from(byCanonicalId.values())
        .sort((a, b) => {
            const idxA = CANONICAL_ROLE_ORDER.indexOf(a.role.id);
            const idxB = CANONICAL_ROLE_ORDER.indexOf(b.role.id);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return a.order - b.order;
        })
        .map(item => item.role);
}

export function hasPermission(staffUser, rolesConfig, permKey) {
    if (!staffUser) return false;
    const normStaffRoleId = normalizeRoleId(staffUser.roleId);
    const normStaffRoles = Array.isArray(staffUser.roles)
        ? staffUser.roles.map(normalizeRoleId).filter(Boolean)
        : [];
    const role = rolesConfig.find(r => normalizeRoleId(r.id) === normStaffRoleId)
        || rolesConfig.find(r => normStaffRoles.includes(normalizeRoleId(r.id)));
    if (role && role.permissions && role.permissions[permKey] !== undefined) {
        return !!role.permissions[permKey];
    }
    if (staffUser.effectivePermissions && staffUser.effectivePermissions[permKey] !== undefined) {
        return !!staffUser.effectivePermissions[permKey];
    }
    return false;
}
