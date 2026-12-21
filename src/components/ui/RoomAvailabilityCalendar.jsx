import React, { useEffect, useMemo, useState } from 'react';
import {
    CalendarBlank,
    CaretLeft,
    CaretRight,
    WarningCircle,
} from '@phosphor-icons/react';
import { ApiService } from '../../models/ApiService.js';
import { formatDateVi } from '../../utils/dateUtils.js';

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function pad2(num) {
    return String(num).padStart(2, '0');
}

function formatIsoYmd(year, month, day) {
    return `${year}-${pad2(month)}-${pad2(day)}`;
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

function getLocalTodayIso() {
    const now = new Date();
    return formatIsoYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function addDaysIso(isoStr, days) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return '';
    const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));
    return formatIsoYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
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

export function RoomAvailabilityCalendar({
    roomId,
    checkIn = '',
    checkOut = '',
    onSelectRange,
    onRangeConflictChange,
    minDate,
    className = '',
}) {
    const todayIso = getLocalTodayIso();
    const effectiveMinDate = parseIsoYmd(minDate) ? minDate : todayIso;

    const initialAnchor = parseIsoYmd(checkIn) || parseIsoYmd(effectiveMinDate) || parseIsoYmd(todayIso);
    const [viewMonth, setViewMonth] = useState(() => ({
        year: initialAnchor.year,
        month: initialAnchor.month,
    }));

    const [calendarState, setCalendarState] = useState({
        roomId: roomId || null,
        booked: new Set(),
        held: new Set(),
    });
    const [isLoading, setIsLoading] = useState(false);
    const [pendingStart, setPendingStart] = useState('');
    const [warningMsg, setWarningMsg] = useState('');
    const [infoMsg, setInfoMsg] = useState('');

    // Reset selection & cached dates when switching rooms
    useEffect(() => {
        setPendingStart('');
        setWarningMsg('');
        setInfoMsg('');
        setCalendarState({
            roomId: roomId || null,
            booked: new Set(),
            held: new Set(),
        });
    }, [roomId]);

    // Sync visible month when an external checkIn updates (e.g. clicking suggested date)
    useEffect(() => {
        const parsed = parseIsoYmd(checkIn);
        if (parsed && !pendingStart) {
            setViewMonth((prev) =>
                prev.year === parsed.year && prev.month === parsed.month
                    ? prev
                    : { year: parsed.year, month: parsed.month }
            );
        }
    }, [checkIn]);

    // Fetch calendar availability from Backend whenever roomId or viewMonth changes
    useEffect(() => {
        if (!roomId) return undefined;
        let active = true;

        const from = formatIsoYmd(viewMonth.year, viewMonth.month, 1);
        const nextM = getNextMonthYearMonth(viewMonth.year, viewMonth.month);
        // Backend `to` bound is exclusive (stayDate < to), so pass 1st of next month
        const to = formatIsoYmd(nextM.year, nextM.month, 1);

        setIsLoading(true);
        ApiService.getRoomCalendar(roomId, from, to)
            .then((data) => {
                if (!active || !data) return;
                const incomingBooked = Array.isArray(data.bookedDates) ? data.bookedDates : [];
                const incomingHeld = Array.isArray(data.heldDates) ? data.heldDates : [];
                setCalendarState((prev) => {
                    const baseBooked = prev.roomId === roomId ? new Set(prev.booked) : new Set();
                    const baseHeld = prev.roomId === roomId ? new Set(prev.held) : new Set();
                    // Refresh dates inside [from, to) before merging
                    for (let cur = from; cur < to; cur = addDaysIso(cur, 1)) {
                        baseBooked.delete(cur);
                        baseHeld.delete(cur);
                    }
                    incomingBooked.forEach((d) => baseBooked.add(d));
                    incomingHeld.forEach((d) => {
                        if (!baseBooked.has(d)) baseHeld.add(d);
                    });
                    return {
                        roomId,
                        booked: baseBooked,
                        held: baseHeld,
                    };
                });
            })
            .finally(() => {
                if (active) setIsLoading(false);
            });

        return () => {
            active = false;
        };
    }, [roomId, viewMonth.year, viewMonth.month]);

    const bookedSet = calendarState.roomId === roomId ? calendarState.booked : new Set();
    const heldSet = calendarState.roomId === roomId ? calendarState.held : new Set();

    useEffect(() => {
        if (!onRangeConflictChange) return;
        if (calendarState.roomId !== roomId || !parseIsoYmd(checkIn) || !parseIsoYmd(checkOut) || checkIn >= checkOut) {
            onRangeConflictChange([]);
            return;
        }
        const conflicts = [];
        let cursor = checkIn;
        let guard = 0;
        while (cursor && cursor < checkOut && guard < 366) {
            if (calendarState.booked.has(cursor) || calendarState.held.has(cursor)) {
                conflicts.push(cursor);
            }
            cursor = addDaysIso(cursor, 1);
            guard += 1;
        }
        onRangeConflictChange(conflicts);
    }, [roomId, calendarState, checkIn, checkOut, onRangeConflictChange]);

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

        // Chọn ngày nhận phòng (hoặc chọn lại từ đầu)
        if (!pendingStart) {
            if (isBooked) {
                setWarningMsg('Ngày này đã kín lịch, không thể chọn làm ngày nhận phòng.');
                return;
            }
            setPendingStart(iso);
            setWarningMsg('');
            setInfoMsg(
                heldSet.has(iso)
                    ? 'Ngày nhận phòng đang có giữ chỗ tạm thời chờ VietQR.'
                    : ''
            );
            return;
        }

        // Clicking on or before pendingStart restarts check-in selection
        if (iso <= pendingStart) {
            if (isBooked) {
                setWarningMsg('Ngày này đã kín lịch, không thể chọn làm ngày nhận phòng.');
                return;
            }
            setPendingStart(iso);
            setWarningMsg('');
            setInfoMsg(
                heldSet.has(iso)
                    ? 'Ngày nhận phòng đang có giữ chỗ tạm thời chờ VietQR.'
                    : ''
            );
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
                'Khoảng ngày bạn chọn cắt ngang ngày đã kín lịch. Vui lòng chọn khoảng trống khác.'
            );
            return;
        }

        const nextRange = { checkIn: pendingStart, checkOut: iso };
        setPendingStart('');
        setWarningMsg('');
        setInfoMsg(
            hasHeldNight
                ? 'Lưu ý: Trong khoảng ngày đã chọn có đêm đang giữ chỗ chờ VietQR.'
                : ''
        );
        onSelectRange?.(nextRange);
    };

    const hasValidPropRange = Boolean(checkIn && checkOut && checkIn < checkOut);
    const activeStart = pendingStart || (hasValidPropRange ? checkIn : '');
    const activeEnd = pendingStart ? '' : (hasValidPropRange ? checkOut : '');

    return (
        <div
            className={[
                'bg-surface border border-hairline rounded-card p-3.5 sm:p-4 flex flex-col gap-3',
                className,
            ]
                .filter(Boolean)
                .join(' ')}
        >
            {/* Header & Month Navigation */}
            <div className="flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={handlePrevMonth}
                    disabled={isAtMinMonth}
                    aria-label="Tháng trước"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-control border border-hairline bg-surface text-label-md text-on-surface hover:bg-surface-recessed disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                    <CaretLeft size={14} weight="bold" aria-hidden="true" />
                    <span className="hidden sm:inline">Tháng trước</span>
                </button>

                <div className="flex items-center gap-2 min-w-0">
                    <CalendarBlank size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                    <span className="font-headline text-[15px] leading-[20px] font-semibold text-on-surface tabular-nums">
                        {`Tháng ${pad2(viewMonth.month)} / ${viewMonth.year}`}
                    </span>
                    {isLoading && (
                        <span className="font-mono text-mono-xs text-on-surface-subtle">
                            Đang tải...
                        </span>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleNextMonth}
                    aria-label="Tháng sau"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-control border border-hairline bg-surface text-label-md text-on-surface hover:bg-surface-recessed cursor-pointer transition-colors"
                >
                    <span className="hidden sm:inline">Tháng sau</span>
                    <CaretRight size={14} weight="bold" aria-hidden="true" />
                </button>
            </div>

            {/* 7-column Weekday Header (T2 -> CN) */}
            <div className="grid grid-cols-7 gap-1 text-center">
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
            <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell) => {
                    if (cell.empty) {
                        return <div key={cell.key} className="h-9" aria-hidden="true" />;
                    }

                    const { iso, day } = cell;
                    const isPast = iso < effectiveMinDate;
                    const isBooked = bookedSet.has(iso);
                    const isHeld = !isBooked && heldSet.has(iso);

                    const isSelectedEndpoint =
                        Boolean(activeStart && iso === activeStart) ||
                        Boolean(activeEnd && iso === activeEnd);
                    const isSelectedMiddle =
                        Boolean(activeStart && activeEnd && iso > activeStart && iso < activeEnd);

                    const canPickAsCheckout = Boolean(pendingStart && iso > pendingStart);
                    const isDisabled = isPast || (isBooked && !canPickAsCheckout);

                    let cellStyle =
                        'bg-surface text-on-surface border-transparent hover:bg-surface-recessed';
                    if (isSelectedEndpoint) {
                        cellStyle =
                            'bg-primary text-on-primary font-semibold border-primary shadow-xs';
                    } else if (isSelectedMiddle) {
                        cellStyle =
                            'bg-primary-soft text-primary font-medium border-primary-border/60';
                    } else if (isPast) {
                        cellStyle =
                            'bg-surface-recessed/50 text-on-surface-subtle/50 border-transparent cursor-not-allowed';
                    } else if (isBooked) {
                        cellStyle = canPickAsCheckout
                            ? 'bg-status-occupied-bg/70 text-status-occupied-text line-through border-transparent hover:ring-1 hover:ring-primary/50'
                            : 'bg-status-occupied-bg/70 text-status-occupied-text line-through border-transparent cursor-not-allowed';
                    } else if (isHeld) {
                        cellStyle =
                            'bg-status-pending-bg text-status-pending-text border-transparent hover:ring-1 hover:ring-status-pending-dot/40';
                    }

                    const cellTitle = isBooked
                        ? canPickAsCheckout
                            ? 'Đã kín đêm này (có thể chọn làm ngày trả phòng)'
                            : 'Đã kín lịch'
                        : isHeld
                            ? 'Đang giữ chỗ chờ VietQR'
                            : isPast
                                ? 'Ngày đã qua'
                                : formatDateVi(iso);

                    return (
                        <button
                            key={cell.key}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => handleDayClick(iso)}
                            title={cellTitle}
                            aria-label={`Ngày ${formatDateVi(iso)}${isBooked ? ' - Đã đặt' : isHeld ? ' - Đang giữ chỗ' : ''}`}
                            aria-pressed={isSelectedEndpoint || isSelectedMiddle}
                            className={[
                                'h-9 rounded-control border font-mono text-[12px] leading-[16px] tabular-nums flex items-center justify-center transition-colors duration-150',
                                !isDisabled ? 'cursor-pointer' : '',
                                cellStyle,
                            ]
                                .filter(Boolean)
                                .join(' ')}
                        >
                            {day}
                        </button>
                    );
                })}
            </div>

            {/* Interactive Prompt / Validation Feedback */}
            {pendingStart && !warningMsg && (
                <p className="font-body text-[12px] leading-[16px] text-primary">
                    {`Đang chọn nhận phòng ${formatDateVi(pendingStart)} — chạm vào ngày trả phòng tiếp theo.`}
                </p>
            )}
            {warningMsg && (
                <p
                    role="alert"
                    className="flex items-start gap-1.5 font-body text-[12px] leading-[16px] text-status-occupied-text bg-status-occupied-bg/60 rounded-control px-2.5 py-2"
                >
                    <WarningCircle size={15} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{warningMsg}</span>
                </p>
            )}
            {!warningMsg && infoMsg && (
                <p className="flex items-start gap-1.5 font-body text-[12px] leading-[16px] text-status-pending-text bg-status-pending-bg/70 rounded-control px-2.5 py-2">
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
                    <span className="w-3 h-3 rounded-[4px] bg-status-pending-bg border border-status-pending-dot/30 shrink-0" aria-hidden="true" />
                    <span>Đang giữ chỗ</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[4px] bg-status-occupied-bg/70 border border-status-occupied-dot/30 shrink-0" aria-hidden="true" />
                    <span>Đã đặt</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[4px] bg-primary shrink-0" aria-hidden="true" />
                    <span>Đang chọn</span>
                </span>
            </div>
        </div>
    );
}

export default RoomAvailabilityCalendar;
