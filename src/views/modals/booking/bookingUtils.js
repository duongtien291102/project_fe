import { ADDON_PRICES } from '../../../models/BookingModel.js';
import { daysBetweenIso } from '../../../utils/dateUtils.js';
import { validatePhone } from '../../../utils/phoneUtils.js';

export function createIdempotencyKey() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `idemp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function computeBookingTotals({
    activeRoom,
    checkIn,
    checkOut,
    todayStr,
    breakfast,
    pickup,
    spa,
    depositPercent,
    isWalkIn,
    paymentMethod,
}) {
    const rawDiffDays =
        checkIn && checkOut ? daysBetweenIso(checkIn, checkOut, { fallback: null }) : null;
    const isCheckInPast = Boolean(checkIn && checkIn < todayStr);
    const isCheckOutPast = Boolean(checkOut && checkOut < todayStr);
    const isDateRangeValid =
        rawDiffDays !== null && rawDiffDays > 0 && !isCheckInPast && !isCheckOutPast;
    const nights = rawDiffDays !== null && rawDiffDays > 0 ? rawDiffDays : 0;

    const roomPriceTotal = (activeRoom.price || 0) * nights;
    let addonTotal = 0;
    if (breakfast) addonTotal += ADDON_PRICES['Buffet Sáng Michelin'] * nights;
    if (pickup) addonTotal += ADDON_PRICES['Đưa Đón Sân Bay'];
    if (spa) addonTotal += ADDON_PRICES['Lotus Spa'];

    const grandTotal = roomPriceTotal + addonTotal;
    const depPct = parseInt(depositPercent, 10) || 0;
    const isNoDeposit = depPct === 0;
    const depositNeeded = isNoDeposit
        ? 0
        : depPct === 100
            ? grandTotal
            : Math.round((grandTotal * depPct) / 100);
    const paymentPlan = isNoDeposit
        ? 'PAY_AT_HOTEL'
        : depPct === 100
            ? 'PREPAID_100'
            : 'DEPOSIT_50';
    const effectivePaymentMethod = isNoDeposit
        ? 'Thanh toán tại khách sạn'
        : !isWalkIn
            ? 'VietQR'
            : paymentMethod;
    const willShowQr =
        !isWalkIn && !isNoDeposit && effectivePaymentMethod === 'VietQR' && depositNeeded > 0;

    return {
        rawDiffDays,
        isCheckInPast,
        isCheckOutPast,
        isDateRangeValid,
        nights,
        roomPriceTotal,
        addonTotal,
        grandTotal,
        depPct,
        isNoDeposit,
        depositNeeded,
        paymentPlan,
        effectivePaymentMethod,
        willShowQr,
    };
}

export function validateBookingDateChange({ field, value, checkIn, checkOut, todayStr }) {
    const nextCheckIn = field === 'checkIn' ? value : checkIn;
    const nextCheckOut = field === 'checkOut' ? value : checkOut;

    const checkInError =
        field === 'checkIn'
            ? value && value < todayStr
                ? 'Ngày nhận phòng không được ở trong quá khứ.'
                : ''
            : undefined;

    let dateError = '';
    if (nextCheckOut && nextCheckOut < todayStr) {
        dateError = 'Ngày trả phòng không được ở trong quá khứ.';
    } else if (nextCheckIn && nextCheckOut) {
        const diff = daysBetweenIso(nextCheckIn, nextCheckOut, { fallback: null });
        if (diff === null || diff <= 0) {
            dateError = 'Ngày trả phòng phải sau ngày nhận phòng.';
        }
    }

    return { checkInError, dateError };
}

export function validateBookingSubmission({
    customerName,
    phone,
    checkIn,
    checkOut,
    isCheckInPast,
    isCheckOutPast,
    rawDiffDays,
}) {
    const cleanCustomerName = customerName.trim();
    const phoneCheck = validatePhone(phone);

    const customerNameError = cleanCustomerName ? '' : 'Vui lòng nhập tên quý khách.';
    const phoneError = phoneCheck.valid ? '' : phoneCheck.error;

    let checkInError = '';
    if (!checkIn) {
        checkInError = 'Vui lòng chọn ngày nhận phòng.';
    } else if (isCheckInPast) {
        checkInError = 'Ngày nhận phòng không được ở trong quá khứ.';
    }

    let dateError = '';
    if (!checkOut) {
        dateError = 'Vui lòng chọn ngày trả phòng.';
    } else if (isCheckOutPast) {
        dateError = 'Ngày trả phòng không được ở trong quá khứ.';
    } else if (rawDiffDays === null || rawDiffDays <= 0) {
        dateError = 'Ngày trả phòng phải sau ngày nhận phòng.';
    }

    const hasError = Boolean(customerNameError || phoneError || checkInError || dateError);
    return {
        hasError,
        cleanCustomerName,
        normalizedPhone: phoneCheck.normalized,
        customerNameError,
        phoneError,
        checkInError,
        dateError,
    };
}
