import React from 'react';
import { Clock, Phone, QrCode, User, XCircle } from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { formatDateVi, formatHoldExpiry } from '../../../utils/dateUtils.js';
import { Button, StatusPill } from '../../../components/ui/index.js';
import { getBookingDisplayState } from './bookingDisplayUtils.js';

export function MyBookingsTable({ bookings, onResumeQrPayment, onRequestCancel }) {
    return (
        <div className="hidden lg:block border border-hairline rounded-card overflow-hidden bg-surface">
            <div
                tabIndex={0}
                role="region"
                aria-label="Danh sách đơn đặt phòng"
                className="overflow-x-auto"
            >
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-surface-recessed border-b border-hairline">
                            <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted whitespace-nowrap">
                                Mã đơn
                            </th>
                            <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                Phòng &amp; Lưu trú
                            </th>
                            <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right whitespace-nowrap">
                                Tổng tiền
                            </th>
                            <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right whitespace-nowrap">
                                Đã cọc / Còn lại
                            </th>
                            <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted whitespace-nowrap">
                                Trạng thái
                            </th>
                            <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right whitespace-nowrap">
                                Thao tác
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                        {bookings.map((b) => {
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
                            } = getBookingDisplayState(b);

                            return (
                                <tr
                                    key={b.id}
                                    className="hover:bg-canvas/70 transition-colors"
                                >
                                    <td className="px-3 py-3 font-mono text-[13px] leading-[18px] font-semibold text-on-surface whitespace-nowrap align-top">
                                        {b.id}
                                    </td>
                                    <td className="px-3 py-3 align-top min-w-[230px]">
                                        <div className="font-body text-body-sm font-medium text-on-surface leading-[20px]">
                                            {`Phòng ${b.roomId} · ${b.roomName}`}
                                        </div>
                                        {(b.checkIn || b.checkOut) && (
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-mono-xs text-on-surface-subtle mt-0.5 tabular-nums">
                                                <span>{`${formatDateVi(b.checkIn)} → ${formatDateVi(b.checkOut)}`}</span>
                                                {nights && (
                                                    <span className="px-1.5 py-0.5 rounded-[5px] bg-surface-recessed border border-hairline text-on-surface-muted font-semibold">
                                                        {`${nights} đêm`}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                        {(b.customerName || b.phone) && (
                                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[12px] leading-[16px] text-on-surface-muted">
                                                {b.customerName && (
                                                    <span className="inline-flex items-center gap-1 min-w-0">
                                                        <User size={12} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                                                        <span className="font-body break-words">{b.customerName}</span>
                                                    </span>
                                                )}
                                                {b.phone && (
                                                    <span className="inline-flex items-center gap-1 font-mono text-mono-xs tabular-nums whitespace-nowrap">
                                                        <Phone size={12} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                                                        <span>{b.phone}</span>
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-3 py-3 font-mono text-[13px] leading-[18px] font-medium text-on-surface text-right tabular-nums whitespace-nowrap align-top">
                                        {formatVND(b.totalAmount)}
                                    </td>
                                    <td className="px-3 py-3 text-right whitespace-nowrap align-top">
                                        <div className="font-mono text-[13px] leading-[18px] font-medium text-primary tabular-nums">
                                            {`Đã cọc: ${formatVND(paidAmt)}`}
                                        </div>
                                        {pendingDepositLabel ? (
                                            <div className={`font-mono text-[11px] leading-[15px] tabular-nums mt-0.5 ${pendingDepositToneClass}`}>
                                                {pendingDepositLabel}
                                            </div>
                                        ) : isNoDeposit ? (
                                            <div className="font-mono text-[11px] leading-[15px] text-on-surface-subtle mt-0.5">
                                                Không cọc
                                            </div>
                                        ) : null}
                                        <div
                                            className={[
                                                'font-mono text-[12px] leading-[16px] font-semibold tabular-nums mt-1',
                                                remaining > 0 ? 'text-status-occupied-text' : 'text-on-surface-subtle',
                                            ].join(' ')}
                                        >
                                            {`Còn lại: ${formatVND(b.remainingAmount)}`}
                                        </div>
                                    </td>
                                    <td className="px-3 py-3 align-top">
                                        <div className="flex flex-col items-start gap-1 max-w-[175px]">
                                            <StatusPill status={b.status} size="sm" />
                                            {isHeld && b.holdExpiresAt && (
                                                <span className="inline-flex items-start gap-1 font-mono text-mono-xs text-status-info-text tabular-nums leading-[15px]">
                                                    <Clock size={12} weight="regular" className="shrink-0 mt-[1.5px]" aria-hidden="true" />
                                                    <span>{`Hết hạn: ${formatHoldExpiry(b.holdExpiresAt, { includeSeconds: true })}`}</span>
                                                </span>
                                            )}
                                            {isPendingPayment && (
                                                <span className="inline-flex items-start gap-1 font-body text-[11px] leading-[15px] text-status-pending-text whitespace-normal">
                                                    <Clock size={12} weight="regular" className="shrink-0 mt-[1.5px]" aria-hidden="true" />
                                                    <span>Chờ lễ tân xác nhận VietQR</span>
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-3 py-3 text-right align-top">
                                        {isHeld ? (
                                            <div className="inline-flex flex-col items-stretch gap-1.5 min-w-[132px]">
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => onResumeQrPayment?.(b)}
                                                    leftIcon={<QrCode size={14} weight="regular" aria-hidden="true" />}
                                                    className="px-2.5 whitespace-nowrap"
                                                >
                                                    Quét QR ngay
                                                </Button>
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    onClick={() => onRequestCancel?.(b)}
                                                    className="px-2.5 whitespace-nowrap"
                                                >
                                                    Hủy giữ chỗ
                                                </Button>
                                            </div>
                                        ) : canCancelBooking ? (
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={() => onRequestCancel?.(b)}
                                                leftIcon={<XCircle size={14} weight="regular" aria-hidden="true" />}
                                                className="px-2.5 whitespace-nowrap"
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
    );
}
