/**
 * Centralized display-layer translators for canonical backend strings,
 * enums, roles, audit actions, add-ons, loyalty metadata, and compact VND units.
 *
 * IMPORTANT: Never pass translated values back to backend APIs or equality checks.
 */

import { getLocale, isEnglish } from './localeStore.js';
import { normalizeRoleId } from '../models/UserModel.js';

export const STATUS_LABELS_EN = {
    // Room statuses
    'Trống': 'Available',
    'Đang thuê': 'Occupied',
    'Đã đặt': 'Reserved',
    'Đang dọn': 'Cleaning',
    'Bảo trì': 'Maintenance',
    'Còn trống': 'Available',
    'Đã kín lịch': 'Booked',
    'Đã kín ngày này': 'Unavailable',
    'Tất cả': 'All',

    // Booking statuses
    'Đang giữ chỗ': 'Holding',
    'Chờ xác nhận thanh toán': 'Awaiting payment verification',
    'Hết hạn giữ chỗ': 'Hold expired',
    'Chờ check-in': 'Pending check-in',
    'Đã check-in': 'Checked in',
    'Đã hoàn thành': 'Completed',
    'Đã hủy': 'Cancelled',
    'Không đến': 'No-Show',
    'Chưa xác nhận': 'Unconfirmed',

    // Refund statuses
    PENDING_APPROVAL: 'Pending Approval',
    APPROVED: 'Refund Approved',
    REJECTED: 'Refund Rejected',
    CREDIT_HELD: 'Credit Held',

    // Saga statuses
    COMPLETED: 'Completed',
    AWAITING_PAYMENT: 'Awaiting Payment',
    COMPENSATED: 'Compensated',
    COMPENSATING: 'Compensating',
    FAILED: 'Failed',
    STARTED: 'Started',

    // Transaction statuses
    'Chờ xác nhận': 'Pending',
    'Đã hoàn tất': 'Completed',
    'Đã xác nhận': 'Confirmed',
    'Thành công': 'Succeeded',

    // Staff statuses
    'Hoạt động': 'Active',
    active: 'Active',
    'Đã khóa': 'Locked',
    'Bị khóa': 'Locked',
    locked: 'Locked',
    inactive: 'Locked',

    // Payment methods
    VietQR: 'VietQR',
    'Tiền mặt': 'Cash',
    'Thẻ tín dụng': 'Credit Card',
    'Chuyển khoản': 'Bank Transfer',
    'Thanh toán tại khách sạn': 'Pay at Hotel',
    'Thanh toán trực tiếp': 'Direct Payment',
    'Thanh toán tại quầy': 'Pay at Front Desk',
};

export const ADMIN_TAB_TITLES_VI = {
    dashboard: 'Dashboard',
    'rooms-management': 'Quản Lý Danh Sách & Trạng Thái Phòng',
    'bookings-management': 'Quản Lý Đơn Đặt Phòng & Định Danh CCCD Khách Lưu Trú',
    'customers-management': 'Quản Lý Khách Hàng & Chăm Sóc Khách Hàng (CSKH)',
    'saga-monitor': 'Giám Sát Saga & Giao Dịch Phân Tán',
    'financial-ledger': 'Sổ Quỹ Thu Chi & Giao Dịch Tiền Tệ (VietQR, Tiền Mặt, Thẻ)',
    'users-management': 'Quản Trị Viên & Danh Sách Nhân Sự Nội Bộ',
    'permissions-config': 'Cấu Hình Ma Trận Phân Quyền Vai Trò',
    'audit-logs': 'Nhật Ký Hoạt Động Hệ Thống',
};

export const ADMIN_TAB_TITLES_EN = {
    dashboard: 'Dashboard',
    'rooms-management': 'Rooms Directory & Status Management',
    'bookings-management': 'Bookings & Guest ID Verification',
    'customers-management': 'Customers & Guest Relations (CRM)',
    'saga-monitor': 'Saga & Distributed Transactions Monitor',
    'financial-ledger': 'Financial Ledger & Transactions (VietQR, Cash, Card)',
    'users-management': 'Administrators & Internal Staff',
    'permissions-config': 'Role Permission Matrix Configuration',
    'audit-logs': 'System Activity Audit Logs',
};

export const ROLE_LABELS_EN = {
    ROLE_SYSADMIN: 'System Administrator',
    ROLE_ADMIN: 'Director / Admin',
    ROLE_MANAGER: 'Hotel Manager',
    ROLE_RECEPTIONIST: 'Receptionist',
    ROLE_CASHIER: 'Cashier / Accountant',
    ROLE_HOUSEKEEPING: 'Housekeeping',
    ROLE_USER: 'Guest',
};

export const AUDIT_ACTION_LABELS_EN = {
    CREATE_ROOM: 'Create room',
    UPDATE_ROOM: 'Update room details',
    UPDATE_ROOM_STATUS: 'Update room status',
    DELETE_ROOM: 'Delete room',
    CREATE_BOOKING: 'Create booking',
    UPDATE_BOOKING_STATUS: 'Update booking status',
    CHANGE_BOOKING_ROOM: 'Change room assignment',
    DELETE_BOOKING: 'Delete booking',
    CREATE_TRANSACTION: 'Create transaction',
    APPROVE_TRANSACTION: 'Approve transaction',
    CREATE_STAFF: 'Add staff account',
    UPDATE_STAFF: 'Update staff account',
    TOGGLE_STAFF_STATUS: 'Toggle account status',
    DELETE_STAFF: 'Delete staff account',
    GRANT_USER_ROLE: 'Grant staff role',
    CREATE_ROLE: 'Create role',
    UPDATE_ROLE_PERMISSIONS: 'Update permissions',
    DELETE_ROLE: 'Delete role',
    UPDATE_CUSTOMER_CRM: 'Update customer CRM',
    UPDATE_CUSTOMER_TIER: 'Adjust loyalty tier',
    ADD_CUSTOMER_NOTE: 'Add CRM note',
    DELETE_CUSTOMER_NOTE: 'Delete CRM note',
    CANCEL_BOOKING_POLICY: 'Cancel booking (policy)',
    RESCHEDULE_BOOKING: 'Reschedule booking',
    MARK_NO_SHOW: 'Mark No-Show',
    REINSTATE_NO_SHOW: 'Reinstate No-Show',
    CREATE_REFUND_REQUEST: 'Create refund request',
    APPROVE_REFUND: 'Approve refund',
    COMPLETE_REFUND: 'Complete refund payout',
    REJECT_REFUND: 'Reject refund',
};

export const SAGA_STATUS_LABELS_EN = {
    COMPLETED: 'Completed',
    AWAITING_PAYMENT: 'Awaiting Payment',
    COMPENSATED: 'Compensated',
    COMPENSATING: 'Compensating',
    FAILED: 'Failed',
    STARTED: 'Started',
};

export const SAGA_TYPE_LABELS_EN = {
    CREATE_BOOKING: 'Create booking',
    CONFIRM_PAYMENT: 'Confirm payment',
    CANCEL_BOOKING: 'Cancel booking',
    EXPIRE_HOLD: 'Expire room hold',
    CHANGE_ROOM: 'Change room',
    RESCHEDULE_BOOKING: 'Reschedule booking',
    MARK_NO_SHOW: 'Mark No-Show',
    REINSTATE_NO_SHOW: 'Reinstate No-Show',
};

export const SAGA_STEP_ACTION_LABELS_EN = {
    FORWARD: 'Execute',
    COMPENSATE: 'Compensate',
};

export const ADDON_LABELS_EN = {
    'Buffet Sáng Michelin': 'Michelin Breakfast Buffet',
    'Buffet Ăn Sáng Hoàng Gia': 'Royal Breakfast Buffet',
    'Đưa Đón Sân Bay': 'Airport Transfer',
    'Đưa Đón Sân Bay Khứ Hồi': 'Round-trip Airport Transfer',
    'Lotus Spa': 'Lotus Spa',
    'Lotus Spa VIP': 'Lotus Spa VIP',
};

export const ROOM_TYPE_LABELS_EN = {
    'Tất cả': 'All',
    'Tất cả hạng phòng': 'All Room Types',
    all: 'All',
    Standard: 'Standard',
    Superior: 'Superior',
    Deluxe: 'Deluxe',
    Suite: 'Suite',
    Villa: 'Villa',
    Family: 'Family',
    Presidential: 'Presidential',
};

export const TRANSACTION_TYPE_LABELS_EN = {
    'Thu tiền cọc': 'Deposit payment',
    'Thu tiền cọc (50%)': 'Deposit payment (50%)',
    'Thu tiền phòng': 'Room payment',
    'Thanh toán toàn bộ': 'Full payment',
    'Thanh toán phần còn lại': 'Remaining balance',
    'Thanh toán trả phòng': 'Checkout settlement',
    'Thanh toán check-out': 'Checkout settlement',
    'Hoàn tiền': 'Refund',
    'Hoàn cọc': 'Deposit refund',
    'Phụ thu': 'Surcharge',
    'Phụ thu minibar': 'Minibar surcharge',
    'Phụ thu dịch vụ': 'Service surcharge',
    'Chi phí khác': 'Other expense',
    'Thu khác': 'Other income',
    'Thu nhập khác': 'Other income',
    'Chi vận hành': 'Operating expense',
    'Thu tiền mặt': 'Cash collection',
    'Cọc phòng': 'Room deposit',
    'Thu': 'Income',
    'Chi': 'Expense',
};

export const GENDER_LABELS_EN = {
    Nam: 'Male',
    Nữ: 'Female',
    Khác: 'Other',
};

export const PREFERRED_CHANNEL_LABELS_EN = {
    ZALO: 'Zalo',
    PHONE: 'Phone',
    EMAIL: 'Email',
};

export const PREFERENCE_PRESET_LABELS_EN = {
    'Tầng cao': 'High floor',
    'Tầng thấp': 'Low floor',
    'Không hút thuốc': 'Non-smoking',
    'Phòng yên tĩnh': 'Quiet room',
    'View biển': 'Ocean view',
    'Gối mềm': 'Soft pillows',
    'Đi cùng trẻ nhỏ': 'Traveling with kids',
    'Khách công tác': 'Business traveler',
    'Cần hóa đơn VAT': 'VAT invoice required',
    'Dị ứng thực phẩm': 'Food allergies',
    'Đưa đón sân bay': 'Airport transfer',
    'Check-in sớm': 'Early check-in',
};

export const LOYALTY_TIER_EN = {
    NEW: {
        label: 'New Guest',
        shortLabel: 'New',
        perks: [
            'Guidance on hotel amenities & express check-in',
            'Automatically earn spend toward membership tiers',
        ],
    },
    MEMBER: {
        label: 'Member',
        shortLabel: 'Member',
        perks: [
            'Welcome-back recognition & saved room preferences',
            'Priority check-in using verified ID profile',
        ],
    },
    SILVER: {
        label: 'Silver Tier',
        shortLabel: 'Silver',
        perks: [
            'Automatic 3% room discount on every new booking',
            'Priority 1-hour early check-in / late check-out (subject to availability)',
            'Saved stay preferences & personal requests',
        ],
    },
    GOLD: {
        label: 'Gold Tier',
        shortLabel: 'Gold',
        perks: [
            'Automatic 5% room discount on every new booking',
            'Complimentary welcome drink & fresh fruit basket',
            'Priority high-floor & scenic view assignment',
        ],
    },
    VIP: {
        label: 'Priority Tier',
        shortLabel: 'Priority',
        perks: [
            'Automatic 10% room discount on all new bookings (Online & Walk-in)',
            'Dedicated lobby escort & personal manager welcome',
            'Complimentary room upgrade (subject to availability) & birthday gift',
            'Flexible early check-in & late check-out',
        ],
    },
};

export const CUSTOMER_FLAG_EN = {
    NORMAL: 'Standard',
    VIP_ATTENTION: 'Priority Attention',
    WATCHLIST: 'Watchlist',
};

export const CUSTOMER_NOTE_CATEGORY_EN = {
    PREFERENCE: 'Preference',
    CARE: 'Care',
    COMPLAINT: 'Feedback',
    ALERT: 'Alert',
};

const VI_ROLE_NAME_TO_ID = {
    'quản trị hệ thống': 'ROLE_SYSADMIN',
    'giám đốc / quản trị': 'ROLE_ADMIN',
    'quản lý khách sạn': 'ROLE_MANAGER',
    'lễ tân': 'ROLE_RECEPTIONIST',
    'thu ngân / kế toán': 'ROLE_CASHIER',
    'buồng phòng': 'ROLE_HOUSEKEEPING',
    'khách hàng': 'ROLE_USER',
};

const ROOM_META_REPLACEMENTS = [
    [/\bGiường\s+đôi\s+King\b/gi, 'King Bed'],
    [/\bGiường\s+đôi\s+Queen\b/gi, 'Queen Bed'],
    [/\b2\s*giường\s*đơn\b/gi, '2 Twin Beds'],
    [/\b2\s*giường\s*đôi\b/gi, '2 Double Beds'],
    [/\b1\s*giường\s*King\b/gi, '1 King Bed'],
    [/\b1\s*giường\s*Queen\b/gi, '1 Queen Bed'],
    [/\b1\s*giường\s*đôi\b/gi, '1 Double Bed'],
    [/\bGiường\s+King\b/gi, 'King Bed'],
    [/\bGiường\s+Queen\b/gi, 'Queen Bed'],
    [/\bGiường\s+đơn\b/gi, 'Twin Bed'],
    [/\bGiường\s+đôi\b/gi, 'Double Bed'],
    [/\bHướng\s+biển\s+toàn\s+cảnh\b/gi, 'Panoramic Ocean View'],
    [/\bHướng\s+biển\b/gi, 'Ocean View'],
    [/\bView\s+biển\b/gi, 'Ocean View'],
    [/\bHướng\s+vịnh\s+biển\b/gi, 'Bay View'],
    [/\bHướng\s+vịnh\b/gi, 'Bay View'],
    [/\bHướng\s+hồ\s+bơi\b/gi, 'Pool View'],
    [/\bView\s+hồ\s+bơi\b/gi, 'Pool View'],
    [/\bHướng\s+vườn\b/gi, 'Garden View'],
    [/\bView\s+vườn\b/gi, 'Garden View'],
    [/\bHướng\s+thành\s+phố\b/gi, 'City View'],
    [/\bView\s+thành\s+phố\b/gi, 'City View'],
    [/\bHướng\s+núi\b/gi, 'Mountain View'],
    [/\bToàn\s+cảnh\b/gi, 'Panoramic'],
    [/\bBan\s+công\s+riêng\b/gi, 'Private Balcony'],
    [/\bHồ\s+bơi\s+riêng\b/gi, 'Private Pool'],
    [/\bTầng\s+cao\b/gi, 'High Floor'],
    [/\bPhòng\s+gia\s+đình\b/gi, 'Family Room'],
    [/\bPhòng\s+/gi, 'Room '],
    [/\bBiệt\s+thự\s+/gi, 'Villa '],
];

export function translateStatus(status, locale = getLocale()) {
    if (status === null || status === undefined) return '';
    const raw = String(status);
    if (!isEnglish(locale)) {
        const viFallback = {
            COMPLETED: 'Hoàn tất',
            AWAITING_PAYMENT: 'Chờ thanh toán',
            COMPENSATED: 'Đã hoàn tác',
            COMPENSATING: 'Đang hoàn tác',
            FAILED: 'Thất bại',
            STARTED: 'Đang khởi chạy',
            active: 'Hoạt động',
            locked: 'Đã khóa',
        };
        return viFallback[raw] || raw;
    }
    return STATUS_LABELS_EN[raw] || STATUS_LABELS_EN[raw.trim()] || raw;
}

export function translateAdminTabTitle(tabId, locale = getLocale()) {
    if (isEnglish(locale)) {
        return ADMIN_TAB_TITLES_EN[tabId] || 'Administration';
    }
    return ADMIN_TAB_TITLES_VI[tabId] || 'Quản Trị';
}

export function translateRoomType(type, locale = getLocale()) {
    const raw = String(type || '').trim();
    if (!raw) return '';
    if (!isEnglish(locale)) return raw;
    return ROOM_TYPE_LABELS_EN[raw] || raw;
}

export function translateRoomMetaText(text, locale = getLocale()) {
    const raw = String(text || '');
    if (!raw || !isEnglish(locale)) return raw;
    let out = raw;
    for (const [pattern, replacement] of ROOM_META_REPLACEMENTS) {
        out = out.replace(pattern, replacement);
    }
    return out;
}

export function translateAddonName(addonKey, locale = getLocale()) {
    const raw = String(addonKey || '').trim();
    if (!raw) return '';
    if (!isEnglish(locale)) return raw;
    return ADDON_LABELS_EN[raw] || raw;
}

export function translatePaymentMethod(method, locale = getLocale()) {
    return translateStatus(method, locale);
}

export function translateTransactionType(type, locale = getLocale()) {
    const raw = String(type || '').trim();
    if (!raw) return '';
    if (!isEnglish(locale)) return raw;
    if (TRANSACTION_TYPE_LABELS_EN[raw]) return TRANSACTION_TYPE_LABELS_EN[raw];
    // Handle patterns like "Thu tiền phòng 101" or "Đặt cọc (50%)"
    if (/^Đặt cọc/i.test(raw)) return raw.replace(/^Đặt cọc/i, 'Deposit');
    if (/^Thu tiền phòng/i.test(raw)) return raw.replace(/^Thu tiền phòng/i, 'Room payment');
    if (/^Thu tiền cọc/i.test(raw)) return raw.replace(/^Thu tiền cọc/i, 'Deposit payment');
    if (/^Thanh toán/i.test(raw)) return raw.replace(/^Thanh toán/i, 'Payment');
    if (/^Hoàn tiền/i.test(raw)) return raw.replace(/^Hoàn tiền/i, 'Refund');
    if (/^Hoàn cọc/i.test(raw)) return raw.replace(/^Hoàn cọc/i, 'Deposit refund');
    if (/^Phụ thu/i.test(raw)) return raw.replace(/^Phụ thu/i, 'Surcharge');
    if (/^Chi phí/i.test(raw)) return raw.replace(/^Chi phí/i, 'Expense');
    return raw;
}

export function translateGender(gender, locale = getLocale()) {
    const raw = String(gender || '').trim();
    if (!raw || !isEnglish(locale)) return raw;
    return GENDER_LABELS_EN[raw] || raw;
}

export function translatePreferenceTag(tag, locale = getLocale()) {
    const raw = String(tag || '').trim();
    if (!raw || !isEnglish(locale)) return raw;
    return PREFERENCE_PRESET_LABELS_EN[raw] || raw;
}

export function translatePreferredChannel(channel, locale = getLocale()) {
    const key = String(channel || '').trim().toUpperCase();
    if (!isEnglish(locale)) {
        return { ZALO: 'Zalo', PHONE: 'Điện thoại', EMAIL: 'Email' }[key] || channel || '';
    }
    return PREFERRED_CHANNEL_LABELS_EN[key] || channel || '';
}

export function translateRoleNameEn(roleIdOrName, rolesConfig = []) {
    const raw = String(roleIdOrName || '').trim();
    if (!raw) return 'Staff';
    const mappedFromVi = VI_ROLE_NAME_TO_ID[raw.toLowerCase()];
    const canonicalId = mappedFromVi || normalizeRoleId(raw);
    if (canonicalId && ROLE_LABELS_EN[canonicalId]) {
        return ROLE_LABELS_EN[canonicalId];
    }
    if (Array.isArray(rolesConfig) && canonicalId) {
        const matched = rolesConfig.find((r) => normalizeRoleId(r?.id) === canonicalId);
        const matchedName = String(matched?.name || '').trim();
        const viMatchId = VI_ROLE_NAME_TO_ID[matchedName.toLowerCase()];
        if (viMatchId && ROLE_LABELS_EN[viMatchId]) {
            return ROLE_LABELS_EN[viMatchId];
        }
        if (matchedName && !/^ROLE_[A-Z0-9_]+$/i.test(matchedName)) {
            return matchedName;
        }
    }
    if (/^ROLE_[A-Z0-9_]+$/i.test(raw)) {
        return raw
            .replace(/^ROLE_/i, '')
            .replace(/_/g, ' ')
            .toLowerCase()
            .replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
    return raw;
}

export function translateSagaStatus(status, locale = getLocale()) {
    const key = String(status || '').trim().toUpperCase();
    if (isEnglish(locale)) return SAGA_STATUS_LABELS_EN[key] || status || '';
    return translateStatus(key, 'vi');
}

export function translateSagaType(type, locale = getLocale()) {
    const key = String(type || '').trim().toUpperCase();
    if (isEnglish(locale)) return SAGA_TYPE_LABELS_EN[key] || type || '';
    return (
        {
            CREATE_BOOKING: 'Tạo đơn đặt phòng',
            CONFIRM_PAYMENT: 'Xác nhận thanh toán',
            CANCEL_BOOKING: 'Hủy đơn đặt phòng',
            EXPIRE_HOLD: 'Hết hạn giữ chỗ',
            CHANGE_ROOM: 'Đổi phòng lưu trú',
            RESCHEDULE_BOOKING: 'Đổi lịch lưu trú',
            MARK_NO_SHOW: 'Đánh dấu No-Show',
            REINSTATE_NO_SHOW: 'Khôi phục No-Show',
        }[key] ||
        type ||
        ''
    );
}

export function translateSagaStepAction(action, locale = getLocale()) {
    const key = String(action || '').trim().toUpperCase();
    if (isEnglish(locale)) return SAGA_STEP_ACTION_LABELS_EN[key] || action || '';
    return { FORWARD: 'Thực thi', COMPENSATE: 'Hoàn tác' }[key] || action || '';
}

export function translateNationality(nationality, locale = getLocale()) {
    const raw = String(nationality || '').trim();
    if (!raw || !isEnglish(locale)) return raw;
    if (raw.toLowerCase() === 'việt nam' || raw.toLowerCase() === 'viet nam') return 'Vietnam';
    return raw;
}

/**
 * Compact VND formatter for chart axes & dense KPI badges.
 * Always keeps VND currency; only changes unit abbreviations (Tr/Tỷ vs M/B).
 */
export function formatCompactVnd(amount, locale = getLocale()) {
    const numeric = Number(amount);
    const val = Number.isFinite(numeric) ? numeric : 0;
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    const en = isEnglish(locale);
    const trimZero = (n) => {
        const fixed = n.toFixed(1);
        return fixed.endsWith('.0') ? fixed.slice(0, -2) : fixed;
    };
    if (abs >= 1e9) {
        return `${sign}${trimZero(abs / 1e9)}${en ? 'B' : ' Tỷ'}`;
    }
    if (abs >= 1e6) {
        return `${sign}${trimZero(abs / 1e6)}${en ? 'M' : ' Tr'}`;
    }
    if (abs >= 1e3) {
        return `${sign}${trimZero(abs / 1e3)}K`;
    }
    return `${Math.round(val)}₫`;
}
