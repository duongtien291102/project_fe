import React, { useEffect, useId, useRef, useState } from 'react';
import {
    ArrowRight,
    Bed,
    CalendarBlank,
    CarProfile,
    CheckCircle,
    DoorOpen,
    FlowerLotus,
    ForkKnife,
    QrCode,
    ShieldCheck,
    Users,
    WarningCircle,
} from '@phosphor-icons/react';
import { ADDON_PRICES } from '../../models/BookingModel.js';
import { formatVND } from '../../models/TransactionModel.js';
import {
    Button,
    FormField,
    FormSelect,
    ModalShell,
    RoomAvailabilityCalendar,
} from '../../components/ui/index.js';
import { validatePhone } from '../../utils/phoneUtils.js';

function pad2(num) {
    return String(num).padStart(2, '0');
}

function formatLocalDate(date = new Date()) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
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

function daysBetweenIso(isoA, isoB) {
    const a = parseIsoYmd(isoA);
    const b = parseIsoYmd(isoB);
    if (!a || !b) return null;
    const utcA = Date.UTC(a.year, a.month - 1, a.day);
    const utcB = Date.UTC(b.year, b.month - 1, b.day);
    return Math.round((utcB - utcA) / 86400000);
}

function createIdempotencyKey() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `idemp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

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

    const todayStr = formatLocalDate(new Date());
    const tomorrowStr = addDaysIso(todayStr, 1);

    const [customerName, setCustomerName] = useState(
        isWalkIn ? '' : currentUser?.name || ''
    );
    const [phone, setPhone] = useState(
        isWalkIn ? '' : currentUser?.phone || ''
    );
    const [cccd, setCccd] = useState(
        isWalkIn ? '' : currentUser?.cccd || ''
    );
    const [dob, setDob] = useState(
        isWalkIn ? '' : currentUser?.dob || ''
    );
    const [checkIn, setCheckIn] = useState(() => initialCheckIn || todayStr);
    const [checkOut, setCheckOut] = useState(
        () => initialCheckOut || (initialCheckIn ? addDaysIso(initialCheckIn, 1) : tomorrowStr)
    );
    const [customerNameError, setCustomerNameError] = useState('');
    const [phoneError, setPhoneError] = useState('');
    const [checkInError, setCheckInError] = useState('');
    const [dateError, setDateError] = useState('');
    const [conflictInfo, setConflictInfo] = useState(null);
    const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
    const [waitlistRegistered, setWaitlistRegistered] = useState(false);
    const [captchaToken, setCaptchaToken] = useState('');
    const turnstileSiteKey = import.meta?.env?.VITE_TURNSTILE_SITE_KEY || '';
    const turnstileContainerRef = useRef(null);
    const formRef = useRef(null);

    useEffect(() => {
        if (!turnstileSiteKey || !isOpen || isWalkIn) return;
        let widgetId = null;
        const renderWidget = () => {
            if (window.turnstile && turnstileContainerRef.current) {
                widgetId = window.turnstile.render(turnstileContainerRef.current, {
                    sitekey: turnstileSiteKey,
                    callback: (token) => setCaptchaToken(token),
                    'expired-callback': () => setCaptchaToken(''),
                });
            }
        };
        if (window.turnstile) {
            renderWidget();
        } else if (!document.getElementById('cf-turnstile-script')) {
            const script = document.createElement('script');
            script.id = 'cf-turnstile-script';
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.async = true;
            script.defer = true;
            script.onload = renderWidget;
            document.head.appendChild(script);
        }
        return () => {
            if (widgetId != null && window.turnstile) {
                try { window.turnstile.remove(widgetId); } catch {}
            }
        };
    }, [turnstileSiteKey, isOpen, isWalkIn]);

    const handleJoinWaitlist = async () => {
        if (!onRegisterWaitlist || !activeRoom?.id || waitlistSubmitting) return;
        setWaitlistSubmitting(true);
        try {
            const res = await onRegisterWaitlist({
                roomId: activeRoom.id,
                checkIn,
                checkOut,
            });
            if (res?.ok) {
                setWaitlistRegistered(true);
            }
        } finally {
            setWaitlistSubmitting(false);
        }
    };
    const [calendarConflictDates, setCalendarConflictDates] = useState([]);
    const conflictRef = useRef(null);

    const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());

    useEffect(() => {
        if (initialCheckIn) {
            setCheckIn(initialCheckIn);
        }
        if (initialCheckOut) {
            setCheckOut(initialCheckOut);
        }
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

    const [breakfast, setBreakfast] = useState(false);
    const [pickup, setPickup] = useState(false);
    const [spa, setSpa] = useState(false);
    const [depositPercent, setDepositPercent] = useState('50');
    const [paymentMethod, setPaymentMethod] = useState('VietQR');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isSubmittingRef = useRef(false);
    const openedAtRef = useRef(typeof performance !== 'undefined' ? performance.now() : Date.now());

    useEffect(() => {
        if (isOpen) {
            openedAtRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
            setCustomerNameError('');
            setPhoneError('');
        } else {
            isSubmittingRef.current = false;
            setCustomerNameError('');
            setPhoneError('');
        }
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

    const rawDiffDays = checkIn && checkOut ? daysBetweenIso(checkIn, checkOut) : null;
    const isCheckInPast = Boolean(checkIn && checkIn < todayStr);
    const isCheckOutPast = Boolean(checkOut && checkOut < todayStr);
    const isDateRangeValid =
        rawDiffDays !== null && rawDiffDays > 0 && !isCheckInPast && !isCheckOutPast;
    const nights = rawDiffDays !== null && rawDiffDays > 0 ? rawDiffDays : 0;

    const roomPriceTotal = (activeRoom.price || 0) * nights;
    let addonTotal = 0;
    if (breakfast) addonTotal += ADDON_PRICES['Buffet Sáng Michelin'] * nights;
    if (pickup) addonTotal += ADDON_PRICES['Đưa Đón Sân Bay'];
    if (spa) addonTotal += ADDON_PRICES['Lotus Spa'];

    const grandTotal = roomPriceTotal + addonTotal;
    const depPct = parseInt(depositPercent, 10) || 0;
    const isNoDeposit = depPct === 0;
    const depositNeeded = isNoDeposit
        ? 0
        : depPct === 100
            ? grandTotal
            : Math.round((grandTotal * depPct) / 100);
    const paymentPlan = isNoDeposit
        ? 'PAY_AT_HOTEL'
        : depPct === 100
            ? 'PREPAID_100'
            : 'DEPOSIT_50';
    const effectivePaymentMethod = isNoDeposit
        ? 'Thanh toán tại khách sạn'
        : !isWalkIn
            ? 'VietQR'
            : paymentMethod;

    const willShowQr = !isWalkIn && !isNoDeposit && effectivePaymentMethod === 'VietQR' && depositNeeded > 0;
    const roomTypeLabel = (activeRoom.type || '').toUpperCase();
    const walkInRoomList = availableRooms.length > 0 ? availableRooms : rooms;

    const handleCheckInChange = (value) => {
        setCheckIn(value);
        setConflictInfo(null);
        if (value && value < todayStr) {
            setCheckInError('Ngày nhận phòng không được ở trong quá khứ.');
        } else {
            setCheckInError('');
        }
        if (checkOut && checkOut < todayStr) {
            setDateError('Ngày trả phòng không được ở trong quá khứ.');
        } else if (value && checkOut) {
            const diff = daysBetweenIso(value, checkOut);
            if (diff === null || diff <= 0) {
                setDateError('Ngày trả phòng phải sau ngày nhận phòng.');
            } else {
                setDateError('');
            }
        } else {
            setDateError('');
        }
    };

    const handleCheckOutChange = (value) => {
        setCheckOut(value);
        setConflictInfo(null);
        if (value && value < todayStr) {
            setDateError('Ngày trả phòng không được ở trong quá khứ.');
        } else if (checkIn && value) {
            const diff = daysBetweenIso(checkIn, value);
            if (diff === null || diff <= 0) {
                setDateError('Ngày trả phòng phải sau ngày nhận phòng.');
            } else {
                setDateError('');
            }
        } else {
            setDateError('');
        }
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
        if (now - openedAtRef.current < 350 && !event.nativeEvent?.submitter) {
            return;
        }

        const cleanCustomerName = customerName.trim();
        const phoneCheck = validatePhone(phone);
        let hasFieldValidationError = false;

        if (!cleanCustomerName) {
            setCustomerNameError('Vui lòng nhập tên quý khách.');
            hasFieldValidationError = true;
        } else {
            setCustomerNameError('');
        }

        if (!phoneCheck.valid) {
            setPhoneError(phoneCheck.error);
            hasFieldValidationError = true;
        } else {
            setPhoneError('');
        }

        let hasDateValidationError = false;
        if (!checkIn) {
            setCheckInError('Vui lòng chọn ngày nhận phòng.');
            hasDateValidationError = true;
        } else if (isCheckInPast) {
            setCheckInError('Ngày nhận phòng không được ở trong quá khứ.');
            hasDateValidationError = true;
        } else {
            setCheckInError('');
        }

        if (!checkOut) {
            setDateError('Vui lòng chọn ngày trả phòng.');
            hasDateValidationError = true;
        } else if (isCheckOutPast) {
            setDateError('Ngày trả phòng không được ở trong quá khứ.');
            hasDateValidationError = true;
        } else if (rawDiffDays === null || rawDiffDays <= 0) {
            setDateError('Ngày trả phòng phải sau ngày nhận phòng.');
            hasDateValidationError = true;
        } else {
            setDateError('');
        }

        if (hasFieldValidationError || hasDateValidationError || !isDateRangeValid) {
            window.requestAnimationFrame(() => {
                const firstInvalid = formRef.current?.querySelector('[aria-invalid="true"]');
                firstInvalid?.focus();
            });
            return;
        }

        const selectedAddons = [];
        if (breakfast) selectedAddons.push('Buffet Sáng Michelin');
        if (pickup) selectedAddons.push('Đưa Đón Sân Bay');
        if (spa) selectedAddons.push('Lotus Spa');

        const parsedGuests = Number(initialGuests);
        const guestCount = Number.isFinite(parsedGuests) && parsedGuests > 0 ? parsedGuests : null;

        isSubmittingRef.current = true;
        setIsSubmitting(true);
        try {
            const res = await onSubmitBooking?.({
                room: activeRoom,
                isWalkIn: !!isWalkIn,
                customerName: cleanCustomerName,
                phone: phoneCheck.normalized,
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
                        'Phòng đã có lịch đặt hoặc đang giữ chỗ trong khoảng ngày này.',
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

    const addonItems = [
        {
            key: 'breakfast',
            name: 'Buffet Sáng Michelin',
            checked: breakfast,
            onToggle: (checked) => setBreakfast(checked),
            icon: ForkKnife,
            subtitle: `Phục vụ theo số đêm lưu trú (${nights > 0 ? `${nights} đêm` : '0 đêm'})`,
            priceLabel: `+${formatVND(ADDON_PRICES['Buffet Sáng Michelin'])} / đêm`,
            lineTotal: breakfast ? ADDON_PRICES['Buffet Sáng Michelin'] * nights : null,
        },
        {
            key: 'pickup',
            name: 'Đưa Đón Sân Bay',
            checked: pickup,
            onToggle: (checked) => setPickup(checked),
            icon: CarProfile,
            subtitle: 'Xe riêng đón tiễn sân bay',
            priceLabel: `+${formatVND(ADDON_PRICES['Đưa Đón Sân Bay'])}`,
            lineTotal: null,
        },
        {
            key: 'spa',
            name: 'Lotus Spa',
            checked: spa,
            onToggle: (checked) => setSpa(checked),
            icon: FlowerLotus,
            subtitle: 'Liệu trình thư giãn toàn thân',
            priceLabel: `+${formatVND(ADDON_PRICES['Lotus Spa'])}`,
            lineTotal: null,
        },
    ];

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            title={
                isWalkIn
                    ? 'Đặt phòng nhanh cho khách vãng lai (Walk-in)'
                    : isNoDeposit
                        ? 'Xác nhận đặt phòng'
                        : 'Xác nhận đặt phòng & Đặt cọc'
            }
            subtitle={`PHÒNG ${activeRoom.id}${roomTypeLabel ? ` · ${roomTypeLabel}` : ''}`}
            footer={
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 [@media(max-height:500px)]:gap-2">
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        className="[@media(max-height:500px)]:min-h-[38px]"
                    >
                        Hủy bỏ
                    </Button>
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        loading={isSubmitting}
                        disabled={calendarConflictDates.length > 0}
                        className="[@media(max-height:500px)]:min-h-[38px]"
                        leftIcon={
                            willShowQr ? (
                                <QrCode size={18} weight="regular" aria-hidden="true" />
                            ) : (
                                <CheckCircle size={18} weight="fill" aria-hidden="true" />
                            )
                        }
                    >
                        {willShowQr
                            ? 'Tiến hành đặt phòng & Nhận mã QR'
                            : !isWalkIn && isNoDeposit
                                ? 'Xác nhận đặt phòng (Không cọc)'
                                : 'Xác nhận đặt phòng'}
                    </Button>
                </div>
            }
        >
            <form
                ref={formRef}
                id={formId}
                onSubmit={handleSubmit}
                onKeyDown={handleFormKeyDown}
                className="flex flex-col gap-5 [@media(max-height:500px)]:gap-3.5"
            >
                {isWalkIn && (
                    <FormField
                        label="Chọn phòng trống cho khách"
                        required
                        labelAction={
                            <span className="inline-flex items-center gap-1 font-mono text-mono-xs text-primary">
                                <DoorOpen size={14} weight="regular" aria-hidden="true" />
                                <span>{availableRooms.length} phòng trống</span>
                            </span>
                        }
                    >
                        <FormSelect
                            value={activeRoom.id}
                            onChange={(e) => {
                                setOverrideRoom(null);
                                setSelectedRoomId(e.target.value);
                                setConflictInfo(null);
                            }}
                        >
                            {walkInRoomList.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {`Phòng ${r.id} - ${r.name} (${formatVND(r.price)}/đêm)${
                                        r.status !== 'Trống' ? ` [${r.status}]` : ''
                                    }`}
                                </option>
                            ))}
                        </FormSelect>
                    </FormField>
                )}

                {/* Selected Room Summary Card */}
                <div className="bg-canvas border border-hairline rounded-card p-3.5 sm:p-4 [@media(max-height:500px)]:p-2.5 [@media(max-height:500px)]:gap-3 flex items-center gap-4">
                    {activeRoom.image ? (
                        <img
                            src={activeRoom.image}
                            alt={activeRoom.name}
                            className="w-24 h-20 [@media(max-height:500px)]:w-16 [@media(max-height:500px)]:h-14 rounded-control object-cover border border-hairline shrink-0"
                        />
                    ) : (
                        <div className="w-24 h-20 [@media(max-height:500px)]:w-16 [@media(max-height:500px)]:h-14 rounded-control bg-surface-recessed border border-hairline flex items-center justify-center text-on-surface-subtle shrink-0">
                            <Bed size={24} weight="regular" aria-hidden="true" />
                        </div>
                    )}
                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                        <span className="font-mono text-mono-xs uppercase tracking-[0.06em] text-on-surface-subtle">
                            {`PHÒNG ${activeRoom.id}${roomTypeLabel ? ` · ${roomTypeLabel}` : ''}`}
                        </span>
                        <h3 className="font-headline text-[17px] leading-[22px] font-semibold text-on-surface truncate">
                            {activeRoom.name}
                        </h3>
                        <p className="font-mono text-mono-md font-semibold text-primary tabular-nums">
                            {formatVND(activeRoom.price)} / đêm
                        </p>
                        {initialGuests && (
                            <p className="inline-flex items-center gap-1.5 font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                <Users size={13} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                                <span>{`Số khách dự kiến: ${initialGuests} khách`}</span>
                            </p>
                        )}
                    </div>
                </div>

                {/* Guest & Date Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label="Tên quý khách"
                        required
                        error={customerNameError}
                        inputProps={{
                            type: 'text',
                            placeholder: 'Nguyễn Văn An',
                            value: customerName,
                            onChange: (e) => {
                                setCustomerName(e.target.value);
                                if (customerNameError) setCustomerNameError('');
                            },
                            'data-autofocus': true,
                        }}
                    />
                    <FormField
                        label="Số điện thoại"
                        required
                        mono
                        error={phoneError}
                        inputProps={{
                            type: 'tel',
                            placeholder: '0901234567 hoặc +84 912 345 678',
                            autoComplete: 'tel',
                            value: phone,
                            onChange: (e) => {
                                setPhone(e.target.value);
                                if (phoneError) setPhoneError('');
                            },
                        }}
                    />
                    <FormField
                        label="Số CCCD / Hộ chiếu"
                        required
                        mono
                        helperText="Dùng cho đăng ký tạm trú"
                        inputProps={{
                            type: 'text',
                            placeholder: '079095001234',
                            value: cccd,
                            onChange: (e) => setCccd(e.target.value),
                        }}
                    />
                    <FormField
                        label="Ngày sinh"
                        required
                        mono
                        inputProps={{
                            type: 'date',
                            value: dob,
                            onChange: (e) => setDob(e.target.value),
                        }}
                    />
                    <FormField
                        label="Ngày nhận phòng (Check-in)"
                        required
                        mono
                        error={checkInError}
                        inputProps={{
                            type: 'date',
                            min: todayStr,
                            value: checkIn,
                            onChange: (e) => handleCheckInChange(e.target.value),
                        }}
                    />
                    <FormField
                        label="Ngày trả phòng (Check-out)"
                        required
                        mono
                        error={dateError}
                        inputProps={{
                            type: 'date',
                            min: todayStr,
                            value: checkOut,
                            onChange: (e) => handleCheckOutChange(e.target.value),
                        }}
                    />
                </div>

                {/* Room Availability Calendar */}
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-label text-label-md text-on-surface flex items-center gap-1.5">
                            <CalendarBlank size={16} weight="regular" className="text-primary" aria-hidden="true" />
                            <span>Lịch phòng trống trực quan</span>
                        </span>
                        <span className="font-body text-[12px] leading-[16px] text-on-surface-subtle">
                            Chọn ngày nhận phòng và trả phòng trực tiếp trên lịch
                        </span>
                    </div>
                    <RoomAvailabilityCalendar
                        roomId={activeRoom.id}
                        checkIn={checkIn}
                        checkOut={checkOut}
                        minDate={todayStr}
                        onRangeConflictChange={setCalendarConflictDates}
                        onSelectRange={({ checkIn: ci, checkOut: co }) => {
                            setCheckIn(ci);
                            setCheckOut(co);
                            setCheckInError('');
                            setDateError('');
                            setConflictInfo(null);
                        }}
                    />
                    {calendarConflictDates.length > 0 && !conflictInfo && (
                        <div
                            role="alert"
                            className="bg-status-occupied-bg/55 border border-status-occupied-dot/35 rounded-control p-3 flex items-start gap-2.5 text-[13px] leading-[18px] text-status-occupied-text"
                        >
                            <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-status-occupied-dot" aria-hidden="true" />
                            <span>
                                Khoảng ngày đang chọn có đêm đã kín lịch (
                                <span className="font-mono font-semibold">{calendarConflictDates.join(', ')}</span>
                                ). Vui lòng chọn ngày trống trên lịch trước khi đặt phòng.
                            </span>
                        </div>
                    )}
                </div>

                {/* 409 Conflict Recovery Card */}
                {conflictInfo && (
                    <div
                        ref={conflictRef}
                        role="alert"
                        className="bg-status-occupied-bg/55 border border-status-occupied-dot/35 rounded-card p-4 flex flex-col gap-3"
                    >
                        <div className="flex items-start gap-2.5">
                            <WarningCircle
                                size={18}
                                weight="fill"
                                className="text-status-occupied-text shrink-0 mt-0.5"
                                aria-hidden="true"
                            />
                            <div className="min-w-0 flex-1">
                                <h4 className="font-headline text-[15px] leading-[20px] font-semibold text-status-occupied-text">
                                    Trùng lịch đặt phòng
                                </h4>
                                <p className="font-body text-body-sm text-on-surface mt-0.5">
                                    {conflictInfo.message}
                                </p>
                            </div>
                        </div>

                        {Array.isArray(conflictInfo.conflictingDates) &&
                            conflictInfo.conflictingDates.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-label text-[12px] leading-[16px] text-on-surface-muted mr-1">
                                        Các đêm bị trùng:
                                    </span>
                                    {conflictInfo.conflictingDates.map((dt) => (
                                        <span
                                            key={dt}
                                            className="px-2 py-0.5 rounded-[6px] bg-surface border border-status-occupied-dot/30 font-mono text-mono-xs text-status-occupied-text tabular-nums"
                                        >
                                            {dt}
                                        </span>
                                    ))}
                                </div>
                            )}

                        <div className="flex flex-wrap items-center gap-2">
                            {conflictInfo.nextAvailableDate && (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    leftIcon={<CalendarBlank size={15} weight="regular" aria-hidden="true" />}
                                    onClick={handleApplyNextAvailableDate}
                                >
                                    {`Đổi sang ngày trống gần nhất (${conflictInfo.nextAvailableDate})`}
                                </Button>
                            )}
                            {!isWalkIn && onRegisterWaitlist && conflictInfo.waitlistEligible !== false && (
                                <Button
                                    variant={waitlistRegistered ? 'secondary' : 'outline'}
                                    size="sm"
                                    disabled={waitlistSubmitting || waitlistRegistered}
                                    onClick={handleJoinWaitlist}
                                >
                                    {waitlistRegistered
                                        ? 'Đã đăng ký danh sách chờ (Ưu tiên 10 phút)'
                                        : waitlistSubmitting
                                            ? 'Đang đăng ký...'
                                            : 'Thông báo khi có phòng (Waitlist)'}
                                </Button>
                            )}
                        </div>

                        {Array.isArray(conflictInfo.alternativeRooms) &&
                            conflictInfo.alternativeRooms.length > 0 && (
                                <div className="flex flex-col gap-2 pt-2 border-t border-status-occupied-dot/20">
                                    <span className="font-label text-[12px] leading-[16px] text-on-surface-muted">
                                        Hoặc chọn phòng còn trống cùng khoảng ngày:
                                    </span>
                                    <div className="flex flex-col gap-2">
                                        {conflictInfo.alternativeRooms.slice(0, 3).map((alt) => (
                                            <div
                                                key={alt.id}
                                                className="bg-surface border border-hairline rounded-control p-3 flex flex-wrap items-center justify-between gap-3"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <span className="font-mono text-mono-xs uppercase text-on-surface-subtle block">
                                                        {`PHÒNG ${alt.id}${alt.type ? ` · ${alt.type}` : ''}`}
                                                    </span>
                                                    <div className="font-body text-body-sm font-medium text-on-surface truncate">
                                                        {alt.name}
                                                    </div>
                                                    <span className="font-mono text-mono-xs text-primary font-semibold tabular-nums">
                                                        {`${formatVND(alt.price)} / đêm`}
                                                    </span>
                                                </div>
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    rightIcon={<ArrowRight size={14} weight="bold" aria-hidden="true" />}
                                                    onClick={() => handlePickAlternativeRoom(alt)}
                                                >
                                                    Chọn phòng này
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                    </div>
                )}

                {/* Optional Cloudflare Turnstile CAPTCHA when VITE_TURNSTILE_SITE_KEY is configured */}
                {turnstileSiteKey && !isWalkIn && (
                    <div ref={turnstileContainerRef} className="flex justify-center py-1" />
                )}

                {/* Add-on Services */}
                <div className="flex flex-col gap-2.5">
                    <span className="font-label text-label-md text-on-surface">
                        Dịch vụ gia tăng 5 sao
                    </span>
                    <div className="flex flex-col gap-2">
                        {addonItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <label
                                    key={item.key}
                                    className={[
                                        'flex items-center justify-between gap-3 p-3.5 rounded-control border cursor-pointer transition-colors duration-150',
                                        item.checked
                                            ? 'border-primary bg-primary-soft/45'
                                            : 'border-hairline bg-surface hover:bg-canvas',
                                    ].join(' ')}
                                >
                                    <span className="flex items-start gap-3 min-w-0">
                                        <input
                                            type="checkbox"
                                            checked={item.checked}
                                            onChange={(e) => item.onToggle(e.target.checked)}
                                            className="mt-0.5 w-4 h-4 rounded border-hairline text-primary focus:ring-primary accent-[#0F5132] cursor-pointer shrink-0"
                                        />
                                        <span className="min-w-0 flex flex-col">
                                            <span className="font-body text-body-sm font-medium text-on-surface flex items-center gap-1.5">
                                                <Icon
                                                    size={16}
                                                    weight="regular"
                                                    className={
                                                        item.checked
                                                            ? 'text-primary shrink-0'
                                                            : 'text-on-surface-muted shrink-0'
                                                    }
                                                    aria-hidden="true"
                                                />
                                                <span>{item.name}</span>
                                            </span>
                                            <span className="font-body text-[12px] leading-[16px] text-on-surface-subtle mt-0.5">
                                                {item.subtitle}
                                            </span>
                                        </span>
                                    </span>
                                    <span className="text-right shrink-0 flex flex-col items-end">
                                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                            {item.priceLabel}
                                        </span>
                                        {item.lineTotal != null && nights > 1 && (
                                            <span className="font-mono text-mono-xs text-primary tabular-nums">
                                                {formatVND(item.lineTotal)}
                                            </span>
                                        )}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                </div>

                {/* Deposit & Payment Method */}
                <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Mức đặt cọc">
                            <FormSelect
                                value={depositPercent}
                                onChange={(e) => setDepositPercent(e.target.value)}
                            >
                                <option value="50">Đặt cọc 50% (Đảm bảo giữ phòng 5 sao)</option>
                                <option value="100">Thanh toán toàn bộ 100% (Thanh toán trước)</option>
                                <option value="0">Không đặt cọc – Thanh toán khi trả phòng (0%)</option>
                            </FormSelect>
                        </FormField>

                        {isNoDeposit ? (
                            <FormField label="Phương thức thanh toán">
                                <div className="bg-surface-recessed border border-hairline rounded-control px-3.5 py-2.5 text-body-sm text-on-surface-muted">
                                    {isWalkIn
                                        ? 'Chưa thu cọc (Thanh toán khi trả phòng)'
                                        : 'Thanh toán tại khách sạn khi trả phòng'}
                                </div>
                            </FormField>
                        ) : !isWalkIn ? (
                            <FormField
                                label="Phương thức thanh toán cọc"
                                helperText="Hỗ trợ chuyển khoản tức thì 24/7, tự động xác nhận giữ phòng"
                            >
                                <FormSelect
                                    value="VietQR"
                                    onChange={(e) => {
                                        if (e.target.value === 'VietQR') {
                                            setPaymentMethod('VietQR');
                                        }
                                    }}
                                >
                                    <option value="VietQR">Chuyển khoản VietQR NAPAS 24/7</option>
                                    <option value="Thẻ tín dụng" disabled>
                                        Thẻ quốc tế Visa / Mastercard (Sắp hỗ trợ)
                                    </option>
                                </FormSelect>
                            </FormField>
                        ) : (
                            <FormField label="Phương thức thanh toán cọc">
                                <FormSelect
                                    value={paymentMethod}
                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                >
                                    <option value="VietQR">Chuyển khoản VietQR NAPAS 24/7</option>
                                    <option value="Thẻ tín dụng">Thẻ quốc tế (Visa / Mastercard)</option>
                                    <option value="Tiền mặt">Tiền mặt tại quầy lễ tân</option>
                                </FormSelect>
                            </FormField>
                        )}
                    </div>

                    {!isWalkIn && isNoDeposit && (
                        <div
                            role="note"
                            className="bg-status-info-bg/70 border border-status-info-dot/25 rounded-control p-3.5 flex items-start gap-2.5 text-[13px] leading-[19px] text-on-surface"
                        >
                            <ShieldCheck size={18} weight="fill" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                            <span>
                                Thanh toán 0 ₫ hôm nay. Quý khách thanh toán toàn bộ bằng Tiền mặt, Thẻ POS hoặc VietQR khi trả phòng. Lưu ý: Đơn không cọc được giữ phòng đến 18:00 ngày nhận phòng.
                            </span>
                        </div>
                    )}
                </div>

                {/* Real-time Price Breakdown & Deposit Highlight */}
                <div className="flex flex-col gap-3">
                    <div className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-2">
                        <div className="flex items-center justify-between text-body-sm">
                            <span className="text-on-surface-muted">Thời gian lưu trú</span>
                            <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                {nights > 0 ? `${nights} đêm` : '0 đêm'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-body-sm">
                            <span className="text-on-surface-muted">Tiền phòng gốc</span>
                            <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                {formatVND(roomPriceTotal)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-body-sm">
                            <span className="text-on-surface-muted">Phí dịch vụ gia tăng</span>
                            <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                {formatVND(addonTotal)}
                            </span>
                        </div>
                        <div className="border-t border-hairline pt-2.5 mt-1 flex items-center justify-between">
                            <span className="font-label text-label-md text-on-surface">
                                Tổng giá trị đơn phòng
                            </span>
                            <span className="font-mono text-[16px] leading-[22px] font-semibold text-on-surface tabular-nums">
                                {formatVND(grandTotal)}
                            </span>
                        </div>
                    </div>

                    <div className="bg-primary-soft border border-primary-border rounded-control p-4 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                            <p className="font-label text-label-md text-on-primary-soft">
                                {isNoDeposit || depPct === 100
                                    ? 'Số tiền cần thanh toán ngay'
                                    : 'Số tiền cần đặt cọc ngay'}
                            </p>
                            <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-0.5">
                                {isNoDeposit
                                    ? `Không đặt cọc · Thanh toán ${formatVND(grandTotal)} khi trả phòng`
                                    : depPct === 100
                                        ? `Thanh toán trước 100% · ${effectivePaymentMethod}`
                                        : `Mức cọc ${depPct}% · ${effectivePaymentMethod}`}
                            </p>
                        </div>
                        <span className="font-mono text-title-md text-primary font-semibold tabular-nums shrink-0">
                            {formatVND(isNoDeposit ? 0 : depositNeeded)}
                        </span>
                    </div>
                </div>
            </form>
        </ModalShell>
    );
}
