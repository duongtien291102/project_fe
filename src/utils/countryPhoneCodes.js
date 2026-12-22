export const DEFAULT_PHONE_COUNTRY_CODE = '+84';
export const DEFAULT_PHONE_COUNTRY_ISO = 'VN';

export const POPULAR_COUNTRY_ISOS = ['VN', 'US', 'GB', 'JP', 'KR', 'SG', 'AU', 'CN'];

// Comprehensive country calling code catalog (all codes strictly match ^\+[1-9]\d{0,3}$).
export const COUNTRY_PHONE_CODES = [
    { code: '+84', iso: 'VN', nameVi: 'Việt Nam', nameEn: 'Vietnam' },
    { code: '+1', iso: 'US', nameVi: 'Hoa Kỳ', nameEn: 'United States' },
    { code: '+44', iso: 'GB', nameVi: 'Vương quốc Anh', nameEn: 'United Kingdom' },
    { code: '+81', iso: 'JP', nameVi: 'Nhật Bản', nameEn: 'Japan' },
    { code: '+82', iso: 'KR', nameVi: 'Hàn Quốc', nameEn: 'South Korea' },
    { code: '+65', iso: 'SG', nameVi: 'Singapore', nameEn: 'Singapore' },
    { code: '+61', iso: 'AU', nameVi: 'Úc', nameEn: 'Australia' },
    { code: '+86', iso: 'CN', nameVi: 'Trung Quốc', nameEn: 'China' },
    { code: '+93', iso: 'AF', nameVi: 'Afghanistan', nameEn: 'Afghanistan' },
    { code: '+355', iso: 'AL', nameVi: 'Albania', nameEn: 'Albania' },
    { code: '+213', iso: 'DZ', nameVi: 'Algeria', nameEn: 'Algeria' },
    { code: '+376', iso: 'AD', nameVi: 'Andorra', nameEn: 'Andorra' },
    { code: '+244', iso: 'AO', nameVi: 'Angola', nameEn: 'Angola' },
    { code: '+54', iso: 'AR', nameVi: 'Argentina', nameEn: 'Argentina' },
    { code: '+374', iso: 'AM', nameVi: 'Armenia', nameEn: 'Armenia' },
    { code: '+43', iso: 'AT', nameVi: 'Áo', nameEn: 'Austria' },
    { code: '+994', iso: 'AZ', nameVi: 'Azerbaijan', nameEn: 'Azerbaijan' },
    { code: '+973', iso: 'BH', nameVi: 'Bahrain', nameEn: 'Bahrain' },
    { code: '+880', iso: 'BD', nameVi: 'Bangladesh', nameEn: 'Bangladesh' },
    { code: '+375', iso: 'BY', nameVi: 'Belarus', nameEn: 'Belarus' },
    { code: '+32', iso: 'BE', nameVi: 'Bỉ', nameEn: 'Belgium' },
    { code: '+501', iso: 'BZ', nameVi: 'Belize', nameEn: 'Belize' },
    { code: '+229', iso: 'BJ', nameVi: 'Benin', nameEn: 'Benin' },
    { code: '+975', iso: 'BT', nameVi: 'Bhutan', nameEn: 'Bhutan' },
    { code: '+591', iso: 'BO', nameVi: 'Bolivia', nameEn: 'Bolivia' },
    { code: '+387', iso: 'BA', nameVi: 'Bosnia và Herzegovina', nameEn: 'Bosnia and Herzegovina' },
    { code: '+267', iso: 'BW', nameVi: 'Botswana', nameEn: 'Botswana' },
    { code: '+55', iso: 'BR', nameVi: 'Brazil', nameEn: 'Brazil' },
    { code: '+673', iso: 'BN', nameVi: 'Brunei', nameEn: 'Brunei' },
    { code: '+359', iso: 'BG', nameVi: 'Bulgaria', nameEn: 'Bulgaria' },
    { code: '+226', iso: 'BF', nameVi: 'Burkina Faso', nameEn: 'Burkina Faso' },
    { code: '+257', iso: 'BI', nameVi: 'Burundi', nameEn: 'Burundi' },
    { code: '+855', iso: 'KH', nameVi: 'Campuchia', nameEn: 'Cambodia' },
    { code: '+237', iso: 'CM', nameVi: 'Cameroon', nameEn: 'Cameroon' },
    { code: '+1', iso: 'CA', nameVi: 'Canada', nameEn: 'Canada' },
    { code: '+238', iso: 'CV', nameVi: 'Cape Verde', nameEn: 'Cape Verde' },
    { code: '+236', iso: 'CF', nameVi: 'Cộng hòa Trung Phi', nameEn: 'Central African Republic' },
    { code: '+235', iso: 'TD', nameVi: 'Chad', nameEn: 'Chad' },
    { code: '+56', iso: 'CL', nameVi: 'Chile', nameEn: 'Chile' },
    { code: '+57', iso: 'CO', nameVi: 'Colombia', nameEn: 'Colombia' },
    { code: '+242', iso: 'CG', nameVi: 'Congo', nameEn: 'Congo' },
    { code: '+243', iso: 'CD', nameVi: 'CHDC Congo', nameEn: 'DR Congo' },
    { code: '+506', iso: 'CR', nameVi: 'Costa Rica', nameEn: 'Costa Rica' },
    { code: '+225', iso: 'CI', nameVi: 'Bờ Biển Ngà', nameEn: 'Ivory Coast' },
    { code: '+385', iso: 'HR', nameVi: 'Croatia', nameEn: 'Croatia' },
    { code: '+53', iso: 'CU', nameVi: 'Cuba', nameEn: 'Cuba' },
    { code: '+357', iso: 'CY', nameVi: 'Síp', nameEn: 'Cyprus' },
    { code: '+420', iso: 'CZ', nameVi: 'Séc', nameEn: 'Czechia' },
    { code: '+45', iso: 'DK', nameVi: 'Đan Mạch', nameEn: 'Denmark' },
    { code: '+253', iso: 'DJ', nameVi: 'Djibouti', nameEn: 'Djibouti' },
    { code: '+593', iso: 'EC', nameVi: 'Ecuador', nameEn: 'Ecuador' },
    { code: '+20', iso: 'EG', nameVi: 'Ai Cập', nameEn: 'Egypt' },
    { code: '+503', iso: 'SV', nameVi: 'El Salvador', nameEn: 'El Salvador' },
    { code: '+372', iso: 'EE', nameVi: 'Estonia', nameEn: 'Estonia' },
    { code: '+251', iso: 'ET', nameVi: 'Ethiopia', nameEn: 'Ethiopia' },
    { code: '+679', iso: 'FJ', nameVi: 'Fiji', nameEn: 'Fiji' },
    { code: '+358', iso: 'FI', nameVi: 'Phần Lan', nameEn: 'Finland' },
    { code: '+33', iso: 'FR', nameVi: 'Pháp', nameEn: 'France' },
    { code: '+241', iso: 'GA', nameVi: 'Gabon', nameEn: 'Gabon' },
    { code: '+220', iso: 'GM', nameVi: 'Gambia', nameEn: 'Gambia' },
    { code: '+995', iso: 'GE', nameVi: 'Georgia', nameEn: 'Georgia' },
    { code: '+49', iso: 'DE', nameVi: 'Đức', nameEn: 'Germany' },
    { code: '+233', iso: 'GH', nameVi: 'Ghana', nameEn: 'Ghana' },
    { code: '+30', iso: 'GR', nameVi: 'Hy Lạp', nameEn: 'Greece' },
    { code: '+299', iso: 'GL', nameVi: 'Greenland', nameEn: 'Greenland' },
    { code: '+502', iso: 'GT', nameVi: 'Guatemala', nameEn: 'Guatemala' },
    { code: '+224', iso: 'GN', nameVi: 'Guinea', nameEn: 'Guinea' },
    { code: '+592', iso: 'GY', nameVi: 'Guyana', nameEn: 'Guyana' },
    { code: '+509', iso: 'HT', nameVi: 'Haiti', nameEn: 'Haiti' },
    { code: '+504', iso: 'HN', nameVi: 'Honduras', nameEn: 'Honduras' },
    { code: '+852', iso: 'HK', nameVi: 'Hồng Kông', nameEn: 'Hong Kong' },
    { code: '+36', iso: 'HU', nameVi: 'Hungary', nameEn: 'Hungary' },
    { code: '+354', iso: 'IS', nameVi: 'Iceland', nameEn: 'Iceland' },
    { code: '+91', iso: 'IN', nameVi: 'Ấn Độ', nameEn: 'India' },
    { code: '+62', iso: 'ID', nameVi: 'Indonesia', nameEn: 'Indonesia' },
    { code: '+98', iso: 'IR', nameVi: 'Iran', nameEn: 'Iran' },
    { code: '+964', iso: 'IQ', nameVi: 'Iraq', nameEn: 'Iraq' },
    { code: '+353', iso: 'IE', nameVi: 'Ireland', nameEn: 'Ireland' },
    { code: '+972', iso: 'IL', nameVi: 'Israel', nameEn: 'Israel' },
    { code: '+39', iso: 'IT', nameVi: 'Ý', nameEn: 'Italy' },
    { code: '+962', iso: 'JO', nameVi: 'Jordan', nameEn: 'Jordan' },
    { code: '+7', iso: 'RU', nameVi: 'Nga', nameEn: 'Russia' },
    { code: '+7', iso: 'KZ', nameVi: 'Kazakhstan', nameEn: 'Kazakhstan' },
    { code: '+254', iso: 'KE', nameVi: 'Kenya', nameEn: 'Kenya' },
    { code: '+965', iso: 'KW', nameVi: 'Kuwait', nameEn: 'Kuwait' },
    { code: '+996', iso: 'KG', nameVi: 'Kyrgyzstan', nameEn: 'Kyrgyzstan' },
    { code: '+856', iso: 'LA', nameVi: 'Lào', nameEn: 'Laos' },
    { code: '+371', iso: 'LV', nameVi: 'Latvia', nameEn: 'Latvia' },
    { code: '+961', iso: 'LB', nameVi: 'Li-băng', nameEn: 'Lebanon' },
    { code: '+266', iso: 'LS', nameVi: 'Lesotho', nameEn: 'Lesotho' },
    { code: '+231', iso: 'LR', nameVi: 'Liberia', nameEn: 'Liberia' },
    { code: '+218', iso: 'LY', nameVi: 'Libya', nameEn: 'Libya' },
    { code: '+423', iso: 'LI', nameVi: 'Liechtenstein', nameEn: 'Liechtenstein' },
    { code: '+370', iso: 'LT', nameVi: 'Litva', nameEn: 'Lithuania' },
    { code: '+352', iso: 'LU', nameVi: 'Luxembourg', nameEn: 'Luxembourg' },
    { code: '+853', iso: 'MO', nameVi: 'Ma Cao', nameEn: 'Macao' },
    { code: '+261', iso: 'MG', nameVi: 'Madagascar', nameEn: 'Madagascar' },
    { code: '+265', iso: 'MW', nameVi: 'Malawi', nameEn: 'Malawi' },
    { code: '+60', iso: 'MY', nameVi: 'Malaysia', nameEn: 'Malaysia' },
    { code: '+960', iso: 'MV', nameVi: 'Maldives', nameEn: 'Maldives' },
    { code: '+223', iso: 'ML', nameVi: 'Mali', nameEn: 'Mali' },
    { code: '+356', iso: 'MT', nameVi: 'Malta', nameEn: 'Malta' },
    { code: '+222', iso: 'MR', nameVi: 'Mauritania', nameEn: 'Mauritania' },
    { code: '+230', iso: 'MU', nameVi: 'Mauritius', nameEn: 'Mauritius' },
    { code: '+52', iso: 'MX', nameVi: 'Mexico', nameEn: 'Mexico' },
    { code: '+373', iso: 'MD', nameVi: 'Moldova', nameEn: 'Moldova' },
    { code: '+377', iso: 'MC', nameVi: 'Monaco', nameEn: 'Monaco' },
    { code: '+976', iso: 'MN', nameVi: 'Mông Cổ', nameEn: 'Mongolia' },
    { code: '+382', iso: 'ME', nameVi: 'Montenegro', nameEn: 'Montenegro' },
    { code: '+212', iso: 'MA', nameVi: 'Ma-rốc', nameEn: 'Morocco' },
    { code: '+258', iso: 'MZ', nameVi: 'Mozambique', nameEn: 'Mozambique' },
    { code: '+95', iso: 'MM', nameVi: 'Myanmar', nameEn: 'Myanmar' },
    { code: '+264', iso: 'NA', nameVi: 'Namibia', nameEn: 'Namibia' },
    { code: '+977', iso: 'NP', nameVi: 'Nepal', nameEn: 'Nepal' },
    { code: '+31', iso: 'NL', nameVi: 'Hà Lan', nameEn: 'Netherlands' },
    { code: '+64', iso: 'NZ', nameVi: 'New Zealand', nameEn: 'New Zealand' },
    { code: '+505', iso: 'NI', nameVi: 'Nicaragua', nameEn: 'Nicaragua' },
    { code: '+227', iso: 'NE', nameVi: 'Niger', nameEn: 'Niger' },
    { code: '+234', iso: 'NG', nameVi: 'Nigeria', nameEn: 'Nigeria' },
    { code: '+850', iso: 'KP', nameVi: 'Triều Tiên', nameEn: 'North Korea' },
    { code: '+389', iso: 'MK', nameVi: 'Bắc Macedonia', nameEn: 'North Macedonia' },
    { code: '+47', iso: 'NO', nameVi: 'Na Uy', nameEn: 'Norway' },
    { code: '+968', iso: 'OM', nameVi: 'Oman', nameEn: 'Oman' },
    { code: '+92', iso: 'PK', nameVi: 'Pakistan', nameEn: 'Pakistan' },
    { code: '+970', iso: 'PS', nameVi: 'Palestine', nameEn: 'Palestine' },
    { code: '+507', iso: 'PA', nameVi: 'Panama', nameEn: 'Panama' },
    { code: '+675', iso: 'PG', nameVi: 'Papua New Guinea', nameEn: 'Papua New Guinea' },
    { code: '+595', iso: 'PY', nameVi: 'Paraguay', nameEn: 'Paraguay' },
    { code: '+51', iso: 'PE', nameVi: 'Peru', nameEn: 'Peru' },
    { code: '+63', iso: 'PH', nameVi: 'Philippines', nameEn: 'Philippines' },
    { code: '+48', iso: 'PL', nameVi: 'Ba Lan', nameEn: 'Poland' },
    { code: '+351', iso: 'PT', nameVi: 'Bồ Đào Nha', nameEn: 'Portugal' },
    { code: '+974', iso: 'QA', nameVi: 'Qatar', nameEn: 'Qatar' },
    { code: '+40', iso: 'RO', nameVi: 'Romania', nameEn: 'Romania' },
    { code: '+250', iso: 'RW', nameVi: 'Rwanda', nameEn: 'Rwanda' },
    { code: '+966', iso: 'SA', nameVi: 'Ả Rập Xê Út', nameEn: 'Saudi Arabia' },
    { code: '+221', iso: 'SN', nameVi: 'Senegal', nameEn: 'Senegal' },
    { code: '+381', iso: 'RS', nameVi: 'Serbia', nameEn: 'Serbia' },
    { code: '+232', iso: 'SL', nameVi: 'Sierra Leone', nameEn: 'Sierra Leone' },
    { code: '+421', iso: 'SK', nameVi: 'Slovakia', nameEn: 'Slovakia' },
    { code: '+386', iso: 'SI', nameVi: 'Slovenia', nameEn: 'Slovenia' },
    { code: '+252', iso: 'SO', nameVi: 'Somalia', nameEn: 'Somalia' },
    { code: '+27', iso: 'ZA', nameVi: 'Nam Phi', nameEn: 'South Africa' },
    { code: '+34', iso: 'ES', nameVi: 'Tây Ban Nha', nameEn: 'Spain' },
    { code: '+94', iso: 'LK', nameVi: 'Sri Lanka', nameEn: 'Sri Lanka' },
    { code: '+249', iso: 'SD', nameVi: 'Sudan', nameEn: 'Sudan' },
    { code: '+597', iso: 'SR', nameVi: 'Suriname', nameEn: 'Suriname' },
    { code: '+46', iso: 'SE', nameVi: 'Thụy Điển', nameEn: 'Sweden' },
    { code: '+41', iso: 'CH', nameVi: 'Thụy Sĩ', nameEn: 'Switzerland' },
    { code: '+963', iso: 'SY', nameVi: 'Syria', nameEn: 'Syria' },
    { code: '+886', iso: 'TW', nameVi: 'Đài Loan', nameEn: 'Taiwan' },
    { code: '+992', iso: 'TJ', nameVi: 'Tajikistan', nameEn: 'Tajikistan' },
    { code: '+255', iso: 'TZ', nameVi: 'Tanzania', nameEn: 'Tanzania' },
    { code: '+66', iso: 'TH', nameVi: 'Thái Lan', nameEn: 'Thailand' },
    { code: '+670', iso: 'TL', nameVi: 'Đông Timor', nameEn: 'Timor-Leste' },
    { code: '+228', iso: 'TG', nameVi: 'Togo', nameEn: 'Togo' },
    { code: '+216', iso: 'TN', nameVi: 'Tunisia', nameEn: 'Tunisia' },
    { code: '+90', iso: 'TR', nameVi: 'Thổ Nhĩ Kỳ', nameEn: 'Turkey' },
    { code: '+993', iso: 'TM', nameVi: 'Turkmenistan', nameEn: 'Turkmenistan' },
    { code: '+256', iso: 'UG', nameVi: 'Uganda', nameEn: 'Uganda' },
    { code: '+380', iso: 'UA', nameVi: 'Ukraine', nameEn: 'Ukraine' },
    { code: '+971', iso: 'AE', nameVi: 'UAE', nameEn: 'United Arab Emirates' },
    { code: '+598', iso: 'UY', nameVi: 'Uruguay', nameEn: 'Uruguay' },
    { code: '+998', iso: 'UZ', nameVi: 'Uzbekistan', nameEn: 'Uzbekistan' },
    { code: '+58', iso: 'VE', nameVi: 'Venezuela', nameEn: 'Venezuela' },
    { code: '+967', iso: 'YE', nameVi: 'Yemen', nameEn: 'Yemen' },
    { code: '+260', iso: 'ZM', nameVi: 'Zambia', nameEn: 'Zambia' },
    { code: '+263', iso: 'ZW', nameVi: 'Zimbabwe', nameEn: 'Zimbabwe' },
];

export function getCountryFlagEmoji(iso) {
    const code = String(iso ?? '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return '🌐';
    const base = 0x1f1e6;
    return String.fromCodePoint(
        base + (code.charCodeAt(0) - 65),
        base + (code.charCodeAt(1) - 65)
    );
}

export function normalizeSearchText(raw) {
    return String(raw ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd');
}

export function findCountryByDialCode(dialCode, preferredIso = '') {
    const normalizedCode = String(dialCode ?? '').trim() || DEFAULT_PHONE_COUNTRY_CODE;
    const normalizedIso = String(preferredIso ?? '').trim().toUpperCase();
    if (normalizedIso) {
        const exact = COUNTRY_PHONE_CODES.find(
            (item) => item.iso === normalizedIso && item.code === normalizedCode
        );
        if (exact) return exact;
    }
    const byCode = COUNTRY_PHONE_CODES.find((item) => item.code === normalizedCode);
    if (byCode) return byCode;
    return {
        code: normalizedCode,
        iso: '',
        nameVi: normalizedCode,
        nameEn: normalizedCode,
    };
}

export function filterCountryPhoneCodes(query) {
    const q = normalizeSearchText(query);
    if (!q) return COUNTRY_PHONE_CODES;
    const qDigits = q.replace(/^\+/, '');
    return COUNTRY_PHONE_CODES.filter((item) => {
        const nameVi = normalizeSearchText(item.nameVi);
        const nameEn = normalizeSearchText(item.nameEn);
        const iso = item.iso.toLowerCase();
        const code = item.code.toLowerCase();
        const codeDigits = code.slice(1);
        return (
            nameVi.includes(q) ||
            nameEn.includes(q) ||
            iso.includes(q) ||
            code.includes(q) ||
            (qDigits.length > 0 && /^\d+$/.test(qDigits) && codeDigits.startsWith(qDigits))
        );
    });
}
