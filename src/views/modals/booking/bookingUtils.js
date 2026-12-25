import { ADDON_PRICES } from '../../../models/BookingModel.js';
import { addDaysIso, daysBetweenIso, getHotelTodayIso } from '../../../utils/dateUtils.js';
import { validatePhone } from '../../../utils/phoneUtils.js';
import {
    MAX_ADVANCE_DAYS,
    MAX_BOOKING_NIGHTS,
    validateBookingDates,
    validateCccd,
    validateDob,
    validateHumanName,
} from '../../../utils/validationUtils.js';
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
    const { checkInError, checkOutError } = validateBookingDates(nextCheckIn, nextCheckOut, {
        todayIso: todayStr || getHotelTodayIso(),
        maxNights: MAX_BOOKING_NIGHTS,
        maxAdvanceDays: MAX_ADVANCE_DAYS,
    });
    return {
        checkInError: field === 'checkIn' ? checkInError : undefined,
        dateError: checkOutError,
    };
}

export function validateBookingSubmission({
    customerName,
    phone,
    cccd,
    dob,
    checkIn,
    checkOut,
    todayStr,
    guestCount,
    maxGuests,
}) {
    const cleanCustomerName = String(customerName ?? '').trim();
    const phoneCheck = validatePhone(phone);

    const customerNameError = validateHumanName(cleanCustomerName, {
        required: true,
        min: 2,
        max: 120,
        labelVi: 'tên quý khách',
        labelEn: 'guest name',
    });
    const phoneError = phoneCheck.valid ? '' : phoneCheck.error;
    const cccdError = validateCccd(cccd, { required: true });
    const dobError = validateDob(dob, { required: true, minAge: 14, maxAge: 120 });

    const dateCheck = validateBookingDates(checkIn, checkOut, {
        todayIso: todayStr || getHotelTodayIso(),
        maxNights: MAX_BOOKING_NIGHTS,
        maxAdvanceDays: MAX_ADVANCE_DAYS,
    });
    let guestCountError = '';
    if (guestCount && maxGuests && guestCount > maxGuests) {
        guestCountError = tr(
            `Số lượng khách (${guestCount}) vượt quá sức chứa tối đa của phòng (${maxGuests} khách).`,
            `Guest count (${guestCount}) exceeds room capacity (${maxGuests} guests).`
        );
    }

    const hasError = Boolean(
        customerNameError ||
            phoneError ||
            cccdError ||
            dobError ||
            dateCheck.checkInError ||
            dateCheck.checkOutError ||
            guestCountError
    );
    return {
        hasError,
        cleanCustomerName,
        normalizedPhone: phoneCheck.normalized,
        customerNameError,
        phoneError,
        cccdError,
        dobError,
        checkInError: dateCheck.checkInError,
        dateError: dateCheck.checkOutError,
        guestCountError,
    };
}
