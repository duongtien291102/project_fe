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
import { useI18n } from '../../../i18n/I18nContext.jsx';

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
            totalGrossCollected: Number(financialSummary.totalGrossCollected ?? financialSummary.totalCollected ?? 0),
            totalRefunded: Number(financialSummary.totalRefunded) || 0,
            pendingRefundAmount: Number(financialSummary.pendingRefundAmount) || 0,
            pendingRefundCount: Number(financialSummary.pendingRefundCount) || 0,
            totalPenaltyRevenue: Number(financialSummary.totalPenaltyRevenue) || 0,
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

    const isOutflow = (t) =>
        String(t?.direction || '').toUpperCase() === 'OUT' ||
        String(t?.category || '').toUpperCase() === 'REFUND';
    const grossCollected = confirmedTxs.filter((t) => !isOutflow(t)).reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
    const totalRefunded = confirmedTxs.filter(isOutflow).reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

    return {
        totalCollected: grossCollected - totalRefunded,
        totalGrossCollected: grossCollected,
        totalRefunded,
        pendingRefundAmount: 0,
        pendingRefundCount: 0,
        totalPenaltyRevenue: 0,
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
    const { dateLocaleTag, tx } = useI18n();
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
                            <strong>{tx('Cảnh báo dữ liệu chưa đầy đủ:', 'Partial data warning:')}</strong>{' '}
                            {tx(
                                'Không thể tải đầy đủ dữ liệu sổ quỹ từ máy chủ. Danh sách và tổng hợp hiển thị hiện đang ở chế độ tạm thời, vui lòng thử tải lại.',
                                'Unable to load the full ledger from the server. Displayed totals and rows are temporarily cached—please retry.'
                            )}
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
                        {tx('Thử tải lại', 'Retry')}
                    </Button>
                </div>
            )}

            {/* 5-Column Architectural KPI Strip */}
            <section
                aria-label={tx('Chỉ số sổ quỹ thu chi', 'Financial ledger metrics')}
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-px bg-hairline border border-hairline rounded-card overflow-hidden"
            >
                <div className="sm:col-span-2 xl:col-span-1 bg-surface p-4 border-t-2 border-t-primary flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            {tx('Tổng thực thu', 'Total collected')}
                        </p>
                        <Vault size={15} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-primary tabular-nums whitespace-nowrap">
                        {formatVND(kpi.totalCollected)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        {tx('Thuần ({n} GD)', 'Net ({n} tx)', {
                            n: kpi.approvedTxCount.toLocaleString(dateLocaleTag),
                        })}
                        {kpi.totalRefunded > 0 ? ` · ${tx('Hoàn', 'Refunded')}: -${formatVND(kpi.totalRefunded)}` : ''}
                        {kpi.pendingRefundAmount > 0 ? ` · ${tx('Chờ hoàn', 'Pending refund')}: ${formatVND(kpi.pendingRefundAmount)}` : ''}
                        {kpi.otherChannelTotal > 0 ? ` · ${tx('Khác', 'Other')}: ${formatVND(kpi.otherChannelTotal)}` : ''}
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
                            {tx('{n} đã duyệt', '{n} verified', { n: kpi.vietQrApprovedCount.toLocaleString(dateLocaleTag) })}
                        </span>
                        {pendingVietQrDisplayCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {tx('{n} chờ duyệt', '{n} pending', { n: pendingVietQrDisplayCount })}
                            </span>
                        )}
                    </div>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-on-surface-muted flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            {tx('Tiền mặt tại quầy', 'Cash at front desk')}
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
                        {tx('{n} lần thu tiền mặt', '{n} cash payments', { n: kpi.cashApprovedCount.toLocaleString(dateLocaleTag) })}
                    </p>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-on-surface flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            {tx('Thẻ POS / Tín dụng', 'POS / Credit Card')}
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
                            {tx('{n} lần quẹt thẻ POS', '{n} card payments', { n: kpi.cardApprovedCount.toLocaleString(dateLocaleTag) })}
                        </span>
                        {kpi.cardPendingCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {tx('{n} chờ duyệt', '{n} pending', { n: kpi.cardPendingCount })}
                            </span>
                        )}
                    </div>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-status-pending-dot flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            {tx('Tiền cọc đang giữ', 'Deposits held')}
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
                            {tx('Sẽ trừ khi khách trả phòng', 'Applied at checkout')}
                        </span>
                        {kpi.pendingDepositConfirmationCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {tx('{n} đơn chờ xác nhận cọc', '{n} pending deposits', { n: kpi.pendingDepositConfirmationCount })}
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
                            {tx('Có ', 'There are ')}
                            <strong className="font-mono tabular-nums">{kpi.pendingTxCount}</strong>{' '}
                            {tx('giao dịch đang chờ kế toán / lễ tân xác nhận đã nhận tiền', 'transactions awaiting payment verification')}
                            {kpi.pendingDepositConfirmationCount > 0
                                ? ` (${tx('{n} đơn chờ xác nhận cọc', '{n} bookings awaiting deposit', { n: kpi.pendingDepositConfirmationCount })}).`
                                : '.'}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onFilterPending}
                        className="min-h-[44px] px-4 py-2 rounded-control border border-primary/30 bg-surface hover:bg-primary-soft inline-flex items-center justify-center font-label text-label-md font-medium text-primary cursor-pointer whitespace-nowrap transition-colors duration-150 w-full sm:w-auto"
                    >
                        {tx('Lọc giao dịch chờ duyệt', 'Filter pending')}
                    </button>
                </div>
            )}
        </>
    );
}
