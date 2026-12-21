import { ADDON_PRICES } from '../../../models/BookingModel.js';
import { daysBetweenIso } from '../../../utils/dateUtils.js';
import { validatePhone } from '../../../utils/phoneUtils.js';
import { tr } from '../../../i18n/localeStore.js';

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
    loyaltyDiscountPercent = 0,
}) {
    const rawDiffDays =
        checkIn && checkOut ? daysBetweenIso(checkIn, checkOut, { fallback: null }) : null;
    const isCheckInPast = Boolean(checkIn && checkIn < todayStr);
    const isCheckOutPast = Boolean(checkOut && checkOut < todayStr);
    const isDateRangeValid =
        rawDiffDays !== null && rawDiffDays > 0 && !isCheckInPast && !isCheckOutPast;
    const nights = rawDiffDays !== null && rawDiffDays > 0 ? rawDiffDays : 0;

    const roomPriceTotal = (activeRoom.price || 0) * nights;
    const safeDiscountPct = Math.max(0, Math.min(50, Number(loyaltyDiscountPercent) || 0));
    const loyaltyDiscountAmount =
        safeDiscountPct > 0 ? Math.round(roomPriceTotal * (safeDiscountPct / 100)) : 0;
    const discountedRoomTotal = Math.max(0, roomPriceTotal - loyaltyDiscountAmount);

    let addonTotal = 0;
    if (breakfast) addonTotal += ADDON_PRICES['Buffet Sáng Michelin'] * nights;
    if (pickup) addonTotal += ADDON_PRICES['Đưa Đón Sân Bay'];
    if (spa) addonTotal += ADDON_PRICES['Lotus Spa'];

    const grandTotal = discountedRoomTotal + addonTotal;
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
        loyaltyDiscountPercent: safeDiscountPct,
        loyaltyDiscountAmount,
        discountedRoomTotal,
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
                ? tr('Ngày nhận phòng không được ở trong quá khứ.', 'Check-in date cannot be in the past.')
                : ''
            : undefined;

    let dateError = '';
    if (nextCheckOut && nextCheckOut < todayStr) {
        dateError = tr('Ngày trả phòng không được ở trong quá khứ.', 'Check-out date cannot be in the past.');
    } else if (nextCheckIn && nextCheckOut) {
        const diff = daysBetweenIso(nextCheckIn, nextCheckOut, { fallback: null });
        if (diff === null || diff <= 0) {
            dateError = tr('Ngày trả phòng phải sau ngày nhận phòng.', 'Check-out date must be after check-in date.');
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

    const customerNameError = cleanCustomerName
        ? ''
        : tr('Vui lòng nhập tên quý khách.', 'Please enter the guest name.');
    const phoneError = phoneCheck.valid ? '' : phoneCheck.error;

    let checkInError = '';
    if (!checkIn) {
        checkInError = tr('Vui lòng chọn ngày nhận phòng.', 'Please select a check-in date.');
    } else if (isCheckInPast) {
        checkInError = tr('Ngày nhận phòng không được ở trong quá khứ.', 'Check-in date cannot be in the past.');
    }

    let dateError = '';
    if (!checkOut) {
        dateError = tr('Vui lòng chọn ngày trả phòng.', 'Please select a check-out date.');
    } else if (isCheckOutPast) {
        dateError = tr('Ngày trả phòng không được ở trong quá khứ.', 'Check-out date cannot be in the past.');
    } else if (rawDiffDays === null || rawDiffDays <= 0) {
        dateError = tr('Ngày trả phòng phải sau ngày nhận phòng.', 'Check-out date must be after check-in date.');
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
