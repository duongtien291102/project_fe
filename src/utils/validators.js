/**
 * ============================================================================
 * UTIL: validators
 * ============================================================================
 * Nơi duy nhất định nghĩa quy tắc kiểm tra dữ liệu đầu vào (validation).
 *
 * Quy ước:
 * - Hàm kiểm tra từng trường (validateXxx) trả về chuỗi thông báo lỗi,
 *   hoặc chuỗi rỗng '' nếu hợp lệ.
 * - Hàm kiểm tra cả form (validateXxxForm) trả về object { tênTrường: 'lỗi' },
 *   object rỗng {} nghĩa là toàn bộ form hợp lệ.
 * - Modal dùng để báo lỗi ngay tại trường; Controller dùng lại để chặn lần
 *   thứ hai trước khi gọi API (không tin hoàn toàn vào việc UI đã kiểm tra).
 */

// ---------------------------------------------------------------------------
// Giới hạn dùng chung (sửa tại đây nếu nghiệp vụ thay đổi)
// ---------------------------------------------------------------------------
export const LIMITS = {
    NAME_MIN: 2,
    NAME_MAX: 100,
    EMAIL_MAX: 254,
    USERNAME_MIN: 3,
    USERNAME_MAX: 50,
    PASSWORD_MIN: 8,
    PASSWORD_MAX: 64, // bcrypt chỉ dùng tối đa 72 byte
    ADDRESS_MIN: 5,
    ADDRESS_MAX: 200,
    PLACE_MIN: 2,
    PLACE_MAX: 100,
    NATIONALITY_MIN: 2,
    NATIONALITY_MAX: 56,
    ROOM_NUMBER_MAX: 10,
    ROOM_NAME_MIN: 2,
    ROOM_NAME_MAX: 80,
    ROOM_PRICE_MIN: 50000,
    ROOM_PRICE_MAX: 100000000,
    URL_MAX: 2048,
    ROLE_NAME_MIN: 2,
    ROLE_NAME_MAX: 60,
    ROLE_CODE_MIN: 2,
    ROLE_CODE_MAX: 40,
    ROLE_DESC_MAX: 300,
    TX_AMOUNT_MIN: 1000,
    TX_AMOUNT_MAX: 1000000000,
    TX_REASON_MIN: 3,
    TX_REASON_MAX: 200,
    MIN_AGE: 18,
    MAX_AGE: 120,
    ID_ISSUE_MIN_AGE: 14, // CCCD chỉ cấp từ đủ 14 tuổi
    MAX_NIGHTS: 30,
    MAX_ADVANCE_DAYS: 365,
    MAX_BACKDATE_DAYS: 30, // Walk-in được phép nhập lùi tối đa 30 ngày
};

// ---------------------------------------------------------------------------
// Tiện ích chuỗi
// ---------------------------------------------------------------------------

/**
 * Làm sạch văn bản một dòng: bỏ ký tự điều khiển, gộp khoảng trắng, trim.
 */
export function sanitizeText(value) {
    return String(value ?? '')
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

const capitalize = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);
const formatNumber = (n) => Number(n).toLocaleString('vi-VN');
const hasAngleBrackets = (text) => /[<>]/.test(text);

/**
 * Lỗi đầu tiên trong object lỗi (dùng cho toast ở controller).
 */
export function firstError(errors) {
    const values = Object.values(errors || {});
    return values.length > 0 ? values[0] : '';
}

// ---------------------------------------------------------------------------
// Tiện ích ngày (ISO yyyy-mm-dd, theo giờ địa phương)
// ---------------------------------------------------------------------------
const pad2 = (n) => String(n).padStart(2, '0');

export function todayIso() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function parseIsoYmd(iso) {
    if (typeof iso !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const check = new Date(Date.UTC(year, month - 1, day));
    if (
        check.getUTCFullYear() !== year ||
        check.getUTCMonth() + 1 !== month ||
        check.getUTCDate() !== day
    ) {
        return null;
    }
    return { year, month, day };
}

export function addDaysIso(iso, days) {
    const p = parseIsoYmd(iso);
    if (!p) return '';
    const dt = new Date(Date.UTC(p.year, p.month - 1, p.day + days));
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function daysBetweenIso(isoA, isoB) {
    const a = parseIsoYmd(isoA);
    const b = parseIsoYmd(isoB);
    if (!a || !b) return null;
    return Math.round(
        (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86400000
    );
}

/** Số tuổi tròn tại thời điểm `today`; null nếu ngày sinh không hợp lệ. */
export function calcAge(dobIso, today = todayIso()) {
    const dob = parseIsoYmd(dobIso);
    const now = parseIsoYmd(today);
    if (!dob || !now) return null;
    let age = now.year - dob.year;
    if (now.month < dob.month || (now.month === dob.month && now.day < dob.day)) age -= 1;
    return age;
}

// ---------------------------------------------------------------------------
// Validator từng trường
// ---------------------------------------------------------------------------

/**
 * Văn bản tự do (địa chỉ, nơi cấp, lý do...): bắt buộc/tùy chọn, độ dài, không chứa < >.
 */
export function validateText(value, { label, min = 1, max = 200, required = true } = {}) {
    const text = sanitizeText(value);
    if (!text) return required ? `Vui lòng nhập ${label}.` : '';
    if (text.length < min) return `${capitalize(label)} phải có ít nhất ${min} ký tự.`;
    if (text.length > max) return `${capitalize(label)} không được vượt quá ${max} ký tự.`;
    if (hasAngleBrackets(text)) return `${capitalize(label)} không được chứa ký tự < hoặc >.`;
    return '';
}

const NAME_RE = /^[\p{L}][\p{L}\p{M}\s.'’-]*$/u;

/**
 * Họ tên người: chỉ chữ cái (có dấu), khoảng trắng, dấu chấm, nháy, gạch nối.
 */
export function validateFullName(value, { label = 'họ và tên' } = {}) {
    const text = sanitizeText(value);
    if (!text) return `Vui lòng nhập ${label}.`;
    if (text.length < LIMITS.NAME_MIN) return `${capitalize(label)} phải có ít nhất ${LIMITS.NAME_MIN} ký tự.`;
    if (text.length > LIMITS.NAME_MAX) return `${capitalize(label)} không được vượt quá ${LIMITS.NAME_MAX} ký tự.`;
    if (!NAME_RE.test(text)) return `${capitalize(label)} chỉ được chứa chữ cái và khoảng trắng (không có số hoặc ký tự đặc biệt).`;
    return '';
}

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

export function validateEmail(value, { required = true, label = 'email' } = {}) {
    const text = String(value ?? '').trim();
    if (!text) return required ? `Vui lòng nhập ${label}.` : '';
    if (text.length > LIMITS.EMAIL_MAX) return `Email không được vượt quá ${LIMITS.EMAIL_MAX} ký tự.`;
    const [local = ''] = text.split('@');
    if (!EMAIL_RE.test(text) || local.length > 64 || text.includes('..') || local.startsWith('.') || local.endsWith('.')) {
        return 'Email không hợp lệ (ví dụ: ten@congty.vn).';
    }
    return '';
}

/**
 * Chuẩn hóa SĐT: bỏ khoảng trắng, dấu chấm, gạch, ngoặc; +84 -> 0.
 */
export function normalizePhone(value) {
    let text = String(value ?? '').replace(/[\s().-]/g, '');
    if (text.startsWith('+84')) text = `0${text.slice(3)}`;
    else if (text.startsWith('0084')) text = `0${text.slice(4)}`;
    return text;
}

const VN_MOBILE_RE = /^0[35789]\d{8}$/;
const INTL_PHONE_RE = /^\+[1-9]\d{7,14}$/;

export function validatePhone(value, { required = true } = {}) {
    const raw = String(value ?? '').trim();
    if (!raw) return required ? 'Vui lòng nhập số điện thoại.' : '';
    if (!/^[+\d\s().-]+$/.test(raw)) return 'Số điện thoại chỉ được chứa chữ số.';
    const phone = normalizePhone(raw);
    if (VN_MOBILE_RE.test(phone) || INTL_PHONE_RE.test(phone)) return '';
    return 'Số điện thoại không hợp lệ (ví dụ: 0901234567 hoặc +84901234567).';
}

/**
 * Số CCCD (12 số) / CMND cũ (9 số). Nếu allowPassport: cho phép hộ chiếu 6-9 ký tự chữ+số.
 */
export function validateIdNumber(value, { allowPassport = false, required = true } = {}) {
    const text = String(value ?? '').replace(/\s/g, '');
    if (!text) return required ? `Vui lòng nhập số ${allowPassport ? 'CCCD / Hộ chiếu' : 'CCCD / CMND'}.` : '';
    if (/^\d+$/.test(text)) {
        if (text.length === 12 || text.length === 9) return '';
        return 'Số CCCD phải gồm đúng 12 chữ số (CMND cũ: 9 chữ số).';
    }
    if (allowPassport) {
        if (/^[A-Za-z0-9]{6,9}$/.test(text) && /[A-Za-z]/.test(text)) return '';
        return 'Số CCCD (12 số) hoặc hộ chiếu (6-9 ký tự chữ và số) không hợp lệ.';
    }
    return 'Số CCCD chỉ được chứa chữ số.';
}

export function validateDob(value, { required = true, minAge = LIMITS.MIN_AGE } = {}) {
    const text = String(value ?? '').trim();
    if (!text) return required ? 'Vui lòng chọn ngày sinh.' : '';
    if (!parseIsoYmd(text)) return 'Ngày sinh không hợp lệ.';
    if (text > todayIso()) return 'Ngày sinh không được ở tương lai.';
    const age = calcAge(text);
    if (age !== null && age > LIMITS.MAX_AGE) return 'Ngày sinh không hợp lệ.';
    if (age !== null && age < minAge) return `Người đăng ký phải đủ ${minAge} tuổi.`;
    return '';
}

/**
 * Ngày cấp CCCD: hợp lệ, không ở tương lai, và (nếu có ngày sinh) phải từ đủ 14 tuổi.
 */
export function validateIssueDate(value, { dob = '', required = true } = {}) {
    const text = String(value ?? '').trim();
    if (!text) return required ? 'Vui lòng chọn ngày cấp.' : '';
    if (!parseIsoYmd(text)) return 'Ngày cấp không hợp lệ.';
    if (text > todayIso()) return 'Ngày cấp không được ở tương lai.';
    if (dob && parseIsoYmd(dob)) {
        const ageAtIssue = calcAge(dob, text);
        if (ageAtIssue !== null && ageAtIssue < LIMITS.ID_ISSUE_MIN_AGE) {
            return `Ngày cấp không hợp lệ (người dùng phải đủ ${LIMITS.ID_ISSUE_MIN_AGE} tuổi tại thời điểm cấp).`;
        }
    }
    return '';
}

export function validateGender(value) {
    return ['Nam', 'Nữ', 'Khác'].includes(value) ? '' : 'Vui lòng chọn giới tính hợp lệ.';
}

export function validateUsername(value, { existing = [], exceptValue = '' } = {}) {
    const text = String(value ?? '').trim();
    if (!text) return 'Vui lòng nhập tên đăng nhập.';
    if (text.length < LIMITS.USERNAME_MIN) return `Tên đăng nhập phải có ít nhất ${LIMITS.USERNAME_MIN} ký tự.`;
    if (text.length > LIMITS.USERNAME_MAX) return `Tên đăng nhập không được vượt quá ${LIMITS.USERNAME_MAX} ký tự.`;
    if (!/^[A-Za-z0-9][A-Za-z0-9._@-]*$/.test(text)) {
        return 'Tên đăng nhập chỉ gồm chữ không dấu, số và các ký tự . _ - @ (không có khoảng trắng).';
    }
    const lower = text.toLowerCase();
    const skip = String(exceptValue || '').toLowerCase();
    if (existing.some((u) => u && String(u).toLowerCase() === lower && lower !== skip)) {
        return 'Tên đăng nhập đã tồn tại.';
    }
    return '';
}

/**
 * Mật khẩu: 8-64 ký tự, có ít nhất 1 chữ cái và 1 chữ số.
 * required=false: cho phép để trống (dùng khi sửa nhân sự, giữ mật khẩu cũ).
 */
export function validatePassword(value, { required = true, label = 'Mật khẩu' } = {}) {
    const text = String(value ?? '');
    if (!text) return required ? `Vui lòng nhập ${label.toLowerCase()}.` : '';
    if (text.length < LIMITS.PASSWORD_MIN) return `${label} phải có tối thiểu ${LIMITS.PASSWORD_MIN} ký tự.`;
    if (text.length > LIMITS.PASSWORD_MAX) return `${label} không được vượt quá ${LIMITS.PASSWORD_MAX} ký tự.`;
    if (!text.trim()) return `${label} không được chỉ gồm khoảng trắng.`;
    if (!/[A-Za-z]/.test(text) || !/\d/.test(text)) return `${label} phải gồm cả chữ cái và chữ số.`;
    return '';
}

/**
 * Số tiền nguyên (VNĐ) trong khoảng [min, max].
 */
export function validateAmount(raw, { label, min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
    const text = String(raw ?? '').trim();
    if (!text) return `Vui lòng nhập ${label}.`;
    const n = Number(text);
    if (!Number.isFinite(n)) return `${capitalize(label)} không hợp lệ.`;
    if (!Number.isInteger(n)) return `${capitalize(label)} phải là số nguyên (VNĐ).`;
    if (n < min) return `${capitalize(label)} tối thiểu là ${formatNumber(min)} VNĐ.`;
    if (n > max) return `${capitalize(label)} tối đa là ${formatNumber(max)} VNĐ.`;
    return '';
}

/**
 * Số phòng: chữ/số/gạch nối, tối đa 10 ký tự, không trùng (không phân biệt hoa thường).
 */
export function validateRoomNumber(value, existingIds = []) {
    const text = String(value ?? '').trim();
    if (!text) return 'Vui lòng nhập số phòng.';
    if (text.length > LIMITS.ROOM_NUMBER_MAX) return `Số phòng không được vượt quá ${LIMITS.ROOM_NUMBER_MAX} ký tự.`;
    if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(text)) return 'Số phòng chỉ gồm chữ cái không dấu, chữ số và dấu gạch nối (VD: 501, A-12).';
    const lower = text.toLowerCase();
    if (existingIds.some((id) => String(id).toLowerCase() === lower)) return `Phòng số ${text} đã tồn tại trong hệ thống.`;
    return '';
}

/**
 * URL ảnh (tùy chọn): chỉ http/https, tối đa 2048 ký tự.
 */
export function validateImageUrl(value, { required = false } = {}) {
    const text = String(value ?? '').trim();
    if (!text) return required ? 'Vui lòng nhập đường dẫn ảnh.' : '';
    if (text.length > LIMITS.URL_MAX) return `Đường dẫn ảnh không được vượt quá ${LIMITS.URL_MAX} ký tự.`;
    try {
        const url = new URL(text);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
            return 'URL ảnh phải bắt đầu bằng http:// hoặc https://.';
        }
    } catch {
        return 'Đường dẫn ảnh không hợp lệ.';
    }
    return '';
}

/**
 * Mã vai trò: người dùng nhập ASCII (chữ, số, _, -, khoảng trắng). `normalize` do caller truyền
 * vào (normalizeRoleId) để tránh phụ thuộc chéo giữa các tầng.
 */
export function validateRoleCode(raw, { normalize, existingIds = [] } = {}) {
    const text = String(raw ?? '').trim();
    if (!text) return 'Vui lòng nhập mã vai trò.';
    if (text.length < LIMITS.ROLE_CODE_MIN) return `Mã vai trò phải có ít nhất ${LIMITS.ROLE_CODE_MIN} ký tự.`;
    if (text.length > LIMITS.ROLE_CODE_MAX) return `Mã vai trò không được vượt quá ${LIMITS.ROLE_CODE_MAX} ký tự.`;
    if (!/^[A-Za-z0-9_ -]+$/.test(text)) return 'Mã vai trò chỉ gồm chữ cái không dấu, chữ số, gạch dưới và gạch nối.';
    const canonical = typeof normalize === 'function' ? normalize(text) : text.toUpperCase();
    if (!canonical || canonical === 'ROLE_') return 'Mã vai trò không hợp lệ.';
    if (existingIds.some((id) => (typeof normalize === 'function' ? normalize(id) : id) === canonical)) {
        return `Mã vai trò '${canonical}' đã tồn tại trong hệ thống.`;
    }
    return '';
}

// ---------------------------------------------------------------------------
// Ngày lưu trú / số khách
// ---------------------------------------------------------------------------

/**
 * Kiểm tra khoảng ngày nhận - trả phòng.
 * @returns {{ checkIn?: string, checkOut?: string }}
 */
export function validateStayDates({
    checkIn,
    checkOut,
    allowPast = false,
    maxNights = LIMITS.MAX_NIGHTS,
    maxAdvanceDays = LIMITS.MAX_ADVANCE_DAYS,
    today = todayIso(),
} = {}) {
    const errors = {};

    if (!checkIn) {
        errors.checkIn = 'Vui lòng chọn ngày nhận phòng.';
    } else if (!parseIsoYmd(checkIn)) {
        errors.checkIn = 'Ngày nhận phòng không hợp lệ.';
    } else if (!allowPast && checkIn < today) {
        errors.checkIn = 'Ngày nhận phòng không được ở trong quá khứ.';
    } else if (allowPast && checkIn < addDaysIso(today, -LIMITS.MAX_BACKDATE_DAYS)) {
        errors.checkIn = `Ngày nhận phòng không được sớm hơn ${LIMITS.MAX_BACKDATE_DAYS} ngày so với hôm nay.`;
    } else if (daysBetweenIso(today, checkIn) > maxAdvanceDays) {
        errors.checkIn = `Chỉ nhận đặt phòng trước tối đa ${maxAdvanceDays} ngày.`;
    }

    if (!checkOut) {
        errors.checkOut = 'Vui lòng chọn ngày trả phòng.';
    } else if (!parseIsoYmd(checkOut)) {
        errors.checkOut = 'Ngày trả phòng không hợp lệ.';
    }

    if (!errors.checkIn && !errors.checkOut) {
        const nights = daysBetweenIso(checkIn, checkOut);
        if (nights === null || nights <= 0) {
            errors.checkOut = 'Ngày trả phòng phải sau ngày nhận phòng.';
        } else if (nights > maxNights) {
            errors.checkOut = `Thời gian lưu trú tối đa ${maxNights} đêm.`;
        }
    }

    return errors;
}

export function validateGuestCount(value, { max = 10 } = {}) {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1) return 'Số khách phải là số nguyên từ 1 trở lên.';
    if (n > max) return `Số khách tối đa là ${max}.`;
    return '';
}

// ---------------------------------------------------------------------------
// Validator cả form
// ---------------------------------------------------------------------------

function pushIf(errors, field, message) {
    if (message) errors[field] = message;
}

export function validateLoginForm({ username, password }) {
    const errors = {};
    if (!String(username ?? '').trim()) errors.username = 'Vui lòng nhập tên đăng nhập, email hoặc số CCCD.';
    else if (String(username).trim().length > LIMITS.EMAIL_MAX) errors.username = 'Tên đăng nhập quá dài.';
    if (!password) errors.password = 'Vui lòng nhập mật khẩu.';
    else if (String(password).length > 128) errors.password = 'Mật khẩu quá dài.';
    return errors;
}

export function validateRegisterForm(v) {
    const errors = {};
    pushIf(errors, 'fullName', validateFullName(v.fullName));
    pushIf(errors, 'phone', validatePhone(v.phone));
    pushIf(errors, 'email', validateEmail(v.email, { label: 'email liên hệ' }));
    pushIf(errors, 'dob', validateDob(v.dob));
    pushIf(errors, 'gender', validateGender(v.gender));
    pushIf(errors, 'nationality', validateText(v.nationality, { label: 'quốc tịch', min: LIMITS.NATIONALITY_MIN, max: LIMITS.NATIONALITY_MAX }));
    pushIf(errors, 'address', validateText(v.address, { label: 'địa chỉ thường trú', min: LIMITS.ADDRESS_MIN, max: LIMITS.ADDRESS_MAX }));
    pushIf(errors, 'cccd', validateIdNumber(v.cccd));
    pushIf(errors, 'cccdDate', validateIssueDate(v.cccdDate, { dob: v.dob }));
    pushIf(errors, 'cccdPlace', validateText(v.cccdPlace, { label: 'nơi cấp', min: LIMITS.PLACE_MIN, max: LIMITS.PLACE_MAX }));
    if (!v.frontImg) errors.frontImg = 'Vui lòng tải lên ảnh CCCD mặt trước.';
    if (!v.backImg) errors.backImg = 'Vui lòng tải lên ảnh CCCD mặt sau.';
    pushIf(errors, 'password', validatePassword(v.password, { label: 'Mật khẩu' }));
    return errors;
}

export function validateProfileForm(v) {
    const errors = {};
    pushIf(errors, 'name', validateFullName(v.name));
    pushIf(errors, 'phone', validatePhone(v.phone));
    pushIf(errors, 'dob', validateDob(v.dob, { required: false }));
    if (v.gender) pushIf(errors, 'gender', validateGender(v.gender));
    pushIf(errors, 'address', validateText(v.address, { label: 'địa chỉ thường trú', min: LIMITS.ADDRESS_MIN, max: LIMITS.ADDRESS_MAX, required: false }));
    pushIf(errors, 'cccd', validateIdNumber(v.cccd, { allowPassport: true }));
    pushIf(errors, 'cccdDate', validateIssueDate(v.cccdDate, { dob: v.dob }));
    pushIf(errors, 'cccdPlace', validateText(v.cccdPlace, { label: 'nơi cấp', min: LIMITS.PLACE_MIN, max: LIMITS.PLACE_MAX }));
    return errors;
}

/**
 * Form đặt phòng: thông tin khách + khoảng ngày lưu trú.
 */
export function validateBookingForm(v) {
    const errors = {};
    pushIf(errors, 'customerName', validateFullName(v.customerName, { label: 'tên quý khách' }));
    pushIf(errors, 'phone', validatePhone(v.phone));
    pushIf(errors, 'cccd', validateIdNumber(v.cccd, { allowPassport: true }));
    pushIf(errors, 'dob', validateDob(v.dob));
    Object.assign(errors, validateStayDates({ checkIn: v.checkIn, checkOut: v.checkOut, allowPast: Boolean(v.isWalkIn) }));
    return errors;
}

export function validateStaffForm(v) {
    const errors = {};
    pushIf(errors, 'name', validateFullName(v.name, { label: 'họ và tên nhân viên' }));
    pushIf(errors, 'username', validateUsername(v.username, { existing: v.existingUsernames, exceptValue: v.currentUsername }));
    pushIf(errors, 'password', validatePassword(v.password, {
        required: !v.isEdit,
        label: v.isEdit ? 'Mật khẩu mới' : 'Mật khẩu khởi tạo',
    }));
    pushIf(errors, 'email', validateEmail(v.email, { label: 'địa chỉ email nội bộ' }));
    const emailLower = String(v.email ?? '').trim().toLowerCase();
    if (!errors.email && emailLower && (v.existingEmails || []).some((e) => String(e || '').toLowerCase() === emailLower && emailLower !== String(v.currentEmail || '').toLowerCase())) {
        errors.email = 'Email này đã được dùng cho một tài khoản nhân sự khác.';
    }
    pushIf(errors, 'phone', validatePhone(v.phone));
    if (!v.roleId) errors.roleId = 'Vui lòng chọn vai trò.';
    if (!['active', 'locked'].includes(v.status)) errors.status = 'Trạng thái tài khoản không hợp lệ.';
    return errors;
}

export function validateRoomForm(v) {
    const errors = {};
    pushIf(errors, 'num', validateRoomNumber(v.num, v.existingIds));
    pushIf(errors, 'name', validateText(v.name, { label: 'tên phòng hiển thị', min: LIMITS.ROOM_NAME_MIN, max: LIMITS.ROOM_NAME_MAX }));
    pushIf(errors, 'price', validateAmount(v.price, { label: 'giá phòng mỗi đêm', min: LIMITS.ROOM_PRICE_MIN, max: LIMITS.ROOM_PRICE_MAX }));
    if (!['Standard', 'Superior', 'Suite', 'Villa'].includes(v.type)) errors.type = 'Hạng phòng không hợp lệ.';
    pushIf(errors, 'img', validateImageUrl(v.img));
    return errors;
}

export function validateRoleForm(v) {
    const errors = {};
    pushIf(errors, 'name', validateText(v.name, { label: 'tên vai trò', min: LIMITS.ROLE_NAME_MIN, max: LIMITS.ROLE_NAME_MAX }));
    pushIf(errors, 'id', validateRoleCode(v.id, { normalize: v.normalize, existingIds: v.existingIds }));
    pushIf(errors, 'desc', validateText(v.desc, { label: 'mô tả nhiệm vụ', max: LIMITS.ROLE_DESC_MAX, required: false }));
    if (!/^#[0-9A-Fa-f]{6}$/.test(String(v.color ?? ''))) errors.color = 'Màu nhận diện không hợp lệ.';
    return errors;
}

export function validateManualTxForm(v) {
    const errors = {};
    pushIf(errors, 'customer', validateText(v.customer, { label: 'tên khách hàng', min: LIMITS.NAME_MIN, max: LIMITS.NAME_MAX }));
    pushIf(errors, 'amount', validateAmount(v.amount, { label: 'số tiền thu', min: LIMITS.TX_AMOUNT_MIN, max: LIMITS.TX_AMOUNT_MAX }));
    if (!['VietQR', 'Tiền mặt', 'Thẻ tín dụng'].includes(v.method)) errors.method = 'Hình thức thanh toán không hợp lệ.';
    pushIf(errors, 'reason', validateText(v.reason, { label: 'lý do / nội dung thu', min: LIMITS.TX_REASON_MIN, max: LIMITS.TX_REASON_MAX }));
    return errors;
}
