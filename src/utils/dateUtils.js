/**
 * Tiện ích xử lý ngày giờ dùng chung (ISO YYYY-MM-DD, lịch tháng và hiển thị dd/MM/yyyy).
 * Giữ nguyên YYYY-MM-DD chỉ ở payload gửi API.
 */

export const HOTEL_TIMEZONE = 'Asia/Ho_Chi_Minh';

const HOTEL_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
    timeZone: HOTEL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
});

export function pad2(num) {
    return String(num).padStart(2, '0');
}

export function formatIsoYmd(year, month, day) {
    return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseIsoYmd(isoStr, { allowPrefix = false } = {}) {
    if (!isoStr || typeof isoStr !== 'string') return null;
    const regex = allowPrefix ? /^(\d{4})-(\d{2})-(\d{2})/ : /^(\d{4})-(\d{2})-(\d{2})$/;
    const match = regex.exec(isoStr.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const check = new Date(Date.UTC(year, month - 1, day));
    if (
        check.getUTCFullYear() !== year ||
        check.getUTCMonth() + 1 !== month ||
        check.getUTCDate() !== day
    ) {
        return null;
    }
    return { year, month, day, iso: `${match[1]}-${match[2]}-${match[3]}` };
}

export function getLocalTodayIso(date = new Date()) {
    return formatIsoYmd(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function getHotelTodayIso(date = new Date()) {
    const parts = Object.fromEntries(
        HOTEL_DATE_FORMATTER.formatToParts(date).map(({ type, value }) => [type, value])
    );
    return formatIsoYmd(parts.year, parts.month, parts.day);
}

export function addDaysIso(isoStr, days, options) {
    const parsed = parseIsoYmd(isoStr, options);
    if (!parsed) return '';
    const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));
    return formatIsoYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function daysBetweenIso(isoA, isoB, { fallback = 0, allowPrefix = false } = {}) {
    const a = parseIsoYmd(isoA, { allowPrefix });
    const b = parseIsoYmd(isoB, { allowPrefix });
    if (!a || !b) return fallback;
    const utcA = Date.UTC(a.year, a.month - 1, a.day);
    const utcB = Date.UTC(b.year, b.month - 1, b.day);
    return Math.round((utcB - utcA) / 86400000);
}

export function formatDdMm(isoStr) {
    const parsed = parseIsoYmd(isoStr, { allowPrefix: true });
    if (!parsed) return '---';
    return `${pad2(parsed.day)}/${pad2(parsed.month)}`;
}

export function formatDdMmYyyy(isoStr) {
    const parsed = parseIsoYmd(isoStr, { allowPrefix: true });
    if (!parsed) return '---';
    return `${pad2(parsed.day)}/${pad2(parsed.month)}/${parsed.year}`;
}

export function formatHoldExpiry(isoInstant, { includeSeconds = false } = {}) {
    if (!isoInstant) return '';
    const dt = new Date(isoInstant);
    if (Number.isNaN(dt.getTime())) return String(isoInstant);
    const timePart = includeSeconds
        ? `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}:${pad2(dt.getSeconds())}`
        : `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
    return `${timePart} ${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}`;
}

export function getMonthDaysCount(year, month) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getMondayStartOffset(year, month) {
    const utcDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    return (utcDay + 6) % 7;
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

import { getLocale, isEnglish } from '../i18n/localeStore.js';

export const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
export const WEEKDAY_LABELS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function getWeekdayLabels(locale = getLocale()) {
    return isEnglish(locale) ? WEEKDAY_LABELS_EN : WEEKDAY_LABELS;
}

export function monthKeyFromYearMonth(year, month) {
    return `${year}-${pad2(month)}`;
}

export function monthKeyFromIso(isoStr) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return '';
    return monthKeyFromYearMonth(parsed.year, parsed.month);
}

export function parseMonthKey(monthKey) {
    const match = /^(\d{4})-(\d{2})$/.exec(monthKey || '');
    if (!match) return null;
    return { year: Number(match[1]), month: Number(match[2]) };
}

export function getNextMonthYearMonth(year, month) {
    if (month === 12) return { year: year + 1, month: 1 };
    return { year, month: month + 1 };
}

export function getPrevMonthYearMonth(year, month) {
    if (month === 1) return { year: year - 1, month: 12 };
    return { year, month: month - 1 };
}

export function listMonthKeysBetween(startIso, endIsoExclusive) {
    const start = parseIsoYmd(startIso);
    const end = parseIsoYmd(endIsoExclusive);
    if (!start || !end || startIso >= endIsoExclusive) return [];
    const lastNight = addDaysIso(endIsoExclusive, -1);
    const lastParsed = parseIsoYmd(lastNight);
    if (!lastParsed) return [];

    const keys = [];
    let cursor = { year: start.year, month: start.month };
    let guard = 0;
    while (
        guard < 24 &&
        (cursor.year < lastParsed.year ||
            (cursor.year === lastParsed.year && cursor.month <= lastParsed.month))
    ) {
        keys.push(monthKeyFromYearMonth(cursor.year, cursor.month));
        cursor = getNextMonthYearMonth(cursor.year, cursor.month);
        guard += 1;
    }
    return keys;
}

export function buildMonthCalendarCells(year, month) {
    const daysCount = getMonthDaysCount(year, month);
    const startOffset = getMondayStartOffset(year, month);
    const cells = [];

    for (let i = 0; i < startOffset; i += 1) {
        cells.push({ key: `empty-${i}`, empty: true });
    }
    for (let day = 1; day <= daysCount; day += 1) {
        const iso = formatIsoYmd(year, month, day);
        cells.push({
            key: iso,
            empty: false,
            day,
            iso,
        });
    }
    return cells;
}
