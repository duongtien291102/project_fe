/**
 * Nút thao tác theo trạng thái đơn đặt phòng (dùng chung cho bảng desktop và thẻ mobile).
 */

import React from 'react';
import {
    ArrowCounterClockwise,
    ArrowsLeftRight,
    CalendarPlus,
    Check,
    Checks,
    ClockCountdown,
    Receipt,
    UserMinus,
    X,
} from '@phosphor-icons/react';
import { Button } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export default function BookingRowActions({
    booking,
    isMobile = false,
    canCheckInOut = false,
    canCancel = false,
    onConfirmCheckIn,
    onOpenChangeRoomModal,
    onOpenRescheduleModal,
    onOpenNoShowModal,
    onReinstateNoShow,
    onCancelBooking,
    onOpenCheckoutModal,
}) {
    const { tx } = useI18n();
    const b = booking;
    const size = isMobile ? 'md' : 'sm';

    const renderPendingActionButtons = () => (
        <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
            {canCheckInOut && (
                <Button
                    variant="primary"
                    size={size}
                    leftIcon={<Check size={15} weight="bold" aria-hidden="true" />}
                    onClick={() => onConfirmCheckIn(b.id, b.roomId)}
                    className={isMobile ? 'flex-1' : ''}
                >
                    Check-in
                </Button>
            )}
            {canCheckInOut && onOpenChangeRoomModal && (
                <Button
                    variant="secondary"
                    size={size}
                    leftIcon={<ArrowsLeftRight size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => onOpenChangeRoomModal(b)}
                    title={tx('Đổi phòng', 'Change room')}
                >
                    {tx('Đổi phòng', 'Change room')}
                </Button>
            )}
            {canCheckInOut && onOpenRescheduleModal && (
                <Button
                    variant="secondary"
                    size={size}
                    leftIcon={<CalendarPlus size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => onOpenRescheduleModal(b)}
                    title={tx('Đổi lịch', 'Reschedule')}
                >
                    {tx('Đổi lịch', 'Reschedule')}
                </Button>
            )}
            {(canCheckInOut || canCancel) && b.status === 'Chờ check-in' && onOpenNoShowModal && (
                <Button
                    variant="secondary"
                    size={size}
                    leftIcon={<UserMinus size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => onOpenNoShowModal(b)}
                    title={tx('Đánh dấu No-Show', 'Mark No-Show')}
                >
                    No-Show
                </Button>
            )}
            {canCancel && (
                <Button
                    variant="danger"
                    size={size}
                    leftIcon={<X size={15} weight="bold" aria-hidden="true" />}
                    onClick={() => onCancelBooking(b)}
                    title={tx('Hủy đơn', 'Cancel booking')}
                >
                    {tx('Hủy đơn', 'Cancel')}
                </Button>
            )}
        </div>
    );

    if (b.status === 'Đang giữ chỗ') {
        if (!canCancel && !canCheckInOut) {
            return isMobile ? null : (
                <span className="font-mono text-mono-xs text-on-surface-subtle">—</span>
            );
        }
        return (
            <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                {canCheckInOut && onOpenChangeRoomModal && (
                    <Button
                        variant="secondary"
                        size={size}
                        leftIcon={<ArrowsLeftRight size={15} weight="regular" aria-hidden="true" />}
                        onClick={() => onOpenChangeRoomModal(b)}
                        title={tx('Đổi phòng', 'Change room')}
                    >
                        {tx('Đổi phòng', 'Change room')}
                    </Button>
                )}
                {canCancel && (
                    <Button
                        variant="danger"
                        size={size}
                        leftIcon={<X size={15} weight="bold" aria-hidden="true" />}
                        onClick={() => onCancelBooking(b)}
                        title={tx('Hủy giữ chỗ', 'Release hold')}
                        className={isMobile ? 'flex-1' : ''}
                    >
                        {tx('Hủy giữ chỗ', 'Release hold')}
                    </Button>
                )}
            </div>
        );
    }

    if (b.status === 'Chờ xác nhận thanh toán') {
        const pendingBadge = (
            <span
                className={
                    isMobile
                        ? 'px-2.5 py-1 rounded-control bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium inline-flex items-center gap-1.5'
                        : 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium whitespace-nowrap'
                }
            >
                <ClockCountdown size={12} weight="regular" aria-hidden="true" />
                <span>{tx('Chờ duyệt giao dịch ở Sổ quỹ', 'Awaiting ledger verification')}</span>
            </span>
        );

        if (!canCheckInOut && !canCancel) {
            return pendingBadge;
        }

        if (isMobile) {
            return (
                <div className="w-full flex flex-col gap-2">
                    {pendingBadge}
                    {renderPendingActionButtons()}
                </div>
            );
        }

        return (
            <div className="flex flex-col items-end gap-1.5">
                {renderPendingActionButtons()}
                {pendingBadge}
            </div>
        );
    }

    if (b.status === 'Chờ check-in') {
        if (!canCheckInOut && !canCancel) return null;
        return renderPendingActionButtons();
    }

    if (b.status === 'Đã check-in') {
        if (!canCheckInOut) {
            return isMobile ? null : (
                <span className="font-mono text-mono-xs text-on-surface-subtle">—</span>
            );
        }
        return (
            <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                {onOpenChangeRoomModal && (
                    <Button
                        variant="secondary"
                        size={size}
                        leftIcon={<ArrowsLeftRight size={15} weight="regular" aria-hidden="true" />}
                        onClick={() => onOpenChangeRoomModal(b)}
                        title={tx('Đổi phòng', 'Change room')}
                    >
                        {tx('Đổi phòng', 'Change room')}
                    </Button>
                )}
                <Button
                    variant="primary"
                    size={size}
                    leftIcon={<Receipt size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => onOpenCheckoutModal(b.roomId)}
                    className={isMobile ? 'flex-1' : ''}
                >
                    {tx('Trả phòng & Thu tiền', 'Check out & Collect')}
                </Button>
            </div>
        );
    }

    if (b.status === 'Không đến' && canCheckInOut && onReinstateNoShow) {
        return (
            <Button
                variant="secondary"
                size={size}
                leftIcon={<ArrowCounterClockwise size={15} weight="regular" aria-hidden="true" />}
                onClick={() => onReinstateNoShow(b.id)}
                className={isMobile ? 'flex-1' : ''}
            >
                {tx('Khôi phục', 'Reinstate')}
            </Button>
        );
    }

    if (isMobile) return null;

    const terminalLabel =
        b.status === 'Đã hủy'
            ? tx('Đã hủy', 'Cancelled')
            : b.status === 'Không đến'
                ? tx('Không đến (No-Show)', 'No-Show')
                : b.status === 'Hết hạn giữ chỗ'
                    ? tx('Hết hạn giữ chỗ', 'Hold expired')
                    : tx('Đã hoàn tất', 'Completed');

    return (
        <span className="inline-flex items-center gap-1 font-label text-[12px] text-on-surface-subtle whitespace-nowrap">
            <Checks size={15} weight="regular" aria-hidden="true" />
            <span>{terminalLabel}</span>
        </span>
    );
}
