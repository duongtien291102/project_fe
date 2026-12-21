/**
 * Lịch đặt phòng 14 ngày dạng Gantt / Tape Chart cho lễ tân & quản lý.
 * Hiển thị nhiều đơn liên tiếp trên cùng 1 phòng, hỗ trợ thao tác nhanh
 * Check-in theo bookingId, Trả phòng, Hủy đơn và Walk-in trên ô ngày trống.
 */

import React, { useMemo, useState } from 'react';
import {
    ArrowsClockwise,
    CalendarBlank,
    CaretLeft,
    CaretRight,
    Check,
    ClockCountdown,
    Plus,
    Receipt,
    WarningCircle,
    X,
} from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { formatDateVi } from '../../utils/dateUtils.js';
import { Button, EmptyState, StatusPill } from '../../components/ui/index.js';

const WINDOW_DAYS = 14;
const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const ACTIVE_TIMELINE_STATUSES = new Set([
    'Đang giữ chỗ',
    'Chờ xác nhận thanh toán',
    'Chờ check-in',
    'Đã check-in',
]);

function pad2(num) {
    return String(num).padStart(2, '0');
}

function getLocalTodayIso() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function parseIsoYmd(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoStr.trim());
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
    return { year, month, day, iso: `${match[1]}-${match[2]}-${match[3]}` };
}

function addDaysIso(isoStr, delta) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return '';
    const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + delta));
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function daysBetweenIso(isoA, isoB) {
    const a = parseIsoYmd(isoA);
    const b = parseIsoYmd(isoB);
    if (!a || !b) return 0;
    const utcA = Date.UTC(a.year, a.month - 1, a.day);
    const utcB = Date.UTC(b.year, b.month - 1, b.day);
    return Math.round((utcB - utcA) / 86400000);
}

function formatDdMm(isoStr) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return '---';
    return `${pad2(parsed.day)}/${pad2(parsed.month)}`;
}

function formatDdMmYyyy(isoStr) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return '---';
    return `${pad2(parsed.day)}/${pad2(parsed.month)}/${parsed.year}`;
}

function getWeekdayVi(isoStr) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return '';
    const dayIdx = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
    return WEEKDAY_VI[dayIdx] || '';
}

function formatHoldExpiry(isoInstant) {
    if (!isoInstant) return '';
    const dt = new Date(isoInstant);
    if (Number.isNaN(dt.getTime())) return String(isoInstant);
    return `${pad2(dt.getHours())}:${pad2(dt.getMinutes())} ${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}`;
}

function getBookingFinancials(booking) {
    const totalAmount = Number(booking?.totalAmount) || 0;
    const paidAmt =
        booking?.paidAmount !== undefined && booking?.paidAmount !== null
            ? Number(booking.paidAmount)
            : 0;
    const remainingAmt =
        booking?.remainingAmount !== undefined && booking?.remainingAmount !== null
            ? Number(booking.remainingAmount)
            : Math.max(0, totalAmount - paidAmt);

    return { totalAmount, paidAmt, remainingAmt };
}

function getBarToneClasses(status) {
    if (status === 'Đang giữ chỗ') {
        return {
            bar: 'bg-status-info-bg text-status-info-text border-status-info-dot/40 hover:border-status-info-dot',
            dot: 'bg-status-info-dot',
        };
    }
    if (status === 'Chờ check-in' || status === 'Chờ xác nhận thanh toán') {
        return {
            bar: 'bg-status-pending-bg text-status-pending-text border-status-pending-dot/40 hover:border-status-pending-dot',
            dot: 'bg-status-pending-dot',
        };
    }
    return {
        bar: 'bg-status-occupied-bg text-status-occupied-text border-status-occupied-dot/40 hover:border-status-occupied-dot',
        dot: 'bg-status-occupied-dot',
    };
}

export default function RoomTimelineView({
    rooms = [],
    bookings = [],
    error = false,
    onRetry,
    onConfirmCheckIn,
    onOpenCheckoutModal,
    onCancelBooking,
    onQuickCheckIn,
    checkPermission,
}) {
    const todayIso = getLocalTodayIso();
    const [startDate, setStartDate] = useState(todayIso);
    const [selectedBookingId, setSelectedBookingId] = useState(null);
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetry = async () => {
        if (!onRetry || isRetrying) return;
        setIsRetrying(true);
        try {
            await onRetry();
        } finally {
            setIsRetrying(false);
        }
    };

    const canCheckInOut = Boolean(checkPermission?.('room_checkin_checkout'));
    const canCancel = Boolean(checkPermission?.('cancel_booking'));
    const canCreateBooking = Boolean(checkPermission?.('create_booking'));

    const windowEndInclusive = addDaysIso(startDate, WINDOW_DAYS - 1);
    const windowEndExclusive = addDaysIso(startDate, WINDOW_DAYS);

    const days = useMemo(() => {
        const list = [];
        for (let i = 0; i < WINDOW_DAYS; i += 1) {
            const iso = addDaysIso(startDate, i);
            const weekday = getWeekdayVi(iso);
            list.push({
                iso,
                weekday,
                ddMm: formatDdMm(iso),
                isToday: iso === todayIso,
                isWeekend: weekday === 'T7' || weekday === 'CN',
            });
        }
        return list;
    }, [startDate, todayIso]);

    const roomRows = useMemo(() => {
        const bookingsByRoom = new Map();

        bookings.forEach((b) => {
            if (!b || !b.roomId || !ACTIVE_TIMELINE_STATUSES.has(b.status)) return;
            const parsedStart = parseIsoYmd(b.checkIn);
            if (!parsedStart) return;
            const bStart = parsedStart.iso;
            const parsedEnd = parseIsoYmd(b.checkOut);
            let bEnd =
                parsedEnd && parsedEnd.iso > bStart ? parsedEnd.iso : addDaysIso(bStart, 1);

            // Nếu khách vẫn đang ở (Đã check-in) quá ngày check-out dự kiến, kéo dài thanh tới hết hôm nay
            if (b.status === 'Đã check-in' && bEnd <= todayIso) {
                bEnd = addDaysIso(todayIso, 1);
            }

            if (bStart >= windowEndExclusive || bEnd <= startDate) return;

            const key = String(b.roomId);
            if (!bookingsByRoom.has(key)) bookingsByRoom.set(key, []);
            bookingsByRoom.get(key).push({
                booking: b,
                bStart,
                bEnd,
            });
        });

        const todayInWindow = todayIso >= startDate && todayIso < windowEndExclusive;

        return rooms.map((room) => {
            const roomItems = (bookingsByRoom.get(String(room.id)) || []).slice();

            // Đồng bộ thanh trạng thái "Đang thuê" nếu phòng đang có khách ở nhưng chưa có bar bao phủ hôm nay
            if (room.status === 'Đang thuê' && todayInWindow) {
                const todayEnd = addDaysIso(todayIso, 1);
                const hasCheckedInToday = roomItems.some(
                    (it) =>
                        it.booking?.status === 'Đã check-in' &&
                        it.bStart <= todayIso &&
                        it.bEnd > todayIso
                );
                if (!hasCheckedInToday) {
                    const fallbackCheckedIn = bookings.find(
                        (b) =>
                            b &&
                            String(b.roomId) === String(room.id) &&
                            b.status === 'Đã check-in'
                    );
                    const syntheticBooking = fallbackCheckedIn || {
                        id: `ROOM-OCC-${room.id}`,
                        roomId: room.id,
                        customerName: room.currentGuest || 'Khách đang lưu trú',
                        status: 'Đã check-in',
                        checkIn: todayIso,
                        checkOut: todayEnd,
                        totalAmount: Number(room.price) || 0,
                        paidAmount: 0,
                        remainingAmount: Number(room.price) || 0,
                        __syntheticRoomOccupancy: true,
                    };
                    roomItems.push({
                        booking: syntheticBooking,
                        bStart: todayIso,
                        bEnd: todayEnd,
                    });
                }
            }

            const items = roomItems.sort((a, b) => {
                if (a.bStart !== b.bStart) return a.bStart < b.bStart ? -1 : 1;
                return a.bEnd < b.bEnd ? -1 : a.bEnd > b.bEnd ? 1 : 0;
            });

            const laneEnds = [];
            const positionedBars = [];
            const occupiedNights = new Set();

            items.forEach(({ booking, bStart, bEnd }) => {
                let laneIndex = laneEnds.findIndex((endIso) => endIso <= bStart);
                if (laneIndex === -1) {
                    laneIndex = laneEnds.length;
                    laneEnds.push(bEnd);
                } else {
                    laneEnds[laneIndex] = bEnd;
                }

                const startIdx = Math.max(0, daysBetweenIso(startDate, bStart));
                const endIdx = Math.min(WINDOW_DAYS, daysBetweenIso(startDate, bEnd));
                if (endIdx <= startIdx) return;

                for (let idx = startIdx; idx < endIdx; idx += 1) {
                    if (days[idx]) occupiedNights.add(days[idx].iso);
                }

                positionedBars.push({
                    booking,
                    bStart,
                    bEnd,
                    laneIndex,
                    startIdx,
                    endIdx,
                    clippedLeft: bStart < startDate,
                    clippedRight: bEnd > windowEndExclusive,
                });
            });

            const laneCount = Math.max(1, laneEnds.length);
            const rowHeight = Math.max(64, laneCount * 36 + 16);

            return {
                room,
                positionedBars,
                occupiedNights,
                rowHeight,
            };
        });
    }, [rooms, bookings, startDate, windowEndExclusive, days, todayIso]);

    const selectedBooking = useMemo(() => {
        if (!selectedBookingId) return null;
        const fromList = bookings.find((b) => b.id === selectedBookingId);
        if (fromList) return fromList;
        for (const row of roomRows) {
            const foundBar = row.positionedBars.find(
                (bar) => bar.booking?.id === selectedBookingId
            );
            if (foundBar) return foundBar.booking;
        }
        return null;
    }, [bookings, roomRows, selectedBookingId]);

    const selectedRoom = useMemo(
        () =>
            selectedBooking
                ? rooms.find((r) => String(r.id) === String(selectedBooking.roomId)) || null
                : null,
        [rooms, selectedBooking]
    );

    const handleShiftDays = (delta) => {
        setStartDate((prev) => addDaysIso(prev, delta));
    };

    const handleJumpToday = () => {
        setStartDate(todayIso);
    };

    return (
        <div className="flex flex-col gap-4">
            {/* Navigation & Legend Toolbar */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <div
                        role="group"
                        aria-label="Điều hướng khoảng ngày lịch phòng"
                        className="inline-flex flex-wrap items-center gap-1.5"
                    >
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<CaretLeft size={14} weight="bold" aria-hidden="true" />}
                            onClick={() => handleShiftDays(-7)}
                        >
                            7 ngày trước
                        </Button>
                        <Button
                            variant={startDate === todayIso ? 'primary' : 'secondary'}
                            size="sm"
                            onClick={handleJumpToday}
                        >
                            Hôm nay
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            rightIcon={<CaretRight size={14} weight="bold" aria-hidden="true" />}
                            onClick={() => handleShiftDays(7)}
                        >
                            7 ngày sau
                        </Button>
                    </div>

                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-control bg-canvas border border-hairline font-mono text-mono-xs text-on-surface tabular-nums">
                        <CalendarBlank
                            size={15}
                            weight="regular"
                            className="text-primary shrink-0"
                            aria-hidden="true"
                        />
                        <span>
                            {formatDdMmYyyy(startDate)} → {formatDdMmYyyy(windowEndInclusive)}
                        </span>
                    </div>
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-label text-[12px] text-on-surface-muted">
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="w-3 h-3 rounded-[4px] bg-status-info-bg border border-status-info-dot/40 shrink-0"
                            aria-hidden="true"
                        />
                        <span>Đang giữ chỗ</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="w-3 h-3 rounded-[4px] bg-status-pending-bg border border-status-pending-dot/40 shrink-0"
                            aria-hidden="true"
                        />
                        <span>Chờ check-in</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="w-3 h-3 rounded-[4px] bg-status-occupied-bg border border-status-occupied-dot/40 shrink-0"
                            aria-hidden="true"
                        />
                        <span>Đang thuê (Đã check-in)</span>
                    </span>
                </div>
            </div>

            {/* Error Banner when cached rooms exist */}
            {error && rooms.length > 0 && (
                <div
                    role="alert"
                    className="bg-status-occupied-bg/60 border border-status-occupied-dot/30 rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                    <div className="flex items-center gap-2.5 text-status-occupied-text font-body text-body-sm">
                        <WarningCircle size={18} weight="fill" className="shrink-0" aria-hidden="true" />
                        <span>Không thể cập nhật dữ liệu lịch phòng mới nhất.</span>
                    </div>
                    {onRetry && (
                        <Button
                            variant="secondary"
                            size="sm"
                            loading={isRetrying}
                            leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                            onClick={handleRetry}
                        >
                            Thử lại
                        </Button>
                    )}
                </div>
            )}

            {/* 14-Day Gantt / Tape Chart Grid */}
            {error && rooms.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-4">
                    <EmptyState
                        icon={WarningCircle}
                        title="Không thể tải lịch phòng"
                        description="Đã xảy ra lỗi khi tải dữ liệu phòng và đơn đặt phòng từ máy chủ."
                        action={
                            onRetry ? (
                                <Button
                                    variant="primary"
                                    size="md"
                                    loading={isRetrying}
                                    leftIcon={<ArrowsClockwise size={16} weight="regular" aria-hidden="true" />}
                                    onClick={handleRetry}
                                >
                                    Thử lại
                                </Button>
                            ) : undefined
                        }
                    />
                </div>
            ) : rooms.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-4">
                    <EmptyState
                        icon={CalendarBlank}
                        title="Không có phòng để hiển thị"
                        description="Thử thay đổi bộ lọc phòng hoặc thêm phòng mới để xem lịch 14 ngày."
                    />
                </div>
            ) : (
                <div
                    tabIndex={0}
                    role="region"
                    aria-label="Lịch đặt phòng 14 ngày"
                    className="bg-surface border border-hairline rounded-card overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                    <div className="min-w-[864px] md:min-w-[1120px]">
                        {/* Header Row */}
                        <div className="flex items-stretch bg-surface-recessed border-b border-hairline">
                            <div className="w-[136px] sm:w-[175px] md:w-[210px] shrink-0 sticky left-0 z-20 bg-surface-recessed border-r border-hairline shadow-[6px_0_10px_-6px_rgba(24,24,27,0.1)] px-2.5 sm:px-3.5 py-2.5 flex items-center justify-between gap-1.5">
                                <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted truncate">
                                    Phòng ({rooms.length})
                                </span>
                                <span className="hidden sm:inline font-mono text-[10px] uppercase text-on-surface-subtle">
                                    14 ngày
                                </span>
                            </div>

                            <div className="flex-1 grid grid-cols-[repeat(14,minmax(52px,1fr))] md:grid-cols-[repeat(14,minmax(64px,1fr))] divide-x divide-hairline">
                                {days.map((day) => (
                                    <div
                                        key={day.iso}
                                        className={[
                                            'px-1.5 py-2 text-center flex flex-col items-center justify-center gap-0.5',
                                            day.isToday
                                                ? 'bg-primary-soft text-primary border-b-2 border-b-primary font-semibold'
                                                : day.isWeekend
                                                    ? 'bg-canvas/70 text-on-surface-muted'
                                                    : 'text-on-surface-muted',
                                        ].join(' ')}
                                    >
                                        <span className="font-mono text-[10px] uppercase tracking-wider">
                                            {day.weekday}
                                        </span>
                                        <span className="font-mono text-mono-xs tabular-nums">
                                            {day.ddMm}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Room Rows */}
                        <div className="divide-y divide-hairline">
                            {roomRows.map(({ room, positionedBars, occupiedNights, rowHeight }) => (
                                <div key={room.id} className="flex items-stretch">
                                    {/* Sticky Room Column */}
                                    <div
                                        style={{ minHeight: `${rowHeight}px` }}
                                        className="w-[136px] sm:w-[175px] md:w-[210px] shrink-0 sticky left-0 z-10 bg-surface border-r border-hairline shadow-[6px_0_10px_-6px_rgba(24,24,27,0.1)] px-2.5 sm:px-3.5 py-2.5 flex flex-col justify-center gap-1"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-1">
                                            <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                {room.id}
                                            </span>
                                            <StatusPill status={room.status} size="sm" />
                                        </div>
                                        <div
                                            className="font-body text-[11px] sm:text-[12px] leading-[16px] text-on-surface-muted truncate"
                                            title={room.name}
                                        >
                                            {room.name}
                                        </div>
                                    </div>

                                    {/* 14-Day Track */}
                                    <div
                                        style={{ minHeight: `${rowHeight}px` }}
                                        className="flex-1 relative"
                                    >
                                        {/* Layer 1: Background Day Cells */}
                                        <div className="grid grid-cols-[repeat(14,minmax(52px,1fr))] md:grid-cols-[repeat(14,minmax(64px,1fr))] divide-x divide-hairline h-full">
                                            {days.map((day) => {
                                                const isOccupied = occupiedNights.has(day.iso);
                                                const canWalkIn =
                                                    !isOccupied &&
                                                    (canCreateBooking || canCheckInOut) &&
                                                    room.status !== 'Bảo trì';
                                                const cellBg = day.isToday
                                                    ? 'bg-primary-soft/30'
                                                    : day.isWeekend
                                                        ? 'bg-canvas/60'
                                                        : 'bg-surface';

                                                if (canWalkIn) {
                                                    return (
                                                        <button
                                                            key={day.iso}
                                                            type="button"
                                                            onClick={() => onQuickCheckIn?.(room.id)}
                                                            title={`Mở Walk-in cho Phòng ${room.id} (${day.ddMm})`}
                                                            aria-label={`Mở đặt phòng Walk-in cho Phòng ${room.id} ngày ${formatDateVi(day.iso)}`}
                                                            className={`${cellBg} group relative w-full h-full flex items-center justify-center hover:bg-primary-soft/50 transition-colors duration-150 cursor-pointer focus-visible:z-10`}
                                                        >
                                                            <Plus
                                                                size={14}
                                                                weight="bold"
                                                                aria-hidden="true"
                                                                className="text-primary opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
                                                            />
                                                        </button>
                                                    );
                                                }

                                                return (
                                                    <div
                                                        key={day.iso}
                                                        className={`${cellBg} w-full h-full`}
                                                    />
                                                );
                                            })}
                                        </div>

                                        {/* Layer 2: Booking Bars Overlay */}
                                        <div className="absolute inset-0 pointer-events-none">
                                            {positionedBars.map(
                                                ({
                                                    booking,
                                                    laneIndex,
                                                    startIdx,
                                                    endIdx,
                                                    clippedLeft,
                                                    clippedRight,
                                                }) => {
                                                    const tone = getBarToneClasses(booking.status);
                                                    const isSelected =
                                                        selectedBookingId === booking.id;
                                                    const roundedCls = `${
                                                        clippedLeft ? 'rounded-l-none' : 'rounded-l-[8px]'
                                                    } ${
                                                        clippedRight ? 'rounded-r-none' : 'rounded-r-[8px]'
                                                    }`;

                                                    return (
                                                        <button
                                                            key={booking.id}
                                                            type="button"
                                                            onClick={() =>
                                                                setSelectedBookingId((prev) =>
                                                                    prev === booking.id
                                                                        ? null
                                                                        : booking.id
                                                                )
                                                            }
                                                            aria-pressed={isSelected}
                                                            title={`${booking.customerName} (${booking.id}) · ${formatDateVi(booking.checkIn)} → ${formatDateVi(booking.checkOut)} · ${booking.status}`}
                                                            style={{
                                                                left: `calc(${(startIdx / WINDOW_DAYS) * 100}% + 3px)`,
                                                                width: `calc(${((endIdx - startIdx) / WINDOW_DAYS) * 100}% - 6px)`,
                                                                top: `${8 + laneIndex * 36}px`,
                                                                height: '30px',
                                                            }}
                                                            className={[
                                                                'pointer-events-auto absolute px-2 border flex items-center gap-1.5 text-left transition-[box-shadow,border-color,transform] duration-150 cursor-pointer overflow-hidden',
                                                                tone.bar,
                                                                roundedCls,
                                                                isSelected
                                                                    ? 'ring-2 ring-primary ring-offset-1 z-10 shadow-xs'
                                                                    : '',
                                                            ]
                                                                .filter(Boolean)
                                                                .join(' ')}
                                                        >
                                                            <span
                                                                aria-hidden="true"
                                                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${tone.dot}`}
                                                            />
                                                            <span className="font-label text-[12px] leading-[16px] font-medium truncate">
                                                                {booking.customerName || 'Khách'} ·{' '}
                                                                <span className="font-mono text-[11px] opacity-80">
                                                                    {booking.id}
                                                                </span>
                                                            </span>
                                                        </button>
                                                    );
                                                }
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Selected Booking Detail Panel */}
            {selectedBooking && (() => {
                const { totalAmount, paidAmt, remainingAmt } =
                    getBookingFinancials(selectedBooking);
                const holdText =
                    selectedBooking.status === 'Đang giữ chỗ' && selectedBooking.holdExpiresAt
                        ? formatHoldExpiry(selectedBooking.holdExpiresAt)
                        : '';

                return (
                    <section
                        aria-label={`Chi tiết đơn ${selectedBooking.id}`}
                        className="bg-surface border border-primary/30 rounded-card p-4 sm:p-5 shadow-card flex flex-col gap-4"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-hairline">
                            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                                <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                    {selectedBooking.id}
                                </span>
                                <StatusPill status={selectedBooking.status} size="sm" />
                                <span className="font-body text-body-sm text-on-surface-muted">
                                    Phòng{' '}
                                    <strong className="font-mono text-on-surface">
                                        {selectedBooking.roomId}
                                    </strong>
                                    {selectedRoom?.name ? ` · ${selectedRoom.name}` : ''}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedBookingId(null)}
                                aria-label="Đóng chi tiết đơn đặt phòng"
                                title="Đóng chi tiết"
                                className="w-9 h-9 rounded-control border border-hairline bg-surface text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                                <X size={16} weight="bold" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                            <div className="bg-canvas border border-hairline rounded-control p-3">
                                <div className="font-mono text-[11px] uppercase text-on-surface-subtle">
                                    Khách lưu trú
                                </div>
                                <div className="font-body text-body-sm font-semibold text-on-surface mt-1">
                                    {selectedBooking.customerName || '---'}
                                </div>
                                <div className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-0.5">
                                    SĐT: {selectedBooking.phone || '---'}
                                </div>
                            </div>

                            <div className="bg-canvas border border-hairline rounded-control p-3">
                                <div className="font-mono text-[11px] uppercase text-on-surface-subtle">
                                    CCCD &amp; Thời gian lưu trú
                                </div>
                                <div className="font-mono text-mono-xs font-medium text-on-surface tabular-nums mt-1">
                                    CCCD: {selectedBooking.cccd || '---'}
                                </div>
                                <div className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-0.5">
                                    {formatDateVi(selectedBooking.checkIn)} →{' '}
                                    {formatDateVi(selectedBooking.checkOut)}
                                </div>
                            </div>

                            <div className="bg-canvas border border-hairline rounded-control p-3">
                                <div className="font-mono text-[11px] uppercase text-on-surface-subtle">
                                    Tổng tiền &amp; Đã cọc
                                </div>
                                <div className="font-mono text-mono-md font-semibold text-on-surface tabular-nums mt-1">
                                    {formatVND(totalAmount)}
                                </div>
                                <div className="font-mono text-mono-xs text-primary tabular-nums mt-0.5">
                                    Đã cọc: {formatVND(paidAmt)}
                                </div>
                            </div>

                            <div className="bg-canvas border border-hairline rounded-control p-3">
                                <div className="font-mono text-[11px] uppercase text-on-surface-subtle">
                                    Số tiền còn lại
                                </div>
                                <div
                                    className={`font-mono text-mono-md font-semibold tabular-nums mt-1 ${
                                        remainingAmt > 0
                                            ? 'text-status-occupied-text'
                                            : 'text-on-surface-subtle'
                                    }`}
                                >
                                    {formatVND(remainingAmt)}
                                </div>
                                {holdText && (
                                    <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-status-info-text tabular-nums">
                                        <ClockCountdown
                                            size={12}
                                            weight="regular"
                                            aria-hidden="true"
                                        />
                                        <span>Giữ đến: {holdText}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Contextual Actions */}
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-hairline">
                            {selectedBooking.status === 'Chờ check-in' && (
                                <>
                                    {canCheckInOut && (
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            leftIcon={
                                                <Check size={15} weight="bold" aria-hidden="true" />
                                            }
                                            onClick={() =>
                                                onConfirmCheckIn?.(
                                                    selectedBooking.id,
                                                    selectedBooking.roomId
                                                )
                                            }
                                        >
                                            Check-in
                                        </Button>
                                    )}
                                    {canCancel && (
                                        <Button
                                            variant="danger"
                                            size="sm"
                                            leftIcon={
                                                <X size={15} weight="bold" aria-hidden="true" />
                                            }
                                            onClick={() => onCancelBooking?.(selectedBooking.id)}
                                        >
                                            Hủy đơn
                                        </Button>
                                    )}
                                </>
                            )}

                            {selectedBooking.status === 'Đang giữ chỗ' && canCancel && (
                                <Button
                                    variant="danger"
                                    size="sm"
                                    leftIcon={<X size={15} weight="bold" aria-hidden="true" />}
                                    onClick={() => onCancelBooking?.(selectedBooking.id)}
                                >
                                    Hủy giữ chỗ
                                </Button>
                            )}

                            {selectedBooking.status === 'Đã check-in' && canCheckInOut && (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    leftIcon={
                                        <Receipt size={15} weight="regular" aria-hidden="true" />
                                    }
                                    onClick={() => onOpenCheckoutModal?.(selectedBooking.roomId)}
                                >
                                    Trả phòng &amp; Bill
                                </Button>
                            )}
                        </div>
                    </section>
                );
            })()}
        </div>
    );
}
