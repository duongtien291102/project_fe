/**
 * ============================================================================
 * VIEW: HeroView
 * ============================================================================
 * Khối giới thiệu 5 sao bố cục bất đối xứng 55/45 và thẻ tìm kiếm phòng trống
 */

import React, { useId } from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { Button } from '../../components/ui/index.js';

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

    const todayIso = (() => {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    })();

    const addDaysIso = (isoStr, days) => {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr || '');
        if (!match) return '';
        const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
        return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
    };

    const updateField = (field, value) => {
        if (field === 'checkIn' && value && searchParams.checkOut && searchParams.checkOut <= value) {
            const nextOut = addDaysIso(value, 1);
            if (setSearchParams) {
                setSearchParams((prev) => ({ ...prev, checkIn: value, checkOut: nextOut }));
                return;
            }
        }
        if (onSearchParamChange) {
            onSearchParamChange(field, value);
        } else if (setSearchParams) {
            setSearchParams((prev) => ({ ...prev, [field]: value }));
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        onSearch?.();
    };

    const controlCls =
        'min-h-[44px] w-full rounded-control border border-hairline bg-surface px-3 text-on-surface transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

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

                        {/* 2. Headline (max 2 lines on desktop, inline photo punctuation at cap-height) */}
                        <h1 className="font-headline text-[clamp(2.125rem,4.1vw,3.75rem)] leading-[1.12] tracking-[-0.03em] font-semibold text-on-surface pb-1 text-balance">
                            Kiến trúc nghỉ dưỡng{' '}
                            <img
                                src="/images/hero-inline-suite.jpg"
                                alt="Không gian phòng Suite hướng biển"
                                width={148}
                                height={70}
                                className="hidden md:inline-block align-middle mx-2.5 -mt-1.5 h-[0.86em] w-[1.8em] rounded-control object-cover border border-hairline"
                            />{' '}
                            bên vịnh biển tĩnh lặng.
                        </h1>

                        {/* Mobile (< 768px): Inline room photo stacks cleanly below headline */}
                        <img
                            src="/images/hero-inline-suite.jpg"
                            alt="Không gian phòng Suite hướng biển"
                            width={144}
                            height={56}
                            className="block md:hidden w-36 h-14 rounded-control object-cover border border-hairline"
                        />

                        {/* 3. Subtext (<= 20 words) */}
                        <p className="font-body text-body-md text-on-surface-muted max-w-[52ch] text-pretty">
                            Lưu trú chuẩn 5 sao với thủ tục nhận phòng CCCD điện tử và thanh toán VietQR tức thì.
                        </p>
                    </div>

                    {/* 4. Availability Search Card */}
                    <form
                        onSubmit={handleSubmit}
                        className="bg-surface rounded-card border border-hairline p-4 shadow-card grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.95fr)_auto] gap-3 items-end"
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
                                value={searchParams.checkIn || ''}
                                onChange={(e) => updateField('checkIn', e.target.value)}
                                className={`${controlCls} font-mono text-[13px] tabular-nums`}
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
                                min={searchParams.checkIn || undefined}
                                value={searchParams.checkOut || ''}
                                onChange={(e) => updateField('checkOut', e.target.value)}
                                className={`${controlCls} font-mono text-[13px] tabular-nums`}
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
                                className={`${controlCls} font-body text-body-sm`}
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
                                className={`${controlCls} font-mono text-[13px] tabular-nums`}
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
                                className="xl:w-auto px-5"
                                leftIcon={<MagnifyingGlass size={16} weight="regular" aria-hidden="true" />}
                            >
                                Tìm phòng
                            </Button>
                        </div>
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
