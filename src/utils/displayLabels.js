/**
 * Ánh xạ các mã vai trò, hành động kiểm toán, trạng thái giao dịch sang tiếng Việt tự nhiên
 * và lọc bỏ các mã định danh kỹ thuật thô khỏi giao diện người dùng.
 */

import { normalizeRoleId } from '../models/UserModel.js';
import { getLocale, isEnglish } from '../i18n/localeStore.js';
import {
    AUDIT_ACTION_LABELS_EN,
    ROLE_LABELS_EN,
    translateRoleNameEn,
} from '../i18n/domainTranslations.js';

export const ROLE_LABELS_VI = {
    ROLE_SYSADMIN: 'Quản trị hệ thống',
    ROLE_ADMIN: 'Giám đốc / Quản trị',
    ROLE_MANAGER: 'Quản lý khách sạn',
    ROLE_RECEPTIONIST: 'Lễ tân',
    ROLE_CASHIER: 'Thu ngân / Kế toán',
    ROLE_HOUSEKEEPING: 'Buồng phòng',
    ROLE_USER: 'Khách hàng',
};

export const AUDIT_ACTION_LABELS_VI = {
    CREATE_ROOM: 'Thêm phòng mới',
    UPDATE_ROOM: 'Cập nhật thông tin phòng',
    UPDATE_ROOM_STATUS: 'Cập nhật trạng thái phòng',
    DELETE_ROOM: 'Xóa phòng',
    CREATE_BOOKING: 'Tạo đơn đặt phòng',
    UPDATE_BOOKING_STATUS: 'Cập nhật trạng thái đơn',
    CHANGE_BOOKING_ROOM: 'Đổi phòng lưu trú',
    DELETE_BOOKING: 'Xóa đơn đặt phòng',
    CREATE_TRANSACTION: 'Tạo giao dịch thu chi',
    APPROVE_TRANSACTION: 'Duyệt giao dịch',
    CREATE_STAFF: 'Thêm nhân sự mới',
    UPDATE_STAFF: 'Cập nhật nhân sự',
    TOGGLE_STAFF_STATUS: 'Đổi trạng thái tài khoản',
    DELETE_STAFF: 'Xóa tài khoản nhân sự',
    GRANT_USER_ROLE: 'Cấp vai trò nhân sự',
    CREATE_ROLE: 'Tạo vai trò mới',
    UPDATE_ROLE_PERMISSIONS: 'Cập nhật phân quyền',
    DELETE_ROLE: 'Xóa vai trò',
    UPDATE_CUSTOMER_CRM: 'Cập nhật thông tin CSKH',
    UPDATE_CUSTOMER_TIER: 'Điều chỉnh hạng khách hàng',
    ADD_CUSTOMER_NOTE: 'Thêm ghi chú CSKH',
    DELETE_CUSTOMER_NOTE: 'Xóa ghi chú CSKH',
};

export const SAGA_STATUS_LABELS_VI = {
    COMPLETED: 'Hoàn tất',
    AWAITING_PAYMENT: 'Chờ thanh toán',
    COMPENSATED: 'Đã hoàn tác',
    COMPENSATING: 'Đang hoàn tác',
    FAILED: 'Thất bại',
    STARTED: 'Đang khởi chạy',
};

export const SAGA_TYPE_LABELS_VI = {
    CREATE_BOOKING: 'Tạo đơn đặt phòng',
    CONFIRM_PAYMENT: 'Xác nhận thanh toán',
    CANCEL_BOOKING: 'Hủy đơn đặt phòng',
    EXPIRE_HOLD: 'Hết hạn giữ chỗ',
    CHANGE_ROOM: 'Đổi phòng lưu trú',
};

export const SAGA_STEP_ACTION_LABELS_VI = {
    FORWARD: 'Thực thi',
    COMPENSATE: 'Hoàn tác',
};

const MONGO_OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export function isMongoObjectId(value) {
    return MONGO_OBJECT_ID_REGEX.test(String(value || '').trim());
}

export function sanitizeEntityIdForDisplay(value) {
    const trimmed = String(value || '').trim();
    if (!trimmed || isMongoObjectId(trimmed)) {
        return '';
    }
    return trimmed;
}

export function getRoleDisplayName(roleIdOrName, rolesConfig = [], locale = getLocale()) {
    const en = isEnglish(locale);
    const raw = String(roleIdOrName || '').trim();
    if (!raw) return en ? 'Staff' : 'Nhân sự';

    if (en) {
        return translateRoleNameEn(raw, rolesConfig);
    }

    const canonicalId = normalizeRoleId(raw);
    if (Array.isArray(rolesConfig) && canonicalId) {
        const matched = rolesConfig.find((role) => normalizeRoleId(role?.id) === canonicalId);
        const matchedName = String(matched?.name || '').trim();
        if (matchedName && !/^ROLE_[A-Z0-9_]+$/i.test(matchedName)) {
            return matchedName;
        }
    }

    if (canonicalId && ROLE_LABELS_VI[canonicalId]) {
        return ROLE_LABELS_VI[canonicalId];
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

export function getAuditActionLabel(action, locale = getLocale()) {
    const en = isEnglish(locale);
    const raw = String(action || '').trim();
    if (!raw) return en ? 'System action' : 'Thao tác hệ thống';
    const upper = raw.toUpperCase();
    if (en && AUDIT_ACTION_LABELS_EN[upper]) {
        return AUDIT_ACTION_LABELS_EN[upper];
    }
    if (!en && AUDIT_ACTION_LABELS_VI[upper]) {
        return AUDIT_ACTION_LABELS_VI[upper];
    }
    return raw
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/^\w/, (ch) => ch.toUpperCase());
}

export function sanitizeTechnicalCopy(text, rolesConfig = [], locale = getLocale()) {
    if (!text) return '';
    let result = String(text);
    // Thay thế các mã vai trò kỹ thuật ROLE_* thành tên hiển thị
    result = result.replace(/\bROLE_[A-Z0-9_]+\b/g, (token) =>
        isEnglish(locale)
            ? ROLE_LABELS_EN[normalizeRoleId(token)] || getRoleDisplayName(token, rolesConfig, locale)
            : getRoleDisplayName(token, rolesConfig, locale)
    );
    // Bỏ mã định danh 24 ký tự hex thô nằm trong ngoặc đơn
    result = result.replace(/\s*\([a-fA-F0-9]{24}\)/g, '');
    // Thay thế mã định danh 24 ký tự hex đứng độc lập
    result = result.replace(/\b[a-fA-F0-9]{24}\b/g, '');
    return result.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
}

export function getCustomerGreetingPrefix(user, locale = getLocale()) {
    if (isEnglish(locale)) {
        return user?.isReturningLogin ? 'Welcome back,' : 'Hello,';
    }
    return user?.isReturningLogin ? 'Chào mừng trở lại,' : 'Xin chào,';
}

export function formatCustomerGreeting(user, locale = getLocale()) {
    const name = String(user?.name || user?.fullName || user?.username || '').trim();
    const prefix = getCustomerGreetingPrefix(user, locale);
    return name ? `${prefix} ${name}` : prefix.replace(/,$/, '');
}
