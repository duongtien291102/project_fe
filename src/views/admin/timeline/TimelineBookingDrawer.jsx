/**
 * Khung chi tiết đơn đặt phòng khi người dùng chọn một thanh trên lịch 14 ngày.
 */

import React from 'react';
import {
    Check,
    ClockCountdown,
    Receipt,
    X,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { formatDateVi, formatHoldExpiry } from '../../../utils/dateUtils.js';
import { getBookingFinancials } from '../../../utils/bookingUtils.js';
import { Button, StatusPill } from '../../../components/ui/index.js';

export default function TimelineBookingDrawer({
    selectedBooking,
    selectedRoom,
    canCheckInOut,
    canCancel,
    onClose,
    onConfirmCheckIn,
    onCancelBooking,
    onOpenCheckoutModal,
}) {
    if (!selectedBooking) return null;

    const { totalAmount, paidAmt, remainingAmt } = getBookingFinancials(selectedBooking);
    const holdText =
        selectedBooking.status === 'Đang giữ chỗ' && selectedBooking.holdExpiresAt
            ? formatHoldExpiry(selectedBooking.holdExpiresAt)
            : '';

    return (
        <section
            aria-label={`Chi tiết đơn ${selectedBooking.id}`}
            className="bg-surface border border-primary/30 rounded-card p-4 sm:p-5 shadow-card flex flex-col gap-4"
        >
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-hairline">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                        {selectedBooking.id}
                    </span>
                    <StatusPill status={selectedBooking.status} size="sm" />
                    <span className="font-body text-body-sm text-on-surface-muted">
                        Phòng{' '}
                        <strong className="font-mono text-on-surface">
                            {selectedBooking.roomId}
                        </strong>
                        {selectedRoom?.name ? ` · ${selectedRoom.name}` : ''}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Đóng chi tiết đơn đặt phòng"
                    title="Đóng chi tiết"
                    className="w-9 h-9 rounded-control border border-hairline bg-surface text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                    <X size={16} weight="bold" aria-hidden="true" />
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-canvas border border-hairline rounded-control p-3">
                    <div className="font-mono text-[11px] uppercase text-on-surface-subtle">
                        Khách lưu trú
                    </div>
                    <div className="font-body text-body-sm font-semibold text-on-surface mt-1">
                        {selectedBooking.customerName || '---'}
                    </div>
                    <div className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-0.5">
                        SĐT: {selectedBooking.phone || '---'}
                    </div>
                </div>

                <div className="bg-canvas border border-hairline rounded-control p-3">
                    <div className="font-mono text-[11px] uppercase text-on-surface-subtle">
                        CCCD &amp; Thời gian lưu trú
                    </div>
                    <div className="font-mono text-mono-xs font-medium text-on-surface tabular-nums mt-1">
                        CCCD: {selectedBooking.cccd || '---'}
                    </div>
                    <div className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-0.5">
                        {formatDateVi(selectedBooking.checkIn)} →{' '}
                        {formatDateVi(selectedBooking.checkOut)}
                    </div>
                </div>

                <div className="bg-canvas border border-hairline rounded-control p-3">
                    <div className="font-mono text-[11px] uppercase text-on-surface-subtle">
                        Tổng tiền &amp; Đã cọc
                    </div>
                    <div className="font-mono text-mono-md font-semibold text-on-surface tabular-nums mt-1">
                        {formatVND(totalAmount)}
                    </div>
                    <div className="font-mono text-mono-xs text-primary tabular-nums mt-0.5">
                        Đã cọc: {formatVND(paidAmt)}
                    </div>
                </div>

                <div className="bg-canvas border border-hairline rounded-control p-3">
                    <div className="font-mono text-[11px] uppercase text-on-surface-subtle">
                        Số tiền còn lại
                    </div>
                    <div
                        className={`font-mono text-mono-md font-semibold tabular-nums mt-1 ${
                            remainingAmt > 0
                                ? 'text-status-occupied-text'
                                : 'text-on-surface-subtle'
                        }`}
                    >
                        {formatVND(remainingAmt)}
                    </div>
                    {holdText && (
                        <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-status-info-text tabular-nums">
                            <ClockCountdown
                                size={12}
                                weight="regular"
                                aria-hidden="true"
                            />
                            <span>Giữ đến: {holdText}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Contextual Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-hairline">
                {selectedBooking.status === 'Chờ check-in' && (
                    <>
                        {canCheckInOut && (
                            <Button
                                variant="primary"
                                size="sm"
                                leftIcon={
                                    <Check size={15} weight="bold" aria-hidden="true" />
                                }
                                onClick={() =>
                                    onConfirmCheckIn?.(
                                        selectedBooking.id,
                                        selectedBooking.roomId
                                    )
                                }
                            >
                                Check-in
                            </Button>
                        )}
                        {canCancel && (
                            <Button
                                variant="danger"
                                size="sm"
                                leftIcon={
                                    <X size={15} weight="bold" aria-hidden="true" />
                                }
                                onClick={() => onCancelBooking?.(selectedBooking.id)}
                            >
                                Hủy đơn
                            </Button>
                        )}
                    </>
                )}

                {selectedBooking.status === 'Đang giữ chỗ' && canCancel && (
                    <Button
                        variant="danger"
                        size="sm"
                        leftIcon={<X size={15} weight="bold" aria-hidden="true" />}
                        onClick={() => onCancelBooking?.(selectedBooking.id)}
                    >
                        Hủy giữ chỗ
                    </Button>
                )}

                {selectedBooking.status === 'Đã check-in' && canCheckInOut && (
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={
                            <Receipt size={15} weight="regular" aria-hidden="true" />
                        }
                        onClick={() => onOpenCheckoutModal?.(selectedBooking.roomId)}
                    >
                        Trả phòng &amp; Bill
                    </Button>
                )}
            </div>
        </section>
    );
}
