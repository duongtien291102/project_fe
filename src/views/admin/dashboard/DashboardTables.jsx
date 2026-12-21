/**
 * Bảng ma trận đối chiếu doanh thu 12 tháng và bảng 5 đơn đặt phòng gần nhất trên Dashboard.
 */

import React from 'react';
import {
    ArrowDown,
    ArrowRight,
    ArrowUp,
    CalendarBlank,
    FileXls,
    Table,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { Button, EmptyState, StatusPill } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export function buildDashboardMatrix({
    availableYears,
    monthlyData,
    focusYear,
    prevFocusYear,
    targetMonths,
}) {
    const grandByYear = {};
    availableYears.forEach((y) => {
        grandByYear[y] = 0;
    });
    const matrixRows = [];

    for (let m = 1; m <= 12; m++) {
        const totals = {};
        availableYears.forEach((y) => {
            const cell = monthlyData.find((x) => x.year === y && x.month === m);
            const val = Number(cell?.total) || 0;
            totals[y] = val;
            grandByYear[y] += val;
        });
        const focusCell = monthlyData.find((x) => x.year === focusYear && x.month === m) || {
            total: 0,
            nights: 0,
            occ: 0,
            adr: 0,
        };
        const prevVal = totals[prevFocusYear] || 0;
        const growthVsPrev = prevVal > 0 ? (((focusCell.total - prevVal) / prevVal) * 100).toFixed(1) : 0;

        matrixRows.push({
            month: m,
            totals,
            growth: growthVsPrev,
            nights: focusCell.nights,
            occ: focusCell.occ,
            adr: focusCell.adr,
            isIncluded: targetMonths.includes(m),
        });
    }

    const grandPrevVal = grandByYear[prevFocusYear] || 0;
    const grandFocusVal = grandByYear[focusYear] || 0;
    const grandGrowth = grandPrevVal > 0 ? (((grandFocusVal - grandPrevVal) / grandPrevVal) * 100).toFixed(1) : 0;

    return { matrixRows, grandByYear, grandGrowth };
}

function renderGrowthBadge(growth) {
    const num = Number(growth);
    if (num > 0) {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-available-bg text-status-available-text font-mono text-[11px] font-medium tabular-nums">
                <ArrowUp size={11} weight="bold" aria-hidden="true" />
                +{growth}%
            </span>
        );
    }
    if (num < 0) {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-occupied-bg text-status-occupied-text font-mono text-[11px] font-medium tabular-nums">
                <ArrowDown size={11} weight="bold" aria-hidden="true" />
                {growth}%
            </span>
        );
    }
    return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-recessed text-on-surface-muted font-mono text-[11px] font-medium tabular-nums">
            {growth}%
        </span>
    );
}

export function DashboardMatrixTable({
    availableYears,
    focusYear,
    prevFocusYear,
    matrixRows,
    grandByYear,
    grandGrowth,
    grandNightsFocus,
    grandOccFocus,
    grandADR,
    onExportExcel,
}) {
    const { isEn, dateLocaleTag, tx } = useI18n();
    return (
        <section className="bg-surface border border-hairline rounded-card overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                    <Table size={20} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                        <h3 className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface">
                            {tx('Bảng ma trận doanh thu 12 tháng & tăng trưởng lũy kế', '12-Month Revenue Matrix & Cumulative Growth')}
                        </h3>
                        <p className="font-body text-[13px] text-on-surface-muted mt-0.5">
                            {tx(
                                'Đối soát chi tiết từng tháng qua các năm {years} và chỉ số vận hành ({focus})',
                                'Monthly comparison across {years} and operating metrics ({focus})',
                                { years: availableYears.join(', '), focus: focusYear }
                            )}
                        </p>
                    </div>
                </div>

                <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<FileXls size={16} weight="regular" aria-hidden="true" />}
                    onClick={() => onExportExcel?.('summary')}
                >
                    {tx('Xuất bảng Excel', 'Export Excel')}
                </Button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[960px]">
                    <thead>
                        <tr className="bg-surface-recessed border-b border-hairline">
                            <th className="sticky left-0 z-10 bg-surface-recessed border-r border-hairline px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                {tx('Tháng', 'Month')}
                            </th>
                            {availableYears.map((y) => (
                                <th
                                    key={y}
                                    className={`px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-right whitespace-nowrap ${
                                        y === focusYear ? 'text-primary' : 'text-on-surface-muted'
                                    }`}
                                >
                                    {tx('Doanh thu {y}', 'Revenue {y}', { y })}
                                </th>
                            ))}
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                {tx('Tăng trưởng {curr} vs {prev}', 'Growth {curr} vs {prev}', {
                                    curr: String(focusYear).slice(-2),
                                    prev: String(prevFocusYear).slice(-2),
                                })}
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                {tx('Đêm phòng ({y})', 'Room nights ({y})', { y: focusYear })}
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                {tx('Lấp đầy', 'Occupancy')}
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                {tx('Giá TB ADR ({y})', 'Avg ADR ({y})', { y: focusYear })}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                        {matrixRows.map((row) => {
                            const dimCls = row.isIncluded ? '' : 'opacity-45';
                            return (
                                <tr
                                    key={row.month}
                                    className="hover:bg-canvas transition-colors duration-150"
                                >
                                    <td className="sticky left-0 z-10 bg-surface border-r border-hairline px-4 py-3 font-label text-label-md font-semibold text-on-surface whitespace-nowrap">
                                        <span className={dimCls}>
                                            {isEn
                                                ? `Month ${row.month < 10 ? '0' + row.month : row.month}`
                                                : `Tháng ${row.month < 10 ? '0' + row.month : row.month}`}
                                        </span>
                                    </td>
                                    {availableYears.map((y) => (
                                        <td
                                            key={y}
                                            className={`px-4 py-3 font-mono text-mono-md tabular-nums text-right whitespace-nowrap ${
                                                y === focusYear
                                                    ? 'font-semibold text-primary'
                                                    : 'text-on-surface-muted'
                                            } ${dimCls}`}
                                        >
                                            {formatVND(row.totals[y] || 0)}
                                        </td>
                                    ))}
                                    <td className={`px-4 py-3 text-right whitespace-nowrap ${dimCls}`}>
                                        {renderGrowthBadge(row.growth)}
                                    </td>
                                    <td
                                        className={`px-4 py-3 font-mono text-mono-md text-on-surface-muted tabular-nums text-right whitespace-nowrap ${dimCls}`}
                                    >
                                        {tx('{n} đêm', '{n} nights', { n: row.nights.toLocaleString(dateLocaleTag) })}
                                    </td>
                                    <td
                                        className={`px-4 py-3 font-mono text-mono-md text-on-surface-muted tabular-nums text-right whitespace-nowrap ${dimCls}`}
                                    >
                                        {row.occ}%
                                    </td>
                                    <td
                                        className={`px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums text-right whitespace-nowrap ${dimCls}`}
                                    >
                                        {formatVND(row.adr)}
                                    </td>
                                </tr>
                            );
                        })}

                        <tr className="bg-surface-recessed border-t border-hairline font-semibold">
                            <td className="sticky left-0 z-10 bg-surface-recessed border-r border-hairline px-4 py-3.5 font-mono text-mono-xs uppercase tracking-wider text-on-surface whitespace-nowrap">
                                {tx('Tổng cộng cả năm', 'Full-year total')}
                            </td>
                            {availableYears.map((y) => (
                                <td
                                    key={y}
                                    className={`px-4 py-3.5 font-mono text-mono-md tabular-nums text-right whitespace-nowrap ${
                                        y === focusYear ? 'font-semibold text-primary' : 'text-on-surface'
                                    }`}
                                >
                                    {formatVND(grandByYear[y] || 0)}
                                </td>
                            ))}
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                {renderGrowthBadge(grandGrowth)}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-mono-md text-on-surface tabular-nums text-right whitespace-nowrap">
                                {tx('{n} đêm', '{n} nights', { n: grandNightsFocus.toLocaleString(dateLocaleTag) })}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-mono-md text-on-surface tabular-nums text-right whitespace-nowrap">
                                {grandOccFocus}%
                            </td>
                            <td className="px-4 py-3.5 font-mono text-mono-md text-on-surface tabular-nums text-right whitespace-nowrap">
                                {formatVND(grandADR)}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
    );
}

export function DashboardRecentBookingsTable({
    recentBookings = [],
    canViewRev,
    onNavigateTab,
}) {
    const { tx } = useI18n();
    return (
        <section className="bg-surface border border-hairline rounded-card overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface">
                    {tx('5 đơn đặt phòng gần nhất & đối soát CCCD', '5 Most Recent Bookings & ID Verification')}
                </h3>
                <Button
                    variant="secondary"
                    size="sm"
                    rightIcon={<ArrowRight size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => onNavigateTab('bookings-management')}
                >
                    {tx('Xem tất cả đơn đặt', 'View all bookings')}
                </Button>
            </div>

            {recentBookings.length === 0 ? (
                <EmptyState
                    compact
                    icon={CalendarBlank}
                    title={tx('Chưa có đơn đặt phòng nào', 'No bookings yet')}
                    description={tx('Đơn đặt phòng mới từ khách hàng hoặc lễ tân sẽ hiển thị tại đây theo thời gian thực.', 'New online and walk-in bookings will appear here in real time.')}
                    actionLabel={tx('Mở quản lý đặt phòng', 'Open bookings')}
                    onAction={() => onNavigateTab('bookings-management')}
                />
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[740px]">
                        <thead>
                            <tr className="bg-surface-recessed border-b border-hairline">
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    {tx('Mã đơn', 'Booking ID')}
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    {tx('Khách hàng & CCCD', 'Guest & ID')}
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    {tx('Phòng', 'Room')}
                                </th>
                                {canViewRev && (
                                    <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                        {tx('Tổng tiền', 'Total')}
                                    </th>
                                )}
                                {canViewRev && (
                                    <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                        {tx('Đã thu', 'Paid')}
                                    </th>
                                )}
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    {tx('Trạng thái', 'Status')}
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                    {tx('Thao tác', 'Action')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                            {recentBookings.map((b) => (
                                <tr
                                    key={b.id}
                                    className="hover:bg-canvas transition-colors duration-150"
                                >
                                    <td className="px-4 py-3.5 font-mono text-mono-md font-semibold text-on-surface tabular-nums whitespace-nowrap">
                                        {b.id}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <div className="font-body text-body-sm font-medium text-on-surface">
                                            {b.customerName}
                                        </div>
                                        <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5">
                                            {tx('CCCD', 'ID')}: {b.cccd || '---'}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3.5 font-mono text-mono-md text-on-surface-muted tabular-nums whitespace-nowrap">
                                        {tx('Phòng {room}', 'Room {room}', { room: b.roomId })}
                                    </td>
                                    {canViewRev && (
                                        <td className="px-4 py-3.5 font-mono text-mono-md font-semibold text-on-surface tabular-nums text-right whitespace-nowrap">
                                            {formatVND(b.totalAmount)}
                                        </td>
                                    )}
                                    {canViewRev && (
                                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                            <div className="font-mono text-mono-md font-medium text-primary tabular-nums">
                                                {formatVND(b.paidAmount ?? 0)}
                                            </div>
                                            {(Number(b.depositAmount) || 0) > (Number(b.paidAmount) || 0) &&
                                                b.status === 'Chờ xác nhận thanh toán' && (
                                                    <div className="font-mono text-[11px] text-status-pending-text tabular-nums mt-0.5">
                                                        {tx('Chờ duyệt {amt}', 'Pending {amt}', { amt: formatVND(b.depositAmount) })}
                                                    </div>
                                                )}
                                        </td>
                                    )}
                                    <td className="px-4 py-3.5 whitespace-nowrap">
                                        <StatusPill status={b.status} size="sm" />
                                    </td>
                                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => onNavigateTab('bookings-management')}
                                        >
                                            {tx('Chi tiết', 'Details')}
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

export default {
    DashboardMatrixTable,
    DashboardRecentBookingsTable,
};
