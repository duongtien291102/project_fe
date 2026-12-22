import React from 'react';
import {
    ArrowRight,
    CalendarCheck,
    Clock,
    Crown,
    LockSimple,
    WarningCircle,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { addDaysIso, formatDateVi } from '../../../utils/dateUtils.js';
import { getLoyaltyTierMeta } from '../../../utils/loyaltyUtils.js';
import { Button } from '../../../components/ui/index.js';
import { LoyaltyTierBadge } from '../../common/LoyaltyTierBadge.jsx';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export function RoomDetailBookingSidebar({
    room,
    formId,
    currentUser = null,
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
    const { locale, tx } = useI18n();
    const isCustomerUser = Boolean(
        currentUser && !currentUser.hasAdminAccess && currentUser.role !== 'staff'
    );
    const tierMeta = isCustomerUser ? getLoyaltyTierMeta(currentUser.loyaltyTier, locale) : null;
    const discountPercent = isCustomerUser
        ? Math.max(0, Number(currentUser.loyaltyDiscountPercent ?? tierMeta?.discountPercent ?? 0) || 0)
        : 0;
    const discountAmount = discountPercent > 0 ? Math.round(estimatedTotal * (discountPercent / 100)) : 0;
    const finalEstimatedTotal = Math.max(0, estimatedTotal - discountAmount);
    const showLoyaltyBanner = isCustomerUser && tierMeta && tierMeta.id !== 'NEW';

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
                                {tx('/ đêm', '/ night')}
                            </span>
                        </div>
                        <p className="font-mono text-mono-xs text-on-surface-subtle mt-1 tabular-nums">
                            {tx('PHÒNG', 'ROOM')} {room.id} · {room.type}
                        </p>
                    </div>
                    {statusBadge}
                </div>

                {/* Recognized Loyalty / VIP Member Banner */}
                {showLoyaltyBanner && (
                    <div className={`rounded-control p-3.5 flex items-start gap-2.5 ${tierMeta.bannerClass}`}>
                        <Crown
                            size={18}
                            weight={tierMeta.id === 'VIP' || tierMeta.id === 'GOLD' ? 'fill' : 'regular'}
                            className="shrink-0 mt-0.5"
                            aria-hidden="true"
                        />
                        <div className="min-w-0 flex flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-label text-[13px] font-semibold">
                                    {tx(`Nhận diện thành viên ${tierMeta.label}`, `Recognized ${tierMeta.label} member`)}
                                </span>
                                <LoyaltyTierBadge tier={tierMeta.id} showDiscount={discountPercent > 0} short />
                            </div>
                            <p className="font-body text-[12px] leading-[17px] opacity-90">
                                {discountPercent > 0
                                    ? tx(
                                          `Quý khách được tự động giảm ${discountPercent}% tiền phòng (tiết kiệm ${formatVND(discountAmount)} cho kỳ nghỉ ${nights} đêm này).`,
                                          `Automatic ${discountPercent}% room discount applied (save ${formatVND(discountAmount)} for this ${nights}-night stay).`
                                      )
                                    : tx(
                                          'Cảm ơn quý khách đã quay lại Grand Hotel! Đặt thêm kỳ nghỉ để mở khóa mức chiết khấu 3% – 10%.',
                                          'Thank you for returning to Grand Hotel! Book more stays to unlock 3%–10% discounts.'
                                      )}
                            </p>
                        </div>
                    </div>
                )}

                {/* Date & Guest Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor={`${formId}-checkin`}
                            className="font-label text-label-md text-on-surface-muted"
                        >
                            {tx('Ngày nhận phòng', 'Check-in')}
                        </label>
                        <input
                            id={`${formId}-checkin`}
                            type="date"
                            min={todayIso}
                            aria-invalid={!isDateRangeValid ? 'true' : 'false'}
                            value={checkIn}
                            onChange={(e) => onCheckInChange(e.target.value)}
                            className={`min-h-[44px] px-3 rounded-control bg-surface border font-mono text-mono-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 ${!isDateRangeValid ? 'border-status-occupied-dot' : 'border-hairline'}`}
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor={`${formId}-checkout`}
                            className="font-label text-label-md text-on-surface-muted"
                        >
                            {tx('Ngày trả phòng', 'Check-out')}
                        </label>
                        <input
                            id={`${formId}-checkout`}
                            type="date"
                            min={checkIn ? addDaysIso(checkIn, 1) : tomorrowIso}
                            aria-invalid={!isDateRangeValid ? 'true' : 'false'}
                            value={checkOut}
                            onChange={(e) => onCheckOutChange(e.target.value)}
                            className={`min-h-[44px] px-3 rounded-control bg-surface border font-mono text-mono-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 ${!isDateRangeValid ? 'border-status-occupied-dot' : 'border-hairline'}`}
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor={`${formId}-guests`}
                        className="font-label text-label-md text-on-surface-muted"
                    >
                        {tx('Số lượng khách', 'Guests')}
                    </label>
                    <select
                        id={`${formId}-guests`}
                        value={guests}
                        onChange={(e) => onGuestsChange(e.target.value)}
                        className="min-h-[44px] px-3 rounded-control bg-surface border border-hairline font-body text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                    >
                        {Array.from({ length: maxGuests }, (_, idx) => idx + 1).map((num) => (
                            <option key={num} value={String(num)}>
                                {tx(
                                    `${num} khách (Tối đa ${maxGuests} khách)`,
                                    `${num} ${num === 1 ? 'guest' : 'guests'} (Max ${maxGuests})`
                                )}
                            </option>
                        ))}
                    </select>
                    {isGuestCountCapped && (
                        <p className="font-body text-[12px] leading-[16px] text-on-surface-subtle">
                            {tx(
                                `Phòng này phục vụ tối đa ${maxGuests} khách; hệ thống đã điều chỉnh phù hợp.`,
                                `This room accommodates up to ${maxGuests} guests; adjusted automatically.`
                            )}
                        </p>
                    )}
                </div>

                {/* Contextual Warnings */}
                {isMaintenance && (
                    <div className="bg-surface-recessed border border-hairline rounded-control px-3.5 py-3 flex items-start gap-2.5 text-on-surface-muted font-body text-body-sm">
                        <LockSimple size={18} weight="regular" className="shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                            {tx(
                                'Phòng hiện đang trong thời gian bảo trì định kỳ, chưa thể nhận đặt phòng.',
                                'This room is under scheduled maintenance and unavailable for booking.'
                            )}
                        </span>
                    </div>
                )}

                {!isMaintenance && !isDateRangeValid && (
                    <div className="bg-status-occupied-bg/70 text-status-occupied-text rounded-control px-3.5 py-3 flex items-start gap-2.5 font-body text-body-sm">
                        <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                            {tx(
                                'Vui lòng chọn ngày nhận phòng từ hôm nay trở đi và ngày trả phòng sau ngày nhận.',
                                'Please select a check-in date from today onwards and a check-out date after check-in.'
                            )}
                        </span>
                    </div>
                )}

                {!isMaintenance && isDateRangeValid && (hasBookedConflicts || isRoomBlockedByInitialState) && (
                    <div className="bg-status-occupied-bg/75 border border-status-occupied-dot/30 text-status-occupied-text rounded-control px-3.5 py-3 flex flex-col gap-2 font-body text-body-sm">
                        <div className="flex items-start gap-2">
                            <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                            <span>
                                {hasBookedConflicts ? (
                                    <>
                                        {tx('Khoảng ngày đã chọn trùng với lịch đã đặt (', 'Selected dates overlap booked dates (')}
                                        {calendarMeta.bookedConflicts.slice(0, 3).map((d) => formatDateVi(d)).join(', ')}
                                        {calendarMeta.bookedConflicts.length > 3 ? '...' : ''}
                                        {tx('). Vui lòng chọn khoảng ngày trống ', '). Please choose available dates ')}
                                    </>
                                ) : (
                                    tx(
                                        'Phòng đang kín hoặc tạm thời không khả dụng trong khoảng ngày đã chọn. Vui lòng chọn ngày trống ',
                                        'This room is booked or unavailable for the selected range. Please pick open dates '
                                    )
                                )}
                                <span className="lg:hidden">{tx('trên lịch bên trên', 'on the calendar above')}</span>
                                <span className="hidden lg:inline">{tx('trên lịch trống', 'on the availability calendar')}</span>.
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
                                {tx(
                                    `Chọn ngày trống gần nhất (${formatDateVi(effectiveNextAvailableDate)})`,
                                    `Pick next available (${formatDateVi(effectiveNextAvailableDate)})`
                                )}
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
                                        {tx('Khoảng ngày đã chọn trùng với lịch đang giữ chỗ chờ VietQR (', 'Selected dates overlap nights held awaiting VietQR (')}
                                        {calendarMeta.heldConflicts.slice(0, 3).map((d) => formatDateVi(d)).join(', ')}
                                        {calendarMeta.heldConflicts.length > 3 ? '...' : ''}
                                        {'). '}
                                    </>
                                ) : (
                                    tx(
                                        'Phòng đang có đơn chờ thanh toán VietQR ngắn hạn. ',
                                        'This room has a short-term VietQR payment hold. '
                                    )
                                )}
                                {tx('Vui lòng chọn ngày trống ', 'Please pick open dates ')}
                                <span className="lg:hidden">{tx('trên lịch bên trên', 'on the calendar above')}</span>
                                <span className="hidden lg:inline">{tx('trên lịch trống', 'on the availability calendar')}</span>.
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
                                {tx(
                                    `Chọn ngày trống gần nhất (${formatDateVi(effectiveNextAvailableDate)})`,
                                    `Pick next available (${formatDateVi(effectiveNextAvailableDate)})`
                                )}
                            </Button>
                        )}
                    </div>
                )}

                {/* Cost Breakdown */}
                <div className="bg-canvas border border-hairline rounded-control p-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-3 font-body text-body-sm text-on-surface-muted">
                        <span className="font-mono tabular-nums">
                            {`${formatVND(nightlyPrice)} × ${nights} ${tx('đêm', nights === 1 ? 'night' : 'nights')}`}
                        </span>
                        <span className="font-mono font-medium text-on-surface tabular-nums">
                            {formatVND(estimatedTotal)}
                        </span>
                    </div>
                    {discountAmount > 0 && tierMeta && (
                        <div className="flex items-center justify-between gap-3 font-body text-body-sm text-primary">
                            <span className="font-medium">
                                {tx(`Ưu đãi ${tierMeta.label} (-${discountPercent}%)`, `${tierMeta.label} discount (-${discountPercent}%)`)}
                            </span>
                            <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                                {`- ${formatVND(discountAmount)}`}
                            </span>
                        </div>
                    )}
                    <div className="flex items-center justify-between gap-3 font-body text-body-sm text-on-surface-muted">
                        <span>{tx('Thuế & phí dịch vụ', 'Taxes & service fees')}</span>
                        <span className="text-primary font-medium">{tx('Đã bao gồm', 'Included')}</span>
                    </div>
                    <div className="pt-2.5 border-t border-hairline flex items-center justify-between gap-3">
                        <span className="font-label text-label-md font-semibold text-on-surface">
                            {tx(
                                `Tổng dự kiến (${nights} đêm)`,
                                `Estimated total (${nights} ${nights === 1 ? 'night' : 'nights'})`
                            )}
                        </span>
                        <div className="text-right">
                            {discountAmount > 0 && (
                                <span className="block font-mono text-mono-xs text-on-surface-subtle line-through tabular-nums">
                                    {formatVND(estimatedTotal)}
                                </span>
                            )}
                            <span className="font-mono text-title-md font-semibold text-primary tabular-nums">
                                {formatVND(finalEstimatedTotal)}
                            </span>
                        </div>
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
                    {tx('Bắt đầu đặt phòng', 'Proceed to booking')}
                </Button>

                <p className="font-body text-[12px] leading-[18px] text-on-surface-subtle text-center">
                    {tx(
                        'Chưa trừ tiền ở bước này — bước tiếp theo xác nhận thông tin CCCD, dịch vụ đi kèm và thanh toán.',
                        'No charge yet — next step confirms your ID details, add-on services, and payment.'
                    )}
                </p>
            </div>
        </aside>
    );
}
