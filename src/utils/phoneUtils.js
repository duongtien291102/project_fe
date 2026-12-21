export const PHONE_REGEX = /^\+?[\s(]*(?:\d[\s\-().]*){7,14}\d$/;

export const PHONE_ERROR_MESSAGE =
    'Số điện thoại không hợp lệ (gồm 8–15 chữ số, VD: 0901234567, +84 912 345 678 hoặc +1-555-019-2834).';

export function normalizePhone(raw) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return '';
    const hasPlus = trimmed.startsWith('+');
    const digits = trimmed.replace(/\D/g, '');
    if (!digits) return '';
    return hasPlus ? `+${digits}` : digits;
}

export function isValidPhone(raw) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return false;
    if (!PHONE_REGEX.test(trimmed)) return false;
    const digits = trimmed.replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 15;
}

export function validatePhone(raw, { required = true } = {}) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        if (required) {
            return {
                valid: false,
                normalized: '',
                error: 'Vui lòng nhập số điện thoại.',
            };
        }
        return { valid: true, normalized: '', error: '' };
    }
    if (!isValidPhone(trimmed)) {
        return {
            valid: false,
            normalized: '',
            error: PHONE_ERROR_MESSAGE,
        };
    }
    return {
        valid: true,
        normalized: normalizePhone(trimmed),
        error: '',
    };
}
