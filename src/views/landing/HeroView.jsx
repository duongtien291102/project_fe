/**
 * Khối giới thiệu 5 sao bố cục bất đối xứng 55/45 và thẻ tìm kiếm phòng trống
 */

import React, { useEffect, useId, useState } from 'react';
import { MagnifyingGlass, WarningCircle } from '@phosphor-icons/react';
import { Button } from '../../components/ui/index.js';
import {
    addDaysIso,
    formatDateVi,
    getLocalTodayIso,
    parseIsoYmd,
} from '../../utils/dateUtils.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

function isValidIsoYmd(isoStr) {
    return Boolean(parseIsoYmd(isoStr));
}

export default function HeroView({
    searchParams = { checkIn: '', checkOut: '', roomType: 'ALL', guests: '2' },
    setSearchParams,
    onSearchParamChange,
    onSearch,
}) {
    const { tx } = useI18n();
    const baseId = useId();
    const checkInId = `${baseId}-checkin`;
    const checkOutId = `${baseId}-checkout`;
    const roomTypeId = `${baseId}-roomtype`;
    const guestsId = `${baseId}-guests`;
    const errorId = `${baseId}-date-error`;

    const todayIso = getLocalTodayIso();

    const [draftCheckIn, setDraftCheckIn] = useState(searchParams.checkIn || '');
    const [draftCheckOut, setDraftCheckOut] = useState(searchParams.checkOut || '');
    const [dateError, setDateError] = useState('');

    useEffect(() => {
        setDraftCheckIn(searchParams.checkIn || '');
        setDraftCheckOut(searchParams.checkOut || '');
        setDateError('');
    }, [searchParams.checkIn, searchParams.checkOut]);

    const validateDates = (inVal, outVal) => {
        if (!inVal || !isValidIsoYmd(inVal)) {
            return tx('Vui lòng chọn ngày nhận phòng hợp lệ.', 'Please select a valid check-in date.');
        }
        if (inVal < todayIso) {
            return tx(
                `Ngày nhận phòng không được ở trong quá khứ (tối thiểu từ ${formatDateVi(todayIso)}).`,
                `Check-in date cannot be in the past (earliest: ${formatDateVi(todayIso)}).`
            );
        }
        if (!outVal || !isValidIsoYmd(outVal)) {
            return tx('Vui lòng chọn ngày trả phòng hợp lệ.', 'Please select a valid check-out date.');
        }
        if (outVal <= inVal) {
            return tx(
                'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.',
                'Check-out date must be at least 1 night after check-in.'
            );
        }
        return '';
    };

    const pushValidDates = (nextIn, nextOut) => {
        if (setSearchParams) {
            setSearchParams((prev) => ({ ...prev, checkIn: nextIn, checkOut: nextOut }));
        } else if (onSearchParamChange) {
            onSearchParamChange('checkIn', nextIn);
            onSearchParamChange('checkOut', nextOut);
        }
    };

    const handleCheckInChange = (nextIn) => {
        setDraftCheckIn(nextIn);
        if (isValidIsoYmd(nextIn) && nextIn >= todayIso) {
            const nextOut =
                !isValidIsoYmd(draftCheckOut) || draftCheckOut <= nextIn
                    ? addDaysIso(nextIn, 1)
                    : draftCheckOut;
            if (nextOut !== draftCheckOut) {
                setDraftCheckOut(nextOut);
            }
            setDateError('');
            pushValidDates(nextIn, nextOut);
        } else {
            setDateError(validateDates(nextIn, draftCheckOut));
        }
    };

    const handleCheckOutChange = (nextOut) => {
        setDraftCheckOut(nextOut);
        const err = validateDates(draftCheckIn, nextOut);
        setDateError(err);
        if (!err) {
            pushValidDates(draftCheckIn, nextOut);
        }
    };

    const updateField = (field, value) => {
        if (field === 'checkIn') {
            handleCheckInChange(value);
            return;
        }
        if (field === 'checkOut') {
            handleCheckOutChange(value);
            return;
        }
        if (onSearchParamChange) {
            onSearchParamChange(field, value);
        } else if (setSearchParams) {
            setSearchParams((prev) => ({ ...prev, [field]: value }));
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        const err = validateDates(draftCheckIn, draftCheckOut);
        if (err) {
            setDateError(err);
            return;
        }
        setDateError('');
        onSearch?.();
    };

    const isCheckInInvalid = Boolean(!draftCheckIn || !isValidIsoYmd(draftCheckIn) || draftCheckIn < todayIso);
    const isCheckOutInvalid = Boolean(
        !draftCheckOut ||
        !isValidIsoYmd(draftCheckOut) ||
        (isValidIsoYmd(draftCheckIn) && draftCheckOut <= draftCheckIn)
    );
    const checkOutMin =
        isValidIsoYmd(draftCheckIn) && draftCheckIn >= todayIso
            ? addDaysIso(draftCheckIn, 1)
            : addDaysIso(todayIso, 1);

    const controlCls =
        'min-h-[44px] w-full rounded-control border border-hairline bg-surface px-2.5 text-on-surface transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';
    const invalidControlCls =
        'border-status-occupied-dot focus:border-status-occupied-dot focus:ring-status-occupied-dot/20';

    return (
        <section
            id="home"
            className="min-h-[calc(100dvh-68px)] pt-10 pb-12 lg:pt-16 lg:pb-16 flex items-center bg-canvas"
        >
            <div className="max-w-[1400px] mx-auto w-full px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                {/* Left Zone (55% / 7 cols): Editorial Stack + Availability Search Card */}
                <div className="lg:col-span-7 flex flex-col justify-between gap-8 lg:gap-10 py-1">
                    <div className="flex flex-col gap-5">
                        {/* 1. Single Eyebrow across the 3 main landing sections */}
                        <p className="font-mono text-mono-xs uppercase tracking-[0.14em] text-on-surface-subtle">
                            {tx(
                                '01 ĐẠI LỘ HOÀNG GIA · HỆ THỐNG LƯU TRÚ 5 SAO',
                                '01 ROYAL BOULEVARD · 5-STAR HOSPITALITY SYSTEM'
                            )}
                        </p>

                        {/* 2. Headline (max 2 lines on desktop) */}
                        <h1 className="font-headline text-[clamp(2.125rem,4.1vw,3.75rem)] leading-[1.12] tracking-[-0.03em] font-semibold text-on-surface pb-1 text-balance">
                            {tx(
                                'Kiến trúc nghỉ dưỡng bên vịnh biển tĩnh lặng.',
                                'Architectural serenity by the quiet bay.'
                            )}
                        </h1>

                        {/* 3. Subtext (<= 20 words) */}
                        <p className="font-body text-body-md text-on-surface-muted max-w-[52ch] text-pretty">
                            {tx(
                                'Lưu trú chuẩn 5 sao với thủ tục nhận phòng CCCD điện tử và thanh toán VietQR tức thì.',
                                'Five-star stays with express digital ID check-in and instant VietQR payments.'
                            )}
                        </p>
                    </div>

                    {/* 4. Availability Search Card */}
                    <form
                        noValidate
                        onSubmit={handleSubmit}
                        className="bg-surface rounded-card border border-hairline p-4 shadow-card grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[minmax(130px,1.08fr)_minmax(130px,1.08fr)_minmax(126px,1.05fr)_minmax(102px,0.82fr)_auto] gap-3 xl:gap-2.5 items-end"
                    >
                        <div className="flex flex-col gap-1.5 min-w-0">
                            <label
                                htmlFor={checkInId}
                                className="font-label text-label-md text-on-surface-muted whitespace-nowrap"
                            >
                                {tx('Ngày nhận phòng', 'Check-in')}
                            </label>
                            <input
                                id={checkInId}
                                type="date"
                                min={todayIso}
                                value={draftCheckIn}
                                aria-invalid={dateError && isCheckInInvalid ? 'true' : undefined}
                                aria-describedby={dateError ? errorId : undefined}
                                onChange={(e) => updateField('checkIn', e.target.value)}
                                className={`${controlCls} ${dateError && isCheckInInvalid ? invalidControlCls : ''} font-mono text-[13px] tabular-nums`}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5 min-w-0">
                            <label
                                htmlFor={checkOutId}
                                className="font-label text-label-md text-on-surface-muted whitespace-nowrap"
                            >
                                {tx('Ngày trả phòng', 'Check-out')}
                            </label>
                            <input
                                id={checkOutId}
                                type="date"
                                min={checkOutMin}
                                value={draftCheckOut}
                                aria-invalid={dateError && isCheckOutInvalid ? 'true' : undefined}
                                aria-describedby={dateError ? errorId : undefined}
                                onChange={(e) => updateField('checkOut', e.target.value)}
                                className={`${controlCls} ${dateError && isCheckOutInvalid ? invalidControlCls : ''} font-mono text-[13px] tabular-nums`}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5 min-w-0">
                            <label
                                htmlFor={roomTypeId}
                                className="font-label text-label-md text-on-surface-muted whitespace-nowrap"
                            >
                                {tx('Hạng phòng', 'Room type')}
                            </label>
                            <select
                                id={roomTypeId}
                                value={searchParams.roomType || 'ALL'}
                                onChange={(e) => updateField('roomType', e.target.value)}
                                className={`${controlCls} font-body text-[13px] leading-[18px] whitespace-nowrap`}
                            >
                                <option value="ALL">{tx('Tất cả hạng', 'All types')}</option>
                                <option value="Standard">Standard</option>
                                <option value="Superior">Superior</option>
                                <option value="Suite">Suite</option>
                                <option value="Villa">Villa</option>
                            </select>
                        </div>

                        <div className="flex flex-col gap-1.5 min-w-0">
                            <label
                                htmlFor={guestsId}
                                className="font-label text-label-md text-on-surface-muted whitespace-nowrap"
                            >
                                {tx('Số lượng khách', 'Guests')}
                            </label>
                            <select
                                id={guestsId}
                                value={searchParams.guests || '2'}
                                onChange={(e) => updateField('guests', e.target.value)}
                                className={`${controlCls} font-mono text-[13px] leading-[18px] tabular-nums whitespace-nowrap`}
                            >
                                <option value="1">{tx('1 khách', '1 guest')}</option>
                                <option value="2">{tx('2 khách', '2 guests')}</option>
                                <option value="4">{tx('4 khách', '4 guests')}</option>
                                <option value="6">{tx('6+ khách', '6+ guests')}</option>
                            </select>
                        </div>

                        <div className="sm:col-span-2 xl:col-span-1">
                            <Button
                                type="submit"
                                variant="primary"
                                size="md"
                                fullWidth
                                className="xl:w-auto xl:px-4 px-5 whitespace-nowrap"
                                leftIcon={<MagnifyingGlass size={16} weight="regular" aria-hidden="true" />}
                            >
                                {tx('Tìm phòng', 'Search')}
                            </Button>
                        </div>

                        {dateError && (
                            <div
                                id={errorId}
                                role="alert"
                                className="col-span-full bg-status-occupied-bg/75 text-status-occupied-text border border-status-occupied-dot/30 rounded-control px-3 py-2 font-body text-[12px] leading-[16px] flex items-center gap-2"
                            >
                                <WarningCircle size={15} weight="fill" className="shrink-0" aria-hidden="true" />
                                <span>{dateError}</span>
                            </div>
                        )}
                    </form>
                </div>

                {/* Right Zone (45% / 5 cols): Clean Vertical Resort Architecture Photo */}
                <div className="lg:col-span-5 flex">
                    <div className="w-full rounded-card overflow-hidden border border-hairline bg-surface-recessed">
                        <img
                            src="/images/hero-resort-ocean.jpg"
                            alt={tx(
                                'Khu nghỉ dưỡng Grand Hotel & Resorts hướng vịnh biển',
                                'Grand Hotel & Resorts oceanfront sanctuary'
                            )}
                            ref={(el) => {
                                if (el) el.setAttribute('fetchpriority', 'high');
                            }}
                            className="w-full h-full aspect-[4/5] lg:aspect-auto min-h-[340px] lg:max-h-[76dvh] object-cover"
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
