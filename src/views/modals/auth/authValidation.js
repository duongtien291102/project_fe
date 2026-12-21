import { validatePhone } from '../../../utils/phoneUtils.js';
import { getAvatarInitials } from '../../../utils/avatarUtils.js';
import { tr } from '../../../i18n/localeStore.js';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const CCCD_REGEX = /^(\d{9}|\d{12})$/;

export function validateRegistrationFields(values) {
    const cleanName = values.fullName.trim();
    const phoneCheck = validatePhone(values.phone);
    const cleanPhone = phoneCheck.normalized;
    const cleanEmail = values.email.trim();
    const cleanNationality = values.nationality.trim();
    const cleanAddress = values.address.trim();
    const cleanCccd = values.cccd.trim();
    const cleanCccdPlace = values.cccdPlace.trim();

    const errors = {};
    if (!cleanName) {
        errors.fullName = tr('Vui lòng nhập họ và tên.', 'Please enter your full name.');
    }
    if (!phoneCheck.valid) {
        errors.phone = phoneCheck.error;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
        errors.email = tr('Email không hợp lệ (VD: ten@domain.com).', 'Invalid email address (e.g. name@domain.com).');
    }
    if (!values.dob) {
        errors.dob = tr('Vui lòng chọn ngày sinh.', 'Please select your date of birth.');
    }
    if (!cleanNationality) {
        errors.nationality = tr('Vui lòng nhập quốc tịch.', 'Please enter your nationality.');
    }
    if (!cleanAddress) {
        errors.address = tr('Vui lòng nhập địa chỉ thường trú.', 'Please enter your address.');
    }
    if (!CCCD_REGEX.test(cleanCccd)) {
        errors.cccd = tr('Số CCCD/CMND phải gồm đúng 9 hoặc 12 chữ số.', 'ID number must be 9 or 12 digits.');
    }
    if (!values.cccdDate) {
        errors.cccdDate = tr('Vui lòng chọn ngày cấp CCCD.', 'Please select the ID issue date.');
    }
    if (!cleanCccdPlace) {
        errors.cccdPlace = tr('Vui lòng nhập nơi cấp CCCD.', 'Please enter the place of issue.');
    }
    if (values.password.length < 8) {
        errors.password = tr('Mật khẩu phải có tối thiểu 8 ký tự.', 'Password must be at least 8 characters.');
    }

    return {
        errors,
        normalized: {
            cleanName,
            cleanPhone,
            cleanEmail,
            cleanNationality,
            cleanAddress,
            cleanCccd,
            cleanCccdPlace,
        },
    };
}

export function buildRegistrationPayload(values, normalized) {
    return {
        username: normalized.cleanEmail,
        name: normalized.cleanName,
        fullName: normalized.cleanName,
        phone: normalized.cleanPhone,
        email: normalized.cleanEmail,
        password: values.password,
        dob: values.dob,
        gender: values.gender,
        nationality: normalized.cleanNationality,
        address: normalized.cleanAddress,
        cccd: normalized.cleanCccd,
        cccdDate: values.cccdDate,
        cccdPlace: normalized.cleanCccdPlace,
        cccdFront: values.frontImg,
        cccdBack: values.backImg,
        role: 'customer',
        avatar: getAvatarInitials(normalized.cleanName, 'U'),
    };
}
