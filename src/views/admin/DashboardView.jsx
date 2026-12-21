/**
 * Hiển thị Dashboard Doanh Thu 3 Năm (Architectural Light Mode - Density 8),
 * điều phối bộ lọc năm/kỳ, KPI strip, biểu đồ Chart.js, bảng đối soát 12 tháng & xuất Excel.
 */

import React, { useState } from 'react';
import {
    ChartLineUp,
    DownloadSimple,
    FileXls,
} from '@phosphor-icons/react';
import { isConfirmedTransaction } from '../../models/TransactionModel.js';
import {
    aggregateRevenuePeriod,
    normalizeMonthlyRevenueSeries,
} from '../../models/RevenueModel.js';
import { Button } from '../../components/ui/index.js';
import { exportDashboardExcel } from './dashboard/exportDashboardExcel.js';
import DashboardCharts from './dashboard/DashboardCharts.jsx';
import DashboardKpiStrip, {
    DashboardFallbackBanner,
    DashboardQuickRoomKpis,
    computeYoyGrowthText,
    resolveAvailableYears,
} from './dashboard/DashboardKpiStrip.jsx';
import {
    DashboardMatrixTable,
    DashboardRecentBookingsTable,
    buildDashboardMatrix,
} from './dashboard/DashboardTables.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

const SELECT_CLASS =
    'min-h-[44px] rounded-control border border-hairline bg-surface px-3 py-2 text-on-surface transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer';

export default function DashboardView({
    rooms = [],
    bookings = [],
    transactions = [],
    financialSummary = null,
    financialSummaryError = false,
    fetchFinancialSummary,
    historicalRevenue = { monthly: [] },
    checkPermission,
    onNavigateTab,
    addToast,
}) {
    const { locale, tx } = useI18n();
    const currentYear = new Date().getFullYear();
    const [yearFilter, setYearFilter] = useState(String(currentYear));
    const [periodFilter, setPeriodFilter] = useState('ALL');
    const [roomTypeFilter, setRoomTypeFilter] = useState('ALL');
    const [donutMode, setDonutMode] = useState('room');
    const [isRetryingSummary, setIsRetryingSummary] = useState(false);

    const canViewKpi = checkPermission('view_kpi');
    const canViewRev = checkPermission('view_revenue');
    const canManageBookings = checkPermission('manage_bookings');
    const canManageFinances = Boolean(checkPermission?.('manage_finances'));

    const hasServerSummary = Boolean(financialSummary && Array.isArray(financialSummary.monthly));
    const showFallbackWarning = Boolean(
        (canViewRev || canManageFinances) && !hasServerSummary && financialSummaryError
    );

    const handleRetrySummary = async () => {
        if (!fetchFinancialSummary || isRetryingSummary) return;
        setIsRetryingSummary(true);
        try {
            await fetchFinancialSummary();
        } finally {
            setIsRetryingSummary(false);
        }
    };

    const rawMonthlySource = hasServerSummary
        ? financialSummary.monthly
        : (historicalRevenue?.monthly || []);

    const availableYears = resolveAvailableYears(rawMonthlySource, transactions, bookings);
    const firstYear = availableYears[0];
    const lastYear = availableYears[availableYears.length - 1];
    const yearRangeLabel = `${firstYear}–${lastYear}`;
    const yearSpanCount = availableYears.length;

    const monthlyData = normalizeMonthlyRevenueSeries(rawMonthlySource, rooms.length, availableYears);

    // Filter target months
    const allMonths = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    let targetMonths = allMonths;
    if (periodFilter === 'Q1') targetMonths = [1, 2, 3];
    else if (periodFilter === 'Q2') targetMonths = [4, 5, 6];
    else if (periodFilter === 'Q3') targetMonths = [7, 8, 9];
    else if (periodFilter === 'Q4') targetMonths = [10, 11, 12];

    const filteredByYear = {};
    availableYears.forEach((y) => {
        let sum = 0;
        targetMonths.forEach((m) => {
            const cell = monthlyData.find((x) => x.year === y && x.month === m);
            sum += Number(cell?.total) || 0;
        });
        filteredByYear[y] = sum;
    });

    const parsedYearFilter = yearFilter === 'ALL' ? null : parseInt(yearFilter, 10);
    const focusYear = parsedYearFilter && availableYears.includes(parsedYearFilter)
        ? parsedYearFilter
        : availableYears.includes(currentYear)
            ? currentYear
            : lastYear;
    const prevFocusYear = focusYear - 1;
    const selectedYears = yearFilter === 'ALL' ? availableYears : [focusYear];
    const periodMetrics = aggregateRevenuePeriod(monthlyData, {
        years: selectedYears,
        months: targetMonths,
        roomCount: rooms.length,
    });
    const annualFocusYear = aggregateRevenuePeriod(monthlyData, {
        years: [focusYear],
        months: allMonths,
        roomCount: rooms.length,
    });

    const yoyGrowthText = computeYoyGrowthText({
        yearFilter,
        filteredByYear,
        availableYears,
        focusYear,
        prevFocusYear,
        firstYear,
        yearSpanCount,
        locale,
    });

    // Quick room KPIs
    const totalRooms = rooms.length;
    const availableRooms = rooms.filter((r) => r.status === 'Trống').length;
    const occupiedRooms = rooms.filter((r) => r.status === 'Đang thuê').length;
    const reservedRooms = rooms.filter((r) => r.status === 'Đã đặt').length;
    const confirmedTransactions = (transactions || []).filter(isConfirmedTransaction);
    const totalCollected =
        financialSummary != null
            ? Number(financialSummary.totalCollected || 0)
            : confirmedTransactions.reduce((sum, tx) => sum + (tx.amount || 0), 0);
    const totalDepositHolding =
        financialSummary != null
            ? Number(financialSummary.totalDepositHolding || 0)
            : bookings
                  .filter(
                      (b) =>
                          b.status === 'Chờ check-in' ||
                          b.status === 'Chờ xác nhận thanh toán' ||
                          b.status === 'Đã check-in'
                  )
                  .reduce(
                      (sum, b) =>
                          sum + (b.paidAmount !== undefined && b.paidAmount !== null ? Number(b.paidAmount) : 0),
                      0
                  );
    const pendingDepositConfirmationCount =
        financialSummary?.pendingDepositConfirmationCount ??
        bookings.filter((b) => b.status === 'Chờ xác nhận thanh toán').length;
    const pendingTransactionCount =
        financialSummary?.pendingTransactionCount ??
        (transactions || []).filter((t) => t.status === 'Chờ xác nhận').length;
    const occRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    const handleExportExcel = async (mode) => {
        if (!canViewRev) {
            addToast?.(
                tx('Từ chối quyền hạn', 'Access denied'),
                tx('Tài khoản không có quyền trích xuất dữ liệu doanh thu.', 'Your account does not have permission to export revenue reports.'),
                'danger'
            );
            return;
        }
        const fileName = await exportDashboardExcel({
            mode,
            availableYears,
            firstYear,
            lastYear,
            yearSpanCount,
            focusYear,
            prevFocusYear,
            monthlyData,
            annualFocusYear,
            bookings,
            transactions,
            currentYear,
            locale,
        });
        addToast?.(
            tx('Xuất Excel Thành Công', 'Excel exported'),
            tx('Đã tải xuống bảng tính: {file}', 'Downloaded spreadsheet: {file}', { file: fileName }),
            'success'
        );
    };

    const { matrixRows, grandByYear, grandGrowth } = buildDashboardMatrix({
        availableYears,
        monthlyData,
        focusYear,
        prevFocusYear,
        targetMonths,
    });
    const recentBookings = (bookings || []).slice(0, 5);

    return (
        <div id="dashboard" className="flex flex-col gap-6">
            <DashboardFallbackBanner
                showFallbackWarning={showFallbackWarning}
                hasRetryFn={typeof fetchFinancialSummary === 'function'}
                isRetryingSummary={isRetryingSummary}
                onRetrySummary={handleRetrySummary}
            />

            {/* Toolbar lọc & xuất Excel (chỉ hiển thị khi có quyền view_revenue) */}
            {canViewRev && (
                <section className="bg-surface border border-hairline rounded-card p-4 sm:p-5 flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <ChartLineUp size={20} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                            <h2 className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface">
                                {tx('Báo cáo doanh thu & chỉ số tài chính {count} năm ({range})', '{count}-year revenue & financial report ({range})', {
                                    count: yearSpanCount,
                                    range: yearRangeLabel,
                                })}
                            </h2>
                        </div>
                        <p className="font-body text-body-sm text-on-surface-muted">
                            {tx(
                                'Thống kê lũy kế thời gian thực từ sổ cái giao dịch, đối soát tăng trưởng và trích xuất kiểm toán Excel.',
                                'Real-time cumulative metrics from the transaction ledger, growth reconciliation, and Excel audit exports.'
                            )}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-hairline">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <select
                                value={yearFilter}
                                onChange={(e) => setYearFilter(e.target.value)}
                                aria-label={tx('Chọn năm thống kê', 'Select reporting year')}
                                className={`${SELECT_CLASS} font-mono text-mono-xs`}
                            >
                                <option value="ALL">{tx('Năm: ALL ({range})', 'Year: ALL ({range})', { range: yearRangeLabel })}</option>
                                {[...availableYears].reverse().map((y) => (
                                    <option key={y} value={String(y)}>
                                        {tx('Năm: {y}', 'Year: {y}', { y })}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={periodFilter}
                                onChange={(e) => setPeriodFilter(e.target.value)}
                                aria-label={tx('Chọn kỳ báo cáo', 'Select reporting period')}
                                className={`${SELECT_CLASS} font-mono text-mono-xs`}
                            >
                                <option value="ALL">{tx('Kỳ: Cả năm (12 tháng)', 'Period: Full year (12 months)')}</option>
                                <option value="Q1">{tx('Quý 1 (T1–T3)', 'Q1 (Jan–Mar)')}</option>
                                <option value="Q2">{tx('Quý 2 (T4–T6)', 'Q2 (Apr–Jun)')}</option>
                                <option value="Q3">{tx('Quý 3 (T7–T9)', 'Q3 (Jul–Sep)')}</option>
                                <option value="Q4">{tx('Quý 4 (T10–T12)', 'Q4 (Oct–Dec)')}</option>
                            </select>

                            <select
                                value={roomTypeFilter}
                                onChange={(e) => setRoomTypeFilter(e.target.value)}
                                aria-label={tx('Chọn hạng phòng', 'Select room type')}
                                className={`${SELECT_CLASS} font-body text-body-sm`}
                            >
                                <option value="ALL">{tx('Hạng phòng: Tất cả', 'Room type: All')}</option>
                                <option value="Villa">Villa</option>
                                <option value="Suite">Suite</option>
                                <option value="Superior">Superior</option>
                                <option value="Standard">Standard</option>
                            </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <Button
                                variant="primary"
                                size="md"
                                leftIcon={<FileXls size={18} weight="regular" aria-hidden="true" />}
                                onClick={() => handleExportExcel('summary')}
                                title={tx('Tải xuống bảng tổng hợp doanh thu {count} năm định dạng chuẩn Excel .xlsx', 'Download {count}-year revenue summary as Excel .xlsx', { count: yearSpanCount })}
                            >
                                {tx('Xuất Excel {count} năm (.xlsx)', 'Export {count}-year Excel (.xlsx)', { count: yearSpanCount })}
                            </Button>

                            <Button
                                variant="secondary"
                                size="md"
                                leftIcon={<DownloadSimple size={18} weight="regular" aria-hidden="true" />}
                                onClick={() => handleExportExcel('detailed')}
                                title={tx('Xuất toàn bộ danh sách giao dịch khách lưu trú', 'Export full transaction ledger')}
                            >
                                {tx('Xuất chi tiết giao dịch', 'Export transactions')}
                            </Button>
                        </div>
                    </div>
                </section>
            )}

            <DashboardKpiStrip
                canViewRev={canViewRev}
                canViewKpi={canViewKpi}
                totalRev={periodMetrics.totalRev}
                totalRoomRev={periodMetrics.totalRoomRev}
                totalServiceRev={periodMetrics.totalServiceRev}
                totalDeposit={periodMetrics.totalDeposit}
                totalNights={periodMetrics.totalNights}
                avgOcc={periodMetrics.occ}
                adr={periodMetrics.adr}
                revPar={periodMetrics.revPar}
                settled={periodMetrics.settled}
                yoyGrowthText={yoyGrowthText}
            />

            {canViewRev && (
                <DashboardCharts
                    yearFilter={yearFilter}
                    periodFilter={periodFilter}
                    roomTypeFilter={roomTypeFilter}
                    donutMode={donutMode}
                    onDonutModeChange={setDonutMode}
                    availableYears={availableYears}
                    focusYear={focusYear}
                    yearSpanCount={yearSpanCount}
                    yearRangeLabel={yearRangeLabel}
                    targetMonths={targetMonths}
                    monthlyData={monthlyData}
                    bookings={bookings}
                    rooms={rooms}
                    transactions={transactions}
                    confirmedTransactions={confirmedTransactions}
                    financialSummary={financialSummary}
                    historicalRevenue={historicalRevenue}
                />
            )}

            {canViewRev && (
                <DashboardMatrixTable
                    availableYears={availableYears}
                    focusYear={focusYear}
                    prevFocusYear={prevFocusYear}
                    matrixRows={matrixRows}
                    grandByYear={grandByYear}
                    grandGrowth={grandGrowth}
                    grandNightsFocus={annualFocusYear.totalNights}
                    grandOccFocus={annualFocusYear.occ}
                    grandADR={annualFocusYear.adr}
                    onExportExcel={handleExportExcel}
                />
            )}

            <DashboardQuickRoomKpis
                canViewRev={canViewRev}
                canViewKpi={canViewKpi}
                canManageFinances={canManageFinances}
                pendingDepositConfirmationCount={pendingDepositConfirmationCount}
                pendingTransactionCount={pendingTransactionCount}
                totalRooms={totalRooms}
                availableRooms={availableRooms}
                reservedRooms={reservedRooms}
                occupiedRooms={occupiedRooms}
                occRate={occRate}
                totalCollected={totalCollected}
                totalDepositHolding={totalDepositHolding}
                onNavigateTab={onNavigateTab}
            />

            {canManageBookings && (
                <DashboardRecentBookingsTable
                    recentBookings={recentBookings}
                    canViewRev={canViewRev}
                    onNavigateTab={onNavigateTab}
                />
            )}
        </div>
    );
}
