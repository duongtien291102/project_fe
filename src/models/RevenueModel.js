/**
 * ============================================================================
 * MODEL: RevenueModel
 * ============================================================================
 * Phân tích và thống kê tài chính khách sạn 100% THỜI GIAN THỰC TỪ DATABASE (Zero-Mock).
 * Tất cả chỉ số doanh thu, tiền cọc, số đêm, ADR, RevPAR, công suất phòng (Occupancy)
 * được tính toán trực tiếp từ các giao dịch (Transactions) và đơn đặt phòng (Bookings) trong MongoDB Atlas.
 */

import { isConfirmedTransaction } from './TransactionModel.js';

const DEFAULT_BASELINE_YEARS = [2024, 2025, 2026];
const HOTEL_TIMEZONE = 'Asia/Ho_Chi_Minh';

const VN_DATETIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
    timeZone: HOTEL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    hourCycle: 'h23'
});

function pad2(value) {
    return String(value).padStart(2, '0');
}

function parseInstantPartsInVn(value) {
    if (!value) return null;
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    const parts = VN_DATETIME_FORMATTER.formatToParts(d);
    const map = {};
    parts.forEach((p) => {
        if (p.type !== 'literal') map[p.type] = p.value;
    });
    const hour = map.hour === '24' ? '00' : map.hour;
    if (!hour || !map.minute || !map.day || !map.month || !map.year) return null;
    return {
        hour: pad2(hour),
        minute: pad2(map.minute),
        day: pad2(map.day),
        month: pad2(map.month),
        year: String(map.year),
        datePart: `${pad2(map.day)}/${pad2(map.month)}/${map.year}`,
        formatted: `${pad2(hour)}:${pad2(map.minute)} ${pad2(map.day)}/${pad2(map.month)}/${map.year}`
    };
}

/**
 * Chuẩn hóa ngày giờ giao dịch về định dạng thống nhất `HH:mm dd/MM/yyyy` (UTC+7).
 */
export function formatTransactionDateTime(txOrRaw) {
    if (txOrRaw === null || txOrRaw === undefined) return '---';
    const rawDate =
        typeof txOrRaw === 'string'
            ? txOrRaw.trim()
            : txOrRaw instanceof Date
              ? ''
              : String(txOrRaw?.date || '').trim();
    const rawInstant =
        txOrRaw instanceof Date
            ? txOrRaw
            : typeof txOrRaw === 'object' && txOrRaw
              ? txOrRaw.createdAtInstant || txOrRaw.createdAt || null
              : null;

    if (rawDate) {
        // HH:mm(:ss)? [,] DD/MM/YYYY
        const timeFirstMatch = rawDate.match(
            /^(\d{1,2}):(\d{1,2})(?::\d{1,2})?[,\s]+(\d{1,2})\/(\d{1,2})\/(\d{4})$/
        );
        if (timeFirstMatch) {
            const [, h, m, d, mo, y] = timeFirstMatch;
            return `${pad2(h)}:${pad2(m)} ${pad2(d)}/${pad2(mo)}/${y}`;
        }

        // DD/MM/YYYY [,] HH:mm(:ss)?
        const dateFirstMatch = rawDate.match(
            /^(\d{1,2})\/(\d{1,2})\/(\d{4})[,\s]+(\d{1,2}):(\d{1,2})(?::\d{1,2})?$/
        );
        if (dateFirstMatch) {
            const [, d, mo, y, h, m] = dateFirstMatch;
            return `${pad2(h)}:${pad2(m)} ${pad2(d)}/${pad2(mo)}/${y}`;
        }

        // Date-only DD/MM/YYYY
        const dateOnlyMatch = rawDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (dateOnlyMatch) {
            const [, d, mo, y] = dateOnlyMatch;
            const datePart = `${pad2(d)}/${pad2(mo)}/${y}`;
            if (rawInstant) {
                const instantParts = parseInstantPartsInVn(rawInstant);
                if (instantParts && instantParts.datePart === datePart) {
                    return instantParts.formatted;
                }
            }
            return `00:00 ${datePart}`;
        }

        // ISO 8601 with explicit timezone (Z or +/-HH:MM)
        if (/^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(rawDate)) {
            const instantParts = parseInstantPartsInVn(rawDate);
            if (instantParts) return instantParts.formatted;
        }

        // Local ISO-like YYYY-MM-DD[ T]HH:mm(:ss)?
        const isoLocalMatch = rawDate.match(
            /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{1,2}):(\d{1,2})(?::\d{1,2}(?:\.\d+)?)?$/
        );
        if (isoLocalMatch) {
            const [, y, mo, d, h, m] = isoLocalMatch;
            return `${pad2(h)}:${pad2(m)} ${d}/${mo}/${y}`;
        }

        // Date-only YYYY-MM-DD
        const isoDateOnlyMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (isoDateOnlyMatch) {
            const [, y, mo, d] = isoDateOnlyMatch;
            return `00:00 ${d}/${mo}/${y}`;
        }
    }

    if (rawInstant) {
        const instantParts = parseInstantPartsInVn(rawInstant);
        if (instantParts) return instantParts.formatted;
    }

    if (rawDate) {
        const fallbackParts = parseInstantPartsInVn(rawDate);
        return fallbackParts ? fallbackParts.formatted : rawDate;
    }

    return '---';
}

/**
 * Số ngày thực tế trong tháng (tính chính xác năm nhuận).
 */
export function getDaysInMonth(year, month) {
    const y = Number(year);
    const m = Number(month);
    if (!Number.isInteger(y) || y <= 0 || !Number.isInteger(m) || m < 1 || m > 12) {
        return 0;
    }
    return new Date(y, m, 0).getDate();
}

/**
 * Tổng số đêm phòng khả dụng thực tế trong tháng.
 */
export function getAvailableRoomNightsForMonth(roomCount, year, month) {
    const safeRooms = Math.max(0, Number(roomCount) || 0);
    return safeRooms > 0 ? safeRooms * getDaysInMonth(year, month) : 0;
}

/**
 * Tính chuẩn hóa Occupancy, ADR và RevPAR:
 * - ADR = RoomRevenue / Nights (chỉ tính tiền phòng, không gộp dịch vụ/minibar)
 * - RevPAR = RoomRevenue / ActualAvailableRoomNights (không làm tròn kép ADR * Occ%)
 */
export function computeRevenueMetrics({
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
    baselineYears = DEFAULT_BASELINE_YEARS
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
        years = [2026],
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
 * Trả về khung rỗng mặc định khi chưa nạp xong dữ liệu từ MongoDB
 */
export function generateDefaultHistoricalRevenue() {
    return {
        monthly: [],
        sampleTransactions: []
    };
}

/**
 * Tổng hợp số liệu tài chính trực tiếp từ danh sách giao dịch & đơn đặt phòng từ MongoDB
 */
export function buildDynamicHistoricalRevenue(transactions = [], bookings = [], rooms = []) {
    const confirmedTxs = (transactions || []).filter(isConfirmedTransaction);
    if (confirmedTxs.length === 0) {
        return generateDefaultHistoricalRevenue();
    }

    const roomCount = rooms && rooms.length > 0 ? rooms.length : 0;
    const monthlyMap = new Map();

    // Duyệt qua tất cả giao dịch thực tế lấy từ MongoDB Atlas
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

        if (!year || !month || isNaN(year) || isNaN(month)) return;

        const key = `${year}-${month}`;
        if (!monthlyMap.has(key)) {
            monthlyMap.set(key, {
                year: Number(year),
                month: Number(month),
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

        const mItem = monthlyMap.get(key);
        const amount = Number(t.amount) || 0;
        mItem.total += amount;
        mItem.txCount += 1;

        const tType = (t.type || '').toLowerCase();
        if (tType.includes('cọc') || tType.includes('50%')) {
            mItem.depositCollected += amount;
        }

        if (
            tType.includes('dịch vụ') ||
            tType.includes('minibar') ||
            tType.includes('ẩm thực') ||
            tType.includes('spa')
        ) {
            mItem.serviceRevenue += amount;
        } else {
            mItem.roomRevenue += amount;
        }
    });

    // Bổ sung dữ liệu đêm lưu trú & đơn đặt phòng từ Bookings của MongoDB
    (bookings || []).forEach((b) => {
        let checkInDate = null;
        if (b.checkIn) {
            if (b.checkIn.includes('-')) {
                checkInDate = new Date(b.checkIn);
            } else if (b.checkIn.includes('/')) {
                const parts = b.checkIn.split('/');
                if (parts.length === 3) {
                    checkInDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
                }
            }
        }

        if (checkInDate && !isNaN(checkInDate.getTime())) {
            const y = checkInDate.getFullYear();
            const m = checkInDate.getMonth() + 1;
            const key = `${y}-${m}`;

            if (monthlyMap.has(key)) {
                const mItem = monthlyMap.get(key);
                mItem.bookings += 1;
                mItem.nights += Number(b.nights) || 1;
            }
        }
    });

    // Đảm bảo đủ các năm có trong DB (ví dụ 2024, 2025, 2026) và đủ 12 tháng
    const existingYears = Array.from(new Set(Array.from(monthlyMap.values()).map((x) => x.year))).sort();
    if (existingYears.length === 0) existingYears.push(2026);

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
