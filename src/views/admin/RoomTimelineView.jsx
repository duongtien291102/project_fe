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
    WarningCircle,
} from '@phosphor-icons/react';
import {
    addDaysIso,
    formatDdMmYyyy,
    getLocalTodayIso,
} from '../../utils/dateUtils.js';
import { Button, EmptyState } from '../../components/ui/index.js';
import TimelineGrid, {
    WINDOW_DAYS,
    buildTimelineDays,
    buildTimelineRoomRows,
} from './timeline/TimelineGrid.jsx';
import TimelineBookingDrawer from './timeline/TimelineBookingDrawer.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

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
    const { locale, tx } = useI18n();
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

    const days = useMemo(
        () => buildTimelineDays(startDate, todayIso, locale),
        [startDate, todayIso, locale]
    );

    const roomRows = useMemo(
        () =>
            buildTimelineRoomRows({
                rooms,
                bookings,
                startDate,
                windowEndExclusive,
                days,
                todayIso,
            }),
        [rooms, bookings, startDate, windowEndExclusive, days, todayIso]
    );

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

    const handleToggleSelectBooking = (bookingId) => {
        setSelectedBookingId((prev) => (prev === bookingId ? null : bookingId));
    };

    return (
        <div className="flex flex-col gap-4">
            {/* Navigation & Legend Toolbar */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <div
                        role="group"
                        aria-label={tx('Điều hướng khoảng ngày lịch phòng', 'Timeline date range navigation')}
                        className="inline-flex flex-wrap items-center gap-1.5"
                    >
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<CaretLeft size={14} weight="bold" aria-hidden="true" />}
                            onClick={() => handleShiftDays(-7)}
                        >
                            {tx('7 ngày trước', 'Prev 7 days')}
                        </Button>
                        <Button
                            variant={startDate === todayIso ? 'primary' : 'secondary'}
                            size="sm"
                            onClick={handleJumpToday}
                        >
                            {tx('Hôm nay', 'Today')}
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            rightIcon={<CaretRight size={14} weight="bold" aria-hidden="true" />}
                            onClick={() => handleShiftDays(7)}
                        >
                            {tx('7 ngày sau', 'Next 7 days')}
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
                        <span>{tx('Đang giữ chỗ', 'Holding')}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="w-3 h-3 rounded-[4px] bg-status-pending-bg border border-status-pending-dot/40 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{tx('Chờ check-in', 'Pending check-in')}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="w-3 h-3 rounded-[4px] bg-status-occupied-bg border border-status-occupied-dot/40 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{tx('Đang thuê (Đã check-in)', 'Occupied (Checked in)')}</span>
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
                        <span>{tx('Không thể cập nhật dữ liệu lịch phòng mới nhất.', 'Unable to refresh the latest room timeline data.')}</span>
                    </div>
                    {onRetry && (
                        <Button
                            variant="secondary"
                            size="sm"
                            loading={isRetrying}
                            leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                            onClick={handleRetry}
                        >
                            {tx('Thử lại', 'Retry')}
                        </Button>
                    )}
                </div>
            )}

            {/* 14-Day Gantt / Tape Chart Grid */}
            {error && rooms.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-4">
                    <EmptyState
                        icon={WarningCircle}
                        title={tx('Không thể tải lịch phòng', 'Unable to load room timeline')}
                        description={tx('Đã xảy ra lỗi khi tải dữ liệu phòng và đơn đặt phòng từ máy chủ.', 'An error occurred while loading rooms and bookings from the server.')}
                        action={
                            onRetry ? (
                                <Button
                                    variant="primary"
                                    size="md"
                                    loading={isRetrying}
                                    leftIcon={<ArrowsClockwise size={16} weight="regular" aria-hidden="true" />}
                                    onClick={handleRetry}
                                >
                                    {tx('Thử lại', 'Retry')}
                                </Button>
                            ) : undefined
                        }
                    />
                </div>
            ) : rooms.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-4">
                    <EmptyState
                        icon={CalendarBlank}
                        title={tx('Không có phòng để hiển thị', 'No rooms to display')}
                        description={tx('Thử thay đổi bộ lọc phòng hoặc thêm phòng mới để xem lịch 14 ngày.', 'Try adjusting room filters or adding a room to view the 14-day timeline.')}
                    />
                </div>
            ) : (
                <TimelineGrid
                    roomCount={rooms.length}
                    days={days}
                    roomRows={roomRows}
                    selectedBookingId={selectedBookingId}
                    onSelectBooking={handleToggleSelectBooking}
                    canCreateBooking={canCreateBooking}
                    canCheckInOut={canCheckInOut}
                    onQuickCheckIn={onQuickCheckIn}
                />
            )}

            <TimelineBookingDrawer
                selectedBooking={selectedBooking}
                selectedRoom={selectedRoom}
                canCheckInOut={canCheckInOut}
                canCancel={canCancel}
                onClose={() => setSelectedBookingId(null)}
                onConfirmCheckIn={onConfirmCheckIn}
                onCancelBooking={onCancelBooking}
                onOpenCheckoutModal={onOpenCheckoutModal}
            />
        </div>
    );
}
