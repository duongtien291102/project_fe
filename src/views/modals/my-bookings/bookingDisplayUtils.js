import { formatVND } from '../../../models/TransactionModel.js';
import { daysBetweenIso } from '../../../utils/dateUtils.js';

export const PAGE_SIZE = 8;

export const STATUS_FILTER_OPTIONS = [
    'Đang giữ chỗ',
    'Chờ xác nhận thanh toán',
    'Chờ check-in',
    'Đã check-in',
    'Đã hoàn thành',
    'Đã hủy',
    'Hết hạn giữ chỗ',
];

export function resolveBookingNights(b) {
    const rawNights = Number(b?.nights);
    if (Number.isFinite(rawNights) && rawNights > 0) {
        return Math.round(rawNights);
    }
    const diff = daysBetweenIso(String(b?.checkIn || ''), String(b?.checkOut || ''), {
        fallback: 0,
    });
    return diff > 0 ? diff : null;
}

export function getBookingDisplayState(b) {
    const paidAmt = Math.max(0, Number(b.paidAmount ?? 0) || 0);
    const depositAmt = Math.max(0, Number(b.depositAmount) || 0);
    const remaining = Number(b.remainingAmount) || 0;
    const nights = resolveBookingNights(b);
    const isHeld = b.status === 'Đang giữ chỗ';
    const isPendingPayment = b.status === 'Chờ xác nhận thanh toán';
    const isPendingCheckIn = b.status === 'Chờ check-in';
    const isTerminal =
        b.status === 'Đã hủy' ||
        b.status === 'Hết hạn giữ chỗ' ||
        b.status === 'Đã hoàn thành';
    const isPendingDeposit = depositAmt > paidAmt && !isTerminal;
    const isNoDeposit = depositAmt === 0 && paidAmt === 0;
    const canCancelBooking = isPendingCheckIn || isPendingPayment;
    const pendingDepositLabel = isPendingDeposit
        ? isPendingPayment
            ? `Chờ duyệt: ${formatVND(depositAmt)}`
            : isHeld
                ? `Chờ thanh toán: ${formatVND(depositAmt)}`
                : `Cần cọc: ${formatVND(depositAmt)}`
        : null;
    const pendingDepositToneClass = isHeld
        ? 'text-status-info-text'
        : 'text-status-pending-text';

    return {
        paidAmt,
        depositAmt,
        remaining,
        nights,
        isHeld,
        isPendingPayment,
        isPendingDeposit,
        pendingDepositLabel,
        pendingDepositToneClass,
        isNoDeposit,
        canCancelBooking,
    };
}
