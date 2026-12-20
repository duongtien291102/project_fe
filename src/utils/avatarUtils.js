/**
 * ============================================================================
 * UTIL: avatarUtils
 * ============================================================================
 * Tiện ích làm sạch tên hiển thị, lấy chữ cái đại diện (initials) bỏ ký tự
 * đặc biệt như [TEST], (...) và định dạng nhãn chọn vai trò gọn gàng.
 */

export function cleanDisplayName(rawName) {
    if (!rawName || typeof rawName !== 'string') return '';
    const stripped = rawName
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/\([^)]*\)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (stripped) return stripped;
    return rawName
        .replace(/[\[\]()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function getAvatarInitials(name, fallback = 'QT') {
    const cleaned = cleanDisplayName(name);
    if (!cleaned) return fallback;
    const parts = cleaned
        .split(/\s+/)
        .map(part => part.replace(/[^\p{L}\p{N}]+/gu, ''))
        .filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
    }
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }
    return fallback;
}

export function formatCompactRoleOption(staff, role) {
    const shortName = cleanDisplayName(
        staff?.name || staff?.fullName || staff?.username || staff?.id || ''
    );
    const shortRole = cleanDisplayName(role?.name || staff?.roleName || '');
    if (shortName && shortRole) {
        return `${shortName} · ${shortRole}`;
    }
    return shortName || shortRole || staff?.id || 'Nhân sự';
}
