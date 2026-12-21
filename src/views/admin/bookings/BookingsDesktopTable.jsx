/**
 * Bảng danh sách đơn đặt phòng dành cho màn hình desktop (md+).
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
    EmptyState,
    StatusPill,
    TableSkeletonRows,
} from '../../../components/ui/index.js';
import BookingRowActions from './BookingRowActions.jsx';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export default function BookingsDesktopTable({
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
    const totalCols = 3 + (canViewRev ? 1 : 0) + (showActionColumn ? 1 : 0);

    return (
        <div
            tabIndex={0}
            role="region"
            aria-label={tx('Danh sách đơn đặt phòng', 'Bookings table')}
            className="hidden md:block overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
            <table className="w-full min-w-[960px] text-left border-separate border-spacing-0">
                <thead>
                    <tr className="bg-surface-recessed">
                        <th className="px-3.5 py-3 border-b border-hairline min-w-[165px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            {tx('Mã đơn & Phòng', 'Booking & Room')}
                        </th>
                        <th className="px-3.5 py-3 border-b border-hairline min-w-[235px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            {tx('Khách hàng & CCCD', 'Guest & ID')}
                        </th>
                        {canViewRev && (
                            <th className="px-3.5 py-3 border-b border-hairline min-w-[165px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                {tx('Tài chính', 'Financials')}
                            </th>
                        )}
                        <th className="px-3.5 py-3 border-b border-hairline min-w-[172px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            {tx('Trạng thái', 'Status')}
                        </th>
                        {showActionColumn && (
                            <th className="min-w-[190px] xl:sticky xl:right-0 xl:z-20 bg-surface-recessed border-b border-hairline xl:border-l xl:border-hairline px-3.5 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap xl:shadow-[-8px_0_12px_-8px_rgba(24,24,27,0.14)]">
                                {tx('Thao tác', 'Actions')}
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody className="[&_tr:not(:last-child)_td]:border-b [&_tr:not(:last-child)_td]:border-hairline">
                    {visibleBookings.length === 0 ? (
                        <tr>
                            <td colSpan={totalCols} className="p-2">
                                <EmptyState
                                    compact
                                    icon={CalendarBlank}
                                    title={tx('Không tìm thấy đơn đặt phòng nào', 'No bookings found')}
                                    description={tx('Không có đơn đặt phòng phù hợp với từ khóa hoặc trạng thái đang chọn.', 'No bookings match your search or selected status.')}
                                    actionLabel={hasActiveFilter ? tx('Đặt lại bộ lọc', 'Reset filters') : undefined}
                                    onAction={hasActiveFilter ? onResetFilters : undefined}
                                />
                            </td>
                        </tr>
                    ) : (
                        visibleBookings.map((b) => {
                            const { paidAmt, registeredDep, isPendingDeposit, remainingAmt } =
                                getBookingFinancials(b);

                            return (
                                <tr
                                    key={b.id}
                                    className="group hover:bg-canvas transition-colors duration-150"
                                >
                                    <td className="px-3.5 py-3.5 align-top whitespace-nowrap">
                                        <div className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                            {b.id}
                                        </div>
                                        <div className="font-mono text-mono-xs font-medium text-on-surface-muted tabular-nums mt-0.5">
                                            {tx('Phòng {room}', 'Room {room}', { room: b.roomId })}
                                        </div>
                                        {(b.checkIn || b.checkOut) && (
                                            <div className="font-mono text-[11px] text-on-surface-subtle tabular-nums mt-0.5">
                                                {formatDateVi(b.checkIn)} → {formatDateVi(b.checkOut)}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-3.5 py-3.5 align-top">
                                        <div className="font-body text-body-sm font-medium text-on-surface">
                                            {b.customerName}
                                        </div>
                                        <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5">
                                            {tx('SĐT', 'Phone')}: {b.phone || '---'}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                            <span className="font-mono text-mono-xs text-on-surface tabular-nums">
                                                {tx('CCCD', 'ID')}: {b.cccd || '---'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => onOpenCccdView(b)}
                                                title={tx('Xem CCCD và ảnh 2 mặt', 'View front & back ID photos')}
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border border-hairline bg-surface hover:bg-surface-recessed font-label text-[11px] font-medium text-on-surface transition-colors cursor-pointer whitespace-nowrap"
                                            >
                                                <IdentificationCard
                                                    size={13}
                                                    weight="regular"
                                                    aria-hidden="true"
                                                />
                                                <span>{tx('Xem CCCD', 'View ID')}</span>
                                            </button>
                                        </div>
                                    </td>
                                    {canViewRev && (
                                        <td className="px-3.5 py-3.5 align-top text-right whitespace-nowrap">
                                            <div className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                {formatVND(b.totalAmount)}
                                            </div>
                                            {Number(b.loyaltyDiscountAmount) > 0 && (
                                                <div className="font-mono text-[11px] text-primary tabular-nums">
                                                    {tx('Giảm -{pct}% (-{amt})', 'Discount -{pct}% (-{amt})', {
                                                        pct: b.loyaltyDiscountPercent || 0,
                                                        amt: formatVND(b.loyaltyDiscountAmount),
                                                    })}
                                                </div>
                                            )}
                                            <div className="flex flex-col items-end gap-0.5 mt-0.5 font-mono text-mono-xs tabular-nums">
                                                <span className="text-primary">
                                                    {b.status === 'Đã hoàn thành' ? tx('Đã thanh toán', 'Paid') : tx('Đã thu', 'Collected')}: {formatVND(paidAmt)}
                                                </span>
                                                <span
                                                    className={
                                                        remainingAmt > 0
                                                            ? 'font-semibold text-status-occupied-text'
                                                            : 'text-on-surface-subtle'
                                                    }
                                                >
                                                    {tx('Còn', 'Due')}: {formatVND(remainingAmt)}
                                                </span>
                                            </div>
                                            {isPendingDeposit && (
                                                <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                                    <ClockCountdown
                                                        size={12}
                                                        weight="regular"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        {tx('Chờ duyệt', 'Pending')}: {formatVND(registeredDep)}
                                                    </span>
                                                </div>
                                            )}
                                        </td>
                                    )}
                                    <td className="px-3.5 py-3.5 min-w-[172px] align-top whitespace-nowrap">
                                        <div className="flex flex-col items-start gap-1">
                                            <StatusPill
                                                status={b.status}
                                                size="sm"
                                                className="shrink-0 whitespace-nowrap"
                                            />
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
                                            {b.refundStatus && b.refundStatus !== 'NONE' && (
                                                <StatusPill status={b.refundStatus} size="sm" />
                                            )}
                                            {Number(b.creditBalance) > 0 && (
                                                <span className="font-mono text-[11px] text-primary tabular-nums">
                                                    Credit: {formatVND(b.creditBalance)}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    {showActionColumn && (
                                        <td className="min-w-[190px] xl:sticky xl:right-0 xl:z-10 bg-surface group-hover:bg-canvas xl:border-l xl:border-hairline px-3.5 py-3.5 align-top text-right whitespace-nowrap xl:shadow-[-8px_0_12px_-8px_rgba(24,24,27,0.14)] transition-colors duration-150">
                                            <BookingRowActions
                                                booking={b}
                                                isMobile={false}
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
                                        </td>
                                    )}
                                </tr>
                            );
                        })
                    )}

                    {isLoadingMore && <TableSkeletonRows rows={2} columns={totalCols} />}
                </tbody>
            </table>
        </div>
    );
}
