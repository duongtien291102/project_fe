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
    onCancelBooking,
    onOpenCheckoutModal,
}) {
    const totalCols = 3 + (canViewRev ? 1 : 0) + (showActionColumn ? 1 : 0);

    return (
        <div
            tabIndex={0}
            role="region"
            aria-label="Danh sách đơn đặt phòng"
            className="hidden md:block overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
            <table className="w-full min-w-[960px] text-left border-separate border-spacing-0">
                <thead>
                    <tr className="bg-surface-recessed">
                        <th className="px-3.5 py-3 border-b border-hairline min-w-[165px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            Mã đơn &amp; Phòng
                        </th>
                        <th className="px-3.5 py-3 border-b border-hairline min-w-[235px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            Khách hàng &amp; CCCD
                        </th>
                        {canViewRev && (
                            <th className="px-3.5 py-3 border-b border-hairline min-w-[165px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                Tài chính
                            </th>
                        )}
                        <th className="px-3.5 py-3 border-b border-hairline min-w-[172px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            Trạng thái
                        </th>
                        {showActionColumn && (
                            <th className="min-w-[190px] xl:sticky xl:right-0 xl:z-20 bg-surface-recessed border-b border-hairline xl:border-l xl:border-hairline px-3.5 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap xl:shadow-[-8px_0_12px_-8px_rgba(24,24,27,0.14)]">
                                Thao tác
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
                                    title="Không tìm thấy đơn đặt phòng nào"
                                    description="Không có đơn đặt phòng phù hợp với từ khóa hoặc trạng thái đang chọn."
                                    actionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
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
                                            Phòng {b.roomId}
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
                                            SĐT: {b.phone || '---'}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                            <span className="font-mono text-mono-xs text-on-surface tabular-nums">
                                                CCCD: {b.cccd || '---'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => onOpenCccdView(b)}
                                                title="Xem CCCD và ảnh 2 mặt"
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border border-hairline bg-surface hover:bg-surface-recessed font-label text-[11px] font-medium text-on-surface transition-colors cursor-pointer whitespace-nowrap"
                                            >
                                                <IdentificationCard
                                                    size={13}
                                                    weight="regular"
                                                    aria-hidden="true"
                                                />
                                                <span>Xem CCCD</span>
                                            </button>
                                        </div>
                                    </td>
                                    {canViewRev && (
                                        <td className="px-3.5 py-3.5 align-top text-right whitespace-nowrap">
                                            <div className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                {formatVND(b.totalAmount)}
                                            </div>
                                            <div className="flex flex-col items-end gap-0.5 mt-0.5 font-mono text-mono-xs tabular-nums">
                                                <span className="text-primary">
                                                    {b.status === 'Đã hoàn thành' ? 'Đã thanh toán' : 'Đã thu'}: {formatVND(paidAmt)}
                                                </span>
                                                <span
                                                    className={
                                                        remainingAmt > 0
                                                            ? 'font-semibold text-status-occupied-text'
                                                            : 'text-on-surface-subtle'
                                                    }
                                                >
                                                    Còn: {formatVND(remainingAmt)}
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
                                                        Chờ duyệt: {formatVND(registeredDep)}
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
                                                        Giữ đến: {formatHoldExpiry(b.holdExpiresAt)}
                                                    </span>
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
