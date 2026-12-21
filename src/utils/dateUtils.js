/**
 * Tiện ích định dạng ngày hiển thị chuẩn Việt Nam (dd/MM/yyyy).
 * Giữ nguyên YYYY-MM-DD chỉ ở payload gửi API.
 */

function pad2(num) {
    return String(num).padStart(2, '0');
}

export function formatDateVi(value, fallback = '---') {
    if (!value) return fallback;
    const raw = String(value).trim();
    if (!raw) return fallback;

    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
    if (isoMatch) {
        return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }

    if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) {
        return raw;
    }

    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
        return raw;
    }

    return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
}

export function formatDateRangeVi(checkIn, checkOut, separator = ' → ') {
    return `${formatDateVi(checkIn)}${separator}${formatDateVi(checkOut)}`;
}
