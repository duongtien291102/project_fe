/**
 * ============================================================================
 * VIEW: RoomDetailView
 * ============================================================================
 * Trang chi tiết phòng nghỉ: hiển thị đầy đủ thông tin kiến trúc, tiện nghi,
 * dịch vụ đi kèm, lịch trống trực tiếp theo tháng và dự toán chi phí trước khi
 * khách bấm "Bắt đầu đặt phòng".
 */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
    ArrowLeft,
    ArrowRight,
    Bathtub,
    Bed,
    Buildings,
    CalendarBlank,
    CalendarCheck,
    CaretLeft,
    CaretRight,
    CarProfile,
    CheckCircle,
    Clock,
    Compass,
    FlowerLotus,
    ForkKnife,
    IdentificationCard,
    LockSimple,
    QrCode,
    Ruler,
    ShieldCheck,
    Sparkle,
    SwimmingPool,
    Television,
    Users,
    WarningCircle,
    WifiHigh,
    Wind,
} from '@phosphor-icons/react';
import { ApiService } from '../../models/ApiService.js';
import { SESSION_STORAGE_KEYS } from '../../models/StorageService.js';
import { ADDON_PRICES } from '../../models/BookingModel.js';
import { formatVND } from '../../models/TransactionModel.js';
import {
    Button,
    EmptyState,
    RoomCardSkeleton,
    StatusPill,
} from '../../components/ui/index.js';

const SPRING = { type: 'spring', stiffness: 100, damping: 20 };
const AVAILABILITY_STATES = new Set(['AVAILABLE', 'HELD', 'BOOKED', 'OCCUPIED', 'CLEANING', 'MAINTENANCE']);
const SESSION_SELECTION_KEY = SESSION_STORAGE_KEYS.ROOM_DETAIL_SELECTION;
const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const ROOM_FALLBACK_DESCRIPTIONS = {
    '301': 'Không gian Suite tầng cao sở hữu phòng khách tiếp đón riêng biệt, ban công thoáng rộng đón nắng sớm và nội thất gỗ óc chó kết hợp đá tự nhiên chuẩn 5 sao.',
    '302': 'Phòng Suite thiết kế mở tối ưu tầm nhìn hoàng hôn trên vịnh, tích hợp khu làm việc yên tĩnh, bồn tắm ngâm đá cẩm thạch và trải nghiệm nghỉ dưỡng riêng tư.',
};

function pad2(num) {
    return String(num).padStart(2, '0');
}

function formatIsoYmd(year, month, day) {
    return `${year}-${pad2(month)}-${pad2(day)}`;
}

function monthKeyFromYearMonth(year, month) {
    return `${year}-${pad2(month)}`;
}

function monthKeyFromIso(isoStr) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return '';
    return monthKeyFromYearMonth(parsed.year, parsed.month);
}

function parseMonthKey(monthKey) {
    const match = /^(\d{4})-(\d{2})$/.exec(monthKey || '');
    if (!match) return null;
    return { year: Number(match[1]), month: Number(match[2]) };
}

function getMonthDaysCount(year, month) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function getMondayStartOffset(year, month) {
    const utcDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    return (utcDay + 6) % 7;
}

function getNextMonthYearMonth(year, month) {
    if (month === 12) return { year: year + 1, month: 1 };
    return { year, month: month + 1 };
}

function getPrevMonthYearMonth(year, month) {
    if (month === 1) return { year: year - 1, month: 12 };
    return { year, month: month - 1 };
}

function listMonthKeysBetween(startIso, endIsoExclusive) {
    const start = parseIsoYmd(startIso);
    const end = parseIsoYmd(endIsoExclusive);
    if (!start || !end || startIso >= endIsoExclusive) return [];
    const lastNight = addDaysIso(endIsoExclusive, -1);
    const lastParsed = parseIsoYmd(lastNight);
    if (!lastParsed) return [];

    const keys = [];
    let cursor = { year: start.year, month: start.month };
    let guard = 0;
    while (
        guard < 24 &&
        (cursor.year < lastParsed.year ||
            (cursor.year === lastParsed.year && cursor.month <= lastParsed.month))
    ) {
        keys.push(monthKeyFromYearMonth(cursor.year, cursor.month));
        cursor = getNextMonthYearMonth(cursor.year, cursor.month);
        guard += 1;
    }
    return keys;
}

function getLocalTodayIso() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function parseIsoYmd(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const check = new Date(Date.UTC(year, month - 1, day));
    if (
        check.getUTCFullYear() !== year ||
        check.getUTCMonth() + 1 !== month ||
        check.getUTCDate() !== day
    ) {
        return null;
    }
    return { year, month, day };
}

function addDaysIso(isoStr, days) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return '';
    const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function daysBetweenIso(checkIn, checkOut) {
    const a = parseIsoYmd(checkIn);
    const b = parseIsoYmd(checkOut);
    if (!a || !b) return 0;
    const utcA = Date.UTC(a.year, a.month - 1, a.day);
    const utcB = Date.UTC(b.year, b.month - 1, b.day);
    return Math.round((utcB - utcA) / 86400000);
}

function readPersistedSelection(targetRoomId, searchParams, todayIso, tomorrowIso) {
    const fallbackIn = searchParams?.checkIn || todayIso;
    const fallbackOut =
        searchParams?.checkOut && searchParams.checkOut > fallbackIn
            ? searchParams.checkOut
            : addDaysIso(fallbackIn, 1) || tomorrowIso;
    const fallbackGuests = String(searchParams?.guests || '2');

    if (typeof window === 'undefined') {
        return { checkIn: fallbackIn, checkOut: fallbackOut, guests: fallbackGuests };
    }

    try {
        const urlParams = new URLSearchParams(window.location.search || '');
        const qIn = urlParams.get('checkIn');
        const qOut = urlParams.get('checkOut');
        const qGuests = urlParams.get('guests');
        if (parseIsoYmd(qIn) && parseIsoYmd(qOut) && qIn >= todayIso && qOut > qIn) {
            return {
                checkIn: qIn,
                checkOut: qOut,
                guests: qGuests ? String(qGuests) : fallbackGuests,
            };
        }
    } catch {
        // Ignore malformed URL query
    }

    try {
        const raw = window.sessionStorage.getItem(SESSION_SELECTION_KEY);
        if (raw) {
            const saved = JSON.parse(raw);
            const hasValidSavedDates =
                saved &&
                parseIsoYmd(saved.checkIn) &&
                parseIsoYmd(saved.checkOut) &&
                saved.checkIn >= todayIso &&
                saved.checkOut > saved.checkIn;

            if (hasValidSavedDates) {
                const isSearchDefault =
                    fallbackIn === todayIso && fallbackOut === tomorrowIso;
                const matchesSavedBase =
                    saved.baseSearchIn === fallbackIn &&
                    saved.baseSearchOut === fallbackOut;
                const matchesRoom =
                    !targetRoomId || !saved.roomId || String(saved.roomId) === String(targetRoomId);

                if ((isSearchDefault || matchesSavedBase) && matchesRoom) {
                    return {
                        checkIn: saved.checkIn,
                        checkOut: saved.checkOut,
                        guests: saved.guests ? String(saved.guests) : fallbackGuests,
                    };
                }
            }
        }
    } catch {
        // Ignore storage access errors
    }

    return { checkIn: fallbackIn, checkOut: fallbackOut, guests: fallbackGuests };
}

function savePersistedSelection(payload) {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(SESSION_SELECTION_KEY, JSON.stringify(payload));
    } catch {
        // Ignore storage quota/access errors
    }
}

function resolveAvailabilityState(room) {
    if (room?.availabilityState && AVAILABILITY_STATES.has(room.availabilityState)) {
        return room.availabilityState;
    }
    if (room?.status === 'Bảo trì') return 'MAINTENANCE';
    if (room?.status === 'Đang dọn') return 'CLEANING';
    if (room?.status === 'Đang thuê') return 'OCCUPIED';
    if (room?.status === 'Đã đặt') return 'BOOKED';
    if (room?.status === 'Trống') return 'AVAILABLE';
    return 'BOOKED';
}

function getRoomDescription(room) {
    if (room?.description) return room.description;
    if (room?.desc) return room.desc;
    const roomIdKey = room?.id != null ? String(room.id) : '';
    if (roomIdKey && ROOM_FALLBACK_DESCRIPTIONS[roomIdKey]) {
        return ROOM_FALLBACK_DESCRIPTIONS[roomIdKey];
    }

    const detailFragments = [
        room?.size ? `diện tích ${room.size}` : '',
        room?.beds ? `trang bị ${room.beds.toLowerCase()}` : '',
        room?.view ? `tầm nhìn ${room.view.toLowerCase()}` : '',
    ].filter(Boolean);
    const detailSuffix =
        detailFragments.length > 0 ? ` (${detailFragments.join(', ')}).` : '.';

    if (room?.type === 'Villa') {
        return `Biệt thự nghỉ dưỡng biệt lập với hồ bơi riêng, sân hiên gỗ tự nhiên hướng thẳng ra vịnh biển và không gian phòng khách mở đón trọn ánh sáng ban mai${detailSuffix}`;
    }
    if (room?.type === 'Suite') {
        return `Không gian Suite rộng thoáng với khu vực tiếp khách riêng biệt, ban công toàn cảnh và vật liệu đá tự nhiên cao cấp đạt chuẩn 5 sao${detailSuffix}`;
    }
    if (room?.type === 'Superior') {
        return `Phòng Superior cân bằng hoàn hảo giữa thiết kế tối giản hiện đại, ban công thoáng đãng và trải nghiệm nghỉ dưỡng yên tĩnh tuyệt đối${detailSuffix}`;
    }
    return `Không gian lưu trú tiêu chuẩn 5 sao với vật liệu tự nhiên, hệ thống cách âm tiêu chuẩn quốc tế và đầy đủ tiện nghi nghỉ dưỡng${detailSuffix}`;
}

function getRoomAmenities(room) {
    const base = [
        { Icon: WifiHigh, label: 'Wi-Fi tốc độ cao riêng biệt' },
        { Icon: Wind, label: 'Điều hòa trung tâm 2 chiều' },
        { Icon: Television, label: 'Smart TV 55" & âm thanh Hi-Fi' },
        { Icon: Bathtub, label: 'Phòng tắm đá tự nhiên & bồn tắm' },
        { Icon: IdentificationCard, label: 'Định danh CCCD điện tử không chờ' },
        { Icon: QrCode, label: 'Thanh toán VietQR NAPAS 0% phụ phí' },
    ];

    if (room?.type === 'Villa') {
        return [
            { Icon: SwimmingPool, label: 'Hồ bơi vô cực riêng & sân hiên gỗ' },
            { Icon: Sparkle, label: 'Quản gia riêng phục vụ 24/7' },
            ...base,
        ];
    }
    if (room?.type === 'Suite') {
        return [
            { Icon: Sparkle, label: 'Phòng khách riêng & bàn làm việc' },
            ...base,
        ];
    }
    return base;
}

function RoomDetailPhoto({ src, alt, className = '' }) {
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        setHasError(false);
    }, [src]);

    if (!src || hasError) {
        return (
            <div
                aria-label={alt}
                className={`bg-surface-recessed flex flex-col items-center justify-center gap-2 text-on-surface-subtle p-8 ${className}`}
            >
                <Buildings size={36} weight="regular" aria-hidden="true" />
                <span className="font-mono text-mono-xs uppercase tracking-[0.08em]">
                    Ảnh kiến trúc phòng
                </span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            onError={() => setHasError(true)}
            className={className}
        />
    );
}

function DetailRoomCalendar({
    roomId,
    checkIn = '',
    checkOut = '',
    nights = 1,
    minDate,
    onSelectRange,
    onAvailabilityChange,
}) {
    const todayIso = getLocalTodayIso();
    const effectiveMinDate = parseIsoYmd(minDate) ? minDate : todayIso;

    const initialAnchor =
        parseIsoYmd(checkIn) || parseIsoYmd(effectiveMinDate) || parseIsoYmd(todayIso);
    const [viewMonth, setViewMonth] = useState(() => ({
        year: initialAnchor.year,
        month: initialAnchor.month,
    }));

    const [calendarState, setCalendarState] = useState(() => ({
        roomId: roomId || null,
        booked: new Set(),
        held: new Set(),
        loadedMonths: new Set(),
    }));
    const [loadingCount, setLoadingCount] = useState(0);
    const [pendingStart, setPendingStart] = useState('');
    const [warningMsg, setWarningMsg] = useState('');
    const [infoMsg, setInfoMsg] = useState('');

    const requestedMonthsRef = useRef({ roomId: roomId || null, keys: new Set() });
    const isMountedRef = useRef(true);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    // Reset state when switching rooms
    useEffect(() => {
        requestedMonthsRef.current = { roomId: roomId || null, keys: new Set() };
        setPendingStart('');
        setWarningMsg('');
        setInfoMsg('');
        setCalendarState({
            roomId: roomId || null,
            booked: new Set(),
            held: new Set(),
            loadedMonths: new Set(),
        });
    }, [roomId]);

    // Sync visible month when external checkIn moves
    useEffect(() => {
        const parsed = parseIsoYmd(checkIn);
        if (parsed && !pendingStart) {
            setViewMonth((prev) =>
                prev.year === parsed.year && prev.month === parsed.month
                    ? prev
                    : { year: parsed.year, month: parsed.month }
            );
        }
    }, [checkIn, pendingStart]);

    // Compute which months should be loaded for viewMonth, next month, and active [checkIn, checkOut)
    const targetMonthKeys = useMemo(() => {
        const keys = new Set();
        const vmKey = monthKeyFromYearMonth(viewMonth.year, viewMonth.month);
        const nextM = getNextMonthYearMonth(viewMonth.year, viewMonth.month);
        keys.add(vmKey);
        keys.add(monthKeyFromYearMonth(nextM.year, nextM.month));

        const minParsed = parseIsoYmd(effectiveMinDate);
        if (minParsed) {
            const minNext = getNextMonthYearMonth(minParsed.year, minParsed.month);
            keys.add(monthKeyFromYearMonth(minParsed.year, minParsed.month));
            keys.add(monthKeyFromYearMonth(minNext.year, minNext.month));
        }

        if (parseIsoYmd(checkIn)) {
            keys.add(monthKeyFromIso(checkIn));
        }
        if (parseIsoYmd(checkOut)) {
            keys.add(monthKeyFromIso(checkOut));
        }
        if (parseIsoYmd(checkIn) && parseIsoYmd(checkOut) && checkIn < checkOut) {
            listMonthKeysBetween(checkIn, checkOut).forEach((k) => keys.add(k));
        }
        return Array.from(keys).filter(Boolean);
    }, [viewMonth.year, viewMonth.month, effectiveMinDate, checkIn, checkOut]);

    // Fetch missing months from Backend API
    useEffect(() => {
        if (!roomId || targetMonthKeys.length === 0) return;

        if (requestedMonthsRef.current.roomId !== roomId) {
            requestedMonthsRef.current = { roomId, keys: new Set() };
        }

        const missingKeys = targetMonthKeys.filter(
            (key) => !requestedMonthsRef.current.keys.has(key)
        );
        if (missingKeys.length === 0) return;

        missingKeys.forEach((monthKey) => {
            const parsed = parseMonthKey(monthKey);
            if (!parsed) return;
            requestedMonthsRef.current.keys.add(monthKey);

            const from = formatIsoYmd(parsed.year, parsed.month, 1);
            const nextM = getNextMonthYearMonth(parsed.year, parsed.month);
            const to = formatIsoYmd(nextM.year, nextM.month, 1);

            setLoadingCount((c) => c + 1);
            ApiService.getRoomCalendar(roomId, from, to)
                .then((data) => {
                    if (!isMountedRef.current || !data) return;
                    const incomingBooked = Array.isArray(data.bookedDates) ? data.bookedDates : [];
                    const incomingHeld = Array.isArray(data.heldDates) ? data.heldDates : [];
                    setCalendarState((prev) => {
                        const baseBooked =
                            prev.roomId === roomId ? new Set(prev.booked) : new Set();
                        const baseHeld =
                            prev.roomId === roomId ? new Set(prev.held) : new Set();
                        const baseLoaded =
                            prev.roomId === roomId ? new Set(prev.loadedMonths) : new Set();

                        for (let cur = from; cur < to; cur = addDaysIso(cur, 1)) {
                            baseBooked.delete(cur);
                            baseHeld.delete(cur);
                        }
                        incomingBooked.forEach((d) => baseBooked.add(d));
                        incomingHeld.forEach((d) => {
                            if (!baseBooked.has(d)) baseHeld.add(d);
                        });
                        baseLoaded.add(monthKey);

                        return {
                            roomId,
                            booked: baseBooked,
                            held: baseHeld,
                            loadedMonths: baseLoaded,
                        };
                    });
                })
                .finally(() => {
                    if (isMountedRef.current) {
                        setLoadingCount((c) => Math.max(0, c - 1));
                    }
                });
        });
    }, [roomId, targetMonthKeys]);

    const bookedSet = useMemo(
        () => (calendarState.roomId === roomId ? calendarState.booked : new Set()),
        [calendarState, roomId]
    );
    const heldSet = useMemo(
        () => (calendarState.roomId === roomId ? calendarState.held : new Set()),
        [calendarState, roomId]
    );
    const loadedMonths = useMemo(
        () => (calendarState.roomId === roomId ? calendarState.loadedMonths : new Set()),
        [calendarState, roomId]
    );

    const isLoading = loadingCount > 0;

    // Compute exact booked/held conflicts and nearest free start date
    const availabilitySummary = useMemo(() => {
        const hasValidRange = Boolean(
            parseIsoYmd(checkIn) && parseIsoYmd(checkOut) && checkIn < checkOut
        );
        const bookedConflicts = [];
        const heldConflicts = [];
        let hasLoadedRange = false;

        if (calendarState.roomId === roomId && hasValidRange) {
            const neededMonths = listMonthKeysBetween(checkIn, checkOut);
            hasLoadedRange =
                neededMonths.length > 0 && neededMonths.every((k) => loadedMonths.has(k));

            let cursor = checkIn;
            let guard = 0;
            while (cursor && cursor < checkOut && guard < 366) {
                if (bookedSet.has(cursor)) {
                    bookedConflicts.push(cursor);
                } else if (heldSet.has(cursor)) {
                    heldConflicts.push(cursor);
                }
                cursor = addDaysIso(cursor, 1);
                guard += 1;
            }
        }

        const safeNights = Math.max(1, Number(nights) || 1);
        let suggestedNextAvailableDate = '';
        if (calendarState.roomId === roomId && loadedMonths.size > 0) {
            for (let offset = 0; offset < 90; offset += 1) {
                const candidate = addDaysIso(effectiveMinDate, offset);
                if (!candidate) break;
                let allFree = true;
                for (let n = 0; n < safeNights; n += 1) {
                    const stayDate = addDaysIso(candidate, n);
                    const mKey = monthKeyFromIso(stayDate);
                    if (!loadedMonths.has(mKey) || bookedSet.has(stayDate) || heldSet.has(stayDate)) {
                        allFree = false;
                        break;
                    }
                }
                if (allFree) {
                    suggestedNextAvailableDate = candidate;
                    break;
                }
            }
        }

        return {
            bookedConflicts,
            heldConflicts,
            hasLoadedRange,
            isLoading,
            suggestedNextAvailableDate,
        };
    }, [
        calendarState.roomId,
        roomId,
        checkIn,
        checkOut,
        loadedMonths,
        bookedSet,
        heldSet,
        nights,
        effectiveMinDate,
        isLoading,
    ]);

    useEffect(() => {
        onAvailabilityChange?.(availabilitySummary);
    }, [availabilitySummary, onAvailabilityChange]);

    const calendarCells = useMemo(() => {
        const daysCount = getMonthDaysCount(viewMonth.year, viewMonth.month);
        const startOffset = getMondayStartOffset(viewMonth.year, viewMonth.month);
        const cells = [];

        for (let i = 0; i < startOffset; i += 1) {
            cells.push({ key: `empty-${i}`, empty: true });
        }
        for (let day = 1; day <= daysCount; day += 1) {
            const iso = formatIsoYmd(viewMonth.year, viewMonth.month, day);
            cells.push({
                key: iso,
                empty: false,
                day,
                iso,
            });
        }
        return cells;
    }, [viewMonth.year, viewMonth.month]);

    const minParsed = parseIsoYmd(effectiveMinDate);
    const isAtMinMonth =
        minParsed &&
        (viewMonth.year < minParsed.year ||
            (viewMonth.year === minParsed.year && viewMonth.month <= minParsed.month));

    const handlePrevMonth = () => {
        if (isAtMinMonth) return;
        setViewMonth((prev) => getPrevMonthYearMonth(prev.year, prev.month));
    };

    const handleNextMonth = () => {
        setViewMonth((prev) => getNextMonthYearMonth(prev.year, prev.month));
    };

    const handleDayClick = (iso) => {
        if (iso < effectiveMinDate) return;

        const isBooked = bookedSet.has(iso);
        const isHeld = !isBooked && heldSet.has(iso);

        // Step 1: Selecting check-in date (or restarting)
        if (!pendingStart || iso <= pendingStart) {
            if (isBooked) {
                setWarningMsg('Ngày này đã kín lịch, không thể chọn làm ngày nhận phòng.');
                setInfoMsg('');
                return;
            }
            if (isHeld) {
                setWarningMsg(
                    'Ngày này đang có khách giữ chỗ chờ VietQR, không thể chọn làm ngày nhận phòng.'
                );
                setInfoMsg('');
                return;
            }
            setPendingStart(iso);
            setWarningMsg('');
            setInfoMsg('');
            return;
        }

        // Step 2: Validate every stay night in [pendingStart, iso)
        let hasBookedNight = false;
        let hasHeldNight = false;
        for (let cursor = pendingStart; cursor < iso; cursor = addDaysIso(cursor, 1)) {
            if (bookedSet.has(cursor)) {
                hasBookedNight = true;
                break;
            }
            if (heldSet.has(cursor)) {
                hasHeldNight = true;
            }
        }

        if (hasBookedNight) {
            setWarningMsg(
                'Khoảng ngày bạn chọn cắt ngang ngày đã kín lịch. Vui lòng chọn khoảng trống khác.'
            );
            setInfoMsg('');
            return;
        }
        if (hasHeldNight) {
            setWarningMsg(
                'Khoảng ngày bạn chọn có đêm đang giữ chỗ chờ VietQR. Vui lòng chọn khoảng ngày trống khác.'
            );
            setInfoMsg('');
            return;
        }

        const nextRange = { checkIn: pendingStart, checkOut: iso };
        setPendingStart('');
        setWarningMsg('');
        setInfoMsg('');
        onSelectRange?.(nextRange);
    };

    const hasValidPropRange = Boolean(checkIn && checkOut && checkIn < checkOut);
    const activeStart = pendingStart || (hasValidPropRange ? checkIn : '');
    const activeEnd = pendingStart ? '' : hasValidPropRange ? checkOut : '';

    return (
        <div className="bg-surface border border-hairline rounded-card p-2.5 sm:p-4 flex flex-col gap-3">
            {/* Header & Month Navigation */}
            <div className="flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={handlePrevMonth}
                    disabled={isAtMinMonth}
                    aria-label="Tháng trước"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 rounded-control border border-hairline bg-surface text-label-md text-on-surface hover:bg-surface-recessed disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                    <CaretLeft size={16} weight="bold" aria-hidden="true" />
                    <span className="hidden sm:inline">Tháng trước</span>
                </button>

                <div className="flex items-center gap-2 min-w-0">
                    <CalendarBlank size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                    <span className="font-headline text-[15px] leading-[20px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                        {`Tháng ${pad2(viewMonth.month)} / ${viewMonth.year}`}
                    </span>
                    {isLoading && (
                        <span className="hidden sm:inline font-mono text-mono-xs text-on-surface-subtle">
                            Đang tải...
                        </span>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleNextMonth}
                    aria-label="Tháng sau"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 rounded-control border border-hairline bg-surface text-label-md text-on-surface hover:bg-surface-recessed cursor-pointer transition-colors"
                >
                    <span className="hidden sm:inline">Tháng sau</span>
                    <CaretRight size={16} weight="bold" aria-hidden="true" />
                </button>
            </div>

            {/* 7-column Weekday Header (T2 -> CN) */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
                {WEEKDAY_LABELS.map((label) => (
                    <div
                        key={label}
                        className="py-1 font-mono text-mono-xs uppercase text-on-surface-subtle"
                    >
                        {label}
                    </div>
                ))}
            </div>

            {/* Calendar Day Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {calendarCells.map((cell) => {
                    if (cell.empty) {
                        return <div key={cell.key} className="min-h-[44px]" aria-hidden="true" />;
                    }

                    const { iso, day } = cell;
                    const isPast = iso < effectiveMinDate;
                    const isBooked = bookedSet.has(iso);
                    const isHeld = !isBooked && heldSet.has(iso);

                    const isSelectedStart = Boolean(activeStart && iso === activeStart);
                    const isSelectedEnd = Boolean(activeEnd && iso === activeEnd);
                    const isSelectedMiddle = Boolean(
                        activeStart && activeEnd && iso > activeStart && iso < activeEnd
                    );
                    const isSelectedEndpoint = isSelectedStart || isSelectedEnd;
                    const isSelectedStayNight = isSelectedStart || isSelectedMiddle;

                    const isConflictBooked = isSelectedStayNight && isBooked;
                    const isConflictHeld = isSelectedStayNight && isHeld;
                    const isConflict = isConflictBooked || isConflictHeld;

                    const canPickAsCheckout = Boolean(pendingStart && iso > pendingStart);
                    const isDisabled = isPast || ((isBooked || isHeld) && !canPickAsCheckout);

                    let cellStyle =
                        'bg-surface text-on-surface border-hairline/60 hover:bg-surface-recessed hover:border-primary/40';
                    if (isConflict) {
                        cellStyle =
                            'bg-status-occupied-bg text-status-occupied-text border-2 border-status-occupied-dot ring-1 ring-status-occupied-dot/40 font-semibold';
                    } else if (isSelectedEndpoint) {
                        cellStyle =
                            'bg-primary text-on-primary font-semibold border-primary shadow-xs';
                    } else if (isSelectedMiddle) {
                        cellStyle =
                            'bg-primary-soft text-primary font-medium border-primary-border';
                    } else if (isPast) {
                        cellStyle =
                            'bg-surface-recessed/50 text-on-surface-subtle/50 border-transparent cursor-not-allowed';
                    } else if (isBooked) {
                        cellStyle = canPickAsCheckout
                            ? 'bg-status-occupied-bg/75 text-status-occupied-text border-status-occupied-dot/30 hover:ring-1 hover:ring-primary/50'
                            : 'bg-status-occupied-bg/75 text-status-occupied-text border-status-occupied-dot/30 cursor-not-allowed';
                    } else if (isHeld) {
                        cellStyle = canPickAsCheckout
                            ? 'bg-status-pending-bg text-status-pending-text border-status-pending-dot/60 font-medium hover:ring-1 hover:ring-primary/50'
                            : 'bg-status-pending-bg text-status-pending-text border-status-pending-dot/60 font-medium cursor-not-allowed';
                    }

                    const cellTitle = isConflictBooked
                        ? 'Xung đột: Ngày đã kín lịch'
                        : isConflictHeld
                            ? 'Xung đột: Ngày đang có khách giữ chỗ chờ VietQR'
                            : isBooked
                                ? canPickAsCheckout
                                    ? 'Đã kín đêm này (có thể chọn làm ngày trả phòng)'
                                    : 'Đã kín lịch'
                                : isHeld
                                    ? canPickAsCheckout
                                        ? 'Đang giữ chỗ chờ VietQR (có thể chọn làm ngày trả phòng)'
                                        : 'Đang giữ chỗ chờ VietQR'
                                    : isPast
                                        ? 'Ngày đã qua'
                                        : iso;

                    const ariaSuffix = isConflictBooked
                        ? ' - Trùng lịch đã đặt'
                        : isConflictHeld
                            ? ' - Trùng lịch đang giữ chỗ'
                            : isBooked
                                ? ' - Đã đặt'
                                : isHeld
                                    ? ' - Đang giữ chỗ'
                                    : '';

                    return (
                        <button
                            key={cell.key}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => handleDayClick(iso)}
                            title={cellTitle}
                            data-conflict={isConflictBooked ? 'booked' : isConflictHeld ? 'held' : undefined}
                            data-status={isConflict ? 'conflict' : isBooked ? 'booked' : isHeld ? 'held' : isPast ? 'past' : 'available'}
                            aria-label={`Ngày ${iso}${ariaSuffix}`}
                            aria-pressed={isSelectedEndpoint || isSelectedMiddle}
                            className={[
                                'min-h-[44px] py-1 px-0.5 rounded-control border font-mono text-[12px] leading-none tabular-nums flex flex-col items-center justify-center gap-0.5 transition-colors duration-150',
                                !isDisabled ? 'cursor-pointer' : '',
                                cellStyle,
                            ]
                                .filter(Boolean)
                                .join(' ')}
                        >
                            {isConflict ? (
                                <>
                                    <span className="inline-flex items-center gap-0.5 leading-none">
                                        <span className="line-through leading-none">{day}</span>
                                        <WarningCircle
                                            size={11}
                                            weight="fill"
                                            className="text-status-occupied-dot shrink-0"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <span className="text-[8.5px] sm:text-[9px] leading-none tracking-[-0.02em] font-label font-semibold text-status-occupied-text whitespace-nowrap">
                                        {isConflictHeld ? 'Giữ chỗ' : 'Trùng'}
                                    </span>
                                </>
                            ) : isBooked && !isPast ? (
                                <>
                                    <span className="line-through leading-none">{day}</span>
                                    <span className="text-[8.5px] sm:text-[9px] leading-none font-label font-medium text-status-occupied-text whitespace-nowrap">
                                        Kín
                                    </span>
                                </>
                            ) : isHeld && !isPast ? (
                                <>
                                    <span className="inline-flex items-center gap-0.5 leading-none">
                                        <span
                                            className="w-1.5 h-1.5 rounded-full bg-status-pending-dot shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span className="leading-none">{day}</span>
                                    </span>
                                    <span className="text-[8.5px] sm:text-[9px] leading-none tracking-[-0.02em] font-label font-semibold text-status-pending-text whitespace-nowrap">
                                        Giữ chỗ
                                    </span>
                                </>
                            ) : (
                                <span className="leading-none">{day}</span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Interactive Prompt / Validation Feedback */}
            {pendingStart && !warningMsg && (
                <p className="font-body text-[12px] leading-[16px] text-primary">
                    {`Đang chọn nhận phòng ${pendingStart} — chạm vào ngày trả phòng tiếp theo.`}
                </p>
            )}
            {warningMsg && (
                <p
                    role="alert"
                    className="flex items-start gap-1.5 font-body text-[12px] leading-[16px] text-status-occupied-text bg-status-occupied-bg/70 border border-status-occupied-dot/30 rounded-control px-2.5 py-2"
                >
                    <WarningCircle size={15} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{warningMsg}</span>
                </p>
            )}
            {!warningMsg && infoMsg && (
                <p className="flex items-start gap-1.5 font-body text-[12px] leading-[16px] text-status-pending-text bg-status-pending-bg/80 border border-status-pending-dot/30 rounded-control px-2.5 py-2">
                    <WarningCircle size={15} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{infoMsg}</span>
                </p>
            )}

            {/* Legend */}
            <div className="pt-2 border-t border-hairline flex flex-wrap items-center gap-x-4 gap-y-1.5 font-label text-[11px] leading-[14px] text-on-surface-muted">
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[4px] bg-surface border border-hairline shrink-0" aria-hidden="true" />
                    <span>Còn trống</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[4px] bg-status-pending-bg border border-status-pending-dot shrink-0" aria-hidden="true" />
                    <span>Đang giữ chỗ</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[4px] bg-status-occupied-bg/75 border border-status-occupied-dot/40 shrink-0" aria-hidden="true" />
                    <span>Đã đặt</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[4px] bg-primary shrink-0" aria-hidden="true" />
                    <span>Đang chọn</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[4px] bg-status-occupied-bg border-2 border-status-occupied-dot flex items-center justify-center shrink-0" aria-hidden="true">
                        <WarningCircle size={8} weight="fill" className="text-status-occupied-dot" />
                    </span>
                    <span>Trùng lịch</span>
                </span>
            </div>
        </div>
    );
}

export default function RoomDetailView({
    room,
    roomId,
    otherRooms = [],
    searchParams = null,
    isLoading = false,
    onBack,
    onSelectOtherRoom,
    onStartBooking,
}) {
    const shouldReduceMotion = useReducedMotion();
    const formId = useId();
    const todayIso = getLocalTodayIso();
    const tomorrowIso = addDaysIso(todayIso, 1);
    const activeRoomId = String(room?.id || roomId || '');

    const initialSelection = useMemo(
        () => readPersistedSelection(activeRoomId, searchParams, todayIso, tomorrowIso),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        []
    );

    const [checkIn, setCheckIn] = useState(initialSelection.checkIn);
    const [checkOut, setCheckOut] = useState(initialSelection.checkOut);
    const [guests, setGuests] = useState(() => {
        const requested = Number(initialSelection.guests) || 2;
        const cap = Number(room?.maxGuests) || 0;
        if (cap > 0) return String(Math.min(Math.max(1, requested), cap));
        return String(Math.max(1, requested));
    });
    const [calendarMeta, setCalendarMeta] = useState({
        bookedConflicts: [],
        heldConflicts: [],
        hasLoadedRange: false,
        isLoading: false,
        suggestedNextAvailableDate: '',
    });

    const lastRoomIdRef = useRef(activeRoomId);
    const headingRef = useRef(null);
    const backButtonRef = useRef(null);
    const lastFocusedRoomIdRef = useRef(null);
    const enterTriggeredBtnRef = useRef(null);
    const hasRoom = Boolean(room);
    const lastSearchRef = useRef({
        checkIn: searchParams?.checkIn || '',
        checkOut: searchParams?.checkOut || '',
        guests: searchParams?.guests != null ? String(searchParams.guests) : '',
    });

    useEffect(() => {
        if (!activeRoomId || !hasRoom) return undefined;
        if (lastFocusedRoomIdRef.current === activeRoomId) return undefined;
        if (document.querySelector('[role="dialog"]')) return undefined;
        const rafId = window.requestAnimationFrame(() => {
            const target = headingRef.current || backButtonRef.current;
            if (target && typeof target.focus === 'function') {
                try {
                    target.focus({ preventScroll: true });
                } catch {
                    target.focus();
                }
                lastFocusedRoomIdRef.current = activeRoomId;
            }
        });
        return () => window.cancelAnimationFrame(rafId);
    }, [activeRoomId, hasRoom]);

    // Re-sync when actually navigating to another room or when searchParams genuinely changes externally
    useEffect(() => {
        const prevSearch = lastSearchRef.current;
        const nextSearchIn = searchParams?.checkIn || '';
        const nextSearchOut = searchParams?.checkOut || '';
        const nextSearchGuests = searchParams?.guests != null ? String(searchParams.guests) : '';

        const roomChanged = activeRoomId !== lastRoomIdRef.current;
        const searchDatesChanged =
            nextSearchIn !== prevSearch.checkIn || nextSearchOut !== prevSearch.checkOut;

        if (roomChanged) {
            const restored = readPersistedSelection(activeRoomId, searchParams, todayIso, tomorrowIso);
            setCheckIn(restored.checkIn);
            setCheckOut(restored.checkOut);
            const cap = Number(room?.maxGuests) || 0;
            const reqG = Number(restored.guests) || 2;
            setGuests(cap > 0 ? String(Math.min(Math.max(1, reqG), cap)) : String(Math.max(1, reqG)));
            setCalendarMeta({
                bookedConflicts: [],
                heldConflicts: [],
                hasLoadedRange: false,
                isLoading: false,
                suggestedNextAvailableDate: '',
            });
            lastRoomIdRef.current = activeRoomId;
        } else if (searchDatesChanged) {
            const nextIn = nextSearchIn || todayIso;
            const nextOut = nextSearchOut || addDaysIso(nextIn, 1);
            setCheckIn(nextIn);
            setCheckOut(nextOut);
        }

        if (nextSearchGuests !== prevSearch.guests && !roomChanged) {
            const cap = Number(room?.maxGuests) || 0;
            const reqG = Number(nextSearchGuests) || 2;
            setGuests(cap > 0 ? String(Math.min(Math.max(1, reqG), cap)) : String(Math.max(1, reqG)));
        }

        lastSearchRef.current = {
            checkIn: nextSearchIn,
            checkOut: nextSearchOut,
            guests: nextSearchGuests,
        };
    }, [activeRoomId, room?.maxGuests, searchParams, todayIso, tomorrowIso]);

    // Clamp guests once room capacity finishes loading without overwriting checkIn/checkOut
    useEffect(() => {
        const cap = Number(room?.maxGuests) || 0;
        if (cap <= 0) return;
        setGuests((prev) => {
            const current = Number(prev) || 1;
            const clamped = Math.min(Math.max(1, current), cap);
            return String(clamped) === String(prev) ? prev : String(clamped);
        });
    }, [room?.maxGuests]);

    // Persist checkIn/checkOut/guests across F5 using sessionStorage
    useEffect(() => {
        if (!parseIsoYmd(checkIn) || !parseIsoYmd(checkOut) || checkIn < todayIso || checkOut <= checkIn) {
            return;
        }
        savePersistedSelection({
            roomId: activeRoomId,
            checkIn,
            checkOut,
            guests,
            baseSearchIn: searchParams?.checkIn || todayIso,
            baseSearchOut: searchParams?.checkOut || tomorrowIso,
        });
    }, [activeRoomId, checkIn, checkOut, guests, searchParams?.checkIn, searchParams?.checkOut, todayIso, tomorrowIso]);

    const handleAvailabilityChange = useCallback((summary) => {
        setCalendarMeta(summary);
    }, []);

    const maxGuests = Math.max(1, Number(room?.maxGuests) || 2);
    const requestedGuests = Number(searchParams?.guests) || 0;
    const isGuestCountCapped = requestedGuests > maxGuests;

    const rawNights = daysBetweenIso(checkIn, checkOut);
    const isDateRangeValid = Boolean(
        parseIsoYmd(checkIn) &&
        parseIsoYmd(checkOut) &&
        checkIn >= todayIso &&
        rawNights > 0
    );
    const nights = Math.max(1, rawNights || 1);

    const availabilityState = resolveAvailabilityState(room);
    const isMaintenance = availabilityState === 'MAINTENANCE';
    const isSameAsSearchRange = Boolean(
        searchParams?.checkIn &&
        searchParams?.checkOut &&
        checkIn === searchParams.checkIn &&
        checkOut === searchParams.checkOut
    );

    const hasBookedConflicts = calendarMeta.bookedConflicts.length > 0;
    const hasHeldConflicts = calendarMeta.heldConflicts.length > 0;
    const isRoomHeldForCurrentRange =
        hasHeldConflicts || (isSameAsSearchRange && availabilityState === 'HELD');
    const isRoomBlockedByInitialState =
        !calendarMeta.hasLoadedRange &&
        isSameAsSearchRange &&
        (availabilityState === 'BOOKED' ||
            availabilityState === 'OCCUPIED' ||
            availabilityState === 'CLEANING');
    const hasAnyConflict =
        hasBookedConflicts || isRoomHeldForCurrentRange || isRoomBlockedByInitialState;

    const effectiveNextAvailableDate =
        calendarMeta.suggestedNextAvailableDate || room?.nextAvailableDate || '';

    const nightlyPrice = Number(room?.price) || 0;
    const estimatedTotal = nightlyPrice * nights;

    const amenities = useMemo(() => getRoomAmenities(room), [room]);
    const addonsPreview = useMemo(
        () => [
            {
                Icon: ForkKnife,
                name: 'Buffet Sáng Michelin',
                priceLabel: `${formatVND(ADDON_PRICES['Buffet Sáng Michelin'])} / đêm`,
            },
            {
                Icon: CarProfile,
                name: 'Đưa Đón Sân Bay',
                priceLabel: `${formatVND(ADDON_PRICES['Đưa Đón Sân Bay'])} / lượt`,
            },
            {
                Icon: FlowerLotus,
                name: 'Lotus Spa',
                priceLabel: `${formatVND(ADDON_PRICES['Lotus Spa'])} / gói`,
            },
        ],
        []
    );

    const relatedRooms = useMemo(() => {
        if (!Array.isArray(otherRooms)) return [];
        return otherRooms
            .filter((r) => String(r.id) !== String(room?.id || roomId))
            .slice(0, 3);
    }, [otherRooms, room?.id, roomId]);

    const handleCheckInChange = (nextVal) => {
        setCheckIn(nextVal);
        if (nextVal && (!checkOut || checkOut <= nextVal)) {
            setCheckOut(addDaysIso(nextVal, 1));
        }
    };

    const handleCalendarRangeSelect = ({ checkIn: calIn, checkOut: calOut }) => {
        if (calIn) setCheckIn(calIn);
        if (calOut) setCheckOut(calOut);
    };

    const handleApplyNextAvailable = () => {
        if (!effectiveNextAvailableDate) return;
        const nextIn = effectiveNextAvailableDate;
        const nextOut = addDaysIso(nextIn, nights);
        setCheckIn(nextIn);
        if (nextOut) setCheckOut(nextOut);
    };

    const renderStatusBadge = (targetRoom, useLiveCalendar = false) => {
        if (useLiveCalendar && !isMaintenance) {
            if (hasBookedConflicts || isRoomBlockedByInitialState) {
                return <StatusPill tone="occupied" label="Đã kín ngày đã chọn" />;
            }
            if (isRoomHeldForCurrentRange) {
                return <StatusPill tone="pending" label="Đang giữ chỗ" />;
            }
            if (calendarMeta.hasLoadedRange && isDateRangeValid) {
                return <StatusPill tone="available" label="Còn trống" />;
            }
        }
        const state = resolveAvailabilityState(targetRoom);
        if (state === 'AVAILABLE') return <StatusPill tone="available" label="Còn trống" />;
        if (state === 'HELD') return <StatusPill tone="pending" label="Đang giữ chỗ" />;
        if (state === 'OCCUPIED') return <StatusPill tone="occupied" label="Đang thuê" />;
        if (state === 'CLEANING') return <StatusPill tone="info" label="Đang dọn" />;
        if (state === 'MAINTENANCE') return <StatusPill tone="neutral" label="Bảo trì" />;
        return <StatusPill tone="occupied" label="Đã kín ngày đã chọn" />;
    };

    if (isLoading && !room) {
        return (
            <section className="py-10 md:py-14 bg-canvas">
                <div className="max-w-[1400px] mx-auto px-4 md:px-8 flex flex-col gap-6">
                    <div className="h-10 w-48 rounded-control bg-surface-recessed animate-pulse" />
                    <RoomCardSkeleton featured />
                </div>
            </section>
        );
    }

    if (!room) {
        return (
            <section className="py-12 md:py-16 bg-canvas">
                <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                    <EmptyState
                        icon={Bed}
                        title="Không tìm thấy thông tin phòng"
                        description={`Phòng ${roomId || ''} không tồn tại hoặc dữ liệu đang được đồng bộ lại.`}
                        actionLabel="Quay lại danh sách phòng"
                        onAction={() => onBack?.('#rooms')}
                    />
                </div>
            </section>
        );
    }

    const canStartBooking = !isMaintenance && isDateRangeValid && !hasAnyConflict;

    const motionProps = shouldReduceMotion
        ? {}
        : {
              initial: { opacity: 0, y: 12 },
              animate: { opacity: 1, y: 0 },
              transition: SPRING,
          };

    return (
        <section aria-label={`Chi tiết phòng ${room.name}`} className="py-8 md:py-12 bg-canvas">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8 flex flex-col gap-8">
                {/* Top Back & Breadcrumb Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-hairline">
                    <Button
                        ref={backButtonRef}
                        variant="secondary"
                        size="md"
                        leftIcon={<ArrowLeft size={18} weight="regular" aria-hidden="true" />}
                        onClick={() => onBack?.('#rooms')}
                    >
                        Quay lại danh sách phòng
                    </Button>

                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-mono-xs text-on-surface-subtle">
                        <button
                            type="button"
                            onClick={() => onBack?.('#home')}
                            className="hover:text-on-surface transition-colors cursor-pointer"
                        >
                            Trang chủ
                        </button>
                        <span>/</span>
                        <button
                            type="button"
                            onClick={() => onBack?.('#rooms')}
                            className="hover:text-on-surface transition-colors cursor-pointer"
                        >
                            Phòng nghỉ
                        </button>
                        <span>/</span>
                        <span className="text-on-surface font-semibold tabular-nums">
                            Phòng {room.id}
                        </span>
                    </nav>
                </div>

                {/* Main 12-Column Detail Layout */}
                <motion.div {...motionProps} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column (7 cols): Photo, Specs, Amenities, Addons, Calendar, Policy */}
                    <div className="lg:col-span-7 flex flex-col gap-8">
                        {/* Hero Photo */}
                        <div className="bg-surface border border-hairline rounded-card overflow-hidden shadow-card">
                            <RoomDetailPhoto
                                src={room.image}
                                alt={`${room.name} - Phòng ${room.id}`}
                                className="w-full aspect-[16/10] object-cover"
                            />
                        </div>

                        {/* Room Identity & Description */}
                        <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <span className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle tabular-nums">
                                    PHÒNG {room.id} · {room.type}
                                </span>
                                {renderStatusBadge(room, true)}
                            </div>

                            <h1
                                ref={headingRef}
                                tabIndex={-1}
                                className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance pb-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 rounded-[4px]"
                            >
                                {room.name}
                            </h1>

                            <p className="font-body text-body-md text-on-surface-muted text-pretty">
                                {getRoomDescription(room)}
                            </p>

                            {/* 4 Architectural Specs */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-hairline">
                                <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                                    <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        <Bed size={15} weight="regular" aria-hidden="true" />
                                        Giường
                                    </span>
                                    <span className="font-label text-body-sm font-medium text-on-surface">
                                        {room.beds || '1 Giường King'}
                                    </span>
                                </div>

                                <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                                    <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        <Ruler size={15} weight="regular" aria-hidden="true" />
                                        Diện tích
                                    </span>
                                    <span className="font-mono text-body-sm font-medium text-on-surface tabular-nums">
                                        {room.size || '42 m²'}
                                    </span>
                                </div>

                                <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                                    <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        <Users size={15} weight="regular" aria-hidden="true" />
                                        Sức chứa
                                    </span>
                                    <span className="font-mono text-body-sm font-medium text-on-surface tabular-nums">
                                        Tối đa {maxGuests} khách
                                    </span>
                                </div>

                                <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                                    <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                                        <Compass size={15} weight="regular" aria-hidden="true" />
                                        Hướng nhìn
                                    </span>
                                    <span className="font-label text-body-sm font-medium text-on-surface">
                                        {room.view || 'Hướng biển'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Amenities & Privileges */}
                        <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
                            <div className="flex flex-col gap-1">
                                <h2 className="font-headline text-title-md text-on-surface">
                                    Tiện nghi &amp; Đặc quyền lưu trú
                                </h2>
                                <p className="font-body text-body-sm text-on-surface-muted">
                                    Trang bị tiêu chuẩn 5 sao đi kèm trong suốt thời gian nghỉ dưỡng tại Phòng {room.id}.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {amenities.map(({ Icon, label }, idx) => (
                                    <div
                                        key={idx}
                                        className="flex items-center gap-3 px-4 py-3 rounded-control bg-canvas border border-hairline"
                                    >
                                        <Icon size={18} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                        <span className="font-body text-body-sm text-on-surface">{label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Optional Add-on Services Preview */}
                        <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
                            <div className="flex flex-col gap-1">
                                <h2 className="font-headline text-title-md text-on-surface">
                                    Dịch vụ nâng cao tùy chọn
                                </h2>
                                <p className="font-body text-body-sm text-on-surface-muted">
                                    Quý khách có thể chọn thêm các dịch vụ này ở bước xác nhận đặt phòng tiếp theo.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {addonsPreview.map(({ Icon, name, priceLabel }) => (
                                    <div
                                        key={name}
                                        className="p-4 rounded-control bg-surface-recessed/70 border border-hairline flex flex-col gap-2"
                                    >
                                        <Icon size={20} weight="regular" className="text-primary" aria-hidden="true" />
                                        <span className="font-label text-label-md font-semibold text-on-surface">
                                            {name}
                                        </span>
                                        <span className="font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                            {priceLabel}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Live Availability Calendar */}
                        <div className="bg-surface border border-hairline rounded-card p-4 sm:p-6 md:p-8 shadow-card flex flex-col gap-4">
                            <div className="flex flex-col gap-1">
                                <h2 className="font-headline text-title-md text-on-surface">
                                    Lịch trống trực tiếp theo tháng
                                </h2>
                                <p className="font-body text-body-sm text-on-surface-muted">
                                    Chọn trực tiếp ngày nhận và ngày trả phòng trên lịch để kiểm tra tình trạng phòng thực tế từ máy chủ.
                                </p>
                            </div>

                            <DetailRoomCalendar
                                roomId={room.id}
                                checkIn={checkIn}
                                checkOut={checkOut}
                                nights={nights}
                                minDate={todayIso}
                                onSelectRange={handleCalendarRangeSelect}
                                onAvailabilityChange={handleAvailabilityChange}
                            />
                        </div>

                        {/* Stay Policies */}
                        <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-4">
                            <h2 className="font-headline text-title-md text-on-surface">
                                Quy định lưu trú &amp; Thanh toán
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body text-body-sm text-on-surface-muted">
                                <div className="flex items-start gap-2.5">
                                    <Clock size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>Nhận phòng từ <strong className="font-mono text-on-surface">14:00</strong> · Trả phòng trước <strong className="font-mono text-on-surface">12:00</strong>.</span>
                                </div>
                                <div className="flex items-start gap-2.5">
                                    <ShieldCheck size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>Định danh CCCD gắn chip / Hộ chiếu hợp lệ khi hoàn tất nhận phòng.</span>
                                </div>
                                <div className="flex items-start gap-2.5">
                                    <CheckCircle size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>Giá phòng đã bao gồm thuế VAT và phí phục vụ tiêu chuẩn 5 sao.</span>
                                </div>
                                <div className="flex items-start gap-2.5">
                                    <QrCode size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>Hỗ trợ giữ chỗ tức thời và thanh toán VietQR NAPAS 24/7.</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column (5 cols): Sticky Booking Summary Card */}
                    <aside className="lg:col-span-5 lg:sticky lg:top-[88px]">
                        <div className="bg-surface border border-hairline rounded-card p-6 md:p-7 shadow-card flex flex-col gap-5">
                            {/* Price Header */}
                            <div className="flex items-start justify-between gap-3 pb-4 border-b border-hairline">
                                <div>
                                    <div className="flex items-baseline gap-1.5">
                                        <span className="font-mono text-title-md font-semibold text-on-surface tabular-nums">
                                            {formatVND(nightlyPrice)}
                                        </span>
                                        <span className="font-body text-body-sm text-on-surface-subtle">
                                            / đêm
                                        </span>
                                    </div>
                                    <p className="font-mono text-mono-xs text-on-surface-subtle mt-1 tabular-nums">
                                        PHÒNG {room.id} · {room.type}
                                    </p>
                                </div>
                                {renderStatusBadge(room, true)}
                            </div>

                            {/* Date & Guest Controls */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor={`${formId}-checkin`}
                                        className="font-label text-label-md text-on-surface-muted"
                                    >
                                        Ngày nhận phòng
                                    </label>
                                    <input
                                        id={`${formId}-checkin`}
                                        type="date"
                                        min={todayIso}
                                        value={checkIn}
                                        onChange={(e) => handleCheckInChange(e.target.value)}
                                        className="min-h-[44px] px-3 rounded-control bg-surface border border-hairline font-mono text-mono-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                                    />
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor={`${formId}-checkout`}
                                        className="font-label text-label-md text-on-surface-muted"
                                    >
                                        Ngày trả phòng
                                    </label>
                                    <input
                                        id={`${formId}-checkout`}
                                        type="date"
                                        min={checkIn ? addDaysIso(checkIn, 1) : tomorrowIso}
                                        value={checkOut}
                                        onChange={(e) => setCheckOut(e.target.value)}
                                        className="min-h-[44px] px-3 rounded-control bg-surface border border-hairline font-mono text-mono-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor={`${formId}-guests`}
                                    className="font-label text-label-md text-on-surface-muted"
                                >
                                    Số lượng khách
                                </label>
                                <select
                                    id={`${formId}-guests`}
                                    value={guests}
                                    onChange={(e) => setGuests(e.target.value)}
                                    className="min-h-[44px] px-3 rounded-control bg-surface border border-hairline font-body text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                                >
                                    {Array.from({ length: maxGuests }, (_, idx) => idx + 1).map((num) => (
                                        <option key={num} value={String(num)}>
                                            {num} khách (Tối đa {maxGuests} khách)
                                        </option>
                                    ))}
                                </select>
                                {isGuestCountCapped && (
                                    <p className="font-body text-[12px] leading-[16px] text-on-surface-subtle">
                                        Phòng này phục vụ tối đa {maxGuests} khách; hệ thống đã điều chỉnh phù hợp.
                                    </p>
                                )}
                            </div>

                            {/* Contextual Warnings */}
                            {isMaintenance && (
                                <div className="bg-surface-recessed border border-hairline rounded-control px-3.5 py-3 flex items-start gap-2.5 text-on-surface-muted font-body text-body-sm">
                                    <LockSimple size={18} weight="regular" className="shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>Phòng hiện đang trong thời gian bảo trì định kỳ, chưa thể nhận đặt phòng.</span>
                                </div>
                            )}

                            {!isMaintenance && !isDateRangeValid && (
                                <div className="bg-status-occupied-bg/70 text-status-occupied-text rounded-control px-3.5 py-3 flex items-start gap-2.5 font-body text-body-sm">
                                    <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>Vui lòng chọn ngày nhận phòng từ hôm nay trở đi và ngày trả phòng sau ngày nhận.</span>
                                </div>
                            )}

                            {!isMaintenance && isDateRangeValid && (hasBookedConflicts || isRoomBlockedByInitialState) && (
                                <div className="bg-status-occupied-bg/75 border border-status-occupied-dot/30 text-status-occupied-text rounded-control px-3.5 py-3 flex flex-col gap-2 font-body text-body-sm">
                                    <div className="flex items-start gap-2">
                                        <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                                        <span>
                                            {hasBookedConflicts ? (
                                                <>
                                                    Khoảng ngày đã chọn trùng với lịch đã đặt ({calendarMeta.bookedConflicts.slice(0, 3).join(', ')}
                                                    {calendarMeta.bookedConflicts.length > 3 ? '...' : ''}). Vui lòng chọn khoảng ngày trống{' '}
                                                </>
                                            ) : (
                                                'Phòng đang kín hoặc tạm thời không khả dụng trong khoảng ngày đã chọn. Vui lòng chọn ngày trống '
                                            )}
                                            <span className="lg:hidden">trên lịch bên trên</span>
                                            <span className="hidden lg:inline">trên lịch trống</span>.
                                        </span>
                                    </div>
                                    {effectiveNextAvailableDate && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            leftIcon={<CalendarCheck size={15} weight="regular" aria-hidden="true" />}
                                            onClick={handleApplyNextAvailable}
                                            className="self-start"
                                        >
                                            Chọn ngày trống gần nhất ({effectiveNextAvailableDate})
                                        </Button>
                                    )}
                                </div>
                            )}

                            {!isMaintenance && isDateRangeValid && !hasBookedConflicts && isRoomHeldForCurrentRange && (
                                <div className="bg-status-pending-bg/80 border border-status-pending-dot/40 text-status-pending-text rounded-control px-3.5 py-3 flex flex-col gap-2 font-body text-body-sm">
                                    <div className="flex items-start gap-2">
                                        <Clock size={18} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                                        <span>
                                            {hasHeldConflicts ? (
                                                <>
                                                    Khoảng ngày đã chọn trùng với lịch đang giữ chỗ chờ VietQR ({calendarMeta.heldConflicts.slice(0, 3).join(', ')}
                                                    {calendarMeta.heldConflicts.length > 3 ? '...' : ''}).{' '}
                                                </>
                                            ) : (
                                                'Phòng đang có đơn chờ thanh toán VietQR ngắn hạn. '
                                            )}
                                            Vui lòng chọn ngày trống{' '}
                                            <span className="lg:hidden">trên lịch bên trên</span>
                                            <span className="hidden lg:inline">trên lịch trống</span>.
                                        </span>
                                    </div>
                                    {effectiveNextAvailableDate && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            leftIcon={<CalendarCheck size={15} weight="regular" aria-hidden="true" />}
                                            onClick={handleApplyNextAvailable}
                                            className="self-start"
                                        >
                                            Chọn ngày trống gần nhất ({effectiveNextAvailableDate})
                                        </Button>
                                    )}
                                </div>
                            )}

                            {/* Cost Breakdown */}
                            <div className="bg-canvas border border-hairline rounded-control p-4 flex flex-col gap-2.5">
                                <div className="flex items-center justify-between gap-3 font-body text-body-sm text-on-surface-muted">
                                    <span className="font-mono tabular-nums">
                                        {`${formatVND(nightlyPrice)} × ${nights} đêm`}
                                    </span>
                                    <span className="font-mono font-medium text-on-surface tabular-nums">
                                        {formatVND(estimatedTotal)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3 font-body text-body-sm text-on-surface-muted">
                                    <span>Thuế &amp; phí dịch vụ</span>
                                    <span className="text-primary font-medium">Đã bao gồm</span>
                                </div>
                                <div className="pt-2.5 border-t border-hairline flex items-center justify-between gap-3">
                                    <span className="font-label text-label-md font-semibold text-on-surface">
                                        Tổng dự kiến ({nights} đêm)
                                    </span>
                                    <span className="font-mono text-title-md font-semibold text-primary tabular-nums">
                                        {formatVND(estimatedTotal)}
                                    </span>
                                </div>
                            </div>

                            {/* Primary CTA */}
                            <Button
                                variant="primary"
                                size="lg"
                                fullWidth
                                disabled={!canStartBooking}
                                rightIcon={<ArrowRight size={18} weight="bold" aria-hidden="true" />}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        if (!e.repeat) {
                                            enterTriggeredBtnRef.current = e.currentTarget;
                                        }
                                    }
                                }}
                                onKeyUp={(e) => {
                                    if (e.key === 'Enter' && enterTriggeredBtnRef.current === e.currentTarget) {
                                        enterTriggeredBtnRef.current = null;
                                        e.preventDefault();
                                        e.stopPropagation();
                                        onStartBooking?.(room, {
                                            checkIn,
                                            checkOut,
                                            guests,
                                        });
                                    }
                                }}
                                onBlur={(e) => {
                                    if (enterTriggeredBtnRef.current === e.currentTarget) {
                                        enterTriggeredBtnRef.current = null;
                                    }
                                }}
                                onClick={() =>
                                    onStartBooking?.(room, {
                                        checkIn,
                                        checkOut,
                                        guests,
                                    })
                                }
                            >
                                Bắt đầu đặt phòng
                            </Button>

                            <p className="font-body text-[12px] leading-[18px] text-on-surface-subtle text-center">
                                Chưa trừ tiền ở bước này — bước tiếp theo xác nhận thông tin CCCD, dịch vụ đi kèm và thanh toán.
                            </p>
                        </div>
                    </aside>
                </motion.div>

                {/* Related Rooms Section */}
                {relatedRooms.length > 0 && (
                    <div className="pt-8 border-t border-hairline flex flex-col gap-6">
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <h2 className="font-headline text-title-md text-on-surface">
                                    Khám phá thêm hạng phòng khác
                                </h2>
                                <p className="font-body text-body-sm text-on-surface-muted mt-1">
                                    So sánh không gian và mức giá trước khi quyết định đặt phòng.
                                </p>
                            </div>
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => onBack?.('#rooms')}
                            >
                                Xem tất cả
                            </Button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {relatedRooms.map((item) => (
                                <article
                                    key={item.id}
                                    className="bg-surface border border-hairline rounded-card overflow-hidden flex flex-col justify-between shadow-card group"
                                >
                                    <div>
                                        <button
                                            type="button"
                                            tabIndex={-1}
                                            aria-hidden="true"
                                            onClick={() => onSelectOtherRoom?.(item)}
                                            className="w-full block bg-surface-recessed overflow-hidden text-left cursor-pointer"
                                        >
                                            <RoomDetailPhoto
                                                src={item.image}
                                                alt={`${item.name} - Phòng ${item.id}`}
                                                className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                            />
                                        </button>
                                        <div className="p-5 flex flex-col gap-2.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-mono text-mono-xs uppercase tracking-[0.08em] text-on-surface-subtle tabular-nums">
                                                    PHÒNG {item.id} · {item.type}
                                                </span>
                                                {renderStatusBadge(item)}
                                            </div>
                                            <h3
                                                onClick={() => onSelectOtherRoom?.(item)}
                                                className="font-headline text-title-md text-on-surface group-hover:text-primary transition-colors cursor-pointer"
                                            >
                                                {item.name}
                                            </h3>
                                        </div>
                                    </div>

                                    <footer className="px-5 py-4 border-t border-hairline flex items-center justify-between gap-3">
                                        <div>
                                            <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                {formatVND(item.price)}
                                            </span>
                                            <span className="font-body text-body-sm text-on-surface-subtle">
                                                {' '}/ đêm
                                            </span>
                                        </div>
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            aria-label={`Xem chi tiết ${item.name}`}
                                            rightIcon={<ArrowRight size={15} weight="regular" aria-hidden="true" />}
                                            onClick={() => onSelectOtherRoom?.(item)}
                                        >
                                            Xem chi tiết
                                        </Button>
                                    </footer>
                                </article>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
