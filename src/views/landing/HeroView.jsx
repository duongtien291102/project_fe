/**
 * ============================================================================
 * VIEW: HeroView
 * ============================================================================
 * Khối giới thiệu 5 sao bố cục bất đối xứng 55/45 và thẻ tìm kiếm phòng trống
 */

import React, { useEffect, useId, useState } from 'react';
import { MagnifyingGlass, WarningCircle } from '@phosphor-icons/react';
import { Button } from '../../components/ui/index.js';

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

function isValidIsoYmd(isoStr) {
    return Boolean(parseIsoYmd(isoStr));
}

export default function HeroView({
    searchParams = { checkIn: '', checkOut: '', roomType: 'ALL', guests: '2' },
    setSearchParams,
    onSearchParamChange,
    onSearch,
}) {
    const baseId = useId();
    const checkInId = `${baseId}-checkin`;
    const checkOutId = `${baseId}-checkout`;
    const roomTypeId = `${baseId}-roomtype`;
    const guestsId = `${baseId}-guests`;
    const errorId = `${baseId}-date-error`;

    const todayIso = (() => {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    })();

    const addDaysIso = (isoStr, days) => {
        const parsed = parseIsoYmd(isoStr);
        if (!parsed) return '';
        const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));
        return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
    };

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
            return 'Vui lòng chọn ngày nhận phòng hợp lệ.';
        }
        if (inVal < todayIso) {
            return `Ngày nhận phòng không được ở trong quá khứ (tối thiểu từ ${todayIso}).`;
        }
        if (!outVal || !isValidIsoYmd(outVal)) {
            return 'Vui lòng chọn ngày trả phòng hợp lệ.';
        }
        if (outVal <= inVal) {
            return 'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.';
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
                            01 ĐẠI LỘ HOÀNG GIA · HỆ THỐNG LƯU TRÚ 5 SAO
                        </p>

                        {/* 2. Headline (max 2 lines on desktop) */}
                        <h1 className="font-headline text-[clamp(2.125rem,4.1vw,3.75rem)] leading-[1.12] tracking-[-0.03em] font-semibold text-on-surface pb-1 text-balance">
                            Kiến trúc nghỉ dưỡng bên vịnh biển tĩnh lặng.
                        </h1>

                        {/* 3. Subtext (<= 20 words) */}
                        <p className="font-body text-body-md text-on-surface-muted max-w-[52ch] text-pretty">
                            Lưu trú chuẩn 5 sao với thủ tục nhận phòng CCCD điện tử và thanh toán VietQR tức thì.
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
                                Ngày nhận phòng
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
                                Ngày trả phòng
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
                                Hạng phòng
                            </label>
                            <select
                                id={roomTypeId}
                                value={searchParams.roomType || 'ALL'}
                                onChange={(e) => updateField('roomType', e.target.value)}
                                className={`${controlCls} font-body text-[13px] leading-[18px] whitespace-nowrap`}
                            >
                                <option value="ALL">Tất cả hạng</option>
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
                                Số lượng khách
                            </label>
                            <select
                                id={guestsId}
                                value={searchParams.guests || '2'}
                                onChange={(e) => updateField('guests', e.target.value)}
                                className={`${controlCls} font-mono text-[13px] leading-[18px] tabular-nums whitespace-nowrap`}
                            >
                                <option value="1">1 khách</option>
                                <option value="2">2 khách</option>
                                <option value="4">4 khách</option>
                                <option value="6">6+ khách</option>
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
                                Tìm phòng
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
                            alt="Khu nghỉ dưỡng Grand Hotel & Resorts hướng vịnh biển"
                            fetchpriority="high"
                            className="w-full h-full aspect-[4/5] lg:aspect-auto min-h-[340px] lg:max-h-[76dvh] object-cover"
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
