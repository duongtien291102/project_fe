/**
 * 2 biểu đồ Chart.js cho Dashboard: xu hướng doanh thu nhiều năm và donut cơ cấu tỷ trọng.
 */

import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import { ChartPieSlice } from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import {
    formatCompactVnd,
    translatePaymentMethod,
    translateRoomType,
} from '../../../i18n/domainTranslations.js';

const FONT_SANS = '"Geist Variable", "Geist", "Be Vietnam Pro", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
const DONUT_PALETTE = ['#0F5132', '#18181B', '#52525B', '#0284C7', '#D97706', '#94A3B8'];

const TREND_LINE_COLORS = [
    { stroke: '#0F5132', fill: 'rgba(15, 81, 50, 0.08)', width: 3, radius: 4, hoverRadius: 6, dash: undefined },
    { stroke: '#0284C7', fill: 'rgba(2, 132, 199, 0.06)', width: 2.5, radius: 3.5, hoverRadius: 5.5, dash: undefined },
    { stroke: '#18181B', fill: 'rgba(24, 24, 27, 0.06)', width: 2, radius: 3, hoverRadius: 5, dash: undefined },
    { stroke: '#A1A1AA', fill: 'rgba(161, 161, 170, 0.06)', width: 1.5, radius: 2.5, hoverRadius: 4, dash: [4, 4] },
];

export default function DashboardCharts({
    yearFilter,
    periodFilter,
    roomTypeFilter,
    donutMode,
    onDonutModeChange,
    availableYears,
    focusYear,
    yearSpanCount,
    yearRangeLabel,
    targetMonths,
    monthlyData,
    bookings = [],
    rooms = [],
    transactions = [],
    confirmedTransactions = [],
    financialSummary = null,
    historicalRevenue = { monthly: [] },
}) {
    const { locale, isEn, dateLocaleTag, tx } = useI18n();
    const chartTrendRef = useRef(null);
    const chartDonutRef = useRef(null);
    const chartTrendInstance = useRef(null);
    const chartDonutInstance = useRef(null);

    useEffect(() => {
        const monthShortEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthNames = targetMonths.map((m) => (isEn ? monthShortEn[m - 1] || `M${m}` : `T${m}`));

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
                    label: `${y} (${isEn ? 'M VND' : 'Triệu ₫'})`,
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
                                label: (ctx) => {
                                    const rawVnd = Math.round(Number(ctx.raw) * 1000000);
                                    return `${ctx.dataset.label}: ${formatCompactVnd(rawVnd, locale)} (${rawVnd.toLocaleString(dateLocaleTag)} ₫)`;
                                },
                            },
                        },
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            border: { display: false },
                            ticks: {
                                color: '#71717A',
                                callback: (v) => `${Number(v).toLocaleString(dateLocaleTag)} ${isEn ? 'M' : 'Tr'}`,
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

        // 2. Biểu đồ tỷ trọng (Doughnut)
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
                    const rawType = r ? r.type || r.name : b.roomName || tx('Hạng phòng khác', 'Other room type');
                    const type = translateRoomType(rawType, locale);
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
                    [tx('Tiền mặt', 'Cash'), cashAmt],
                    [tx('Thẻ POS / Tín dụng', 'POS / Credit Card'), cardAmt],
                    [tx('Khác', 'Other'), otherAmt],
                ].filter(([, val]) => val > 0);
                dLabels = entries.map(([label]) => label);
                dData = entries.map(([, val]) => val);
                hasDonutData = entries.length > 0;
            } else {
                const methodAmounts = {};
                confirmedTransactions.forEach((t) => {
                    const m = translatePaymentMethod(t.method || 'VietQR', locale);
                    methodAmounts[m] = (methodAmounts[m] || 0) + (Number(t.amount) || 0);
                });
                dLabels = Object.keys(methodAmounts);
                dData = Object.values(methodAmounts);
                hasDonutData = dLabels.length > 0 && dData.some((v) => v > 0);
            }

            let dColors = dLabels.map((_, idx) => DONUT_PALETTE[idx % DONUT_PALETTE.length]);
            if (!hasDonutData) {
                dLabels = [tx('Chưa có dữ liệu', 'No data')];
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
                                    if (!hasDonutData) return tx('Chưa có dữ liệu thực tế', 'No actual data yet');
                                    const sum = ctx.dataset.data.reduce((a, b) => a + b, 0);
                                    const pct = sum > 0 ? Math.round((ctx.raw / sum) * 100) : 0;
                                    if (donutMode === 'room') {
                                        return `${ctx.label}: ${ctx.raw} ${tx('đơn', 'bookings')} (${pct}%)`;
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
    }, [yearFilter, periodFilter, roomTypeFilter, donutMode, financialSummary, historicalRevenue, bookings, rooms, transactions, locale, isEn, dateLocaleTag]);

    return (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-surface border border-hairline rounded-card p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface">
                            {tx('Xu hướng doanh thu {count} năm ({range})', '{count}-year revenue trend ({range})', {
                                count: yearSpanCount,
                                range: yearRangeLabel,
                            })}
                        </h3>
                        <p className="font-body text-[13px] text-on-surface-muted mt-0.5">
                            {tx('So sánh đối soát 12 tháng theo đường chuẩn kiến trúc', '12-month comparative trend')}
                        </p>
                    </div>
                    <span className="font-mono text-mono-xs text-on-surface-subtle">
                        {tx('Đơn vị: Triệu VNĐ', 'Unit: Million VND')}
                    </span>
                </div>
                <div className="h-[280px] sm:h-[320px] relative">
                    <canvas ref={chartTrendRef} aria-label={tx('Biểu đồ xu hướng doanh thu {count} năm', '{count}-year revenue trend chart', { count: yearSpanCount })} />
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
                            {tx('Cơ cấu tỷ trọng', 'Revenue share')}
                        </h3>
                    </div>
                    <select
                        value={donutMode}
                        onChange={(e) => onDonutModeChange?.(e.target.value)}
                        aria-label={tx('Chọn chế độ biểu đồ tròn', 'Select donut chart mode')}
                        className="min-h-[36px] rounded-control border border-hairline bg-surface px-2.5 font-label text-[12px] text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="room">{tx('Theo hạng phòng', 'By room type')}</option>
                        <option value="payment">{tx('Theo kênh thanh toán', 'By payment channel')}</option>
                    </select>
                </div>
                <div className="h-[280px] sm:h-[320px] relative flex items-center justify-center">
                    <canvas ref={chartDonutRef} aria-label={tx('Biểu đồ cơ cấu doanh thu', 'Revenue breakdown chart')} />
                </div>
            </div>
        </section>
    );
}
