/**
 * Lưới Gantt / Tape Chart 14 ngày cho lịch đặt phòng, kèm hàm tính vị trí thanh booking.
 */

import React from 'react';
import { Plus } from '@phosphor-icons/react';
import {
    addDaysIso,
    daysBetweenIso,
    formatDateVi,
    formatDdMm,
    parseIsoYmd,
} from '../../../utils/dateUtils.js';
import { StatusPill } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { getLocale, isEnglish } from '../../../i18n/localeStore.js';
import { translateStatus } from '../../../i18n/domainTranslations.js';

export const WINDOW_DAYS = 14;
const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WEEKDAY_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ACTIVE_TIMELINE_STATUSES = new Set([
    'Đang giữ chỗ',
    'Chờ xác nhận thanh toán',
    'Chờ check-in',
    'Đã check-in',
]);

function getWeekdayInfo(isoStr, locale = getLocale()) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return { label: '', isWeekend: false };
    const dayIdx = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
    return {
        label: (isEnglish(locale) ? WEEKDAY_EN : WEEKDAY_VI)[dayIdx] || '',
        isWeekend: dayIdx === 0 || dayIdx === 6,
    };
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

export function buildTimelineDays(startDate, todayIso, locale = getLocale()) {
    const list = [];
    for (let i = 0; i < WINDOW_DAYS; i += 1) {
        const iso = addDaysIso(startDate, i);
        const { label, isWeekend } = getWeekdayInfo(iso, locale);
        list.push({
            iso,
            weekday: label,
            ddMm: formatDdMm(iso),
            isToday: iso === todayIso,
            isWeekend,
        });
    }
    return list;
}

export function buildTimelineRoomRows({
    rooms,
    bookings,
    startDate,
    windowEndExclusive,
    days,
    todayIso,
}) {
    const bookingsByRoom = new Map();

    bookings.forEach((b) => {
        if (!b || !b.roomId || !ACTIVE_TIMELINE_STATUSES.has(b.status)) return;
        const parsedStart = parseIsoYmd(b.checkIn, { allowPrefix: true });
        if (!parsedStart) return;
        const bStart = parsedStart.iso;
        const parsedEnd = parseIsoYmd(b.checkOut, { allowPrefix: true });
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
}

export default function TimelineGrid({
    roomCount,
    days,
    roomRows,
    selectedBookingId,
    onSelectBooking,
    canCreateBooking,
    canCheckInOut,
    onQuickCheckIn,
}) {
    const { locale, tx } = useI18n();
    return (
        <div
            tabIndex={0}
            role="region"
            aria-label={tx('Lịch đặt phòng 14 ngày', '14-day room timeline')}
            className="bg-surface border border-hairline rounded-card overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
            <div className="min-w-[864px] md:min-w-[1120px]">
                {/* Header Row */}
                <div className="flex items-stretch bg-surface-recessed border-b border-hairline">
                    <div className="w-[136px] sm:w-[175px] md:w-[210px] shrink-0 sticky left-0 z-20 bg-surface-recessed border-r border-hairline shadow-[6px_0_10px_-6px_rgba(24,24,27,0.1)] px-2.5 sm:px-3.5 py-2.5 flex items-center justify-between gap-1.5">
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted truncate">
                            {tx('Phòng ({n})', 'Rooms ({n})', { n: roomCount })}
                        </span>
                        <span className="hidden sm:inline font-mono text-[10px] uppercase text-on-surface-subtle">
                            {tx('14 ngày', '14 days')}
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
                                                    title={tx('Mở Walk-in cho Phòng {id} ({date})', 'Open walk-in for Room {id} ({date})', { id: room.id, date: day.ddMm })}
                                                    aria-label={tx('Mở đặt phòng Walk-in cho Phòng {id} ngày {date}', 'Open walk-in booking for Room {id} on {date}', { id: room.id, date: formatDateVi(day.iso) })}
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
                                                    onClick={() => onSelectBooking(booking.id)}
                                                    aria-pressed={isSelected}
                                                    title={`${booking.customerName} (${booking.id}) · ${formatDateVi(booking.checkIn)} → ${formatDateVi(booking.checkOut)} · ${translateStatus(booking.status, locale)}`}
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
                                                        {booking.customerName || tx('Khách', 'Guest')} ·{' '}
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
    );
}
