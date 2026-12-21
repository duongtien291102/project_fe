/**
 * Tiện ích làm sạch ô Excel (chống CSV/Formula injection) và xuất báo cáo doanh thu nhiều sheet (.xlsx).
 */

import ExcelJS from 'exceljs';
import {
    formatTransactionDateTime,
    isServiceTransaction,
} from '../../../models/RevenueModel.js';
import { getDateLocaleTag, getLocale, isEnglish } from '../../../i18n/localeStore.js';
import { translatePaymentMethod, translateStatus } from '../../../i18n/domainTranslations.js';

export function sanitizeExcelCell(val) {
    if (val === null || val === undefined) return '';
    if (typeof val === 'number' || typeof val === 'boolean') return val;
    const str = String(val);
    return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

export function extractYearFromValue(value) {
    if (!value) return null;
    const match = String(value).match(/(20\d{2})/);
    if (!match) return null;
    const parsed = Number(match[1]);
    return Number.isInteger(parsed) && parsed >= 1900 && parsed <= 2200 ? parsed : null;
}

export async function exportDashboardExcel({
    mode,
    availableYears,
    firstYear,
    lastYear,
    yearSpanCount,
    focusYear,
    prevFocusYear,
    monthlyData,
    annualFocusYear,
    bookings = [],
    transactions = [],
    currentYear,
    locale = getLocale(),
}) {
    const en = isEnglish(locale);
    const dateTag = getDateLocaleTag(locale);
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Grand Hotel & Resorts';
    wb.created = new Date();

    const summarySheetData = [
        ['THE GRAND HORIZON LUXURY RESORT & HOTEL'],
        [
            en
                ? `OPERATING & ${yearSpanCount}-YEAR REVENUE SUMMARY (${firstYear} - ${lastYear})`
                : `BÁO CÁO KẾT QUẢ KINH DOANH & TỔNG HỢP DOANH THU ${yearSpanCount} NĂM (${firstYear} - ${lastYear})`,
        ],
        [
            en
                ? `Exported at: ${new Date().toLocaleString(dateTag)} | Currency: VND | Finance Audit`
                : `Thời gian xuất: ${new Date().toLocaleString(dateTag)} | Đơn vị tính: VNĐ | Kiểm toán: Ban Tài Chính Khách Sạn`,
        ],
        [],
        en
            ? [
                  'Month / Period',
                  ...availableYears.map((y) => `Revenue ${y} (VND)`),
                  `Growth ${focusYear} vs ${prevFocusYear}`,
                  `Room Nights (${focusYear})`,
                  `Occupancy (${focusYear})`,
                  `Avg ADR (${focusYear}) (VND)`,
              ]
            : [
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
            en ? `Month ${m < 10 ? '0' + m : m}` : `Tháng ${m < 10 ? '0' + m : m}`,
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
        en ? 'FULL-YEAR TOTAL' : 'TỔNG CỘNG CẢ NĂM',
        ...availableYears.map((y) => totalsByYear[y] || 0),
        grandGrowthStr,
        annualFocusYear.totalNights,
        `${annualFocusYear.occ}%`,
        annualFocusYear.adr,
    ]);

    const wsSummary = wb.addWorksheet(en ? `Report_${firstYear}_${lastYear}` : `BaoCao_${firstYear}_${lastYear}`);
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
            roomName: b?.roomName || (isSvc ? (en ? 'Service / Minibar' : 'Dịch vụ / Minibar') : '---'),
            nights: isSvc ? 0 : nights,
            roomAmount,
            serviceAmount,
            depositAmount: isSvc ? 0 : (b?.depositAmount || 0),
            totalAmount,
            method: t.method ? translatePaymentMethod(t.method, locale) : '---',
            status: translateStatus(t.status || b?.status || t.type || (en ? 'Recorded' : 'Đã ghi nhận'), locale),
        };
    });

    const txSheetData = [
        en
            ? [
                  'Transaction ID',
                  'Booking ID',
                  'Timestamp',
                  'Year',
                  'Guest Name',
                  'ID / Passport',
                  'Phone',
                  'Room',
                  'Nights',
                  'Room Charge',
                  'Services',
                  'Deposit',
                  'Total',
                  'Method',
                  'Status',
              ]
            : [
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

    const wsTx = wb.addWorksheet(en ? 'Transactions_Detail' : 'ChiTiet_GiaoDich');
    txSheetData.forEach((row) => {
        wsTx.addRow(row.map(sanitizeExcelCell));
    });

    const fileName =
        mode === 'detailed'
            ? en
                ? `Grand_Hotel_Transactions_${firstYear}_${lastYear}.xlsx`
                : `Grand_Hotel_Chi_Tiet_Giao_Dich_${firstYear}_${lastYear}.xlsx`
            : en
              ? `Grand_Hotel_Revenue_Report_${firstYear}_${lastYear}.xlsx`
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

    return fileName;
}
