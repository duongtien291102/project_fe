import { validatePhone } from '../../../utils/phoneUtils.js';
import {
    EMAIL_REGEX,
    CCCD_REGEX,
    validateEmail,
    validateHumanName,
    validateCccd,
    validateDob,
    validateCccdDate,
    validatePassword,
} from '../../../utils/validationUtils.js';
import { getAvatarInitials } from '../../../utils/avatarUtils.js';
import { tr } from '../../../i18n/localeStore.js';

export { EMAIL_REGEX, CCCD_REGEX };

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
    const nameErr = validateHumanName(cleanName, { required: true, min: 2, max: 100 });
    if (nameErr) errors.fullName = nameErr;
    if (!phoneCheck.valid) errors.phone = phoneCheck.error;
    const emailErr = validateEmail(cleanEmail, { required: true });
    if (emailErr) errors.email = emailErr;
    const dobErr = validateDob(values.dob, { required: true, minAge: 14, maxAge: 120 });
    if (dobErr) errors.dob = dobErr;
    if (!cleanNationality) {
        errors.nationality = tr('Vui lòng nhập quốc tịch.', 'Please enter your nationality.');
    } else if (cleanNationality.length > 80) {
        errors.nationality = tr('Quốc tịch tối đa 80 ký tự.', 'Nationality must be at most 80 characters.');
    }
    if (!cleanAddress) {
        errors.address = tr('Vui lòng nhập địa chỉ thường trú.', 'Please enter your address.');
    } else if (cleanAddress.length > 255) {
        errors.address = tr('Địa chỉ tối đa 255 ký tự.', 'Address must be at most 255 characters.');
    }
    const cccdErr = validateCccd(cleanCccd, { required: true });
    if (cccdErr) errors.cccd = cccdErr;
    const cccdDateErr = validateCccdDate(values.cccdDate, { required: true, dob: values.dob });
    if (cccdDateErr) errors.cccdDate = cccdDateErr;
    if (!cleanCccdPlace) {
        errors.cccdPlace = tr('Vui lòng nhập nơi cấp CCCD.', 'Please enter the place of issue.');
    } else if (cleanCccdPlace.length > 150) {
        errors.cccdPlace = tr('Nơi cấp CCCD tối đa 150 ký tự.', 'Place of issue must be at most 150 characters.');
    }
    const passErr = validatePassword(values.password, { required: true, min: 8, max: 100 });
    if (passErr) errors.password = passErr;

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
