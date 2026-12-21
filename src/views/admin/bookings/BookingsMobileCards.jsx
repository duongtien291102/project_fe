/**
 * Danh sách thẻ đơn đặt phòng dành cho màn hình di động (< md).
 */

import React from 'react';
import {
    CalendarBlank,
    ClockCountdown,
    IdentificationCard,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { formatDateVi, formatHoldExpiry } from '../../../utils/dateUtils.js';
import { getBookingFinancials } from '../../../utils/bookingUtils.js';
import {
    Button,
    EmptyState,
    SkeletonBlock,
    StatusPill,
} from '../../../components/ui/index.js';
import BookingRowActions from './BookingRowActions.jsx';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export default function BookingsMobileCards({
    visibleBookings = [],
    canViewRev,
    canCheckInOut,
    canCancel,
    showActionColumn,
    hasActiveFilter,
    isLoadingMore,
    onResetFilters,
    onOpenCccdView,
    onConfirmCheckIn,
    onOpenChangeRoomModal,
    onOpenRescheduleModal,
    onOpenNoShowModal,
    onReinstateNoShow,
    onCancelBooking,
    onOpenCheckoutModal,
}) {
    const { tx } = useI18n();
    return (
        <div className="md:hidden flex flex-col gap-3">
            {visibleBookings.length === 0 ? (
                <EmptyState
                    icon={CalendarBlank}
                    title={tx('Không tìm thấy đơn đặt phòng nào', 'No bookings found')}
                    description={tx('Không có đơn đặt phòng phù hợp với từ khóa hoặc trạng thái đang chọn.', 'No bookings match your search or selected status.')}
                    actionLabel={hasActiveFilter ? tx('Đặt lại bộ lọc', 'Reset filters') : undefined}
                    onAction={hasActiveFilter ? onResetFilters : undefined}
                />
            ) : (
                visibleBookings.map((b) => {
                    const { paidAmt, registeredDep, isPendingDeposit, remainingAmt } =
                        getBookingFinancials(b);

                    return (
                        <article
                            key={b.id}
                            className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                    {b.id}
                                </span>
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                    <StatusPill status={b.status} size="sm" />
                                    {b.refundStatus && b.refundStatus !== 'NONE' && (
                                        <StatusPill status={b.refundStatus} size="sm" />
                                    )}
                                    {b.status === 'Đang giữ chỗ' && b.holdExpiresAt && (
                                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-status-info-text tabular-nums">
                                            <ClockCountdown
                                                size={12}
                                                weight="regular"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {tx('Giữ đến', 'Held until')}: {formatHoldExpiry(b.holdExpiresAt)}
                                            </span>
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-col gap-1">
                                <p className="font-body text-body-sm font-medium text-on-surface">
                                    {b.customerName} ·{' '}
                                    <span className="font-mono text-on-surface-muted">
                                        {tx('Phòng {room}', 'Room {room}', { room: b.roomId })}
                                    </span>
                                </p>
                                <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                    {tx('SĐT', 'Phone')}: {b.phone || '---'} · {tx('CCCD', 'ID')}: {b.cccd || '---'}
                                </p>
                                {(b.checkIn || b.checkOut) && (
                                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                        {tx('Lưu trú', 'Stay')}: {formatDateVi(b.checkIn)} – {formatDateVi(b.checkOut)}
                                    </p>
                                )}
                            </div>

                            {canViewRev && (
                                <div className="flex flex-col gap-2">
                                    <div className="bg-canvas border border-hairline rounded-control p-2.5 grid grid-cols-3 gap-2">
                                        <div className="min-w-0">
                                            <div className="font-mono text-[10px] uppercase text-on-surface-subtle">
                                                {tx('Tổng tiền', 'Total')}
                                            </div>
                                            <div className="font-mono text-mono-xs font-semibold text-on-surface tabular-nums mt-0.5 truncate">
                                                {formatVND(b.totalAmount)}
                                            </div>
                                        </div>
                                        <div className="min-w-0">
                                            <div className="font-mono text-[10px] uppercase text-on-surface-subtle">
                                                {b.status === 'Đã hoàn thành' ? tx('Đã thanh toán', 'Paid') : tx('Đã thu', 'Collected')}
                                            </div>
                                            <div className="font-mono text-mono-xs font-semibold text-primary tabular-nums mt-0.5 truncate">
                                                {formatVND(paidAmt)}
                                            </div>
                                        </div>
                                        <div className="min-w-0">
                                            <div className="font-mono text-[10px] uppercase text-on-surface-subtle">
                                                {tx('Còn lại', 'Due')}
                                            </div>
                                            <div
                                                className={`font-mono text-mono-xs font-semibold tabular-nums mt-0.5 truncate ${
                                                    remainingAmt > 0
                                                        ? 'text-status-occupied-text'
                                                        : 'text-on-surface-subtle'
                                                }`}
                                            >
                                                {formatVND(remainingAmt)}
                                            </div>
                                        </div>
                                    </div>

                                    {isPendingDeposit && (
                                        <div className="px-2.5 py-1.5 rounded-control bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums inline-flex items-center gap-1.5">
                                            <ClockCountdown
                                                size={14}
                                                weight="regular"
                                                className="shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {tx('Chờ duyệt cọc', 'Pending deposit')}: {formatVND(registeredDep)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-hairline">
                                <Button
                                    variant="secondary"
                                    size="md"
                                    leftIcon={
                                        <IdentificationCard
                                            size={16}
                                            weight="regular"
                                            aria-hidden="true"
                                        />
                                    }
                                    onClick={() => onOpenCccdView(b)}
                                    className="flex-1"
                                >
                                    {tx('Xem CCCD', 'View ID')}
                                </Button>
                                {showActionColumn && (
                                    <BookingRowActions
                                        booking={b}
                                        isMobile
                                        canCheckInOut={canCheckInOut}
                                        canCancel={canCancel}
                                        onConfirmCheckIn={onConfirmCheckIn}
                                        onOpenChangeRoomModal={onOpenChangeRoomModal}
                                        onOpenRescheduleModal={onOpenRescheduleModal}
                                        onOpenNoShowModal={onOpenNoShowModal}
                                        onReinstateNoShow={onReinstateNoShow}
                                        onCancelBooking={onCancelBooking}
                                        onOpenCheckoutModal={onOpenCheckoutModal}
                                    />
                                )}
                            </div>
                        </article>
                    );
                })
            )}

            {isLoadingMore &&
                [0, 1].map((idx) => (
                    <div
                        key={`booking-skeleton-${idx}`}
                        aria-hidden="true"
                        className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <SkeletonBlock className={idx === 0 ? 'h-5 w-32' : 'h-5 w-28'} />
                            <SkeletonBlock className="h-6 w-24" rounded="full" />
                        </div>
                        <SkeletonBlock className={idx === 0 ? 'h-4 w-48' : 'h-4 w-44'} />
                        <SkeletonBlock className="h-12 w-full" />
                        <div className="flex gap-2 pt-2.5 border-t border-hairline">
                            <SkeletonBlock className="h-11 flex-1" />
                            <SkeletonBlock className="h-11 flex-1" />
                        </div>
                    </div>
                ))}
        </div>
    );
}
