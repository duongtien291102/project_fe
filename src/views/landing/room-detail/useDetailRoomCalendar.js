import { useEffect, useMemo, useRef, useState } from 'react';
import { ApiService } from '../../../models/ApiService.js';
import {
    addDaysIso,
    buildMonthCalendarCells,
    formatIsoYmd,
    getLocalTodayIso,
    getNextMonthYearMonth,
    getPrevMonthYearMonth,
    listMonthKeysBetween,
    monthKeyFromIso,
    monthKeyFromYearMonth,
    parseIsoYmd,
    parseMonthKey,
} from '../../../utils/dateUtils.js';
import { tr } from '../../../i18n/localeStore.js';

export function useDetailRoomCalendar({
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

    const calendarCells = useMemo(
        () => buildMonthCalendarCells(viewMonth.year, viewMonth.month),
        [viewMonth.year, viewMonth.month]
    );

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

        // Chọn ngày nhận phòng (hoặc chọn lại từ đầu)
        if (!pendingStart || iso <= pendingStart) {
            if (isBooked) {
                setWarningMsg(
                    tr(
                        'Ngày này đã kín lịch, không thể chọn làm ngày nhận phòng.',
                        'This date is booked and cannot be selected for check-in.'
                    )
                );
                setInfoMsg('');
                return;
            }
            if (isHeld) {
                setWarningMsg(
                    tr(
                        'Ngày này đang có khách giữ chỗ chờ VietQR, không thể chọn làm ngày nhận phòng.',
                        'This date is currently held awaiting VietQR payment.'
                    )
                );
                setInfoMsg('');
                return;
            }
            setPendingStart(iso);
            setWarningMsg('');
            setInfoMsg('');
            return;
        }

        // Kiểm tra từng đêm lưu trú trong khoảng [pendingStart, iso)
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
                tr(
                    'Khoảng ngày bạn chọn cắt ngang ngày đã kín lịch. Vui lòng chọn khoảng trống khác.',
                    'Your selected range overlaps booked dates. Please choose open dates.'
                )
            );
            setInfoMsg('');
            return;
        }
        if (hasHeldNight) {
            setWarningMsg(
                tr(
                    'Khoảng ngày bạn chọn có đêm đang giữ chỗ chờ VietQR. Vui lòng chọn khoảng ngày trống khác.',
                    'Your selected range includes a held night awaiting VietQR. Please choose open dates.'
                )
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

    return {
        effectiveMinDate,
        viewMonth,
        bookedSet,
        heldSet,
        isLoading,
        pendingStart,
        warningMsg,
        infoMsg,
        calendarCells,
        isAtMinMonth,
        activeStart,
        activeEnd,
        handlePrevMonth,
        handleNextMonth,
        handleDayClick,
    };
}
