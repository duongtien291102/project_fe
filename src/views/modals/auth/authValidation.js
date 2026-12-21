import { validatePhone } from '../../../utils/phoneUtils.js';
import { getAvatarInitials } from '../../../utils/avatarUtils.js';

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
        errors.fullName = 'Vui lòng nhập họ và tên.';
    }
    if (!phoneCheck.valid) {
        errors.phone = phoneCheck.error;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
        errors.email = 'Email không hợp lệ (VD: ten@domain.com).';
    }
    if (!values.dob) {
        errors.dob = 'Vui lòng chọn ngày sinh.';
    }
    if (!cleanNationality) {
        errors.nationality = 'Vui lòng nhập quốc tịch.';
    }
    if (!cleanAddress) {
        errors.address = 'Vui lòng nhập địa chỉ thường trú.';
    }
    if (!CCCD_REGEX.test(cleanCccd)) {
        errors.cccd = 'Số CCCD/CMND phải gồm đúng 9 hoặc 12 chữ số.';
    }
    if (!values.cccdDate) {
        errors.cccdDate = 'Vui lòng chọn ngày cấp CCCD.';
    }
    if (!cleanCccdPlace) {
        errors.cccdPlace = 'Vui lòng nhập nơi cấp CCCD.';
    }
    if (values.password.length < 8) {
        errors.password = 'Mật khẩu phải có tối thiểu 8 ký tự.';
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
