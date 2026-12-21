import React from 'react';
import {
    ArrowRight,
    CalendarCheck,
    Clock,
    LockSimple,
    WarningCircle,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { addDaysIso, formatDateVi } from '../../../utils/dateUtils.js';
import { Button } from '../../../components/ui/index.js';

export function RoomDetailBookingSidebar({
    room,
    formId,
    nightlyPrice,
    estimatedTotal,
    nights,
    statusBadge,
    todayIso,
    tomorrowIso,
    checkIn,
    checkOut,
    guests,
    maxGuests,
    isGuestCountCapped,
    isMaintenance,
    isDateRangeValid,
    hasBookedConflicts,
    hasHeldConflicts,
    isRoomBlockedByInitialState,
    isRoomHeldForCurrentRange,
    calendarMeta,
    effectiveNextAvailableDate,
    canStartBooking,
    enterTriggeredBtnRef,
    onCheckInChange,
    onCheckOutChange,
    onGuestsChange,
    onApplyNextAvailable,
    onStartBooking,
}) {
    return (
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
                    {statusBadge}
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
                            onChange={(e) => onCheckInChange(e.target.value)}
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
                            onChange={(e) => onCheckOutChange(e.target.value)}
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
                        onChange={(e) => onGuestsChange(e.target.value)}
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
                                        Khoảng ngày đã chọn trùng với lịch đã đặt ({calendarMeta.bookedConflicts.slice(0, 3).map((d) => formatDateVi(d)).join(', ')}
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
                                onClick={onApplyNextAvailable}
                                className="self-start"
                            >
                                Chọn ngày trống gần nhất ({formatDateVi(effectiveNextAvailableDate)})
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
                                        Khoảng ngày đã chọn trùng với lịch đang giữ chỗ chờ VietQR ({calendarMeta.heldConflicts.slice(0, 3).map((d) => formatDateVi(d)).join(', ')}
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
                                onClick={onApplyNextAvailable}
                                className="self-start"
                            >
                                Chọn ngày trống gần nhất ({formatDateVi(effectiveNextAvailableDate)})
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
    );
}
