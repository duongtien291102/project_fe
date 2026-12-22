import React, { useEffect, useId, useRef, useState } from 'react';
import { CheckCircle, Crown, QrCode } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { addDaysIso, getLocalTodayIso } from '../../utils/dateUtils.js';
import { getLoyaltyTierMeta } from '../../utils/loyaltyUtils.js';
import { Button, ModalShell } from '../../components/ui/index.js';
import { LoyaltyTierBadge } from '../common/LoyaltyTierBadge.jsx';
import { useTurnstile } from './booking/useTurnstile.js';
import { BookingGuestForm } from './booking/BookingGuestForm.jsx';
import { BookingConflictBanner } from './booking/BookingConflictBanner.jsx';
import { BookingPriceSummary } from './booking/BookingPriceSummary.jsx';
import {
    computeBookingTotals,
    createIdempotencyKey,
    validateBookingDateChange,
    validateBookingSubmission,
} from './booking/bookingUtils.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function BookingModal({
    isOpen = true,
    room,
    rooms = [],
    isWalkIn = false,
    currentUser,
    initialCheckIn,
    initialCheckOut,
    initialGuests,
    onSelectAlternativeRoom,
    onClose,
    onSubmitBooking,
    onRegisterWaitlist,
}) {
    const { locale, tx } = useI18n();
    const formId = useId();
    const availableRooms = rooms.filter((r) => r.status === 'Trống');
    const initialRoom = room || availableRooms[0] || rooms[0] || null;
    const [selectedRoomId, setSelectedRoomId] = useState(initialRoom?.id || '');
    const [overrideRoom, setOverrideRoom] = useState(null);

    useEffect(() => {
        setOverrideRoom(null);
        setSelectedRoomId(room?.id || initialRoom?.id || '');
    }, [room?.id]);

    const activeRoom = overrideRoom
        ? rooms.find((r) => r.id === overrideRoom.id) || overrideRoom
        : isWalkIn
            ? rooms.find((r) => r.id === selectedRoomId) || initialRoom
            : initialRoom;

    const todayStr = getLocalTodayIso();
    const tomorrowStr = addDaysIso(todayStr, 1);

    const [customerName, setCustomerName] = useState(isWalkIn ? '' : currentUser?.name || '');
    const [phone, setPhone] = useState(isWalkIn ? '' : currentUser?.phone || '');
    const [cccd, setCccd] = useState(isWalkIn ? '' : currentUser?.cccd || '');
    const [dob, setDob] = useState(isWalkIn ? '' : currentUser?.dob || '');
    const [checkIn, setCheckIn] = useState(() => initialCheckIn || todayStr);
    const [checkOut, setCheckOut] = useState(
        () => initialCheckOut || (initialCheckIn ? addDaysIso(initialCheckIn, 1) : tomorrowStr)
    );
    const [customerNameError, setCustomerNameError] = useState('');
    const [phoneError, setPhoneError] = useState('');
    const [cccdError, setCccdError] = useState('');
    const [dobError, setDobError] = useState('');
    const [roomError, setRoomError] = useState('');
    const [checkInError, setCheckInError] = useState('');
    const [dateError, setDateError] = useState('');
    const [conflictInfo, setConflictInfo] = useState(null);
    const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
    const [waitlistRegistered, setWaitlistRegistered] = useState(false);
    const [calendarConflictDates, setCalendarConflictDates] = useState([]);
    const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());
    const [breakfast, setBreakfast] = useState(false);
    const [pickup, setPickup] = useState(false);
    const [spa, setSpa] = useState(false);
    const [depositPercent, setDepositPercent] = useState('50');
    const [paymentMethod, setPaymentMethod] = useState('VietQR');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const formRef = useRef(null);
    const conflictRef = useRef(null);
    const isSubmittingRef = useRef(false);
    const openedAtRef = useRef(typeof performance !== 'undefined' ? performance.now() : Date.now());

    const { captchaToken, turnstileSiteKey, turnstileContainerRef } = useTurnstile({
        isOpen,
        isWalkIn,
    });

    const handleJoinWaitlist = async () => {
        if (!onRegisterWaitlist || !activeRoom?.id || waitlistSubmitting) return;
        setWaitlistSubmitting(true);
        try {
            const res = await onRegisterWaitlist({ roomId: activeRoom.id, checkIn, checkOut });
            if (res?.ok) setWaitlistRegistered(true);
        } finally {
            setWaitlistSubmitting(false);
        }
    };

    useEffect(() => {
        if (initialCheckIn) setCheckIn(initialCheckIn);
        if (initialCheckOut) setCheckOut(initialCheckOut);
    }, [initialCheckIn, initialCheckOut]);

    useEffect(() => {
        if (isOpen) {
            setIdempotencyKey(createIdempotencyKey());
            setCalendarConflictDates([]);
        }
    }, [isOpen, activeRoom?.id, checkIn, checkOut]);

    useEffect(() => {
        if (conflictInfo) {
            conflictRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }, [conflictInfo]);

    useEffect(() => {
        if (isOpen) {
            openedAtRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
        } else {
            isSubmittingRef.current = false;
        }
        setCustomerNameError('');
        setPhoneError('');
        setCccdError('');
        setDobError('');
        setRoomError('');
        return () => {
            isSubmittingRef.current = false;
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isWalkIn && depositPercent !== '0' && paymentMethod !== 'VietQR') {
            setPaymentMethod('VietQR');
        }
    }, [isWalkIn, depositPercent, paymentMethod]);

    if (!activeRoom) return null;

    const isOnlineCustomer = !isWalkIn && Boolean(currentUser && !currentUser.hasAdminAccess && currentUser.role !== 'staff');
    const activeLoyaltyTier = isOnlineCustomer ? currentUser?.loyaltyTier || 'NEW' : 'NEW';
    const activeTierMeta = getLoyaltyTierMeta(activeLoyaltyTier, locale);
    const activeLoyaltyDiscountPercent = isOnlineCustomer
        ? Number(currentUser?.loyaltyDiscountPercent ?? activeTierMeta.discountPercent ?? 0) || 0
        : 0;

    const {
        rawDiffDays,
        isCheckInPast,
        isCheckOutPast,
        isDateRangeValid,
        nights,
        roomPriceTotal,
        loyaltyDiscountPercent,
        loyaltyDiscountAmount,
        addonTotal,
        grandTotal,
        depPct,
        isNoDeposit,
        depositNeeded,
        paymentPlan,
        effectivePaymentMethod,
        willShowQr,
    } = computeBookingTotals({
        activeRoom,
        checkIn,
        checkOut,
        todayStr,
        breakfast,
        pickup,
        spa,
        depositPercent,
        isWalkIn,
        paymentMethod,
        loyaltyDiscountPercent: activeLoyaltyDiscountPercent,
    });

    const roomTypeLabel = (activeRoom.type || '').toUpperCase();
    const walkInRoomList = availableRooms.length > 0 ? availableRooms : rooms;

    const handleDateFieldChange = (field, value) => {
        if (field === 'checkIn') setCheckIn(value);
        else setCheckOut(value);
        setConflictInfo(null);
        const errs = validateBookingDateChange({ field, value, checkIn, checkOut, todayStr });
        if (errs.checkInError !== undefined) setCheckInError(errs.checkInError);
        setDateError(errs.dateError);
    };

    const handleApplyNextAvailableDate = () => {
        if (!conflictInfo?.nextAvailableDate) return;
        const nextCi = conflictInfo.nextAvailableDate;
        const nextCo = addDaysIso(nextCi, Math.max(1, nights));
        if (!nextCo) return;
        setCheckIn(nextCi);
        setCheckOut(nextCo);
        setCheckInError('');
        setDateError('');
        setConflictInfo(null);
    };

    const handlePickAlternativeRoom = (altRoom) => {
        if (!altRoom?.id) return;
        const resolved = rooms.find((r) => r.id === altRoom.id) || altRoom;
        setOverrideRoom(resolved);
        setSelectedRoomId(resolved.id);
        setConflictInfo(null);
        setCheckInError('');
        setDateError('');
        onSelectAlternativeRoom?.(resolved);
    };

    const handleFormKeyDown = (event) => {
        if (event.key !== 'Enter') return;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (event.repeat || now - openedAtRef.current < 400) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        if (
            event.target?.tagName === 'INPUT' &&
            event.target.type !== 'submit' &&
            event.target.type !== 'button'
        ) {
            event.preventDefault();
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (isSubmittingRef.current) return;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - openedAtRef.current < 350 && !event.nativeEvent?.submitter) return;

        const parsedGuests = Number(initialGuests);
        const guestCount = Number.isFinite(parsedGuests) && parsedGuests > 0 ? parsedGuests : null;

        let nextRoomError = '';
        if (isWalkIn && (activeRoom.status === 'Bảo trì' || activeRoom.status === 'Đang thuê')) {
            nextRoomError = tx(
                'Không thể tạo đơn Walk-in cho phòng đang thuê hoặc đang bảo trì.',
                'Cannot create a walk-in booking for an occupied or maintenance room.'
            );
        }

        const check = validateBookingSubmission({
            customerName,
            phone,
            cccd,
            dob,
            checkIn,
            checkOut,
            todayStr,
            guestCount,
            maxGuests: activeRoom.maxGuests,
        });
        setCustomerNameError(check.customerNameError);
        setPhoneError(check.phoneError);
        setCccdError(check.cccdError);
        setDobError(check.dobError);
        setRoomError(nextRoomError || check.guestCountError);
        setCheckInError(check.checkInError);
        setDateError(check.dateError);

        if (check.hasError || nextRoomError || !isDateRangeValid) {
            window.requestAnimationFrame(() => {
                formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
            });
            return;
        }

        const selectedAddons = [];
        if (breakfast) selectedAddons.push('Buffet Sáng Michelin');
        if (pickup) selectedAddons.push('Đưa Đón Sân Bay');
        if (spa) selectedAddons.push('Lotus Spa');

        isSubmittingRef.current = true;
        setIsSubmitting(true);
        try {
            const res = await onSubmitBooking?.({
                room: activeRoom,
                isWalkIn: !!isWalkIn,
                customerName: check.cleanCustomerName,
                phone: check.normalizedPhone,
                cccd: cccd.trim(),
                dob,
                checkIn,
                checkOut,
                nights,
                guestCount,
                addons: selectedAddons,
                grandTotal,
                depositNeeded,
                paymentMethod: effectivePaymentMethod,
                paymentPlan,
                idempotencyKey,
                captchaToken: captchaToken || null,
            });
            if (res?.status === 409 && res?.conflict) {
                setConflictInfo({
                    message:
                        res.message ||
                        tx(
                            'Phòng đã có lịch đặt hoặc đang giữ chỗ trong khoảng ngày này.',
                            'This room is already booked or held for the selected dates.'
                        ),
                    ...res.conflict,
                });
            } else if (res?.ok) {
                setConflictInfo(null);
            }
        } finally {
            isSubmittingRef.current = false;
            setIsSubmitting(false);
        }
    };

    const submitLabel = willShowQr
        ? tx('Tiến hành đặt phòng & Nhận mã QR', 'Reserve & Get VietQR')
        : !isWalkIn && isNoDeposit
            ? tx('Xác nhận đặt phòng (Không cọc)', 'Confirm Booking (No Deposit)')
            : tx('Xác nhận đặt phòng', 'Confirm Booking');

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            title={
                isWalkIn
                    ? tx('Đặt phòng nhanh cho khách vãng lai (Walk-in)', 'Quick Walk-in Booking')
                    : isNoDeposit
                        ? tx('Xác nhận đặt phòng', 'Confirm Booking')
                        : tx('Xác nhận đặt phòng & Đặt cọc', 'Confirm Booking & Deposit')
            }
            subtitle={`${tx('PHÒNG', 'ROOM')} ${activeRoom.id}${roomTypeLabel ? ` · ${roomTypeLabel}` : ''}`}
            footer={
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 [@media(max-height:500px)]:gap-2">
                    <Button variant="secondary" onClick={onClose} className="[@media(max-height:500px)]:min-h-[38px]">
                        {tx('Hủy bỏ', 'Cancel')}
                    </Button>
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        loading={isSubmitting}
                        disabled={calendarConflictDates.length > 0}
                        className="[@media(max-height:500px)]:min-h-[38px]"
                        leftIcon={
                            willShowQr
                                ? <QrCode size={18} weight="regular" aria-hidden="true" />
                                : <CheckCircle size={18} weight="fill" aria-hidden="true" />
                        }
                    >
                        {submitLabel}
                    </Button>
                </div>
            }
        >
            <form
                ref={formRef}
                id={formId}
                noValidate
                onSubmit={handleSubmit}
                onKeyDown={handleFormKeyDown}
                className="flex flex-col gap-5 [@media(max-height:500px)]:gap-3.5"
            >
                {/* Online VIP / Loyalty Recognition Banner */}
                {isOnlineCustomer && activeTierMeta.id !== 'NEW' && (
                    <div
                        role="status"
                        className={`rounded-card p-3.5 sm:p-4 flex items-start gap-3 ${activeTierMeta.bannerClass}`}
                    >
                        <Crown
                            size={22}
                            weight={activeTierMeta.id === 'VIP' || activeTierMeta.id === 'GOLD' ? 'fill' : 'regular'}
                            className="shrink-0 mt-0.5"
                            aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1 flex flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-headline text-[15px] font-semibold">
                                    {tx(`Chào mừng khách hàng ${activeTierMeta.label}`, `Welcome ${activeTierMeta.label} Member`)}
                                </span>
                                <LoyaltyTierBadge
                                    tier={activeTierMeta.id}
                                    showDiscount={loyaltyDiscountPercent > 0}
                                    staysCount={currentUser?.completedStays > 0 ? currentUser.completedStays : null}
                                />
                            </div>
                            <p className="font-body text-[13px] leading-[18px] opacity-90">
                                {loyaltyDiscountAmount > 0
                                    ? tx(
                                          `Hệ thống đã tự động áp dụng chiết khấu ${loyaltyDiscountPercent}% tiền phòng — tiết kiệm ngay ${formatVND(loyaltyDiscountAmount)} cho đơn đặt phòng này.`,
                                          `Automatic ${loyaltyDiscountPercent}% room discount applied — saving ${formatVND(loyaltyDiscountAmount)} on this booking.`
                                      )
                                    : loyaltyDiscountPercent > 0
                                      ? tx(
                                            `Hệ thống tự động giảm ${loyaltyDiscountPercent}% tiền phòng khi quý khách chọn khoảng ngày lưu trú.`,
                                            `Automatic ${loyaltyDiscountPercent}% room discount applies once you pick valid dates.`
                                        )
                                      : tx(
                                            'Cảm ơn quý khách đã quay lại! Tiếp tục tích lũy đơn hoàn thành để nhận ưu đãi 3% – 10%.',
                                            'Thank you for returning! Keep completing stays to unlock 3%–10% discounts.'
                                        )}
                            </p>
                        </div>
                    </div>
                )}

                <BookingGuestForm
                    isWalkIn={isWalkIn}
                    activeRoom={activeRoom}
                    roomTypeLabel={roomTypeLabel}
                    availableRooms={availableRooms}
                    walkInRoomList={walkInRoomList}
                    onSelectWalkInRoom={(id) => {
                        setOverrideRoom(null);
                        setSelectedRoomId(id);
                        setConflictInfo(null);
                        if (roomError) setRoomError('');
                    }}
                    roomError={roomError}
                    initialGuests={initialGuests}
                    customerName={customerName}
                    onCustomerNameChange={(val) => {
                        setCustomerName(val);
                        if (customerNameError) setCustomerNameError('');
                    }}
                    customerNameError={customerNameError}
                    phone={phone}
                    onPhoneChange={(val) => {
                        setPhone(val);
                        if (phoneError) setPhoneError('');
                    }}
                    phoneError={phoneError}
                    cccd={cccd}
                    onCccdChange={(val) => {
                        setCccd(val);
                        if (cccdError) setCccdError('');
                    }}
                    cccdError={cccdError}
                    dob={dob}
                    onDobChange={(val) => {
                        setDob(val);
                        if (dobError) setDobError('');
                    }}
                    dobError={dobError}
                    todayStr={todayStr}
                    checkIn={checkIn}
                    onCheckInChange={(val) => handleDateFieldChange('checkIn', val)}
                    checkInError={checkInError}
                    checkOut={checkOut}
                    onCheckOutChange={(val) => handleDateFieldChange('checkOut', val)}
                    dateError={dateError}
                    calendarConflictDates={calendarConflictDates}
                    onRangeConflictChange={setCalendarConflictDates}
                    conflictInfo={conflictInfo}
                    onSelectCalendarRange={({ checkIn: ci, checkOut: co }) => {
                        setCheckIn(ci);
                        setCheckOut(co);
                        setCheckInError('');
                        setDateError('');
                        setConflictInfo(null);
                    }}
                />
                <BookingConflictBanner
                    conflictRef={conflictRef}
                    conflictInfo={conflictInfo}
                    isWalkIn={isWalkIn}
                    onRegisterWaitlist={onRegisterWaitlist}
                    waitlistRegistered={waitlistRegistered}
                    waitlistSubmitting={waitlistSubmitting}
                    onJoinWaitlist={handleJoinWaitlist}
                    onApplyNextAvailableDate={handleApplyNextAvailableDate}
                    onPickAlternativeRoom={handlePickAlternativeRoom}
                />
                {/* Optional Cloudflare Turnstile CAPTCHA when VITE_TURNSTILE_SITE_KEY is configured */}
                {turnstileSiteKey && !isWalkIn && (
                    <div ref={turnstileContainerRef} className="flex justify-center py-1" />
                )}
                <BookingPriceSummary
                    breakfast={breakfast}
                    onBreakfastChange={setBreakfast}
                    pickup={pickup}
                    onPickupChange={setPickup}
                    spa={spa}
                    onSpaChange={setSpa}
                    nights={nights}
                    depositPercent={depositPercent}
                    onDepositPercentChange={setDepositPercent}
                    isNoDeposit={isNoDeposit}
                    isWalkIn={isWalkIn}
                    paymentMethod={paymentMethod}
                    onPaymentMethodChange={setPaymentMethod}
                    roomPriceTotal={roomPriceTotal}
                    loyaltyTier={activeTierMeta.id}
                    loyaltyDiscountPercent={loyaltyDiscountPercent}
                    loyaltyDiscountAmount={loyaltyDiscountAmount}
                    addonTotal={addonTotal}
                    grandTotal={grandTotal}
                    depPct={depPct}
                    depositNeeded={depositNeeded}
                    effectivePaymentMethod={effectivePaymentMethod}
                />
            </form>
        </ModalShell>
    );
}
