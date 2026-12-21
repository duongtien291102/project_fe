/**
 * Tính toán thống kê tài chính khách sạn từ dữ liệu giao dịch và đơn đặt phòng.
 * Tất cả chỉ số doanh thu, tiền cọc, số đêm, ADR, RevPAR, công suất phòng (Occupancy)
 * được tính toán trực tiếp từ các giao dịch và đơn đặt phòng trong hệ thống.
 */

import { isConfirmedTransaction } from './TransactionModel.js';
import {
    getDefaultBaselineYears,
    parseDatePartsYmd,
    parseInstantPartsInVn,
    formatTransactionDateTime,
    getDaysInMonth,
} from './dateTimeFormatter.js';

export { formatTransactionDateTime, getDefaultBaselineYears };

const SERVICE_TYPE_REGEX = /dịch vụ|minibar|mini-bar|ẩm thực|spa|buffet|giặt ủi|đưa đón/i;
const NON_STAY_BOOKING_STATUSES = new Set(['Đã hủy', 'Hết hạn giữ chỗ', 'Đang giữ chỗ', 'Không đến']);

function isOutflowTransaction(tx) {
    if (!tx) return false;
    return (
        String(tx.direction || '').trim().toUpperCase() === 'OUT' ||
        String(tx.category || '').trim().toUpperCase() === 'REFUND'
    );
}

export function isServiceTransaction(tx) {
    if (!tx) return false;
    const rawCategory = String(tx.category || '').trim().toUpperCase();
    if (rawCategory === 'SERVICE') return true;
    if (rawCategory === 'ROOM') return false;
    return SERVICE_TYPE_REGEX.test(String(tx.type || ''));
}

/**
 * Tổng số đêm phòng khả dụng thực tế trong tháng.
 */
function getAvailableRoomNightsForMonth(roomCount, year, month) {
    const safeRooms = Math.max(0, Number(roomCount) || 0);
    return safeRooms > 0 ? safeRooms * getDaysInMonth(year, month) : 0;
}

/**
 * Tính chuẩn hóa Occupancy, ADR và RevPAR:
 * - ADR = RoomRevenue / Nights (chỉ tính tiền phòng, không gộp dịch vụ/minibar)
 * - RevPAR = RoomRevenue / ActualAvailableRoomNights (không làm tròn kép ADR * Occ%)
 */
function computeRevenueMetrics({
    roomRevenue = 0,
    nights = 0,
    availableRoomNights = 0,
    fallbackOcc = 0
} = {}) {
    const safeRoomRev = Math.max(0, Number(roomRevenue) || 0);
    const safeNights = Math.max(0, Number(nights) || 0);
    const safeAvail = Math.max(0, Number(availableRoomNights) || 0);

    const occ =
        safeAvail > 0
            ? Math.min(100, Math.round((safeNights / safeAvail) * 100))
            : Math.min(100, Math.max(0, Math.round(Number(fallbackOcc) || 0)));
    const adr = safeNights > 0 ? Math.round(safeRoomRev / safeNights) : 0;
    const revPar = safeAvail > 0 ? Math.round(safeRoomRev / safeAvail) : 0;

    return { occ, adr, revPar };
}

/**
 * Chuẩn hóa chuỗi doanh thu theo tháng từ Backend (hoặc tính động) với số ngày thực tế và công thức thống nhất.
 */
export function normalizeMonthlyRevenueSeries(
    sourceMonthly = [],
    roomCount = 0,
    baselineYears = getDefaultBaselineYears()
) {
    const byKey = new Map();
    const yearSet = new Set(
        (Array.isArray(baselineYears) ? baselineYears : [])
            .map((y) => Number(y))
            .filter((y) => Number.isInteger(y) && y > 0)
    );

    (Array.isArray(sourceMonthly) ? sourceMonthly : []).forEach((item) => {
        const y = Number(item?.year);
        const m = Number(item?.month);
        if (!Number.isInteger(y) || y <= 0 || !Number.isInteger(m) || m < 1 || m > 12) return;
        yearSet.add(y);
        byKey.set(`${y}-${m}`, item);
    });

    const sortedYears = Array.from(yearSet).sort((a, b) => a - b);
    const normalized = [];

    sortedYears.forEach((year) => {
        for (let month = 1; month <= 12; month++) {
            const raw = byKey.get(`${year}-${month}`);
            const roomRevenue = Number(raw?.roomRevenue) || 0;
            const serviceRevenue = Number(raw?.serviceRevenue) || 0;
            const depositCollected = Number(raw?.depositCollected) || 0;
            const total = Number(raw?.total) || 0;
            const nights = Number(raw?.nights) || 0;
            const bookings = Number(raw?.bookings) || 0;
            const txCount = Number(raw?.txCount) || 0;
            const availableRoomNights = getAvailableRoomNightsForMonth(roomCount, year, month);
            const { occ, adr, revPar } = computeRevenueMetrics({
                roomRevenue,
                nights,
                availableRoomNights,
                fallbackOcc: raw?.occ || 0
            });

            normalized.push({
                year,
                month,
                roomRevenue,
                serviceRevenue,
                depositCollected,
                total,
                nights,
                bookings,
                txCount,
                availableRoomNights,
                occ,
                adr,
                revPar
            });
        }
    });

    return normalized;
}

/**
 * Cộng dồn số liệu theo danh sách năm x tháng và tính lại Occ/ADR/RevPAR theo cùng công thức chuẩn.
 */
export function aggregateRevenuePeriod(
    monthlySeries = [],
    {
        years = [new Date().getFullYear()],
        months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        roomCount = 0
    } = {}
) {
    const byKey = new Map();
    (Array.isArray(monthlySeries) ? monthlySeries : []).forEach((item) => {
        const y = Number(item?.year);
        const m = Number(item?.month);
        if (!Number.isInteger(y) || !Number.isInteger(m)) return;
        byKey.set(`${y}-${m}`, item);
    });

    let totalRev = 0;
    let totalRoomRev = 0;
    let totalServiceRev = 0;
    let totalDeposit = 0;
    let totalNights = 0;
    let totalBookings = 0;
    let totalTxCount = 0;
    let availableRoomNights = 0;
    let fallbackOccSum = 0;
    let cellCount = 0;

    (Array.isArray(years) ? years : []).forEach((rawYear) => {
        const y = Number(rawYear);
        if (!Number.isInteger(y) || y <= 0) return;

        (Array.isArray(months) ? months : []).forEach((rawMonth) => {
            const m = Number(rawMonth);
            if (!Number.isInteger(m) || m < 1 || m > 12) return;

            const item = byKey.get(`${y}-${m}`);
            totalRev += Number(item?.total) || 0;
            totalRoomRev += Number(item?.roomRevenue) || 0;
            totalServiceRev += Number(item?.serviceRevenue) || 0;
            totalDeposit += Number(item?.depositCollected) || 0;
            totalNights += Number(item?.nights) || 0;
            totalBookings += Number(item?.bookings) || 0;
            totalTxCount += Number(item?.txCount) || 0;
            availableRoomNights += getAvailableRoomNightsForMonth(roomCount, y, m);
            fallbackOccSum += Number(item?.occ) || 0;
            cellCount += 1;
        });
    });

    const { occ, adr, revPar } = computeRevenueMetrics({
        roomRevenue: totalRoomRev,
        nights: totalNights,
        availableRoomNights,
        fallbackOcc: cellCount > 0 ? fallbackOccSum / cellCount : 0
    });
    const settled = Math.max(0, totalRev - totalDeposit);

    return {
        totalRev,
        totalRoomRev,
        totalServiceRev,
        totalDeposit,
        totalNights,
        totalBookings,
        totalTxCount,
        availableRoomNights,
        occ,
        adr,
        revPar,
        settled
    };
}

/**
 * Trả về khung rỗng mặc định khi chưa nạp xong dữ liệu từ hệ thống
 */
export function generateDefaultHistoricalRevenue() {
    return {
        monthly: [],
        sampleTransactions: []
    };
}

/**
 * Tổng hợp số liệu tài chính trực tiếp từ danh sách giao dịch & đơn đặt phòng từ hệ thống
 */
export function buildDynamicHistoricalRevenue(transactions = [], bookings = [], rooms = []) {
    const confirmedTxs = (transactions || []).filter(isConfirmedTransaction);
    const activeBookings = (bookings || []).filter(
        (b) => b && !NON_STAY_BOOKING_STATUSES.has(b.status)
    );
    if (confirmedTxs.length === 0 && activeBookings.length === 0) {
        return generateDefaultHistoricalRevenue();
    }

    const roomCount = rooms && rooms.length > 0 ? rooms.length : 0;
    const monthlyMap = new Map();

    const ensureBucket = (year, month) => {
        const y = Number(year);
        const m = Number(month);
        const key = `${y}-${m}`;
        if (!monthlyMap.has(key)) {
            monthlyMap.set(key, {
                year: y,
                month: m,
                roomRevenue: 0,
                serviceRevenue: 0,
                depositCollected: 0,
                total: 0,
                nights: 0,
                occ: 0,
                bookings: 0,
                adr: 0,
                revPar: 0,
                availableRoomNights: 0,
                txCount: 0
            });
        }
        return monthlyMap.get(key);
    };

    // Duyệt qua tất cả giao dịch thực tế lấy từ hệ thống
    confirmedTxs.forEach((t) => {
        let year = t.year;
        let month = t.month;

        // Hỗ trợ cả DD/MM/YYYY ... lẫn HH:mm(:ss)? DD/MM/YYYY
        if ((!year || !month) && t.date) {
            const match = String(t.date).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
            if (match) {
                month = parseInt(match[2], 10);
                year = parseInt(match[3], 10);
            }
        }

        // Hoặc từ createdAtInstant (ISO 8601)
        if ((!year || !month) && t.createdAtInstant) {
            const parts = parseInstantPartsInVn(t.createdAtInstant);
            if (parts) {
                year = parseInt(parts.year, 10);
                month = parseInt(parts.month, 10);
            }
        }

        if (!year || !month || isNaN(year) || isNaN(month) || month < 1 || month > 12) return;

        const mItem = ensureBucket(year, month);
        const amount = Number(t.amount) || 0;
        const isOutflow = isOutflowTransaction(t);
        const signedAmount = isOutflow ? -amount : amount;
        mItem.total += signedAmount;
        mItem.txCount += 1;

        const tType = (t.type || '').toLowerCase();
        if (!isOutflow && (tType.includes('cọc') || tType.includes('50%'))) {
            mItem.depositCollected += amount;
        }

        if (isOutflow) {
            mItem.roomRevenue -= amount;
        } else if (isServiceTransaction(t)) {
            mItem.serviceRevenue += amount;
        } else {
            mItem.roomRevenue += amount;
        }
    });

    // Bổ sung dữ liệu đêm lưu trú & đơn đặt phòng từ hệ thống
    activeBookings.forEach((b) => {
        const checkInParts = parseDatePartsYmd(b.checkIn);
        if (!checkInParts) return;

        const checkInBucket = ensureBucket(checkInParts.year, checkInParts.month);
        checkInBucket.bookings += 1;

        const checkInUtcMs = Date.UTC(checkInParts.year, checkInParts.month - 1, checkInParts.day);
        const checkOutParts = parseDatePartsYmd(b.checkOut);
        const diffDays = checkOutParts
            ? Math.round(
                  (Date.UTC(checkOutParts.year, checkOutParts.month - 1, checkOutParts.day) -
                      checkInUtcMs) /
                      86400000
              )
            : 1;
        const nights = Number(b.nights) > 0 ? Number(b.nights) : Math.max(1, diffDays);
        const cappedNights = Math.min(90, Math.max(1, Math.round(nights)));

        for (let i = 0; i < cappedNights; i++) {
            const stayDate = new Date(checkInUtcMs + i * 86400000);
            const stayBucket = ensureBucket(stayDate.getUTCFullYear(), stayDate.getUTCMonth() + 1);
            stayBucket.nights += 1;
        }
    });

    // Đảm bảo đủ các năm cơ sở (tới năm hiện tại + 1) và mọi năm có dữ liệu trong DB
    const yearSet = new Set(getDefaultBaselineYears());
    Array.from(monthlyMap.values()).forEach((x) => {
        if (Number.isInteger(x.year) && x.year > 1900 && x.year < 2200) {
            yearSet.add(x.year);
        }
    });
    const existingYears = Array.from(yearSet).sort((a, b) => a - b);

    const fullMonthly = [];
    existingYears.forEach((y) => {
        for (let m = 1; m <= 12; m++) {
            const key = `${y}-${m}`;
            const availableRoomNights = getAvailableRoomNightsForMonth(roomCount, y, m);
            if (monthlyMap.has(key)) {
                const item = monthlyMap.get(key);
                const { occ, adr, revPar } = computeRevenueMetrics({
                    roomRevenue: item.roomRevenue,
                    nights: item.nights,
                    availableRoomNights
                });
                item.availableRoomNights = availableRoomNights;
                item.occ = occ;
                item.adr = adr;
                item.revPar = revPar;
                fullMonthly.push(item);
            } else {
                fullMonthly.push({
                    year: y,
                    month: m,
                    roomRevenue: 0,
                    serviceRevenue: 0,
                    depositCollected: 0,
                    total: 0,
                    nights: 0,
                    occ: 0,
                    bookings: 0,
                    adr: 0,
                    revPar: 0,
                    availableRoomNights,
                    txCount: 0
                });
            }
        }
    });

    return {
        monthly: fullMonthly,
        sampleTransactions: confirmedTxs
    };
}
