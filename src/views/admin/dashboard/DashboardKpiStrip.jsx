/**
 * Các dải chỉ số KPI tài chính, banner cảnh báo fallback và thẻ chỉ số phòng nhanh của Dashboard.
 */

import React from 'react';
import {
    ArrowsClockwise,
    Buildings,
    ClockCountdown,
    DoorOpen,
    TrendUp,
    UserCheck,
    Wallet,
    WarningCircle,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { getDefaultBaselineYears } from '../../../models/RevenueModel.js';
import { Button } from '../../../components/ui/index.js';
import { extractYearFromValue } from './exportDashboardExcel.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { getLocale, tr } from '../../../i18n/localeStore.js';

export function resolveAvailableYears(rawMonthlySource, transactions, bookings) {
    const yearSet = new Set(getDefaultBaselineYears());
    (Array.isArray(rawMonthlySource) ? rawMonthlySource : []).forEach((item) => {
        const y = Number(item?.year);
        if (Number.isInteger(y) && y >= 1900 && y <= 2200) yearSet.add(y);
    });
    (Array.isArray(transactions) ? transactions : []).forEach((tx) => {
        const y = Number(tx?.year) || extractYearFromValue(tx?.date) || extractYearFromValue(tx?.createdAtInstant);
        if (Number.isInteger(y) && y >= 1900 && y <= 2200) yearSet.add(y);
    });
    (Array.isArray(bookings) ? bookings : []).forEach((b) => {
        if (!b || b.status === 'Đã hủy' || b.status === 'Hết hạn giữ chỗ') return;
        const ciY = extractYearFromValue(b.checkIn);
        const coY = extractYearFromValue(b.checkOut);
        if (ciY) yearSet.add(ciY);
        if (coY) yearSet.add(coY);
    });
    return Array.from(yearSet).sort((a, b) => a - b);
}

export function computeYoyGrowthText({
    yearFilter,
    filteredByYear,
    availableYears,
    focusYear,
    prevFocusYear,
    firstYear,
    yearSpanCount,
    locale = getLocale(),
}) {
    if (yearFilter !== 'ALL') {
        const currTotal = filteredByYear[focusYear] || 0;
        const prevTotal = filteredByYear[prevFocusYear] || 0;
        if (!availableYears.includes(prevFocusYear)) {
            return currTotal > 0
                ? tr('Năm Cơ Sở', 'Base Year', null, locale)
                : tr('Chưa có dữ liệu {y}', 'No data for {y}', { y: focusYear }, locale);
        }
        if (prevTotal <= 0) {
            return currTotal > 0
                ? tr('Dữ liệu thực tế {y}', 'Actuals {y}', { y: focusYear }, locale)
                : tr('Chưa có dữ liệu so sánh', 'No prior comparison', null, locale);
        }
        const pct = (((currTotal - prevTotal) / prevTotal) * 100).toFixed(1);
        return `${Number(pct) >= 0 ? '+' : ''}${pct}% vs ${prevFocusYear}`;
    }
    const firstTotal = filteredByYear[firstYear] || 0;
    const latestTotal = filteredByYear[focusYear] || 0;
    if (firstTotal > 0 && focusYear !== firstYear) {
        const pct = (((latestTotal - firstTotal) / firstTotal) * 100).toFixed(1);
        return tr('{pct}% Lũy Kế', '{pct}% Cumulative', { pct: `${Number(pct) >= 0 ? '+' : ''}${pct}` }, locale);
    }
    return tr('Tổng Hợp {count} Năm', '{count}-Year Summary', { count: yearSpanCount }, locale);
}

export function DashboardFallbackBanner({
    showFallbackWarning,
    hasRetryFn,
    isRetryingSummary,
    onRetrySummary,
}) {
    const { tx } = useI18n();
    if (!showFallbackWarning) return null;

    return (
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
                        'Không thể tải số liệu tổng hợp doanh thu từ máy chủ. Thông tin hiển thị hiện đang tạm tính từ dữ liệu sẵn có và có thể chưa hoàn chỉnh.',
                        'Unable to fetch the server revenue summary. Figures below are estimated from cached records and may be incomplete.'
                    )}
                </div>
            </div>
            {hasRetryFn && (
                <Button
                    variant="secondary"
                    size="sm"
                    loading={isRetryingSummary}
                    leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                    onClick={onRetrySummary}
                    className="w-full sm:w-auto shrink-0"
                >
                    {tx('Thử tải lại', 'Retry')}
                </Button>
            )}
        </div>
    );
}

export default function DashboardKpiStrip({
    canViewRev,
    canViewKpi,
    totalRev,
    totalRoomRev,
    totalServiceRev,
    totalDeposit,
    totalNights,
    avgOcc,
    adr,
    revPar,
    settled,
    yoyGrowthText,
}) {
    const { dateLocaleTag, tx } = useI18n();
    if (!canViewRev && !canViewKpi) return null;

    const kpiStripCols =
        canViewRev && canViewKpi
            ? 'grid-cols-1 md:grid-cols-5'
            : canViewRev
                ? 'grid-cols-1 md:grid-cols-4'
                : 'grid-cols-1';

    return (
        <section
            aria-label={tx('Chỉ số tài chính trọng yếu', 'Key financial metrics')}
            className={`bg-surface border border-hairline rounded-card grid ${kpiStripCols} divide-y md:divide-y-0 md:divide-x divide-hairline overflow-hidden`}
        >
            {canViewRev && (
                <div className="p-4 xl:p-5 border-t-2 border-primary flex flex-col justify-between gap-2 min-w-0">
                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                        {tx('Tổng doanh thu thuần', 'Total net revenue')}
                    </p>
                    <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] font-semibold text-primary tabular-nums whitespace-nowrap">
                        {formatVND(totalRev)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-soft text-primary font-mono text-[11px] font-medium tabular-nums">
                            <TrendUp size={12} weight="bold" aria-hidden="true" />
                            {yoyGrowthText}
                        </span>
                        <span className="font-mono text-mono-xs text-on-surface-subtle">
                            {tx('Lũy kế bộ lọc', 'Filtered total')}
                        </span>
                    </div>
                </div>
            )}

            {canViewRev && (
                <div className="p-4 xl:p-5 flex flex-col justify-between gap-2 min-w-0">
                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                        {tx('Tiền phòng vs Dịch vụ', 'Room vs Services')}
                    </p>
                    <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                        {formatVND(totalRoomRev)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        {tx('Dịch vụ & Minibar:', 'Services & Minibar:')} {formatVND(totalServiceRev)} (
                        {Math.round((totalServiceRev / (totalRev || 1)) * 100)}%)
                    </p>
                </div>
            )}

            {canViewKpi && (
                <div className="p-4 xl:p-5 flex flex-col justify-between gap-2 min-w-0">
                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                        {tx('Số đêm phòng & Lấp đầy', 'Room nights & Occupancy')}
                    </p>
                    <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                        {tx('{n} đêm', '{n} nights', { n: totalNights.toLocaleString(dateLocaleTag) })}
                    </p>
                    <p className="font-mono text-mono-xs text-status-available-text tabular-nums">
                        {tx('Tỷ lệ lấp đầy TB: {pct}%', 'Avg occupancy: {pct}%', { pct: avgOcc })}
                    </p>
                </div>
            )}

            {canViewRev && (
                <div className="p-4 xl:p-5 flex flex-col justify-between gap-2 min-w-0">
                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                        {tx('Chỉ số ADR & RevPAR', 'ADR & RevPAR')}
                    </p>
                    <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                        {formatVND(adr)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums whitespace-nowrap">
                        RevPAR: {formatVND(revPar)} / {tx('phòng', 'room')}
                    </p>
                </div>
            )}

            {canViewRev && (
                <div className="p-4 xl:p-5 flex flex-col justify-between gap-2 min-w-0">
                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                        {tx('Dòng tiền cọc & Thực thu', 'Deposits & Collected')}
                    </p>
                    <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                        {formatVND(totalDeposit)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums whitespace-nowrap">
                        {tx('Thực thu:', 'Collected:')} {formatVND(settled)}
                    </p>
                </div>
            )}
        </section>
    );
}

export function DashboardQuickRoomKpis({
    canViewRev,
    canViewKpi,
    canManageFinances,
    pendingDepositConfirmationCount,
    pendingTransactionCount,
    totalRooms,
    availableRooms,
    reservedRooms,
    occupiedRooms,
    occRate,
    totalCollected,
    totalDepositHolding,
    onNavigateTab,
}) {
    const { tx } = useI18n();
    const quickRoomCols =
        canViewKpi && canViewRev
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : canViewKpi
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-1';

    return (
        <>
            {/* Đối soát đơn chờ xác nhận cọc từ financialSummary */}
            {canViewRev && (pendingDepositConfirmationCount > 0 || pendingTransactionCount > 0) && (
                <div className="bg-status-pending-bg/60 border border-hairline rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <ClockCountdown
                            size={20}
                            weight="regular"
                            className="text-status-pending-text shrink-0"
                            aria-hidden="true"
                        />
                        <span className="font-body text-body-sm text-on-surface">
                            {tx('Đối soát: có ', 'Reconciliation: ')}
                            <strong className="font-mono tabular-nums">{pendingDepositConfirmationCount}</strong>{' '}
                            {tx('đơn chờ xác nhận cọc và ', 'bookings awaiting deposit verification and ')}
                            <strong className="font-mono tabular-nums">{pendingTransactionCount}</strong>{' '}
                            {tx('giao dịch chờ duyệt trên sổ cái.', 'pending ledger transactions.')}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() =>
                            onNavigateTab?.(canManageFinances ? 'financial-ledger' : 'bookings-management')
                        }
                        className="min-h-[44px] px-4 py-2 rounded-control border border-primary/30 bg-surface hover:bg-primary-soft inline-flex items-center justify-center font-label text-label-md font-medium text-primary cursor-pointer whitespace-nowrap transition-colors duration-150 w-full sm:w-auto"
                    >
                        {canManageFinances
                            ? tx('Mở Sổ quỹ đối soát', 'Open Ledger')
                            : tx('Xem đơn đặt phòng', 'View Bookings')}
                    </button>
                </div>
            )}

            {/* 4 chỉ số phòng nhanh */}
            {(canViewKpi || canViewRev) && (
                <section
                    aria-label={tx('Chỉ số vận hành phòng hiện tại', 'Current room operations')}
                    className={`bg-surface border border-hairline rounded-card grid ${quickRoomCols} divide-y sm:divide-y-0 sm:divide-x divide-hairline overflow-hidden`}
                >
                    {canViewKpi && (
                        <>
                            <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        {tx('Tổng số phòng', 'Total rooms')}
                                    </p>
                                    <p className="font-mono text-title-md text-on-surface font-semibold tabular-nums mt-1">
                                        {totalRooms}
                                    </p>
                                    <p className="font-body text-[12px] text-on-surface-muted mt-1">
                                        {tx('Hệ thống phòng lưu trú', 'Total room inventory')}
                                    </p>
                                </div>
                                <span className="w-10 h-10 rounded-control bg-status-info-bg text-status-info-text flex items-center justify-center shrink-0">
                                    <Buildings size={20} weight="regular" aria-hidden="true" />
                                </span>
                            </div>

                            <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        {tx('Phòng đang trống', 'Available rooms')}
                                    </p>
                                    <p className="font-mono text-title-md text-status-available-text font-semibold tabular-nums mt-1">
                                        {availableRooms}
                                    </p>
                                    <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-1">
                                        {tx('{n} phòng chờ nhận', '{n} reserved', { n: reservedRooms })}
                                    </p>
                                </div>
                                <span className="w-10 h-10 rounded-control bg-status-available-bg text-status-available-text flex items-center justify-center shrink-0">
                                    <DoorOpen size={20} weight="regular" aria-hidden="true" />
                                </span>
                            </div>

                            <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        {tx('Phòng đang thuê', 'Occupied rooms')}
                                    </p>
                                    <p className="font-mono text-title-md text-status-occupied-text font-semibold tabular-nums mt-1">
                                        {occupiedRooms}
                                    </p>
                                    <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-1">
                                        {tx('Tỷ lệ lấp đầy: {pct}%', 'Occupancy: {pct}%', { pct: occRate })}
                                    </p>
                                </div>
                                <span className="w-10 h-10 rounded-control bg-status-occupied-bg text-status-occupied-text flex items-center justify-center shrink-0">
                                    <UserCheck size={20} weight="regular" aria-hidden="true" />
                                </span>
                            </div>
                        </>
                    )}

                    {canViewRev && (
                        <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                    {tx('Thực thu tiền về', 'Net cash collected')}
                                </p>
                                <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] text-primary font-semibold tabular-nums mt-1 whitespace-nowrap">
                                    {formatVND(totalCollected)}
                                </p>
                                <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-1 whitespace-nowrap">
                                    {tx('Cọc đang giữ:', 'Deposits held:')} {formatVND(totalDepositHolding)}
                                </p>
                                {(pendingDepositConfirmationCount > 0 || pendingTransactionCount > 0) && (
                                    <p className="font-mono text-[11px] text-status-pending-text tabular-nums mt-1">
                                        {tx('{b} đơn chờ xác nhận cọc · {t} GD chờ duyệt', '{b} pending deposits · {t} pending tx', {
                                            b: pendingDepositConfirmationCount,
                                            t: pendingTransactionCount,
                                        })}
                                    </p>
                                )}
                            </div>
                            <span className="w-10 h-10 rounded-control bg-primary-soft text-primary flex items-center justify-center shrink-0">
                                <Wallet size={20} weight="regular" aria-hidden="true" />
                            </span>
                        </div>
                    )}
                </section>
            )}
        </>
    );
}
