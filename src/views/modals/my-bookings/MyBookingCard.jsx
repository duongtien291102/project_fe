import React from 'react';
import { CalendarPlus, Clock, Phone, QrCode, User, XCircle } from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { formatDateVi, formatHoldExpiry } from '../../../utils/dateUtils.js';
import { Button, StatusPill } from '../../../components/ui/index.js';
import { getBookingDisplayState } from './bookingDisplayUtils.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export function MyBookingCard({ booking: b, onResumeQrPayment, onRequestCancel, onRequestReschedule }) {
    const { locale, tx } = useI18n();
    const {
        paidAmt,
        remaining,
        nights,
        isHeld,
        isPendingPayment,
        pendingDepositLabel,
        pendingDepositToneClass,
        isNoDeposit,
        canCancelBooking,
        canRescheduleBooking,
    } = getBookingDisplayState(b, locale);

    return (
        <article className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-mono-md font-semibold text-on-surface whitespace-nowrap">
                    {b.id}
                </span>
                <div className="flex flex-wrap items-center gap-1.5 justify-end">
                    <StatusPill status={b.status} size="sm" />
                    {b.refundStatus && b.refundStatus !== 'NONE' && (
                        <StatusPill status={b.refundStatus} size="sm" />
                    )}
                </div>
            </div>

            <div className="flex flex-col gap-1">
                <h3 className="font-body text-body-sm font-medium text-on-surface">
                    {`${tx('Phòng', 'Room')} ${b.roomId} · ${b.roomName}`}
                </h3>
                {(b.checkIn || b.checkOut) && (
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        <span>{`${formatDateVi(b.checkIn)} → ${formatDateVi(b.checkOut)}`}</span>
                        {nights && (
                            <span className="px-1.5 py-0.5 rounded-[5px] bg-surface-recessed border border-hairline text-on-surface-muted font-semibold">
                                {`${nights} ${tx('đêm', nights === 1 ? 'night' : 'nights')}`}
                            </span>
                        )}
                    </p>
                )}
                {(b.customerName || b.phone) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] leading-[16px] text-on-surface-muted mt-0.5">
                        {b.customerName && (
                            <span className="inline-flex items-center gap-1 min-w-0">
                                <User size={13} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                                <span className="font-body break-words">{b.customerName}</span>
                            </span>
                        )}
                        {b.phone && (
                            <span className="inline-flex items-center gap-1 font-mono text-mono-xs tabular-nums whitespace-nowrap">
                                <Phone size={13} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                                <span>{b.phone}</span>
                            </span>
                        )}
                    </div>
                )}
                {isHeld && b.holdExpiresAt && (
                    <p className="inline-flex items-center gap-1.5 font-mono text-mono-xs text-status-info-text mt-0.5 tabular-nums">
                        <Clock size={13} weight="regular" className="shrink-0" aria-hidden="true" />
                        <span>{`${tx('Hết hạn giữ chỗ:', 'Hold expires:')} ${formatHoldExpiry(b.holdExpiresAt, { includeSeconds: true })}`}</span>
                    </p>
                )}
                {isPendingPayment && (
                    <p className="inline-flex items-center gap-1.5 font-body text-[12px] leading-[16px] text-status-pending-text mt-0.5">
                        <Clock size={13} weight="regular" className="shrink-0" aria-hidden="true" />
                        <span>{tx('Đang chờ lễ tân xác nhận giao dịch VietQR', 'Awaiting front desk VietQR verification')}</span>
                    </p>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-3 border-t border-hairline">
                <div className="flex sm:flex-col items-baseline sm:items-start justify-between gap-2 sm:gap-0.5">
                    <span className="font-mono text-mono-xs uppercase text-on-surface-subtle shrink-0">
                        {tx('Tổng tiền', 'Total')}
                    </span>
                    <span className="font-mono text-[13px] leading-[18px] font-medium text-on-surface tabular-nums text-right sm:text-left">
                        {formatVND(b.totalAmount)}
                    </span>
                    {Number(b.loyaltyDiscountAmount) > 0 && (
                        <span className="font-mono text-[11px] leading-[15px] text-primary tabular-nums text-right sm:text-left">
                            {`${tx('Đã giảm', 'Saved')} -${b.loyaltyDiscountPercent || 0}% (-${formatVND(b.loyaltyDiscountAmount)})`}
                        </span>
                    )}
                </div>
                <div className="flex flex-col gap-0.5">
                    <div className="flex sm:flex-col items-baseline sm:items-start justify-between gap-2 sm:gap-0.5">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle shrink-0">
                            {tx('Đã cọc', 'Paid')}
                        </span>
                        <span className="font-mono text-[13px] leading-[18px] font-medium text-primary tabular-nums text-right sm:text-left">
                            {formatVND(paidAmt)}
                        </span>
                    </div>
                    {pendingDepositLabel ? (
                        <span className={`font-mono text-[11px] leading-[15px] tabular-nums text-right sm:text-left ${pendingDepositToneClass}`}>
                            {pendingDepositLabel}
                        </span>
                    ) : isNoDeposit ? (
                        <span className="font-mono text-[11px] leading-[15px] text-on-surface-subtle text-right sm:text-left">
                            {tx('Không cọc', 'No deposit')}
                        </span>
                    ) : null}
                </div>
                <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-2 sm:gap-0.5">
                    <span className="font-mono text-mono-xs uppercase text-on-surface-subtle shrink-0">
                        {tx('Còn lại', 'Balance')}
                    </span>
                    <span
                        className={[
                            'font-mono text-[13px] leading-[18px] font-semibold tabular-nums text-right',
                            remaining > 0 ? 'text-status-occupied-text' : 'text-on-surface-subtle',
                        ].join(' ')}
                    >
                        {formatVND(b.remainingAmount)}
                    </span>
                </div>
            </div>

            {isHeld && (
                <div className="pt-3 border-t border-hairline grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Button
                        variant="primary"
                        size="md"
                        fullWidth
                        onClick={() => onResumeQrPayment?.(b)}
                        leftIcon={<QrCode size={16} weight="regular" aria-hidden="true" />}
                        className="min-h-[44px] whitespace-nowrap"
                    >
                        {tx('Quét QR ngay', 'Scan QR now')}
                    </Button>
                    <Button
                        variant="danger"
                        size="md"
                        fullWidth
                        onClick={() => onRequestCancel?.(b)}
                        className="min-h-[44px] whitespace-nowrap"
                    >
                        {tx('Hủy giữ chỗ', 'Release hold')}
                    </Button>
                </div>
            )}

            {(canCancelBooking || canRescheduleBooking) && (
                <div className="pt-3 border-t border-hairline flex flex-col sm:flex-row sm:justify-end gap-2">
                    {canRescheduleBooking && onRequestReschedule && (
                        <Button
                            variant="secondary"
                            size="md"
                            fullWidth
                            onClick={() => onRequestReschedule(b)}
                            leftIcon={<CalendarPlus size={16} weight="regular" aria-hidden="true" />}
                            className="min-h-[44px] sm:w-auto sm:min-w-[140px] whitespace-nowrap"
                        >
                            {tx('Đổi lịch', 'Reschedule')}
                        </Button>
                    )}
                    {canCancelBooking && (
                        <Button
                            variant="danger"
                            size="md"
                            fullWidth
                            onClick={() => onRequestCancel?.(b)}
                            leftIcon={<XCircle size={16} weight="regular" aria-hidden="true" />}
                            className="min-h-[44px] sm:w-auto sm:min-w-[140px] whitespace-nowrap"
                        >
                            {tx('Hủy đơn', 'Cancel')}
                        </Button>
                    )}
                </div>
            )}
        </article>
    );
}
