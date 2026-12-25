import { tr, getLocale } from '../i18n/localeStore.js';
import { getHotelTodayIso, getLocalTodayIso, parseIsoYmd, daysBetweenIso, addDaysIso } from './dateUtils.js';

export const EMAIL_REGEX = /^(?!.*\.\.)[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[^\s@.]{2,}$/;
export const CCCD_REGEX = /^(?:\d{9}|\d{12})$/;
export const USERNAME_REGEX = /^[A-Za-z0-9._@+-]{3,100}$/;
export const ROOM_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;
export const TAX_CODE_REGEX = /^\d{10}(?:-\d{3})?$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
export const BANK_ACCOUNT_REGEX = /^[A-Za-z0-9\s-]{6,30}$/;
export const UNICODE_LETTER_REGEX = /\p{L}/u;
export const STRICT_INT_REGEX = /^\d+$/;

export const MAX_ROOM_PRICE_VND = 1_000_000_000;
export const MAX_MINIBAR_VND = 1_000_000_000;
export const MAX_TX_AMOUNT_VND = 10_000_000_000;
export const MAX_GUESTS = 50;
export const MAX_BOOKING_NIGHTS = 90;
export const MAX_ADVANCE_DAYS = 730;

export function validateEmail(raw, { required = true, locale = getLocale() } = {}) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        return required
            ? tr('Vui lòng nhập địa chỉ email.', 'Please enter an email address.', null, locale)
            : '';
    }
    if (trimmed.length > 150 || !EMAIL_REGEX.test(trimmed)) {
        return tr(
            'Email không hợp lệ (VD: ten@domain.com, tối đa 150 ký tự).',
            'Invalid email address (e.g. name@domain.com, max 150 characters).',
            null,
            locale
        );
    }
    return '';
}

export function validateHumanName(
    raw,
    {
        required = true,
        min = 2,
        max = 100,
        labelVi = 'họ và tên',
        labelEn = 'full name',
        locale = getLocale(),
    } = {}
) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        return required
            ? tr(`Vui lòng nhập ${labelVi}.`, `Please enter the ${labelEn}.`, null, locale)
            : '';
    }
    if (trimmed.length < min || trimmed.length > max) {
        return tr(
            `Trường ${labelVi} phải từ ${min} đến ${max} ký tự.`,
            `The ${labelEn} must be between ${min} and ${max} characters.`,
            null,
            locale
        );
    }
    if (!UNICODE_LETTER_REGEX.test(trimmed)) {
        return tr(
            `Trường ${labelVi} phải chứa ít nhất một chữ cái hợp lệ.`,
            `The ${labelEn} must contain at least one letter.`,
            null,
            locale
        );
    }
    return '';
}

export function validateUsername(raw, { required = true, locale = getLocale() } = {}) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        return required
            ? tr('Vui lòng nhập tên đăng nhập.', 'Please enter a username.', null, locale)
            : '';
    }
    if (!USERNAME_REGEX.test(trimmed)) {
        return tr(
            'Tên đăng nhập từ 3–100 ký tự, chỉ gồm chữ không dấu, số và . _ @ + -.',
            'Username must be 3–100 characters using ASCII letters, digits, and . _ @ + -.',
            null,
            locale
        );
    }
    return '';
}

export function validatePassword(
    raw,
    { required = true, min = 8, max = 100, locale = getLocale() } = {}
) {
    const value = String(raw ?? '');
    if (!value) {
        return required
            ? tr('Vui lòng nhập mật khẩu.', 'Please enter a password.', null, locale)
            : '';
    }
    if (value.length > max) {
        return tr(
            `Mật khẩu không được vượt quá ${max} ký tự.`,
            `Password must not exceed ${max} characters.`,
            null,
            locale
        );
    }
    if (!value.trim() || value.trim().length < min) {
        return tr(
            `Mật khẩu phải có tối thiểu ${min} ký tự (không chỉ gồm khoảng trắng).`,
            `Password must be at least ${min} non-whitespace characters.`,
            null,
            locale
        );
    }
    return '';
}

export function validateCccd(raw, { required = true, locale = getLocale() } = {}) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        return required
            ? tr('Vui lòng nhập số CCCD/CMND.', 'Please enter your ID number.', null, locale)
            : '';
    }
    if (!CCCD_REGEX.test(trimmed)) {
        return tr(
            'Số CCCD/CMND phải gồm đúng 9 hoặc 12 chữ số.',
            'National ID must be exactly 9 or 12 digits.',
            null,
            locale
        );
    }
    return '';
}

function calcAgeYears(dobParts, todayParts) {
    let age = todayParts.year - dobParts.year;
    if (
        todayParts.month < dobParts.month ||
        (todayParts.month === dobParts.month && todayParts.day < dobParts.day)
    ) {
        age -= 1;
    }
    return age;
}

export function validateDob(
    raw,
    { required = true, minAge = 14, maxAge = 120, locale = getLocale() } = {}
) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        return required
            ? tr('Vui lòng chọn ngày sinh.', 'Please select a date of birth.', null, locale)
            : '';
    }
    const parsed = parseIsoYmd(trimmed);
    if (!parsed) {
        return tr('Ngày sinh không hợp lệ (YYYY-MM-DD).', 'Invalid date of birth (YYYY-MM-DD).', null, locale);
    }
    const todayIso = getLocalTodayIso();
    const today = parseIsoYmd(todayIso);
    if (trimmed > todayIso) {
        return tr('Ngày sinh không được ở tương lai.', 'Date of birth cannot be in the future.', null, locale);
    }
    if (parsed.year < 1900) {
        return tr('Ngày sinh phải từ năm 1900 trở về sau.', 'Date of birth must be in 1900 or later.', null, locale);
    }
    const age = calcAgeYears(parsed, today);
    if (age < minAge || age > maxAge) {
        return tr(
            `Độ tuổi không hợp lệ (từ ${minAge} đến ${maxAge} tuổi).`,
            `Invalid age (must be between ${minAge} and ${maxAge} years old).`,
            null,
            locale
        );
    }
    return '';
}

export function validateCccdDate(
    raw,
    { required = true, dob = '', locale = getLocale() } = {}
) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        return required
            ? tr('Vui lòng chọn ngày cấp CCCD.', 'Please select the ID issue date.', null, locale)
            : '';
    }
    const parsed = parseIsoYmd(trimmed);
    if (!parsed) {
        return tr('Ngày cấp CCCD không hợp lệ (YYYY-MM-DD).', 'Invalid ID issue date (YYYY-MM-DD).', null, locale);
    }
    const todayIso = getLocalTodayIso();
    if (trimmed > todayIso) {
        return tr('Ngày cấp CCCD không được ở tương lai.', 'ID issue date cannot be in the future.', null, locale);
    }
    if (parsed.year < 1950) {
        return tr('Ngày cấp CCCD phải từ năm 1950 trở về sau.', 'ID issue date must be in 1950 or later.', null, locale);
    }
    const cleanDob = String(dob ?? '').trim();
    const parsedDob = cleanDob ? parseIsoYmd(cleanDob) : null;
    if (parsedDob) {
        if (trimmed < cleanDob) {
            return tr(
                'Ngày cấp CCCD không được sớm hơn ngày sinh.',
                'ID issue date cannot be earlier than date of birth.',
                null,
                locale
            );
        }
        if (calcAgeYears(parsedDob, parsed) < 14) {
            return tr(
                'Ngày cấp CCCD không hợp lệ (phải đủ 14 tuổi tại thời điểm cấp).',
                'Invalid ID issue date (must be at least 14 years old on the issue date).',
                null,
                locale
            );
        }
    }
    return '';
}

export function validateTaxCode(raw, { required = false, locale = getLocale() } = {}) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) {
        return required
            ? tr('Vui lòng nhập mã số thuế.', 'Please enter a tax ID.', null, locale)
            : '';
    }
    if (!TAX_CODE_REGEX.test(trimmed)) {
        return tr(
            'Mã số thuế không hợp lệ (10 chữ số hoặc dạng 10-3 chữ số).',
            'Invalid tax ID (10 digits or 10-3 format).',
            null,
            locale
        );
    }
    return '';
}

export function validateVndAmount(
    raw,
    {
        required = true,
        allowZero = false,
        min = allowZero ? 0 : 1,
        max = MAX_TX_AMOUNT_VND,
        labelVi = 'số tiền',
        labelEn = 'amount',
        locale = getLocale(),
    } = {}
) {
    const str = String(raw ?? '').trim();
    if (!str) {
        return required
            ? tr(`Vui lòng nhập ${labelVi}.`, `Please enter the ${labelEn}.`, null, locale)
            : '';
    }
    if (!STRICT_INT_REGEX.test(str)) {
        return tr(
            `Trường ${labelVi} phải là số nguyên không âm hợp lệ.`,
            `The ${labelEn} must be a valid non-negative whole number.`,
            null,
            locale
        );
    }
    const num = Number(str);
    if (!Number.isFinite(num) || !Number.isSafeInteger(num)) {
        return tr(`Trường ${labelVi} không hợp lệ.`, `Invalid ${labelEn}.`, null, locale);
    }
    if (num < min) {
        return tr(
            min === 0
                ? `Trường ${labelVi} không được âm.`
                : `Trường ${labelVi} phải lớn hơn hoặc bằng ${min.toLocaleString('vi-VN')} ₫.`,
            min === 0
                ? `The ${labelEn} cannot be negative.`
                : `The ${labelEn} must be at least ${min.toLocaleString('en-US')} VND.`,
            null,
            locale
        );
    }
    if (num > max) {
        return tr(
            `Trường ${labelVi} vượt quá giới hạn tối đa (${max.toLocaleString('vi-VN')} ₫).`,
            `The ${labelEn} exceeds the maximum allowed (${max.toLocaleString('en-US')} VND).`,
            null,
            locale
        );
    }
    return '';
}

export function validateBankDetails(
    { bankName = '', bankAccountNo = '', bankAccountName = '' } = {},
    { required = false, requireAllIfAny = true, locale = getLocale() } = {}
) {
    const cleanName = String(bankName ?? '').trim();
    const cleanNo = String(bankAccountNo ?? '').trim();
    const cleanHolder = String(bankAccountName ?? '').trim();
    const hasAny = Boolean(cleanName || cleanNo || cleanHolder);
    const errors = {};

    const mustFill = required || (requireAllIfAny && hasAny);
    if (mustFill && !cleanName) {
        errors.bankName = tr('Vui lòng nhập tên ngân hàng.', 'Please enter the bank name.', null, locale);
    } else if (cleanName.length > 100) {
        errors.bankName = tr('Tên ngân hàng tối đa 100 ký tự.', 'Bank name must be at most 100 characters.', null, locale);
    }

    if (mustFill && !cleanNo) {
        errors.bankAccountNo = tr('Vui lòng nhập số tài khoản.', 'Please enter the account number.', null, locale);
    } else if (cleanNo && !BANK_ACCOUNT_REGEX.test(cleanNo)) {
        errors.bankAccountNo = tr(
            'Số tài khoản phải gồm 6–30 ký tự chữ/số.',
            'Account number must be 6–30 alphanumeric characters.',
            null,
            locale
        );
    }

    if (mustFill && !cleanHolder) {
        errors.bankAccountName = tr('Vui lòng nhập tên chủ tài khoản.', 'Please enter the account holder name.', null, locale);
    } else if (cleanHolder.length > 100) {
        errors.bankAccountName = tr('Tên chủ tài khoản tối đa 100 ký tự.', 'Account holder name must be at most 100 characters.', null, locale);
    }

    return errors;
}

export function validateBookingDates(
    checkIn,
    checkOut,
    {
        allowPast = false,
        maxNights = MAX_BOOKING_NIGHTS,
        maxAdvanceDays = MAX_ADVANCE_DAYS,
        todayIso = getHotelTodayIso(),
        locale = getLocale(),
    } = {}
) {
    let checkInError = '';
    let checkOutError = '';
    const ci = String(checkIn ?? '').trim();
    const co = String(checkOut ?? '').trim();

    if (!ci) {
        checkInError = tr('Vui lòng chọn ngày nhận phòng.', 'Please select a check-in date.', null, locale);
    } else if (!parseIsoYmd(ci)) {
        checkInError = tr('Ngày nhận phòng không hợp lệ.', 'Invalid check-in date.', null, locale);
    } else if (!allowPast && ci < todayIso) {
        checkInError = tr('Ngày nhận phòng không được ở trong quá khứ.', 'Check-in date cannot be in the past.', null, locale);
    } else {
        const maxIso = addDaysIso(todayIso, maxAdvanceDays);
        if (maxIso && ci > maxIso) {
            checkInError = tr(
                `Chỉ được đặt trước tối đa ${maxAdvanceDays} ngày.`,
                `Bookings can only be made up to ${maxAdvanceDays} days in advance.`,
                null,
                locale
            );
        }
    }

    if (!co) {
        checkOutError = tr('Vui lòng chọn ngày trả phòng.', 'Please select a check-out date.', null, locale);
    } else if (!parseIsoYmd(co)) {
        checkOutError = tr('Ngày trả phòng không hợp lệ.', 'Invalid check-out date.', null, locale);
    } else if (!allowPast && co < todayIso) {
        checkOutError = tr('Ngày trả phòng không được ở trong quá khứ.', 'Check-out date cannot be in the past.', null, locale);
    } else if (ci && parseIsoYmd(ci)) {
        const nights = daysBetweenIso(ci, co, { fallback: null });
        if (nights === null || nights <= 0) {
            checkOutError = tr(
                'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.',
                'Check-out date must be at least 1 night after check-in.',
                null,
                locale
            );
        } else if (nights > maxNights) {
            checkOutError = tr(
                `Thời gian lưu trú tối đa ${maxNights} đêm mỗi đơn.`,
                `Maximum stay is ${maxNights} nights per booking.`,
                null,
                locale
            );
        }
    }

    return { checkInError, checkOutError, hasError: Boolean(checkInError || checkOutError) };
}

export function focusFirstInvalidField(formElement) {
    if (!formElement || typeof formElement.querySelector !== 'function') return;
    const focusEl = () => {
        const firstInvalid = formElement.querySelector('[aria-invalid="true"]');
        if (firstInvalid && typeof firstInvalid.focus === 'function') {
            firstInvalid.focus();
        }
    };
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(focusEl);
    } else {
        setTimeout(focusEl, 0);
    }
}
