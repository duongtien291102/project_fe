/**
 * ============================================================================
 * VIEW: DashboardView
 * ============================================================================
 * Hiển thị Dashboard Doanh Thu 3 Năm (Architectural Light Mode - Density 8),
 * Biểu đồ Chart.js, Bảng ma trận đối soát 12 tháng & Xuất Excel (.xlsx).
 */

import React, { useState, useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import ExcelJS from 'exceljs';

function sanitizeExcelCell(val) {
    if (val === null || val === undefined) return '';
    if (typeof val === 'number' || typeof val === 'boolean') return val;
    const str = String(val);
    return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}
import {
    ArrowDown,
    ArrowRight,
    ArrowUp,
    ArrowsClockwise,
    Buildings,
    CalendarBlank,
    ChartLineUp,
    ChartPieSlice,
    ClockCountdown,
    DoorOpen,
    DownloadSimple,
    FileXls,
    Table,
    TrendUp,
    UserCheck,
    Wallet,
    WarningCircle,
} from '@phosphor-icons/react';
import { formatVND, isConfirmedTransaction } from '../../models/TransactionModel.js';
import {
    aggregateRevenuePeriod,
    formatTransactionDateTime,
    getDefaultBaselineYears,
    isServiceTransaction,
    normalizeMonthlyRevenueSeries,
} from '../../models/RevenueModel.js';
import { Button, EmptyState, StatusPill } from '../../components/ui/index.js';

const FONT_SANS = '"Geist Variable", "Geist", "Be Vietnam Pro", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
const DONUT_PALETTE = ['#0F5132', '#18181B', '#52525B', '#0284C7', '#D97706', '#94A3B8'];

const TREND_LINE_COLORS = [
    { stroke: '#0F5132', fill: 'rgba(15, 81, 50, 0.08)', width: 3, radius: 4, hoverRadius: 6, dash: undefined },
    { stroke: '#0284C7', fill: 'rgba(2, 132, 199, 0.06)', width: 2.5, radius: 3.5, hoverRadius: 5.5, dash: undefined },
    { stroke: '#18181B', fill: 'rgba(24, 24, 27, 0.06)', width: 2, radius: 3, hoverRadius: 5, dash: undefined },
    { stroke: '#A1A1AA', fill: 'rgba(161, 161, 170, 0.06)', width: 1.5, radius: 2.5, hoverRadius: 4, dash: [4, 4] },
];

function extractYearFromValue(value) {
    if (!value) return null;
    const match = String(value).match(/(20\d{2})/);
    if (!match) return null;
    const parsed = Number(match[1]);
    return Number.isInteger(parsed) && parsed >= 1900 && parsed <= 2200 ? parsed : null;
}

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
    const currentYear = new Date().getFullYear();
    const [yearFilter, setYearFilter] = useState(String(currentYear));
    const [periodFilter, setPeriodFilter] = useState('ALL');
    const [roomTypeFilter, setRoomTypeFilter] = useState('ALL');
    const [donutMode, setDonutMode] = useState('room');
    const [isRetryingSummary, setIsRetryingSummary] = useState(false);

    const chartTrendRef = useRef(null);
    const chartDonutRef = useRef(null);
    const chartTrendInstance = useRef(null);
    const chartDonutInstance = useRef(null);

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

    const availableYears = (() => {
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
    })();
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

    const yoyGrowthText = (() => {
        if (yearFilter !== 'ALL') {
            const currTotal = filteredByYear[focusYear] || 0;
            const prevTotal = filteredByYear[prevFocusYear] || 0;
            if (!availableYears.includes(prevFocusYear)) {
                return currTotal > 0 ? 'Năm Cơ Sở' : `Chưa có dữ liệu ${focusYear}`;
            }
            if (prevTotal <= 0) {
                return currTotal > 0 ? `Dữ liệu thực tế ${focusYear}` : 'Chưa có dữ liệu so sánh';
            }
            const pct = (((currTotal - prevTotal) / prevTotal) * 100).toFixed(1);
            return `${Number(pct) >= 0 ? '+' : ''}${pct}% vs ${prevFocusYear}`;
        }
        const firstTotal = filteredByYear[firstYear] || 0;
        const latestTotal = filteredByYear[focusYear] || 0;
        if (firstTotal > 0 && focusYear !== firstYear) {
            const pct = (((latestTotal - firstTotal) / firstTotal) * 100).toFixed(1);
            return `${Number(pct) >= 0 ? '+' : ''}${pct}% Lũy Kế`;
        }
        return `Tổng Hợp ${yearSpanCount} Năm`;
    })();

    const {
        totalRev,
        totalRoomRev,
        totalServiceRev,
        totalDeposit,
        totalNights,
        occ: avgOcc,
        adr,
        revPar,
        settled,
    } = periodMetrics;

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

    // Charts Initialization via direct Chart.js import
    useEffect(() => {
        if (!canViewRev) {
            if (chartTrendInstance.current) {
                chartTrendInstance.current.destroy();
                chartTrendInstance.current = null;
            }
            if (chartDonutInstance.current) {
                chartDonutInstance.current.destroy();
                chartDonutInstance.current = null;
            }
            return undefined;
        }

        const monthNames = targetMonths.map((m) => `T${m}`);

        // 1. Multi-Year Revenue Line Chart
        if (chartTrendRef.current) {
            if (chartTrendInstance.current) {
                chartTrendInstance.current.destroy();
                chartTrendInstance.current = null;
            }

            const chartYears = yearFilter === 'ALL' ? [...availableYears].reverse() : [focusYear];
            const datasets = chartYears.map((y, idx) => {
                const style = TREND_LINE_COLORS[idx % TREND_LINE_COLORS.length];
                const seriesData = targetMonths.map((m) => {
                    const item = monthlyData.find((x) => x.year === y && x.month === m);
                    return item ? Number((item.total / 1000000).toFixed(2)) : 0;
                });
                return {
                    label: `${y} (Triệu ₫)`,
                    data: seriesData,
                    borderColor: style.stroke,
                    backgroundColor: style.fill,
                    borderWidth: style.width,
                    borderDash: style.dash,
                    tension: 0.35,
                    fill: idx === 0,
                    pointBackgroundColor: style.stroke,
                    pointBorderColor: '#FFFFFF',
                    pointBorderWidth: idx === 0 ? 2 : 1.5,
                    pointRadius: style.radius,
                    pointHoverRadius: style.hoverRadius,
                };
            });

            chartTrendInstance.current = new Chart(chartTrendRef.current, {
                type: 'line',
                data: { labels: monthNames, datasets },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { intersect: false, mode: 'index' },
                    plugins: {
                        legend: {
                            position: 'top',
                            align: 'end',
                            labels: {
                                usePointStyle: true,
                                boxWidth: 8,
                                boxHeight: 8,
                                padding: 16,
                                color: '#52525B',
                                font: { family: FONT_SANS, size: 12, weight: '500' },
                            },
                        },
                        tooltip: {
                            backgroundColor: '#18181B',
                            titleColor: '#FFFFFF',
                            bodyColor: '#F8F9FA',
                            padding: 12,
                            cornerRadius: 10,
                            titleFont: { family: FONT_SANS, size: 12, weight: '600' },
                            bodyFont: { family: FONT_MONO, size: 12 },
                            callbacks: {
                                label: (ctx) =>
                                    `${ctx.dataset.label}: ${Number(ctx.raw).toLocaleString('vi-VN')} Tr ₫ (${Math.round(
                                        Number(ctx.raw) * 1000000
                                    ).toLocaleString('vi-VN')} ₫)`,
                            },
                        },
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            border: { display: false },
                            ticks: {
                                color: '#71717A',
                                callback: (v) => `${Number(v).toLocaleString('vi-VN')} Tr`,
                                font: { family: FONT_MONO, size: 11 },
                            },
                            grid: { color: '#E4E4E7' },
                        },
                        x: {
                            border: { color: '#E4E4E7' },
                            ticks: {
                                color: '#52525B',
                                font: { family: FONT_SANS, size: 12, weight: '500' },
                            },
                            grid: { display: false },
                        },
                    },
                },
            });
        }

        // 2. Architectural Doughnut Chart
        if (chartDonutRef.current) {
            if (chartDonutInstance.current) {
                chartDonutInstance.current.destroy();
                chartDonutInstance.current = null;
            }

            let dLabels = [];
            let dData = [];
            let hasDonutData = false;

            if (donutMode === 'room') {
                const roomTypeCounts = {};
                (bookings || []).forEach((b) => {
                    const r = (rooms || []).find((rm) => rm.id === b.roomId);
                    const type = r ? r.type || r.name : b.roomName || 'Hạng phòng khác';
                    roomTypeCounts[type] = (roomTypeCounts[type] || 0) + 1;
                });
                dLabels = Object.keys(roomTypeCounts);
                dData = Object.values(roomTypeCounts);
                hasDonutData = dLabels.length > 0;
            } else if (financialSummary) {
                const channels = financialSummary.channels || {};
                const vietQrAmt = Number(channels['VietQR']?.totalAmount ?? financialSummary.vietQrTotal ?? 0);
                const cashAmt = Number(channels['Tiền mặt']?.totalAmount ?? financialSummary.cashTotal ?? 0);
                const cardAmt = Number(channels['Thẻ tín dụng']?.totalAmount ?? financialSummary.cardTotal ?? 0);
                const otherAmt = Number(channels['Khác']?.totalAmount ?? financialSummary.otherChannelTotal ?? 0);
                const entries = [
                    ['VietQR', vietQrAmt],
                    ['Tiền mặt', cashAmt],
                    ['Thẻ POS / Tín dụng', cardAmt],
                    ['Khác', otherAmt],
                ].filter(([, val]) => val > 0);
                dLabels = entries.map(([label]) => label);
                dData = entries.map(([, val]) => val);
                hasDonutData = entries.length > 0;
            } else {
                const methodAmounts = {};
                confirmedTransactions.forEach((t) => {
                    const m = t.method || 'VietQR';
                    methodAmounts[m] = (methodAmounts[m] || 0) + (Number(t.amount) || 0);
                });
                dLabels = Object.keys(methodAmounts);
                dData = Object.values(methodAmounts);
                hasDonutData = dLabels.length > 0 && dData.some((v) => v > 0);
            }

            let dColors = dLabels.map((_, idx) => DONUT_PALETTE[idx % DONUT_PALETTE.length]);
            if (!hasDonutData) {
                dLabels = ['Chưa có dữ liệu'];
                dData = [1];
                dColors = ['#E4E4E7'];
            }

            chartDonutInstance.current = new Chart(chartDonutRef.current, {
                type: 'doughnut',
                data: {
                    labels: dLabels,
                    datasets: [
                        {
                            data: dData,
                            backgroundColor: dColors,
                            borderWidth: 2,
                            borderColor: '#FFFFFF',
                            hoverOffset: 4,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '66%',
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                usePointStyle: true,
                                boxWidth: 8,
                                boxHeight: 8,
                                padding: 14,
                                color: '#52525B',
                                font: { family: FONT_SANS, size: 12, weight: '500' },
                            },
                        },
                        tooltip: {
                            backgroundColor: '#18181B',
                            titleColor: '#FFFFFF',
                            bodyColor: '#F8F9FA',
                            padding: 12,
                            cornerRadius: 10,
                            titleFont: { family: FONT_SANS, size: 12, weight: '600' },
                            bodyFont: { family: FONT_MONO, size: 12 },
                            callbacks: {
                                label: (ctx) => {
                                    if (!hasDonutData) return 'Chưa có dữ liệu thực tế';
                                    const sum = ctx.dataset.data.reduce((a, b) => a + b, 0);
                                    const pct = sum > 0 ? Math.round((ctx.raw / sum) * 100) : 0;
                                    if (donutMode === 'room') {
                                        return `${ctx.label}: ${ctx.raw} đơn (${pct}%)`;
                                    }
                                    return `${ctx.label}: ${formatVND(ctx.raw)} (${pct}%)`;
                                },
                            },
                        },
                    },
                },
            });
        }

        return () => {
            if (chartTrendInstance.current) {
                chartTrendInstance.current.destroy();
                chartTrendInstance.current = null;
            }
            if (chartDonutInstance.current) {
                chartDonutInstance.current.destroy();
                chartDonutInstance.current = null;
            }
        };
    }, [yearFilter, periodFilter, roomTypeFilter, donutMode, financialSummary, historicalRevenue, bookings, rooms, transactions, canViewRev]);

    // Export Excel via ExcelJS (2 sheets preserved)
    const handleExportExcel = async (mode) => {
        if (!canViewRev) {
            addToast?.('Từ chối quyền hạn', 'Tài khoản không có quyền trích xuất dữ liệu doanh thu.', 'danger');
            return;
        }

        const wb = new ExcelJS.Workbook();
        wb.creator = 'Grand Hotel & Resorts';
        wb.created = new Date();

        const summarySheetData = [
            ['THE GRAND HORIZON LUXURY RESORT & HOTEL'],
            [`BÁO CÁO KẾT QUẢ KINH DOANH & TỔNG HỢP DOANH THU ${yearSpanCount} NĂM (${firstYear} - ${lastYear})`],
            [`Thời gian xuất: ${new Date().toLocaleString('vi-VN')} | Đơn vị tính: VNĐ | Kiểm toán: Ban Tài Chính Khách Sạn`],
            [],
            [
                'Tháng / Kỳ Báo Cáo',
                ...availableYears.map((y) => `Doanh Thu ${y} (VNĐ)`),
                `Tăng Trưởng ${focusYear} vs ${prevFocusYear}`,
                `Đêm Phòng (${focusYear})`,
                `Tỷ Lệ Lấp Đầy (${focusYear})`,
                `Giá TB ADR (${focusYear}) (VNĐ)`,
            ],
        ];

        const totalsByYear = {};
        availableYears.forEach((y) => {
            totalsByYear[y] = 0;
        });

        for (let m = 1; m <= 12; m++) {
            const yearTotals = availableYears.map((y) => {
                const cell = monthlyData.find((x) => x.year === y && x.month === m);
                const val = Number(cell?.total) || 0;
                totalsByYear[y] += val;
                return val;
            });
            const focusCell = monthlyData.find((x) => x.year === focusYear && x.month === m) || {
                total: 0,
                nights: 0,
                occ: 0,
                adr: 0,
            };
            const prevCell = monthlyData.find((x) => x.year === prevFocusYear && x.month === m) || { total: 0 };
            const growthStr = prevCell.total > 0
                ? (((focusCell.total - prevCell.total) / prevCell.total) * 100).toFixed(1) + '%'
                : 'N/A';

            summarySheetData.push([
                `Tháng ${m < 10 ? '0' + m : m}`,
                ...yearTotals,
                growthStr,
                focusCell.nights,
                focusCell.occ + '%',
                focusCell.adr,
            ]);
        }

        const grandPrev = totalsByYear[prevFocusYear] || 0;
        const grandCurr = totalsByYear[focusYear] || 0;
        const grandGrowthStr = grandPrev > 0 ? (((grandCurr - grandPrev) / grandPrev) * 100).toFixed(1) + '%' : 'N/A';

        summarySheetData.push([
            'TỔNG CỘNG CẢ NĂM',
            ...availableYears.map((y) => totalsByYear[y] || 0),
            grandGrowthStr,
            annualFocusYear.totalNights,
            `${annualFocusYear.occ}%`,
            annualFocusYear.adr,
        ]);

        const wsSummary = wb.addWorksheet(`BaoCao_${firstYear}_${lastYear}`);
        summarySheetData.forEach((row) => {
            wsSummary.addRow(row.map(sanitizeExcelCell));
        });
        wsSummary.columns = [
            { width: 18 },
            ...availableYears.map(() => ({ width: 22 })),
            { width: 22 },
            { width: 18 },
            { width: 18 },
            { width: 22 },
        ];

        // Sheet 2: Chi tiết giao dịch thực tế
        const bookingMap = new Map((bookings || []).map((b) => [b.id, b]));
        const allTx = (transactions || []).map((t) => {
            const b = bookingMap.get(t.bookingId);
            const dateStr = t.date || t.createdAt || '';
            const parsedYear = t.year || extractYearFromValue(dateStr) || extractYearFromValue(t.createdAtInstant) || currentYear;
            const nights = b?.nights || 1;
            const isSvc = isServiceTransaction(t);
            const txAmount = Number(t.amount) || 0;
            const serviceAmount = isSvc ? txAmount : (b?.minibar || 0);
            const totalAmount = isSvc ? txAmount : (b?.totalAmount ?? txAmount);
            const roomAmount = isSvc ? 0 : Math.max(0, totalAmount - serviceAmount);
            return {
                id: t.id || '',
                bookingId: t.bookingId || '',
                date: formatTransactionDateTime(t),
                year: parsedYear,
                customerName: t.customerName || b?.customerName || '---',
                cccd: b?.cccd || '---',
                phone: b?.phone || '---',
                roomName: b?.roomName || (isSvc ? 'Dịch vụ / Minibar' : '---'),
                nights: isSvc ? 0 : nights,
                roomAmount,
                serviceAmount,
                depositAmount: isSvc ? 0 : (b?.depositAmount || 0),
                totalAmount,
                method: t.method || '---',
                status: t.status || b?.status || t.type || 'Đã ghi nhận',
            };
        });

        const txSheetData = [
            [
                'Mã Giao Dịch',
                'Mã Booking',
                'Thời Gian',
                'Năm',
                'Họ Tên Khách',
                'Số CCCD',
                'Số ĐT',
                'Hạng Phòng',
                'Đêm',
                'Tiền Phòng',
                'Dịch Vụ',
                'Tiền Cọc',
                'Tổng Tiền',
                'Phương Thức',
                'Trạng Thái',
            ],
        ];
        allTx.forEach((t) => {
            txSheetData.push([
                t.id,
                t.bookingId,
                t.date,
                t.year,
                t.customerName,
                t.cccd,
                t.phone,
                t.roomName,
                t.nights,
                t.roomAmount,
                t.serviceAmount,
                t.depositAmount,
                t.totalAmount,
                t.method,
                t.status,
            ]);
        });

        const wsTx = wb.addWorksheet('ChiTiet_GiaoDich');
        txSheetData.forEach((row) => {
            wsTx.addRow(row.map(sanitizeExcelCell));
        });

        const fileName =
            mode === 'detailed'
                ? `Grand_Hotel_Chi_Tiet_Giao_Dich_${firstYear}_${lastYear}.xlsx`
                : `Grand_Hotel_Bao_Cao_Doanh_Thu_${firstYear}_${lastYear}.xlsx`;

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        addToast?.('Xuất Excel Thành Công', `Đã tải xuống bảng tính: ${fileName}`, 'success');
    };

    // Matrix rows computation (dynamic years)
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
    const grandNightsFocus = annualFocusYear.totalNights;
    const grandADR = annualFocusYear.adr;
    const grandOccFocus = annualFocusYear.occ;

    const kpiStripCols =
        canViewRev && canViewKpi
            ? 'grid-cols-1 md:grid-cols-5'
            : canViewRev
                ? 'grid-cols-1 md:grid-cols-4'
                : 'grid-cols-1';

    const quickRoomCols =
        canViewKpi && canViewRev
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : canViewKpi
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-1';

    const renderGrowthBadge = (growth) => {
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
    };

    const recentBookings = (bookings || []).slice(0, 5);

    return (
        <div id="dashboard" className="flex flex-col gap-6">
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
                            <strong>Cảnh báo giới hạn dữ liệu:</strong> Không tải được tổng hợp từ máy chủ (
                            <code className="font-mono text-mono-xs">/api/public/transactions/summary</code>).
                            Số liệu doanh thu và KPI hiện đang tạm ước tính phía trình duyệt từ tối đa{' '}
                            <strong className="font-mono tabular-nums">500</strong> giao dịch gần nhất nên có thể bị giới hạn hoặc sai lệch.
                        </div>
                    </div>
                    {typeof fetchFinancialSummary === 'function' && (
                        <Button
                            variant="secondary"
                            size="sm"
                            loading={isRetryingSummary}
                            leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                            onClick={handleRetrySummary}
                            className="w-full sm:w-auto shrink-0"
                        >
                            Thử tải lại
                        </Button>
                    )}
                </div>
            )}

            {/* Toolbar lọc & xuất Excel (chỉ hiển thị khi có quyền view_revenue) */}
            {canViewRev && (
                <section className="bg-surface border border-hairline rounded-card p-4 sm:p-5 flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <ChartLineUp size={20} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                            <h2 className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface">
                                Báo cáo doanh thu &amp; chỉ số tài chính {yearSpanCount} năm ({yearRangeLabel})
                            </h2>
                        </div>
                        <p className="font-body text-body-sm text-on-surface-muted">
                            Thống kê lũy kế thời gian thực từ sổ cái giao dịch, đối soát tăng trưởng và trích xuất kiểm toán Excel.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-hairline">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <select
                                value={yearFilter}
                                onChange={(e) => setYearFilter(e.target.value)}
                                aria-label="Chọn năm thống kê"
                                className={`${SELECT_CLASS} font-mono text-mono-xs`}
                            >
                                <option value="ALL">Năm: ALL ({yearRangeLabel})</option>
                                {[...availableYears].reverse().map((y) => (
                                    <option key={y} value={String(y)}>
                                        Năm: {y}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={periodFilter}
                                onChange={(e) => setPeriodFilter(e.target.value)}
                                aria-label="Chọn kỳ báo cáo"
                                className={`${SELECT_CLASS} font-mono text-mono-xs`}
                            >
                                <option value="ALL">Kỳ: Cả năm (12 tháng)</option>
                                <option value="Q1">Quý 1 (T1–T3)</option>
                                <option value="Q2">Quý 2 (T4–T6)</option>
                                <option value="Q3">Quý 3 (T7–T9)</option>
                                <option value="Q4">Quý 4 (T10–T12)</option>
                            </select>

                            <select
                                value={roomTypeFilter}
                                onChange={(e) => setRoomTypeFilter(e.target.value)}
                                aria-label="Chọn hạng phòng"
                                className={`${SELECT_CLASS} font-body text-body-sm`}
                            >
                                <option value="ALL">Hạng phòng: Tất cả</option>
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
                                title={`Tải xuống bảng tổng hợp doanh thu ${yearSpanCount} năm định dạng chuẩn Excel .xlsx`}
                            >
                                Xuất Excel {yearSpanCount} năm (.xlsx)
                            </Button>

                            <Button
                                variant="secondary"
                                size="md"
                                leftIcon={<DownloadSimple size={18} weight="regular" aria-hidden="true" />}
                                onClick={() => handleExportExcel('detailed')}
                                title="Xuất toàn bộ danh sách giao dịch khách lưu trú"
                            >
                                Xuất chi tiết giao dịch
                            </Button>
                        </div>
                    </div>
                </section>
            )}

            {/* 5-Column Architectural KPI Strip (Density 8) */}
            {(canViewRev || canViewKpi) && (
                <section
                    aria-label="Chỉ số tài chính trọng yếu"
                    className={`bg-surface border border-hairline rounded-card grid ${kpiStripCols} divide-y md:divide-y-0 md:divide-x divide-hairline overflow-hidden`}
                >
                    {canViewRev && (
                        <div className="p-4 xl:p-5 border-t-2 border-primary flex flex-col justify-between gap-2 min-w-0">
                            <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                Tổng doanh thu thuần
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
                                    Lũy kế bộ lọc
                                </span>
                            </div>
                        </div>
                    )}

                    {canViewRev && (
                        <div className="p-4 xl:p-5 flex flex-col justify-between gap-2 min-w-0">
                            <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                Tiền phòng vs Dịch vụ
                            </p>
                            <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                                {formatVND(totalRoomRev)}
                            </p>
                            <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                Dịch vụ &amp; Minibar: {formatVND(totalServiceRev)} (
                                {Math.round((totalServiceRev / (totalRev || 1)) * 100)}%)
                            </p>
                        </div>
                    )}

                    {canViewKpi && (
                        <div className="p-4 xl:p-5 flex flex-col justify-between gap-2 min-w-0">
                            <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                Số đêm phòng &amp; Lấp đầy
                            </p>
                            <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                                {totalNights.toLocaleString('vi-VN')} đêm
                            </p>
                            <p className="font-mono text-mono-xs text-status-available-text tabular-nums">
                                Tỷ lệ lấp đầy TB: {avgOcc}%
                            </p>
                        </div>
                    )}

                    {canViewRev && (
                        <div className="p-4 xl:p-5 flex flex-col justify-between gap-2 min-w-0">
                            <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                Chỉ số ADR &amp; RevPAR
                            </p>
                            <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                                {formatVND(adr)}
                            </p>
                            <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums whitespace-nowrap">
                                RevPAR: {formatVND(revPar)} / phòng
                            </p>
                        </div>
                    )}

                    {canViewRev && (
                        <div className="p-4 xl:p-5 flex flex-col justify-between gap-2 min-w-0">
                            <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                Dòng tiền cọc &amp; Thực thu
                            </p>
                            <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                                {formatVND(totalDeposit)}
                            </p>
                            <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums whitespace-nowrap">
                                Thực thu: {formatVND(settled)}
                            </p>
                        </div>
                    )}
                </section>
            )}

            {/* 2 Biểu đồ Chart.js (8/12 + 4/12) */}
            {canViewRev && (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 bg-surface border border-hairline rounded-card p-5 flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface">
                                    Xu hướng doanh thu {yearSpanCount} năm ({yearRangeLabel})
                                </h3>
                                <p className="font-body text-[13px] text-on-surface-muted mt-0.5">
                                    So sánh đối soát 12 tháng theo đường chuẩn kiến trúc
                                </p>
                            </div>
                            <span className="font-mono text-mono-xs text-on-surface-subtle">
                                Đơn vị: Triệu VND
                            </span>
                        </div>
                        <div className="h-[280px] sm:h-[320px] relative">
                            <canvas ref={chartTrendRef} aria-label={`Biểu đồ xu hướng doanh thu ${yearSpanCount} năm`} />
                        </div>
                    </div>

                    <div className="lg:col-span-4 bg-surface border border-hairline rounded-card p-5 flex flex-col gap-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                <ChartPieSlice
                                    size={18}
                                    weight="regular"
                                    className="text-primary shrink-0"
                                    aria-hidden="true"
                                />
                                <h3 className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface truncate">
                                    Cơ cấu tỷ trọng
                                </h3>
                            </div>
                            <select
                                value={donutMode}
                                onChange={(e) => setDonutMode(e.target.value)}
                                aria-label="Chọn chế độ biểu đồ tròn"
                                className="min-h-[36px] rounded-control border border-hairline bg-surface px-2.5 font-label text-[12px] text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                            >
                                <option value="room">Theo hạng phòng</option>
                                <option value="payment">Theo kênh thanh toán</option>
                            </select>
                        </div>
                        <div className="h-[280px] sm:h-[320px] relative flex items-center justify-center">
                            <canvas ref={chartDonutRef} aria-label="Biểu đồ cơ cấu doanh thu" />
                        </div>
                    </div>
                </section>
            )}

            {/* Bảng Ma Trận 12 Tháng */}
            {canViewRev && (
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
                            onClick={() => handleExportExcel('summary')}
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
            )}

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
                            Đối soát: có{' '}
                            <strong className="font-mono tabular-nums">{pendingDepositConfirmationCount}</strong>{' '}
                            đơn chờ xác nhận cọc và{' '}
                            <strong className="font-mono tabular-nums">{pendingTransactionCount}</strong>{' '}
                            giao dịch chờ duyệt trên sổ cái.
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() =>
                            onNavigateTab?.(canManageFinances ? 'financial-ledger' : 'bookings-management')
                        }
                        className="min-h-[44px] px-4 py-2 rounded-control border border-primary/30 bg-surface hover:bg-primary-soft inline-flex items-center justify-center font-label text-label-md font-medium text-primary cursor-pointer whitespace-nowrap transition-colors duration-150 w-full sm:w-auto"
                    >
                        {canManageFinances ? 'Mở Sổ quỹ đối soát' : 'Xem đơn đặt phòng'}
                    </button>
                </div>
            )}

            {/* 4 chỉ số phòng nhanh */}
            {(canViewKpi || canViewRev) && (
                <section
                    aria-label="Chỉ số vận hành phòng hiện tại"
                    className={`bg-surface border border-hairline rounded-card grid ${quickRoomCols} divide-y sm:divide-y-0 sm:divide-x divide-hairline overflow-hidden`}
                >
                    {canViewKpi && (
                        <>
                            <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        Tổng số phòng
                                    </p>
                                    <p className="font-mono text-title-md text-on-surface font-semibold tabular-nums mt-1">
                                        {totalRooms}
                                    </p>
                                    <p className="font-body text-[12px] text-on-surface-muted mt-1">
                                        Hệ thống phòng lưu trú
                                    </p>
                                </div>
                                <span className="w-10 h-10 rounded-control bg-status-info-bg text-status-info-text flex items-center justify-center shrink-0">
                                    <Buildings size={20} weight="regular" aria-hidden="true" />
                                </span>
                            </div>

                            <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        Phòng đang trống
                                    </p>
                                    <p className="font-mono text-title-md text-status-available-text font-semibold tabular-nums mt-1">
                                        {availableRooms}
                                    </p>
                                    <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-1">
                                        {reservedRooms} phòng chờ nhận
                                    </p>
                                </div>
                                <span className="w-10 h-10 rounded-control bg-status-available-bg text-status-available-text flex items-center justify-center shrink-0">
                                    <DoorOpen size={20} weight="regular" aria-hidden="true" />
                                </span>
                            </div>

                            <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        Phòng đang thuê
                                    </p>
                                    <p className="font-mono text-title-md text-status-occupied-text font-semibold tabular-nums mt-1">
                                        {occupiedRooms}
                                    </p>
                                    <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-1">
                                        Tỷ lệ lấp đầy: {occRate}%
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
                                    Thực thu tiền về
                                </p>
                                <p className="font-mono text-[15px] xl:text-[17px] leading-[24px] text-primary font-semibold tabular-nums mt-1 whitespace-nowrap">
                                    {formatVND(totalCollected)}
                                </p>
                                <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-1 whitespace-nowrap">
                                    Cọc đang giữ: {formatVND(totalDepositHolding)}
                                </p>
                                {(pendingDepositConfirmationCount > 0 || pendingTransactionCount > 0) && (
                                    <p className="font-mono text-[11px] text-status-pending-text tabular-nums mt-1">
                                        {pendingDepositConfirmationCount} đơn chờ xác nhận cọc · {pendingTransactionCount} GD chờ duyệt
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

            {/* 5 đơn đặt phòng gần nhất */}
            {canManageBookings && (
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
            )}
        </div>
    );
}
