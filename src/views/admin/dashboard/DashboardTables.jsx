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
    return (
        <section className="bg-surface border border-hairline rounded-card overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                    <Table size={20} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                        <h3 className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface">
                            Bảng ma trận doanh thu 12 tháng &amp; tăng trưởng lũy kế
                        </h3>
                        <p className="font-body text-[13px] text-on-surface-muted mt-0.5">
                            Đối soát chi tiết từng tháng qua các năm {availableYears.join(', ')} và chỉ số vận hành ({focusYear})
                        </p>
                    </div>
                </div>

                <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<FileXls size={16} weight="regular" aria-hidden="true" />}
                    onClick={() => onExportExcel?.('summary')}
                >
                    Xuất bảng Excel
                </Button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[960px]">
                    <thead>
                        <tr className="bg-surface-recessed border-b border-hairline">
                            <th className="sticky left-0 z-10 bg-surface-recessed border-r border-hairline px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                Tháng
                            </th>
                            {availableYears.map((y) => (
                                <th
                                    key={y}
                                    className={`px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-right whitespace-nowrap ${
                                        y === focusYear ? 'text-primary' : 'text-on-surface-muted'
                                    }`}
                                >
                                    Doanh thu {y}
                                </th>
                            ))}
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                Tăng trưởng {String(focusYear).slice(-2)} vs {String(prevFocusYear).slice(-2)}
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                Đêm phòng ({focusYear})
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                Lấp đầy
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                Giá TB ADR ({focusYear})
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
                                            Tháng {row.month < 10 ? '0' + row.month : row.month}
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
                                        {row.nights.toLocaleString('vi-VN')} đêm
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
                                Tổng cộng cả năm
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
                                {grandNightsFocus.toLocaleString('vi-VN')} đêm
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
    return (
        <section className="bg-surface border border-hairline rounded-card overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface">
                    5 đơn đặt phòng gần nhất &amp; đối soát CCCD
                </h3>
                <Button
                    variant="secondary"
                    size="sm"
                    rightIcon={<ArrowRight size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => onNavigateTab('bookings-management')}
                >
                    Xem tất cả đơn đặt
                </Button>
            </div>

            {recentBookings.length === 0 ? (
                <EmptyState
                    compact
                    icon={CalendarBlank}
                    title="Chưa có đơn đặt phòng nào"
                    description="Đơn đặt phòng mới từ khách hàng hoặc lễ tân sẽ hiển thị tại đây theo thời gian thực."
                    actionLabel="Mở quản lý đặt phòng"
                    onAction={() => onNavigateTab('bookings-management')}
                />
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[740px]">
                        <thead>
                            <tr className="bg-surface-recessed border-b border-hairline">
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    Mã đơn
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    Khách hàng &amp; CCCD
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    Phòng
                                </th>
                                {canViewRev && (
                                    <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                        Tổng tiền
                                    </th>
                                )}
                                {canViewRev && (
                                    <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                        Đã thu
                                    </th>
                                )}
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    Trạng thái
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                    Thao tác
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
                                            CCCD: {b.cccd || '---'}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3.5 font-mono text-mono-md text-on-surface-muted tabular-nums whitespace-nowrap">
                                        Phòng {b.roomId}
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
                                                        Chờ duyệt {formatVND(b.depositAmount)}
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
                                            Chi tiết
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
