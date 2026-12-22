import React from 'react';
import {
    Bed,
    CalendarBlank,
    DoorOpen,
    Users,
    WarningCircle,
} from '@phosphor-icons/react';
import { addDaysIso } from '../../../utils/dateUtils.js';
import { formatVND } from '../../../models/TransactionModel.js';
import {
    FormField,
    FormSelect,
    PhoneInputField,
    RoomAvailabilityCalendar,
} from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { translateStatus } from '../../../i18n/domainTranslations.js';

export function BookingGuestForm({
    isWalkIn,
    activeRoom,
    roomTypeLabel,
    availableRooms,
    walkInRoomList,
    onSelectWalkInRoom,
    initialGuests,
    customerName,
    onCustomerNameChange,
    customerNameError,
    phone,
    onPhoneChange,
    phoneError,
    cccd,
    onCccdChange,
    cccdError,
    dob,
    onDobChange,
    dobError,
    todayStr,
    checkIn,
    onCheckInChange,
    checkInError,
    checkOut,
    onCheckOutChange,
    dateError,
    roomError,
    calendarConflictDates,
    onRangeConflictChange,
    conflictInfo,
    onSelectCalendarRange,
}) {
    const { locale, tx } = useI18n();
    return (
        <>
            {isWalkIn && (
                <FormField
                    label={tx('Chọn phòng trống cho khách', 'Select available room')}
                    required
                    error={roomError}
                    labelAction={
                        <span className="inline-flex items-center gap-1 font-mono text-mono-xs text-primary">
                            <DoorOpen size={14} weight="regular" aria-hidden="true" />
                            <span>{tx(`${availableRooms.length} phòng trống`, `${availableRooms.length} available`)}</span>
                        </span>
                    }
                >
                    <FormSelect
                        value={activeRoom.id}
                        onChange={(e) => onSelectWalkInRoom(e.target.value)}
                    >
                        {walkInRoomList.map((r) => (
                            <option key={r.id} value={r.id}>
                                {`${tx('Phòng', 'Room')} ${r.id} - ${r.name} (${formatVND(r.price)}/${tx('đêm', 'night')})${
                                    r.status !== 'Trống' ? ` [${translateStatus(r.status, locale)}]` : ''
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
                        {`${tx('PHÒNG', 'ROOM')} ${activeRoom.id}${roomTypeLabel ? ` · ${roomTypeLabel}` : ''}`}
                    </span>
                    <h3 className="font-headline text-[17px] leading-[22px] font-semibold text-on-surface truncate">
                        {activeRoom.name}
                    </h3>
                    <p className="font-mono text-mono-md font-semibold text-primary tabular-nums">
                        {formatVND(activeRoom.price)} / {tx('đêm', 'night')}
                    </p>
                    {initialGuests && (
                        <p className="inline-flex items-center gap-1.5 font-mono text-mono-xs text-on-surface-muted tabular-nums">
                            <Users size={13} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                            <span>
                                {tx(
                                    `Số khách dự kiến: ${initialGuests} khách`,
                                    `Expected guests: ${initialGuests}`
                                )}
                            </span>
                        </p>
                    )}
                </div>
            </div>

            {/* Guest & Date Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                    label={tx('Tên quý khách', 'Guest full name')}
                    required
                    error={customerNameError}
                    inputProps={{
                        type: 'text',
                        maxLength: 120,
                        placeholder: tx('Nguyễn Văn An', 'John Doe'),
                        value: customerName,
                        onChange: (e) => onCustomerNameChange(e.target.value),
                        'data-autofocus': true,
                    }}
                />
                <PhoneInputField
                    label={tx('Số điện thoại', 'Phone number')}
                    required
                    error={phoneError}
                    value={phone}
                    autoComplete="tel-national"
                    placeholder="0987612345"
                    onChange={(nextVal) => onPhoneChange(nextVal)}
                />
                <FormField
                    label={tx('Số CCCD / CMND (9 hoặc 12 số)', 'National ID (9 or 12 digits)')}
                    required
                    mono
                    error={cccdError}
                    helperText={tx('Dùng cho đăng ký tạm trú', 'Required for stay registration')}
                    inputProps={{
                        type: 'text',
                        maxLength: 12,
                        placeholder: '079095001234',
                        value: cccd,
                        onChange: (e) => onCccdChange(e.target.value),
                    }}
                />
                <FormField
                    label={tx('Ngày sinh', 'Date of birth')}
                    required
                    mono
                    error={dobError}
                    inputProps={{
                        type: 'date',
                        max: todayStr,
                        value: dob,
                        onChange: (e) => onDobChange(e.target.value),
                    }}
                />
                <FormField
                    label={tx('Ngày nhận phòng (Check-in)', 'Check-in date')}
                    required
                    mono
                    error={checkInError}
                    inputProps={{
                        type: 'date',
                        min: todayStr,
                        value: checkIn,
                        onChange: (e) => onCheckInChange(e.target.value),
                    }}
                />
                <FormField
                    label={tx('Ngày trả phòng (Check-out)', 'Check-out date')}
                    required
                    mono
                    error={dateError}
                    inputProps={{
                        type: 'date',
                        min: checkIn ? addDaysIso(checkIn, 1) : todayStr,
                        value: checkOut,
                        onChange: (e) => onCheckOutChange(e.target.value),
                    }}
                />
            </div>

            {/* Room Availability Calendar */}
            <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface flex items-center gap-1.5">
                        <CalendarBlank size={16} weight="regular" className="text-primary" aria-hidden="true" />
                        <span>{tx('Lịch phòng trống trực quan', 'Live availability calendar')}</span>
                    </span>
                    <span className="font-body text-[12px] leading-[16px] text-on-surface-subtle">
                        {tx('Chọn ngày nhận phòng và trả phòng trực tiếp trên lịch', 'Tap check-in and check-out dates directly')}
                    </span>
                </div>
                <RoomAvailabilityCalendar
                    roomId={activeRoom.id}
                    checkIn={checkIn}
                    checkOut={checkOut}
                    minDate={todayStr}
                    onRangeConflictChange={onRangeConflictChange}
                    onSelectRange={onSelectCalendarRange}
                />
                {calendarConflictDates.length > 0 && !conflictInfo && (
                    <div
                        role="alert"
                        className="bg-status-occupied-bg/55 border border-status-occupied-dot/35 rounded-control p-3 flex items-start gap-2.5 text-[13px] leading-[18px] text-status-occupied-text"
                    >
                        <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-status-occupied-dot" aria-hidden="true" />
                        <span>
                            {tx('Khoảng ngày đang chọn có đêm đã kín lịch (', 'Selected dates include booked nights (')}
                            <span className="font-mono font-semibold">{calendarConflictDates.join(', ')}</span>
                            {tx('). Vui lòng chọn ngày trống trên lịch trước khi đặt phòng.', '). Please pick open dates before booking.')}
                        </span>
                    </div>
                )}
            </div>
        </>
    );
}
