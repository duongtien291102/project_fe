/**
 * Tiện ích phân tích và chuẩn hóa ngày giờ cho dữ liệu doanh thu & giao dịch (UTC+7).
 */

import { pad2 } from '../utils/dateUtils.js';

const HOTEL_TIMEZONE = 'Asia/Ho_Chi_Minh';

const VN_DATETIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
    timeZone: HOTEL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    hourCycle: 'h23'
});

export function getDefaultBaselineYears(referenceDate = new Date()) {
    const currentYear = referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
        ? referenceDate.getFullYear()
        : new Date().getFullYear();
    const startYear = Math.min(2024, currentYear - 2);
    const endYear = Math.max(2026, currentYear) + 1;
    const result = [];
    for (let y = startYear; y <= endYear; y++) {
        result.push(y);
    }
    return result;
}

export function parseDatePartsYmd(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(trimmed);
    if (isoMatch) {
        const y = Number(isoMatch[1]);
        const m = Number(isoMatch[2]);
        const d = Number(isoMatch[3]);
        if (m >= 1 && m <= 12 && d >= 1 && d <= 31) return { year: y, month: m, day: d };
    }
    const vnMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(trimmed);
    if (vnMatch) {
        const d = Number(vnMatch[1]);
        const m = Number(vnMatch[2]);
        const y = Number(vnMatch[3]);
        if (m >= 1 && m <= 12 && d >= 1 && d <= 31) return { year: y, month: m, day: d };
    }
    return null;
}

export function parseInstantPartsInVn(value) {
    if (!value) return null;
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    const parts = VN_DATETIME_FORMATTER.formatToParts(d);
    const map = {};
    parts.forEach((p) => {
        if (p.type !== 'literal') map[p.type] = p.value;
    });
    const hour = map.hour === '24' ? '00' : map.hour;
    if (!hour || !map.minute || !map.day || !map.month || !map.year) return null;
    return {
        hour: pad2(hour),
        minute: pad2(map.minute),
        day: pad2(map.day),
        month: pad2(map.month),
        year: String(map.year),
        datePart: `${pad2(map.day)}/${pad2(map.month)}/${map.year}`,
        formatted: `${pad2(hour)}:${pad2(map.minute)} ${pad2(map.day)}/${pad2(map.month)}/${map.year}`
    };
}

/**
 * Chuẩn hóa ngày giờ giao dịch về định dạng thống nhất `HH:mm dd/MM/yyyy` (UTC+7).
 */
export function formatTransactionDateTime(txOrRaw) {
    if (txOrRaw === null || txOrRaw === undefined) return '---';
    const rawDate =
        typeof txOrRaw === 'string'
            ? txOrRaw.trim()
            : txOrRaw instanceof Date
              ? ''
              : String(txOrRaw?.date || '').trim();
    const rawInstant =
        txOrRaw instanceof Date
            ? txOrRaw
            : typeof txOrRaw === 'object' && txOrRaw
              ? txOrRaw.createdAtInstant || txOrRaw.createdAt || null
              : null;

    if (rawDate) {
        // HH:mm(:ss)? [,] DD/MM/YYYY
        const timeFirstMatch = rawDate.match(
            /^(\d{1,2}):(\d{1,2})(?::\d{1,2})?[,\s]+(\d{1,2})\/(\d{1,2})\/(\d{4})$/
        );
        if (timeFirstMatch) {
            const [, h, m, d, mo, y] = timeFirstMatch;
            return `${pad2(h)}:${pad2(m)} ${pad2(d)}/${pad2(mo)}/${y}`;
        }

        // DD/MM/YYYY [,] HH:mm(:ss)?
        const dateFirstMatch = rawDate.match(
            /^(\d{1,2})\/(\d{1,2})\/(\d{4})[,\s]+(\d{1,2}):(\d{1,2})(?::\d{1,2})?$/
        );
        if (dateFirstMatch) {
            const [, d, mo, y, h, m] = dateFirstMatch;
            return `${pad2(h)}:${pad2(m)} ${pad2(d)}/${pad2(mo)}/${y}`;
        }

        // Date-only DD/MM/YYYY
        const dateOnlyMatch = rawDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (dateOnlyMatch) {
            const [, d, mo, y] = dateOnlyMatch;
            const datePart = `${pad2(d)}/${pad2(mo)}/${y}`;
            if (rawInstant) {
                const instantParts = parseInstantPartsInVn(rawInstant);
                if (instantParts && instantParts.datePart === datePart) {
                    return instantParts.formatted;
                }
            }
            return `00:00 ${datePart}`;
        }

        // ISO 8601 with explicit timezone (Z or +/-HH:MM)
        if (/^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(rawDate)) {
            const instantParts = parseInstantPartsInVn(rawDate);
            if (instantParts) return instantParts.formatted;
        }

        // Local ISO-like YYYY-MM-DD[ T]HH:mm(:ss)?
        const isoLocalMatch = rawDate.match(
            /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{1,2}):(\d{1,2})(?::\d{1,2}(?:\.\d+)?)?$/
        );
        if (isoLocalMatch) {
            const [, y, mo, d, h, m] = isoLocalMatch;
            return `${pad2(h)}:${pad2(m)} ${d}/${mo}/${y}`;
        }

        // Date-only YYYY-MM-DD
        const isoDateOnlyMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (isoDateOnlyMatch) {
            const [, y, mo, d] = isoDateOnlyMatch;
            return `00:00 ${d}/${mo}/${y}`;
        }
    }

    if (rawInstant) {
        const instantParts = parseInstantPartsInVn(rawInstant);
        if (instantParts) return instantParts.formatted;
    }

    if (rawDate) {
        const fallbackParts = parseInstantPartsInVn(rawDate);
        return fallbackParts ? fallbackParts.formatted : rawDate;
    }

    return '---';
}

/**
 * Số ngày thực tế trong tháng (tính chính xác năm nhuận).
 */
export function getDaysInMonth(year, month) {
    const y = Number(year);
    const m = Number(month);
    if (!Number.isInteger(y) || y <= 0 || !Number.isInteger(m) || m < 1 || m > 12) {
        return 0;
    }
    return new Date(y, m, 0).getDate();
}
