/**
 * Pure helper functions and shared constants for controller hooks.
 * Contains zero React hooks and zero imports from sibling controller files.
 */

import { normalizeRoleId } from '../models/UserModel.js';
import { getAvatarInitials } from '../utils/avatarUtils.js';
import { addDaysIso, getLocalTodayIso } from '../utils/dateUtils.js';
import { getRoleDisplayName } from '../utils/displayLabels.js';

export const SESSION_HINT_KEY = 'grand_hotel_session_hint_v1';
export const AUTH_SYNC_CHANNEL = 'grand_hotel_auth_sync';
export const AUTH_SYNC_STORAGE_KEY = 'grand_hotel_auth_sync_event_v1';

export const DEFAULT_TRANSACTIONS_PAGE = {
    items: [],
    totalElements: 0,
    totalPages: 0,
    page: 0,
    size: 50,
    hasNext: false,
    hasPrevious: false
};

export const ADMIN_TAB_TITLES = {
    'dashboard': 'Dashboard',
    'rooms-management': 'Quản Lý Danh Sách & Trạng Thái Phòng',
    'bookings-management': 'Quản Lý Đơn Đặt Phòng & Định Danh CCCD Khách Lưu Trú',
    'customers-management': 'Quản Lý Khách Hàng & Chăm Sóc Khách Hàng (CSKH)',
    'saga-monitor': 'Giám Sát Saga & Giao Dịch Phân Tán',
    'financial-ledger': 'Sổ Quỹ Thu Chi & Giao Dịch Tiền Tệ (VietQR, Tiền Mặt, Thẻ)',
    'users-management': 'Quản Trị Viên & Danh Sách Nhân Sự Nội Bộ',
    'permissions-config': 'Cấu Hình Ma Trận Phân Quyền Vai Trò',
    'audit-logs': 'Nhật Ký Hoạt Động Hệ Thống'
};

export const ADMIN_TAB_ORDER = Object.keys(ADMIN_TAB_TITLES);
export const VALID_ADMIN_TABS = new Set(ADMIN_TAB_ORDER);

export function serializeRolePermissions(role) {
    if (!role) return '';
    const perms = role.permissions || {};
    const sortedPerms = Object.keys(perms)
        .sort()
        .reduce((acc, key) => {
            acc[key] = Boolean(perms[key]);
            return acc;
        }, {});
    return JSON.stringify({
        id: normalizeRoleId(role.id),
        name: role.name || '',
        badgeColor: role.badgeColor || '',
        description: role.description || '',
        permissions: sortedPerms
    });
}

export function buildRolesSnapshot(roles) {
    const map = new Map();
    (Array.isArray(roles) ? roles : []).forEach(role => {
        const canonicalId = normalizeRoleId(role?.id);
        if (canonicalId) {
            map.set(canonicalId, serializeRolePermissions(role));
        }
    });
    return map;
}

export function checkIsSysAdmin(user) {
    return Boolean(
        user && (
            user.roleId === 'ROLE_SYSADMIN' ||
            (Array.isArray(user.roles) && user.roles.includes('ROLE_SYSADMIN'))
        )
    );
}

export function generateUniqueId(prefix) {
    if (typeof window !== 'undefined' && window.crypto && typeof window.crypto.randomUUID === 'function') {
        return `${prefix}-${window.crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    }
    const rand = Math.floor(Math.random() * 0xFFFFFFFF).toString(16).toUpperCase().padStart(8, '0');
    return `${prefix}-${Date.now().toString(36).toUpperCase()}${rand.slice(0, 4)}`;
}

export function normalizeAuthUser(authData) {
    if (!authData) return null;
    const roles = Array.isArray(authData.roles)
        ? [...new Set(authData.roles.map(normalizeRoleId).filter(Boolean))]
        : [];
    const isStaffOrAdmin = roles.some(r => r && r !== 'ROLE_USER');
    const resolvedRoleId = normalizeRoleId(authData.roleId) || (roles.includes('ROLE_SYSADMIN') ? 'ROLE_SYSADMIN' : (roles[0] || 'ROLE_USER'));
    const displayName = authData.name || authData.fullName || authData.username || '';
    const loginCount = Number(authData.loginCount ?? 0) || 0;
    const isReturningLogin = typeof authData.returningLogin === 'boolean'
        ? authData.returningLogin
        : loginCount > 1;
    return {
        id: authData.id,
        staffId: isStaffOrAdmin ? authData.id : null,
        username: authData.username,
        name: displayName,
        fullName: authData.fullName || displayName,
        email: authData.email || '',
        phone: authData.phone || '',
        dob: authData.dob || '',
        gender: authData.gender || 'Nam',
        nationality: authData.nationality || 'Việt Nam',
        address: authData.address || '',
        cccd: authData.cccd || '',
        cccdDate: authData.cccdDate || '',
        cccdPlace: authData.cccdPlace || '',
        cccdFront: authData.cccdFront || '',
        cccdBack: authData.cccdBack || '',
        profileVersion: typeof authData.profileVersion === 'number'
            ? authData.profileVersion
            : (Number(authData.profileVersion ?? 0) || 0),
        loginCount,
        isReturningLogin,
        customerProfileId: authData.customerProfileId || null,
        loyaltyTier: authData.loyaltyTier || 'NEW',
        loyaltyDiscountPercent: Number(authData.loyaltyDiscountPercent ?? 0) || 0,
        completedStays: Number(authData.completedStays ?? 0) || 0,
        totalSpent: Number(authData.totalSpent ?? 0) || 0,
        avatar: authData.avatar || getAvatarInitials(displayName, 'U'),
        role: isStaffOrAdmin ? 'staff' : 'customer',
        roleId: resolvedRoleId,
        roleName: authData.roleName || (isStaffOrAdmin ? getRoleDisplayName(resolvedRoleId) : 'Khách Hàng'),
        roles,
        effectivePermissions: authData.effectivePermissions || {},
        hasAdminAccess: isStaffOrAdmin
    };
}

export function hasUserAdminAccess(user) {
    return Boolean(user && (user.hasAdminAccess || user.role === 'staff'));
}

export function parseAdminTabFromHash(hash) {
    const raw =
        typeof hash === 'string'
            ? hash
            : typeof window !== 'undefined'
              ? window.location.hash || ''
              : '';
    const match = /^#admin(?:\/([^/?#]*))?$/.exec(raw);
    if (!match) return null;
    const candidate = match[1] ? decodeURIComponent(match[1]) : 'dashboard';
    return VALID_ADMIN_TABS.has(candidate) ? candidate : 'dashboard';
}

export function buildAdminHash(tabId) {
    const safeTab = VALID_ADMIN_TABS.has(tabId) ? tabId : 'dashboard';
    return `#admin/${encodeURIComponent(safeTab)}`;
}

export function getCleanLandingUrl() {
    return typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}`
        : '/';
}

export function parseRoomIdFromHash(hash) {
    const raw =
        typeof hash === 'string'
            ? hash
            : typeof window !== 'undefined'
              ? window.location.hash || ''
              : '';
    const match = /^#room\/([^/]+)$/.exec(raw);
    return match ? decodeURIComponent(match[1]) : null;
}

export function parsePolicySlugFromHash(hash) {
    const raw =
        typeof hash === 'string'
            ? hash
            : typeof window !== 'undefined'
              ? window.location.hash || ''
              : '';
    const match = /^#policy\/([^/]+)$/.exec(raw);
    return match ? decodeURIComponent(match[1]) : null;
}

export function scrollToHashTarget(nextHash) {
    if (typeof window === 'undefined') return;
    if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
    }
    const sectionId = nextHash.replace(/^#/, '');
    window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
            if (!sectionId || sectionId === 'home') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }
            const el = document.getElementById(sectionId);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

export function buildTransactionRecord({
    bookingId,
    customerName,
    type,
    category,
    method,
    amount,
    staff,
    status = 'Đã hoàn tất'
}) {
    const now = new Date();
    return {
        id: generateUniqueId('TX'),
        bookingId,
        customerName,
        type,
        ...(category !== undefined ? { category } : {}),
        method,
        amount,
        date: now.toLocaleString('vi-VN'),
        staff,
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        status
    };
}

export function buildSagaSimBookingPayload(targetRoom, user) {
    const simCheckIn = addDaysIso(getLocalTodayIso(), 30);
    const price = Number(targetRoom.price) || 1000000;
    return {
        id: generateUniqueId('BK-SIM'),
        userId: user?.id || null,
        username: user?.username || 'sysadmin',
        customerName: 'DEMO SAGA ROLLBACK',
        phone: '0900000000',
        cccd: '000000000000',
        dob: '1990-01-01',
        roomId: targetRoom.id,
        roomName: targetRoom.name || `Phòng ${targetRoom.id}`,
        checkIn: simCheckIn,
        checkOut: addDaysIso(simCheckIn, 1),
        nights: 1,
        addons: [],
        minibar: 0,
        totalAmount: price,
        depositAmount: Math.round(price * 0.5),
        depositMethod: 'VietQR',
        paidAmount: 0,
        remainingAmount: price,
        status: 'Chờ check-in',
        createdAt: getLocalTodayIso()
    };
}
