import { getLocale, tr } from '../i18n/localeStore.js';
import {
    COUNTRY_PHONE_CODES,
    DEFAULT_PHONE_COUNTRY_CODE,
    DEFAULT_PHONE_COUNTRY_ISO,
    POPULAR_COUNTRY_ISOS,
    filterCountryPhoneCodes,
    findCountryByDialCode,
    getCountryFlagEmoji,
    normalizeSearchText,
} from './countryPhoneCodes.js';

export {
    COUNTRY_PHONE_CODES,
    DEFAULT_PHONE_COUNTRY_CODE,
    DEFAULT_PHONE_COUNTRY_ISO,
    POPULAR_COUNTRY_ISOS,
    filterCountryPhoneCodes,
    findCountryByDialCode,
    getCountryFlagEmoji,
    normalizeSearchText,
};

const VN_LOCAL_REGEX = /^0\d{9}$/;
const INTL_COMBINED_REGEX = /^(\+[1-9]\d{0,3})\s+(\d{10})$/;

function getPhoneErrorMessage(locale = getLocale(), countryCode = DEFAULT_PHONE_COUNTRY_CODE) {
    if (countryCode === '+84') {
        return tr(
            'Số điện thoại Việt Nam (+84) phải gồm đúng 10 chữ số bắt đầu bằng 0 (VD: 0987612345).',
            'Vietnam (+84) phone number must be 10 digits starting with 0 (e.g. 0987612345).',
            null,
            locale
        );
    }
    return tr(
        'Số điện thoại phải gồm mã quốc gia (VD: +84, +1) và đúng 10 chữ số (VD: +1 4155552671).',
        'Phone number must include a country code (e.g. +84, +1) and exactly 10 digits (e.g. +1 4155552671).',
        null,
        locale
    );
}

export function splitPhoneNumber(raw) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        return { countryCode: DEFAULT_PHONE_COUNTRY_CODE, localNumber: '' };
    }
    const intlMatch = trimmed.match(/^(\+[1-9]\d{0,3})\s+(.*)$/);
    if (intlMatch) {
        return { countryCode: intlMatch[1], localNumber: intlMatch[2].trim() };
    }
    const legacyVnZero = trimmed.match(/^\+84(0\d{9})$/);
    if (legacyVnZero) {
        return { countryCode: '+84', localNumber: legacyVnZero[1] };
    }
    const legacyVnNoZero = trimmed.match(/^\+84(\d{9})$/);
    if (legacyVnNoZero) {
        return { countryCode: '+84', localNumber: `0${legacyVnNoZero[1]}` };
    }
    return { countryCode: DEFAULT_PHONE_COUNTRY_CODE, localNumber: trimmed };
}

export function composePhoneNumber(countryCode, localNumber) {
    const local = String(localNumber ?? '').trim();
    if (!local) return '';
    const code = String(countryCode || DEFAULT_PHONE_COUNTRY_CODE).trim();
    return `${code} ${local}`;
}

export function validatePhone(raw, { required = true, locale = getLocale() } = {}) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        if (required) {
            return {
                valid: false,
                normalized: '',
                countryCode: DEFAULT_PHONE_COUNTRY_CODE,
                localNumber: '',
                error: tr('Vui lòng nhập số điện thoại.', 'Please enter a phone number.', null, locale),
            };
        }
        return {
            valid: true,
            normalized: '',
            countryCode: DEFAULT_PHONE_COUNTRY_CODE,
            localNumber: '',
            error: '',
        };
    }

    if (VN_LOCAL_REGEX.test(trimmed)) {
        if (/^0+$/.test(trimmed)) {
            return {
                valid: false,
                normalized: '',
                countryCode: '+84',
                localNumber: trimmed,
                error: tr(
                    'Số điện thoại không hợp lệ (không được chỉ gồm các chữ số 0).',
                    'Invalid phone number (cannot be all zeros).',
                    null,
                    locale
                ),
            };
        }
        return {
            valid: true,
            normalized: composePhoneNumber('+84', trimmed),
            countryCode: '+84',
            localNumber: trimmed,
            error: '',
        };
    }

    const intlMatch = trimmed.match(INTL_COMBINED_REGEX);
    if (intlMatch) {
        const dialCode = intlMatch[1];
        const local = intlMatch[2];
        if (dialCode === '+84' && !local.startsWith('0')) {
            return {
                valid: false,
                normalized: '',
                countryCode: dialCode,
                localNumber: local,
                error: getPhoneErrorMessage(locale, '+84'),
            };
        }
        if (/^0+$/.test(local)) {
            return {
                valid: false,
                normalized: '',
                countryCode: dialCode,
                localNumber: local,
                error: tr(
                    'Số điện thoại không hợp lệ (không được chỉ gồm các chữ số 0).',
                    'Invalid phone number (cannot be all zeros).',
                    null,
                    locale
                ),
            };
        }
        return {
            valid: true,
            normalized: composePhoneNumber(dialCode, local),
            countryCode: dialCode,
            localNumber: local,
            error: '',
        };
    }

    const parts = splitPhoneNumber(trimmed);
    return {
        valid: false,
        normalized: '',
        countryCode: parts.countryCode,
        localNumber: parts.localNumber,
        error: getPhoneErrorMessage(locale, parts.countryCode),
    };
}
