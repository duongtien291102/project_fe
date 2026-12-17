import React, { useState } from 'react';
import { CalendarBlank, Clock, QrCode, XCircle } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import {
    Button,
    ConfirmDialog,
    EmptyState,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';

function formatHoldExpiry(isoStr) {
    if (!isoStr) return '';
    const date = new Date(isoStr);
    if (Number.isNaN(date.getTime())) return String(isoStr);
    return date.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        day: '2-digit',
        month: '2-digit',
    });
}

function getBookingDisplayState(b) {
    const paidAmt = Math.max(0, Number(b.paidAmount ?? 0) || 0);
    const depositAmt = Math.max(0, Number(b.depositAmount) || 0);
    const remaining = Number(b.remainingAmount) || 0;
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

    return {
        paidAmt,
        depositAmt,
        remaining,
        isHeld,
        isPendingPayment,
        isPendingDeposit,
        isNoDeposit,
        canCancelBooking,
    };
}

export default function MyBookingsModal({
    isOpen = true,
    currentUser,
    bookings = [],
    onClose,
    onCancelCustomerBooking,
    onResumeQrPayment,
}) {
    const [cancelTarget, setCancelTarget] = useState(null);
    const [isCancellingConfirm, setIsCancellingConfirm] = useState(false);
    const [cancellingHoldId, setCancellingHoldId] = useState(null);

    const myBookings = (bookings || []).filter((b) => {
        if (!currentUser) return false;
        if (b.userId && currentUser.id && b.userId === currentUser.id) return true;
        if (
            b.username &&
            currentUser.username &&
            b.username.toLowerCase() === currentUser.username.toLowerCase()
        ) {
            return true;
        }
        if (currentUser.cccd && b.cccd && b.cccd === currentUser.cccd) return true;
        return false;
    });

    const handleBrowseRooms = () => {
        onClose?.();
        if (typeof document !== 'undefined') {
            document.getElementById('rooms')?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handleCancelHold = async (bookingId) => {
        if (!bookingId || cancellingHoldId) return;
        setCancellingHoldId(bookingId);
        try {
            await onCancelCustomerBooking?.(bookingId);
        } finally {
            setCancellingHoldId(null);
        }
    };

    const handleConfirmCancelBooking = async () => {
        if (!cancelTarget?.id || isCancellingConfirm) return;
        setIsCancellingConfirm(true);
        try {
            await onCancelCustomerBooking?.(cancelTarget.id);
        } finally {
            setIsCancellingConfirm(false);
            setCancelTarget(null);
        }
    };

    return (
        <>
            <ModalShell
                isOpen={isOpen}
                onClose={onClose}
                closeOnEsc={!cancelTarget}
                size="xl"
                title="Đơn đặt phòng của quý khách"
                subtitle={currentUser?.name ? `KHÁCH HÀNG · ${currentUser.name}` : undefined}
                headerBadge={
                    myBookings.length > 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-recessed border border-hairline font-mono text-mono-xs text-on-surface-muted tabular-nums">
                            {myBookings.length} đơn
                        </span>
                    ) : null
                }
                footer={
                    <div className="flex justify-end">
                        <Button variant="secondary" onClick={onClose}>
                            Đóng
                        </Button>
                    </div>
                }
            >
                {myBookings.length === 0 ? (
                    <EmptyState
                        icon={CalendarBlank}
                        title="Quý khách chưa có đơn đặt phòng nào"
                        description="Hãy chọn hạng phòng phù hợp trong bộ sưu tập và hoàn tất đặt phòng trực tuyến."
                        actionLabel="Xem danh sách phòng"
                        actionVariant="primary"
                        onAction={handleBrowseRooms}
                    />
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden md:block border border-hairline rounded-card overflow-hidden bg-surface">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-surface-recessed border-b border-hairline">
                                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                                Mã đơn
                                            </th>
                                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                                Phòng
                                            </th>
                                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right">
                                                Tổng tiền
                                            </th>
                                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right">
                                                Đã cọc
                                            </th>
                                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right">
                                                Còn lại
                                            </th>
                                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                                Trạng thái
                                            </th>
                                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right">
                                                Thao tác
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-hairline">
                                        {myBookings.map((b) => {
                                            const {
                                                paidAmt,
                                                depositAmt,
                                                remaining,
                                                isHeld,
                                                isPendingPayment,
                                                isPendingDeposit,
                                                isNoDeposit,
                                                canCancelBooking,
                                            } = getBookingDisplayState(b);
                                            const isHoldCancelling = cancellingHoldId === b.id;

                                            return (
                                                <tr
                                                    key={b.id}
                                                    className="hover:bg-canvas/70 transition-colors"
                                                >
                                                    <td className="px-4 py-3.5 font-mono text-mono-md font-semibold text-on-surface whitespace-nowrap">
                                                        {b.id}
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="font-body text-body-sm font-medium text-on-surface">
                                                            {`Phòng ${b.roomId} · ${b.roomName}`}
                                                        </div>
                                                        {(b.checkIn || b.checkOut) && (
                                                            <div className="font-mono text-mono-xs text-on-surface-subtle mt-0.5 tabular-nums">
                                                                {`${b.checkIn || '---'} → ${b.checkOut || '---'}`}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 font-mono text-mono-md font-medium text-on-surface text-right tabular-nums whitespace-nowrap">
                                                        {formatVND(b.totalAmount)}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                        <div className="font-mono text-mono-md font-medium text-primary tabular-nums">
                                                            {formatVND(paidAmt)}
                                                        </div>
                                                        {isPendingDeposit ? (
                                                            <div className="font-mono text-[11px] leading-[15px] text-status-pending-text tabular-nums mt-0.5">
                                                                {`Chờ duyệt: ${formatVND(depositAmt)}`}
                                                            </div>
                                                        ) : isNoDeposit ? (
                                                            <div className="font-mono text-[11px] leading-[15px] text-on-surface-subtle mt-0.5">
                                                                Không cọc
                                                            </div>
                                                        ) : null}
                                                    </td>
                                                    <td
                                                        className={[
                                                            'px-4 py-3.5 font-mono text-mono-md font-semibold text-right tabular-nums whitespace-nowrap',
                                                            remaining > 0
                                                                ? 'text-status-occupied-text'
                                                                : 'text-on-surface-subtle',
                                                        ].join(' ')}
                                                    >
                                                        {formatVND(b.remainingAmount)}
                                                    </td>
                                                    <td className="px-4 py-3.5 whitespace-nowrap">
                                                        <div className="flex flex-col items-start gap-1">
                                                            <StatusPill status={b.status} size="sm" />
                                                            {isHeld && b.holdExpiresAt && (
                                                                <span className="inline-flex items-center gap-1 font-mono text-mono-xs text-status-info-text tabular-nums">
                                                                    <Clock size={12} weight="regular" aria-hidden="true" />
                                                                    <span>{`Hết hạn: ${formatHoldExpiry(b.holdExpiresAt)}`}</span>
                                                                </span>
                                                            )}
                                                            {isPendingPayment && (
                                                                <span className="inline-flex items-center gap-1 font-body text-[11px] leading-[15px] text-status-pending-text whitespace-normal max-w-[200px]">
                                                                    <Clock size={12} weight="regular" className="shrink-0" aria-hidden="true" />
                                                                    <span>Đang chờ lễ tân xác nhận giao dịch VietQR</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                        {isHeld ? (
                                                            <div className="inline-flex items-center justify-end gap-2">
                                                                <Button
                                                                    variant="primary"
                                                                    size="sm"
                                                                    disabled={isHoldCancelling}
                                                                    onClick={() => onResumeQrPayment?.(b)}
                                                                    leftIcon={<QrCode size={15} weight="regular" aria-hidden="true" />}
                                                                >
                                                                    Quét QR ngay
                                                                </Button>
                                                                <Button
                                                                    variant="danger"
                                                                    size="sm"
                                                                    loading={isHoldCancelling}
                                                                    onClick={() => handleCancelHold(b.id)}
                                                                >
                                                                    Hủy giữ chỗ
                                                                </Button>
                                                            </div>
                                                        ) : canCancelBooking ? (
                                                            <Button
                                                                variant="danger"
                                                                size="sm"
                                                                onClick={() => setCancelTarget(b)}
                                                                leftIcon={<XCircle size={15} weight="regular" aria-hidden="true" />}
                                                            >
                                                                Hủy đơn
                                                            </Button>
                                                        ) : (
                                                            <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                                —
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Mobile Card List */}
                        <div className="flex flex-col gap-3 md:hidden">
                            {myBookings.map((b) => {
                                const {
                                    paidAmt,
                                    depositAmt,
                                    remaining,
                                    isHeld,
                                    isPendingPayment,
                                    isPendingDeposit,
                                    isNoDeposit,
                                    canCancelBooking,
                                } = getBookingDisplayState(b);
                                const isHoldCancelling = cancellingHoldId === b.id;

                                return (
                                    <article
                                        key={b.id}
                                        className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-3"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-mono-md font-semibold text-on-surface">
                                                {b.id}
                                            </span>
                                            <StatusPill status={b.status} size="sm" />
                                        </div>

                                        <div>
                                            <h3 className="font-body text-body-sm font-medium text-on-surface">
                                                {`Phòng ${b.roomId} · ${b.roomName}`}
                                            </h3>
                                            {(b.checkIn || b.checkOut) && (
                                                <p className="font-mono text-mono-xs text-on-surface-subtle mt-0.5 tabular-nums">
                                                    {`${b.checkIn || '---'} → ${b.checkOut || '---'}`}
                                                </p>
                                            )}
                                            {isHeld && b.holdExpiresAt && (
                                                <p className="inline-flex items-center gap-1.5 font-mono text-mono-xs text-status-info-text mt-1 tabular-nums">
                                                    <Clock size={13} weight="regular" aria-hidden="true" />
                                                    <span>{`Hết hạn giữ chỗ: ${formatHoldExpiry(b.holdExpiresAt)}`}</span>
                                                </p>
                                            )}
                                            {isPendingPayment && (
                                                <p className="inline-flex items-center gap-1.5 font-body text-[12px] leading-[16px] text-status-pending-text mt-1">
                                                    <Clock size={13} weight="regular" className="shrink-0" aria-hidden="true" />
                                                    <span>Đang chờ lễ tân xác nhận giao dịch VietQR</span>
                                                </p>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-hairline">
                                            <div className="flex flex-col gap-0.5 min-w-0">
                                                <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                                    Tổng tiền
                                                </span>
                                                <span className="font-mono text-[13px] leading-[18px] font-medium text-on-surface tabular-nums truncate">
                                                    {formatVND(b.totalAmount)}
                                                </span>
                                            </div>
                                            <div className="flex flex-col gap-0.5 min-w-0">
                                                <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                                    Đã cọc
                                                </span>
                                                <span className="font-mono text-[13px] leading-[18px] font-medium text-primary tabular-nums truncate">
                                                    {formatVND(paidAmt)}
                                                </span>
                                                {isPendingDeposit ? (
                                                    <span className="font-mono text-[11px] leading-[14px] text-status-pending-text tabular-nums truncate">
                                                        {`Chờ duyệt: ${formatVND(depositAmt)}`}
                                                    </span>
                                                ) : isNoDeposit ? (
                                                    <span className="font-mono text-[11px] leading-[14px] text-on-surface-subtle truncate">
                                                        Không cọc
                                                    </span>
                                                ) : null}
                                            </div>
                                            <div className="flex flex-col gap-0.5 min-w-0">
                                                <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                                    Còn lại
                                                </span>
                                                <span
                                                    className={[
                                                        'font-mono text-[13px] leading-[18px] font-semibold tabular-nums truncate',
                                                        remaining > 0
                                                            ? 'text-status-occupied-text'
                                                            : 'text-on-surface-subtle',
                                                    ].join(' ')}
                                                >
                                                    {formatVND(b.remainingAmount)}
                                                </span>
                                            </div>
                                        </div>

                                        {isHeld && (
                                            <div className="pt-3 border-t border-hairline grid grid-cols-2 gap-2">
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    fullWidth
                                                    disabled={isHoldCancelling}
                                                    onClick={() => onResumeQrPayment?.(b)}
                                                    leftIcon={<QrCode size={15} weight="regular" aria-hidden="true" />}
                                                >
                                                    Quét QR ngay
                                                </Button>
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    fullWidth
                                                    loading={isHoldCancelling}
                                                    onClick={() => handleCancelHold(b.id)}
                                                >
                                                    Hủy giữ chỗ
                                                </Button>
                                            </div>
                                        )}

                                        {canCancelBooking && (
                                            <div className="pt-3 border-t border-hairline">
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    fullWidth
                                                    onClick={() => setCancelTarget(b)}
                                                    leftIcon={<XCircle size={15} weight="regular" aria-hidden="true" />}
                                                >
                                                    Hủy đơn
                                                </Button>
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    </>
                )}
            </ModalShell>

            <ConfirmDialog
                isOpen={Boolean(cancelTarget)}
                onClose={() => !isCancellingConfirm && setCancelTarget(null)}
                onCancel={() => setCancelTarget(null)}
                onConfirm={handleConfirmCancelBooking}
                isLoading={isCancellingConfirm}
                tone="danger"
                title="Xác nhận hủy đơn đặt phòng"
                description={
                    cancelTarget
                        ? `Quý khách có chắc muốn hủy đơn ${cancelTarget.id} (Phòng ${cancelTarget.roomId} · ${cancelTarget.roomName})? Lịch phòng sẽ được mở lại ngay lập tức.`
                        : ''
                }
                confirmLabel="Xác nhận hủy đơn"
                cancelLabel="Giữ lại đơn"
            />
        </>
    );
}
