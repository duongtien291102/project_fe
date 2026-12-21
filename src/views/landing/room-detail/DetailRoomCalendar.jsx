import React from 'react';
import {
    CalendarBlank,
    CaretLeft,
    CaretRight,
    WarningCircle,
} from '@phosphor-icons/react';
import { WEEKDAY_LABELS, formatDateVi, pad2 } from '../../../utils/dateUtils.js';
import { useDetailRoomCalendar } from './useDetailRoomCalendar.js';

export function DetailRoomCalendar({
    roomId,
    checkIn = '',
    checkOut = '',
    nights = 1,
    minDate,
    onSelectRange,
    onAvailabilityChange,
}) {
    const {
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
    } = useDetailRoomCalendar({
        roomId,
        checkIn,
        checkOut,
        nights,
        minDate,
        onSelectRange,
        onAvailabilityChange,
    });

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
                                        : formatDateVi(iso);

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
                            aria-label={`Ngày ${formatDateVi(iso)}${ariaSuffix}`}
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
                    {`Đang chọn nhận phòng ${formatDateVi(pendingStart)} — chạm vào ngày trả phòng tiếp theo.`}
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

export default DetailRoomCalendar;
