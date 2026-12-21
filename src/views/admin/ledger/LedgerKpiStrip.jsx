/**
 * Tính toán và hiển thị dải chỉ số KPI sổ quỹ thu chi, banner cảnh báo fallback
 * và callout nhắc duyệt giao dịch VietQR chờ xác nhận.
 */

import React from 'react';
import {
    ArrowsClockwise,
    ClockCountdown,
    CreditCard,
    Money,
    QrCode,
    Vault,
    Wallet,
    WarningCircle,
} from '@phosphor-icons/react';
import { formatVND, isConfirmedTransaction } from '../../../models/TransactionModel.js';
import { Button } from '../../../components/ui/index.js';

export function isCardMethod(method) {
    return method === 'Thẻ tín dụng' || method === 'Thẻ POS' || method === 'POS';
}

export function computeLedgerKpi(financialSummary, transactions = [], bookings = []) {
    if (financialSummary) {
        const channels = financialSummary.channels || {};
        const vietQrChannel = channels['VietQR'] || {};
        const cashChannel = channels['Tiền mặt'] || {};
        const cardChannel = channels['Thẻ tín dụng'] || {};
        const otherChannel = channels['Khác'] || {};

        return {
            totalCollected: Number(financialSummary.totalCollected) || 0,
            approvedTxCount: Number(financialSummary.approvedTransactionCount) || 0,
            vietQrTotal: Number(vietQrChannel.totalAmount ?? financialSummary.vietQrTotal ?? 0),
            vietQrApprovedCount: Number(vietQrChannel.approvedCount) || 0,
            pendingVietQrCount: Number(
                vietQrChannel.pendingCount ?? financialSummary.pendingVietQrCount ?? 0
            ),
            cashTotal: Number(cashChannel.totalAmount ?? financialSummary.cashTotal ?? 0),
            cashApprovedCount: Number(cashChannel.approvedCount) || 0,
            cardTotal: Number(cardChannel.totalAmount ?? financialSummary.cardTotal ?? 0),
            cardApprovedCount: Number(cardChannel.approvedCount) || 0,
            cardPendingCount: Number(cardChannel.pendingCount) || 0,
            otherChannelTotal: Number(
                otherChannel.totalAmount ?? financialSummary.otherChannelTotal ?? 0
            ),
            totalDepositHolding: Number(financialSummary.totalDepositHolding) || 0,
            pendingTxCount: Number(financialSummary.pendingTransactionCount) || 0,
            pendingDepositConfirmationCount:
                Number(financialSummary.pendingDepositConfirmationCount) || 0,
        };
    }

    const confirmedTxs = transactions.filter(isConfirmedTransaction);
    const pendingTxs = transactions.filter((t) => t.status === 'Chờ xác nhận');
    const vietQrTxs = confirmedTxs.filter((t) => t.method === 'VietQR');
    const cashTxs = confirmedTxs.filter((t) => t.method === 'Tiền mặt');
    const cardTxs = confirmedTxs.filter((t) => isCardMethod(t.method));
    const otherTxs = confirmedTxs.filter(
        (t) => t.method !== 'VietQR' && t.method !== 'Tiền mặt' && !isCardMethod(t.method)
    );
    const cardPendingCount = pendingTxs.filter((t) => isCardMethod(t.method)).length;
    const totalDepositHolding = bookings
        .filter(
            (b) =>
                b.status === 'Chờ check-in' ||
                b.status === 'Chờ xác nhận thanh toán' ||
                b.status === 'Đã check-in'
        )
        .reduce(
            (sum, b) =>
                sum +
                (b.paidAmount !== undefined && b.paidAmount !== null ? Number(b.paidAmount) : 0),
            0
        );

    return {
        totalCollected: confirmedTxs.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0),
        approvedTxCount: confirmedTxs.length,
        vietQrTotal: vietQrTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
        vietQrApprovedCount: vietQrTxs.length,
        pendingVietQrCount: pendingTxs.filter((t) => t.method === 'VietQR').length,
        cashTotal: cashTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
        cashApprovedCount: cashTxs.length,
        cardTotal: cardTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
        cardApprovedCount: cardTxs.length,
        cardPendingCount,
        otherChannelTotal: otherTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
        totalDepositHolding,
        pendingTxCount: pendingTxs.length,
        pendingDepositConfirmationCount: bookings.filter(
            (b) => b.status === 'Chờ xác nhận thanh toán'
        ).length,
    };
}

export default function LedgerKpiStrip({
    kpi,
    statusFilter,
    showFallbackWarning,
    isRetryingServer,
    onRetryServer,
    onFilterPending,
}) {
    const pendingVietQrDisplayCount =
        kpi.pendingVietQrCount > 0 ? kpi.pendingVietQrCount : kpi.pendingTxCount;

    return (
        <>
            {showFallbackWarning && (
                <div
                    role="alert"
                    className="bg-status-pending-bg/70 border border-status-pending-dot/40 rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <WarningCircle
                            size={20}
                            weight="fill"
                            className="text-status-pending-text shrink-0 mt-0.5"
                            aria-hidden="true"
                        />
                        <div className="font-body text-body-sm text-on-surface">
                            <strong>Cảnh báo dữ liệu chưa đầy đủ:</strong> Không thể tải đầy đủ dữ liệu sổ quỹ từ máy chủ. Danh sách và tổng hợp hiển thị hiện đang ở chế độ tạm thời, vui lòng thử tải lại.
                        </div>
                    </div>
                    <Button
                        variant="secondary"
                        size="sm"
                        loading={isRetryingServer}
                        leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                        onClick={onRetryServer}
                        className="w-full sm:w-auto shrink-0"
                    >
                        Thử tải lại
                    </Button>
                </div>
            )}

            {/* 5-Column Architectural KPI Strip */}
            <section
                aria-label="Chỉ số sổ quỹ thu chi"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-px bg-hairline border border-hairline rounded-card overflow-hidden"
            >
                <div className="sm:col-span-2 xl:col-span-1 bg-surface p-4 border-t-2 border-t-primary flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tổng thực thu
                        </p>
                        <Vault size={15} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-primary tabular-nums whitespace-nowrap">
                        {formatVND(kpi.totalCollected)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        Bao gồm cọc &amp; quyết toán ({kpi.approvedTxCount.toLocaleString('vi-VN')} GD)
                        {kpi.otherChannelTotal > 0 ? ` · Khác: ${formatVND(kpi.otherChannelTotal)}` : ''}
                    </p>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-status-info-dot flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            VietQR NAPAS 24/7
                        </p>
                        <QrCode
                            size={15}
                            weight="regular"
                            className="text-status-info-text shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-status-info-text tabular-nums whitespace-nowrap">
                        {formatVND(kpi.vietQrTotal)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                            {kpi.vietQrApprovedCount.toLocaleString('vi-VN')} đã duyệt
                        </span>
                        {pendingVietQrDisplayCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {pendingVietQrDisplayCount} chờ duyệt
                            </span>
                        )}
                    </div>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-on-surface-muted flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tiền mặt tại quầy
                        </p>
                        <Money
                            size={15}
                            weight="regular"
                            className="text-on-surface-muted shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                        {formatVND(kpi.cashTotal)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        {kpi.cashApprovedCount.toLocaleString('vi-VN')} lần thu tiền mặt
                    </p>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-on-surface flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Thẻ POS / Tín dụng
                        </p>
                        <CreditCard
                            size={15}
                            weight="regular"
                            className="text-on-surface shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                        {formatVND(kpi.cardTotal)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                            {kpi.cardApprovedCount.toLocaleString('vi-VN')} lần quẹt thẻ POS
                        </span>
                        {kpi.cardPendingCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {kpi.cardPendingCount} chờ duyệt
                            </span>
                        )}
                    </div>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-status-pending-dot flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tiền cọc đang giữ
                        </p>
                        <Wallet
                            size={15}
                            weight="regular"
                            className="text-status-pending-text shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-status-pending-text tabular-nums whitespace-nowrap">
                        {formatVND(kpi.totalDepositHolding)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-mono-xs text-on-surface-subtle">
                            Sẽ trừ khi khách trả phòng
                        </span>
                        {kpi.pendingDepositConfirmationCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {kpi.pendingDepositConfirmationCount} đơn chờ xác nhận cọc
                            </span>
                        )}
                    </div>
                </div>
            </section>

            {/* Pending VietQR Callout */}
            {kpi.pendingTxCount > 0 && statusFilter !== 'Chờ xác nhận' && (
                <div className="bg-status-pending-bg/60 border border-hairline rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <ClockCountdown
                            size={20}
                            weight="regular"
                            className="text-status-pending-text shrink-0"
                            aria-hidden="true"
                        />
                        <span className="font-body text-body-sm text-on-surface">
                            Có <strong className="font-mono tabular-nums">{kpi.pendingTxCount}</strong>{' '}
                            giao dịch đang chờ kế toán / lễ tân xác nhận đã nhận tiền
                            {kpi.pendingDepositConfirmationCount > 0
                                ? ` (${kpi.pendingDepositConfirmationCount} đơn chờ xác nhận cọc).`
                                : '.'}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onFilterPending}
                        className="min-h-[44px] px-4 py-2 rounded-control border border-primary/30 bg-surface hover:bg-primary-soft inline-flex items-center justify-center font-label text-label-md font-medium text-primary cursor-pointer whitespace-nowrap transition-colors duration-150 w-full sm:w-auto"
                    >
                        Lọc giao dịch chờ duyệt
                    </button>
                </div>
            )}
        </>
    );
}
