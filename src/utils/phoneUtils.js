import { getLocale, tr } from '../i18n/localeStore.js';

const PHONE_REGEX = /^\+?[\s(]*(?:\d[\s\-().]*){7,14}\d$/;

function getPhoneErrorMessage(locale = getLocale()) {
    return tr(
        'Số điện thoại không hợp lệ (gồm 8–15 chữ số, VD: 0901234567, +84 912 345 678 hoặc +1-555-019-2834).',
        'Invalid phone number (8–15 digits, e.g. 0901234567, +84 912 345 678, or +1-555-019-2834).',
        null,
        locale
    );
}

function normalizePhone(raw) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return '';
    const hasPlus = trimmed.startsWith('+');
    const digits = trimmed.replace(/\D/g, '');
    if (!digits) return '';
    return hasPlus ? `+${digits}` : digits;
}

function isValidPhone(raw) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return false;
    if (!PHONE_REGEX.test(trimmed)) return false;
    const digits = trimmed.replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 15;
}

export function validatePhone(raw, { required = true, locale = getLocale() } = {}) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        if (required) {
            return {
                valid: false,
                normalized: '',
                error: tr('Vui lòng nhập số điện thoại.', 'Please enter a phone number.', null, locale),
            };
        }
        return { valid: true, normalized: '', error: '' };
    }
    if (!isValidPhone(trimmed)) {
        return {
            valid: false,
            normalized: '',
            error: getPhoneErrorMessage(locale),
        };
    }
    return {
        valid: true,
        normalized: normalizePhone(trimmed),
        error: '',
    };
}
