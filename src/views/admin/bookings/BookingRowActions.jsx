/**
 * Nút thao tác theo trạng thái đơn đặt phòng (dùng chung cho bảng desktop và thẻ mobile).
 */

import React from 'react';
import {
    ArrowsLeftRight,
    Check,
    Checks,
    ClockCountdown,
    Receipt,
    X,
} from '@phosphor-icons/react';
import { Button } from '../../../components/ui/index.js';

export default function BookingRowActions({
    booking,
    isMobile = false,
    canCheckInOut = false,
    canCancel = false,
    onConfirmCheckIn,
    onOpenChangeRoomModal,
    onCancelBooking,
    onOpenCheckoutModal,
}) {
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
                    title="Đổi phòng"
                >
                    Đổi phòng
                </Button>
            )}
            {canCancel && (
                <Button
                    variant="danger"
                    size={size}
                    leftIcon={<X size={15} weight="bold" aria-hidden="true" />}
                    onClick={() => onCancelBooking(b.id)}
                    title="Hủy đơn"
                >
                    Hủy đơn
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
                        title="Đổi phòng"
                    >
                        Đổi phòng
                    </Button>
                )}
                {canCancel && (
                    <Button
                        variant="danger"
                        size={size}
                        leftIcon={<X size={15} weight="bold" aria-hidden="true" />}
                        onClick={() => onCancelBooking(b.id)}
                        title="Hủy giữ chỗ"
                        className={isMobile ? 'flex-1' : ''}
                    >
                        Hủy giữ chỗ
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
                <span>Chờ duyệt giao dịch ở Sổ quỹ</span>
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
                        title="Đổi phòng"
                    >
                        Đổi phòng
                    </Button>
                )}
                <Button
                    variant="primary"
                    size={size}
                    leftIcon={<Receipt size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => onOpenCheckoutModal(b.roomId)}
                    className={isMobile ? 'flex-1' : ''}
                >
                    Trả phòng &amp; Thu tiền
                </Button>
            </div>
        );
    }

    if (isMobile) return null;

    const terminalLabel =
        b.status === 'Đã hủy'
            ? 'Đã hủy'
            : b.status === 'Hết hạn giữ chỗ'
                ? 'Hết hạn giữ chỗ'
                : 'Đã hoàn tất';

    return (
        <span className="inline-flex items-center gap-1 font-label text-[12px] text-on-surface-subtle whitespace-nowrap">
            <Checks size={15} weight="regular" aria-hidden="true" />
            <span>{terminalLabel}</span>
        </span>
    );
}
