/**
 * ============================================================================
 * VIEW: LandingRoomsView
 * ============================================================================
 * Bộ lọc danh mục phòng nghỉ và danh sách thẻ phòng bố cục bất đối xứng
 */

import React, { useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
    ArrowRight,
    Bed,
    Buildings,
    CalendarBlank,
    CalendarCheck,
    Clock,
    Compass,
    LockSimple,
    Ruler,
    Users,
} from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { Button, EmptyState, RoomCardSkeleton, StatusPill } from '../../components/ui/index.js';

const FILTER_OPTIONS = [
    { label: 'Tất cả', value: 'ALL' },
    { label: 'Standard', value: 'Standard' },
    { label: 'Superior', value: 'Superior' },
    { label: 'Suite', value: 'Suite' },
    { label: 'Villa', value: 'Villa' },
];

const SPRING = { type: 'spring', stiffness: 100, damping: 20 };

const AVAILABILITY_STATES = new Set(['AVAILABLE', 'HELD', 'BOOKED', 'OCCUPIED', 'CLEANING', 'MAINTENANCE']);

function getLocalTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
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

function daysBetweenIso(checkIn, checkOut) {
    const start = parseIsoYmd(checkIn);
    const end = parseIsoYmd(checkOut);
    if (!start || !end) return 1;
    const utcStart = Date.UTC(start.year, start.month - 1, start.day);
    const utcEnd = Date.UTC(end.year, end.month - 1, end.day);
    const diff = Math.round((utcEnd - utcStart) / 86400000);
    return Math.max(1, diff);
}

function resolveAvailabilityState(room) {
    if (room?.availabilityState && AVAILABILITY_STATES.has(room.availabilityState)) {
        return room.availabilityState;
    }
    if (room?.status === 'Bảo trì') return 'MAINTENANCE';
    if (room?.status === 'Đang dọn') return 'CLEANING';
    if (room?.status === 'Đang thuê') return 'OCCUPIED';
    if (room?.status === 'Đã đặt') return 'BOOKED';
    if (room?.status === 'Trống') return 'AVAILABLE';
    return 'BOOKED';
}

const ROOM_FALLBACK_DESCRIPTIONS = {
    '301': 'Không gian Suite tầng cao sở hữu phòng khách tiếp đón riêng biệt, ban công thoáng rộng đón nắng sớm và nội thất gỗ óc chó kết hợp đá tự nhiên chuẩn 5 sao.',
    '302': 'Phòng Suite thiết kế mở tối ưu tầm nhìn hoàng hôn trên vịnh, tích hợp khu làm việc yên tĩnh, bồn tắm ngâm đá cẩm thạch và trải nghiệm nghỉ dưỡng riêng tư.',
};

function getLeadDescription(room) {
    if (room?.description) return room.description;
    if (room?.desc) return room.desc;
    const roomIdKey = room?.id != null ? String(room.id) : '';
    if (roomIdKey && ROOM_FALLBACK_DESCRIPTIONS[roomIdKey]) {
        return ROOM_FALLBACK_DESCRIPTIONS[roomIdKey];
    }
    if (room?.type === 'Villa') {
        return 'Biệt thự hồ bơi riêng với sân hiên đá tự nhiên và phòng khách mở hướng thẳng ra vịnh biển.';
    }
    if (room?.type === 'Suite') {
        return 'Không gian phòng Suite rộng thoáng đón ánh sáng tự nhiên cùng phòng tiếp khách riêng biệt.';
    }
    return 'Không gian nghỉ dưỡng tối giản vật liệu tự nhiên, cách âm chuẩn 5 sao và đầy đủ tiện nghi lưu trú.';
}

function selectLeadIndex(rooms) {
    if (!Array.isArray(rooms) || rooms.length === 0) return -1;

    const matchers = [
        (r) => r.type === 'Villa' && resolveAvailabilityState(r) === 'AVAILABLE',
        (r) => r.type === 'Villa',
        (r) => r.type === 'Suite' && resolveAvailabilityState(r) === 'AVAILABLE',
        (r) => r.type === 'Suite',
        (r) => resolveAvailabilityState(r) === 'AVAILABLE',
    ];

    for (const matcher of matchers) {
        const idx = rooms.findIndex(matcher);
        if (idx !== -1) return idx;
    }

    return 0;
}

function RoomPhoto({ src, alt, className = '' }) {
    const [hasError, setHasError] = useState(false);

    if (!src || hasError) {
        return (
            <div
                aria-label={alt}
                className={`bg-surface-recessed flex flex-col items-center justify-center gap-2 text-on-surface-subtle p-6 ${className}`}
            >
                <Buildings size={32} weight="regular" aria-hidden="true" />
                <span className="font-mono text-mono-xs uppercase tracking-[0.08em]">
                    Ảnh kiến trúc phòng
                </span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setHasError(true)}
            className={className}
        />
    );
}

function RoomSpecs({ room, iconSize = 16 }) {
    const specs = [
        { Icon: Bed, text: room.beds || '1 Giường King' },
        { Icon: Ruler, text: room.size || '42 m²' },
        { Icon: Users, text: `Tối đa ${room.maxGuests || 2} khách` },
        { Icon: Compass, text: room.view || 'Hướng biển' },
    ];

    return (
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 font-body text-body-sm text-on-surface-muted">
            {specs.map(({ Icon, text }, idx) => (
                <span key={idx} className="inline-flex items-center gap-2 min-w-0">
                    <Icon size={iconSize} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                    <span className="truncate">{text}</span>
                </span>
            ))}
        </div>
    );
}

export default function LandingRoomsView({
    rooms = [],
    availabilityRooms = [],
    hasAvailabilityData = false,
    searchParams = null,
    isLoadingAvailability = false,
    onApplySuggestedDates,
    currentFilter = 'ALL',
    onFilterChange,
    onBookRoom,
    onViewRoomDetail,
    isLoading = false,
}) {
    const shouldReduceMotion = useReducedMotion();
    const enterTriggeredBtnRef = useRef(null);
    const handleOpenDetail = onViewRoomDetail || onBookRoom;

    const normalizedFilter = currentFilter === 'Tất cả' ? 'ALL' : currentFilter;

    const todayIso = getLocalTodayIso();
    const searchIncludesToday = Boolean(
        searchParams?.checkIn &&
        searchParams?.checkOut &&
        searchParams.checkIn <= todayIso &&
        searchParams.checkOut > todayIso
    );

    const sourceRooms = useMemo(() => {
        if (hasAvailabilityData) {
            return Array.isArray(availabilityRooms) ? availabilityRooms : [];
        }
        if (Array.isArray(availabilityRooms) && availabilityRooms.length > 0) {
            return availabilityRooms;
        }
        return Array.isArray(rooms) ? rooms : [];
    }, [hasAvailabilityData, availabilityRooms, rooms]);

    const filteredRooms = useMemo(() => {
        if (!Array.isArray(sourceRooms)) return [];
        if (!normalizedFilter || normalizedFilter === 'ALL') return sourceRooms;
        return sourceRooms.filter((r) => r.type === normalizedFilter);
    }, [sourceRooms, normalizedFilter]);

    const nights = useMemo(() => {
        if (searchParams?.checkIn && searchParams?.checkOut) {
            return daysBetweenIso(searchParams.checkIn, searchParams.checkOut);
        }
        const fromRoom = sourceRooms.find((r) => Number(r?.nights) > 0)?.nights;
        return Math.max(1, Number(fromRoom) || 1);
    }, [searchParams?.checkIn, searchParams?.checkOut, sourceRooms]);

    const availableCount = useMemo(
        () => filteredRooms.filter((r) => resolveAvailabilityState(r) === 'AVAILABLE').length,
        [filteredRooms]
    );

    const { leadRoom, restRooms } = useMemo(() => {
        const idx = selectLeadIndex(filteredRooms);
        if (idx === -1) return { leadRoom: null, restRooms: [] };
        return {
            leadRoom: filteredRooms[idx],
            restRooms: filteredRooms.filter((_, i) => i !== idx),
        };
    }, [filteredRooms]);

    const getRevealProps = (delaySec = 0) => {
        if (shouldReduceMotion) {
            return {};
        }
        return {
            initial: { opacity: 0, y: 14 },
            animate: { opacity: 1, y: 0 },
            transition: { ...SPRING, delay: delaySec },
        };
    };

    const renderAvailabilityBadge = (room) => {
        const state = resolveAvailabilityState(room);
        if (state === 'AVAILABLE') {
            return <StatusPill tone="available" label="Còn trống" />;
        }
        if (state === 'HELD') {
            return <StatusPill tone="pending" label="Đang giữ chỗ" />;
        }
        if (state === 'OCCUPIED') {
            return <StatusPill tone="occupied" label="Đang thuê" />;
        }
        if (state === 'CLEANING') {
            return <StatusPill tone="info" label="Đang dọn" />;
        }
        if (state === 'MAINTENANCE') {
            return <StatusPill tone="neutral" label="Bảo trì" />;
        }
        if (searchIncludesToday && room?.status === 'Đã đặt') {
            return <StatusPill tone="pending" label="Đã đặt" />;
        }
        return <StatusPill tone="occupied" label="Đã kín ngày này" />;
    };

    const renderAvailabilityNote = (room) => {
        const state = resolveAvailabilityState(room);
        if (state === 'HELD') {
            return (
                <div className="bg-status-pending-bg/70 text-status-pending-text rounded-control px-3 py-2 font-body text-[12px] leading-[16px] flex items-center gap-2">
                    <Clock size={15} weight="fill" className="shrink-0" aria-hidden="true" />
                    <span>Có khách đang chờ thanh toán VietQR</span>
                </div>
            );
        }
        if (state === 'OCCUPIED') {
            return (
                <div className="bg-status-occupied-bg/60 text-status-occupied-text rounded-control px-3 py-2 font-body text-[12px] leading-[16px] flex items-center gap-2">
                    <Bed size={15} weight="regular" className="shrink-0" aria-hidden="true" />
                    <span>
                        Phòng hiện đang có khách lưu trú
                        {room?.nextAvailableDate ? (
                            <>
                                {' · Trống lại từ '}
                                <span className="font-mono font-semibold tabular-nums">
                                    {room.nextAvailableDate}
                                </span>
                            </>
                        ) : null}
                    </span>
                </div>
            );
        }
        if (state === 'CLEANING') {
            return (
                <div className="bg-status-info-bg/70 text-status-info-text rounded-control px-3 py-2 font-body text-[12px] leading-[16px] flex items-center gap-2">
                    <Clock size={15} weight="regular" className="shrink-0" aria-hidden="true" />
                    <span>
                        Phòng đang được dọn dẹp vệ sinh
                        {room?.nextAvailableDate ? (
                            <>
                                {' · Trống lại từ '}
                                <span className="font-mono font-semibold tabular-nums">
                                    {room.nextAvailableDate}
                                </span>
                            </>
                        ) : null}
                    </span>
                </div>
            );
        }
        if (state === 'BOOKED' && room?.nextAvailableDate) {
            return (
                <div className="bg-surface-recessed text-on-surface-muted rounded-control px-3 py-2 font-body text-[12px] leading-[16px] flex items-center gap-2">
                    <CalendarCheck size={15} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                    <span>
                        {'Trống lại từ '}
                        <span className="font-mono font-semibold text-on-surface tabular-nums">
                            {room.nextAvailableDate}
                        </span>
                    </span>
                </div>
            );
        }
        return null;
    };

    const renderPriceBlock = (room, isLead = false) => {
        const state = resolveAvailabilityState(room);
        const estimatedTotal =
            Number(room?.estimatedTotal) > 0 && Number(room?.nights) === nights
                ? Number(room.estimatedTotal)
                : (Number(room?.price) || 0) * nights;

        return (
            <div className="min-w-0">
                <div>
                    <span
                        className={[
                            'font-mono font-semibold text-on-surface tabular-nums',
                            isLead ? 'text-title-md' : 'text-mono-md',
                        ].join(' ')}
                    >
                        {formatVND(room.price)}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-subtle">
                        {' '}/ đêm
                    </span>
                </div>
                {state === 'AVAILABLE' && (
                    <p className="font-mono text-mono-xs text-primary tabular-nums mt-0.5">
                        {`Tổng dự kiến (${nights} đêm): ${formatVND(estimatedTotal)}`}
                    </p>
                )}
            </div>
        );
    };

    const renderBookingButton = (room) => {
        const state = resolveAvailabilityState(room);

        if (state === 'AVAILABLE') {
            return (
                <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex flex-wrap items-center justify-end gap-2 shrink-0"
                >
                    <Button
                        variant="secondary"
                        size="md"
                        aria-label={`Xem chi tiết ${room.name}`}
                        onClick={() => handleOpenDetail?.(room)}
                        className="px-4 shrink-0"
                    >
                        Xem chi tiết
                    </Button>
                    <Button
                        variant="primary"
                        size="md"
                        aria-label={`Đặt phòng ${room.name}`}
                        rightIcon={<ArrowRight size={16} weight="bold" aria-hidden="true" />}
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
                                (onBookRoom || handleOpenDetail)?.(room);
                            }
                        }}
                        onBlur={(e) => {
                            if (enterTriggeredBtnRef.current === e.currentTarget) {
                                enterTriggeredBtnRef.current = null;
                            }
                        }}
                        onClick={(e) => {
                            e.stopPropagation();
                            (onBookRoom || handleOpenDetail)?.(room);
                        }}
                        className="px-4 shrink-0"
                    >
                        Đặt phòng
                    </Button>
                </div>
            );
        }

        if (state === 'HELD') {
            return (
                <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex flex-wrap items-center justify-end gap-2 shrink-0"
                >
                    {room?.nextAvailableDate && (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onApplySuggestedDates?.(room.nextAvailableDate, nights);
                            }}
                        >
                            {`Đổi sang ${room.nextAvailableDate}`}
                        </Button>
                    )}
                    <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`Xem chi tiết ${room.name}`}
                        rightIcon={<ArrowRight size={15} weight="regular" aria-hidden="true" />}
                        onClick={() => handleOpenDetail?.(room)}
                        className="shrink-0"
                    >
                        Xem chi tiết
                    </Button>
                </div>
            );
        }

        if (state === 'BOOKED' || state === 'OCCUPIED' || state === 'CLEANING') {
            return (
                <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex flex-wrap items-center justify-end gap-2 shrink-0"
                >
                    {room?.nextAvailableDate && (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onApplySuggestedDates?.(room.nextAvailableDate, nights);
                            }}
                        >
                            {`Đổi sang ${room.nextAvailableDate}`}
                        </Button>
                    )}
                    <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`Xem chi tiết ${room.name}`}
                        rightIcon={<ArrowRight size={15} weight="regular" aria-hidden="true" />}
                        onClick={() => handleOpenDetail?.(room)}
                    >
                        Xem chi tiết
                    </Button>
                </div>
            );
        }

        return (
            <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="Phòng hiện đang bảo trì"
                    className="min-h-[44px] px-4 rounded-control bg-surface-recessed border border-hairline text-on-surface-subtle font-label text-label-md whitespace-nowrap inline-flex items-center justify-center gap-1.5 opacity-75 cursor-not-allowed shrink-0"
                >
                    <LockSimple size={15} weight="regular" aria-hidden="true" />
                    <span>Bảo trì</span>
                </button>
            </div>
        );
    };

    return (
        <section id="rooms" className="py-[clamp(3rem,7vw,6rem)] border-t border-hairline bg-canvas">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                {/* Vertically Stacked Section Header (No eyebrow, no split header) */}
                <div className="flex flex-col gap-2.5 mb-8">
                    <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                        Bộ sưu tập phòng nghỉ
                    </h2>
                    <p className="font-body text-body-md text-on-surface-muted max-w-[60ch] text-pretty">
                        Không gian lưu trú được thiết kế theo tỷ lệ kiến trúc mở, đón ánh sáng tự nhiên và tầm nhìn vịnh biển.
                    </p>
                </div>

                {/* Filter Strip */}
                <div
                    role="tablist"
                    aria-label="Lọc theo hạng phòng"
                    className="flex items-center gap-2 overflow-x-auto pb-2 mb-6"
                >
                    {FILTER_OPTIONS.map((opt) => {
                        const isActive = normalizedFilter === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => onFilterChange?.(opt.value)}
                                className={[
                                    'min-h-[44px] px-5 rounded-control font-label text-label-md whitespace-nowrap transition-colors duration-150 cursor-pointer shrink-0',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                                    isActive
                                        ? 'bg-primary text-on-primary border border-transparent'
                                        : 'bg-surface border border-hairline text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface',
                                ].join(' ')}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>

                {/* Search Date-Range Summary Bar */}
                {searchParams?.checkIn && searchParams?.checkOut && (
                    <div className="mb-6 px-4 py-3 rounded-control bg-surface border border-hairline flex flex-wrap items-center justify-between gap-3 shadow-card">
                        <div className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface min-w-0">
                            <CalendarBlank size={18} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                            <span className="font-label text-label-md text-on-surface-muted">
                                Lịch tìm kiếm:
                            </span>
                            <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                {`${searchParams.checkIn} → ${searchParams.checkOut} (${nights} đêm)`}
                            </span>
                            {searchParams?.guests && (
                                <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                    {`· ${searchParams.guests} khách`}
                                </span>
                            )}
                        </div>
                        {isLoadingAvailability ? (
                            <span className="font-mono text-mono-xs text-on-surface-subtle">
                                Đang kiểm tra lịch trống...
                            </span>
                        ) : (
                            <StatusPill
                                tone={availableCount > 0 ? 'available' : 'occupied'}
                                label={`${availableCount}/${filteredRooms.length} phòng còn trống`}
                                size="sm"
                            />
                        )}
                    </div>
                )}

                {/* Rooms Content */}
                {isLoading || (isLoadingAvailability && sourceRooms.length === 0) ? (
                    <div className="flex flex-col gap-8">
                        <RoomCardSkeleton featured />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <RoomCardSkeleton />
                            <RoomCardSkeleton />
                        </div>
                    </div>
                ) : filteredRooms.length === 0 ? (
                    <EmptyState
                        icon={Bed}
                        title={
                            sourceRooms.length === 0
                                ? 'Chưa có dữ liệu phòng nghỉ'
                                : 'Không tìm thấy phòng phù hợp'
                        }
                        description={
                            sourceRooms.length === 0
                                ? 'Hệ thống đang đồng bộ danh sách phòng từ máy chủ. Quý khách vui lòng thử lại sau ít phút.'
                                : `Hiện không có hạng phòng ${normalizedFilter} trong danh mục. Vui lòng chọn bộ lọc khác để tiếp tục.`
                        }
                        actionLabel={sourceRooms.length > 0 && normalizedFilter !== 'ALL' ? 'Xem tất cả phòng' : undefined}
                        onAction={
                            sourceRooms.length > 0 && normalizedFilter !== 'ALL'
                                ? () => onFilterChange?.('ALL')
                                : undefined
                        }
                    />
                ) : (
                    <div
                        id="landingRoomGrid"
                        className={[
                            'flex flex-col gap-8',
                            isLoadingAvailability ? 'opacity-65 transition-opacity duration-150' : '',
                        ]
                            .filter(Boolean)
                            .join(' ')}
                    >
                        {/* Featured Lead Room: Full-Width Horizontal Split Card */}
                        {leadRoom && (
                            <motion.article
                                key={leadRoom.id}
                                {...getRevealProps(0)}
                                className="bg-surface border border-hairline rounded-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-card group"
                            >
                                <button
                                    type="button"
                                    tabIndex={-1}
                                    aria-hidden="true"
                                    onClick={() => handleOpenDetail?.(leadRoom)}
                                    className="lg:col-span-7 bg-surface-recessed overflow-hidden text-left cursor-pointer"
                                >
                                    <RoomPhoto
                                        src={leadRoom.image}
                                        alt={`${leadRoom.name} - Phòng ${leadRoom.id}`}
                                        className="w-full h-full aspect-[16/10] lg:aspect-auto min-h-[260px] lg:min-h-[380px] lg:max-h-[460px] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                    />
                                </button>

                                <div className="lg:col-span-5 p-6 lg:p-8 flex flex-col justify-between gap-6">
                                    <div className="flex flex-col gap-4">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="font-mono text-mono-xs uppercase tracking-[0.08em] text-on-surface-subtle tabular-nums">
                                                PHÒNG {leadRoom.id} · {leadRoom.type}
                                            </span>
                                            {renderAvailabilityBadge(leadRoom)}
                                        </div>

                                        {resolveAvailabilityState(leadRoom) === 'MAINTENANCE' ? (
                                            <button
                                                type="button"
                                                onClick={() => handleOpenDetail?.(leadRoom)}
                                                className="text-left cursor-pointer"
                                            >
                                                <h3 className="font-headline text-headline-lg-mobile text-on-surface text-balance group-hover:text-primary transition-colors">
                                                    {leadRoom.name}
                                                </h3>
                                            </button>
                                        ) : (
                                            <h3
                                                onClick={() => handleOpenDetail?.(leadRoom)}
                                                className="font-headline text-headline-lg-mobile text-on-surface text-balance group-hover:text-primary transition-colors cursor-pointer"
                                            >
                                                {leadRoom.name}
                                            </h3>
                                        )}

                                        <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                            {getLeadDescription(leadRoom)}
                                        </p>

                                        <div className="pt-1">
                                            <RoomSpecs room={leadRoom} iconSize={18} />
                                        </div>

                                        {renderAvailabilityNote(leadRoom)}
                                    </div>

                                    <footer className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
                                        {renderPriceBlock(leadRoom, true)}
                                        {renderBookingButton(leadRoom)}
                                    </footer>
                                </div>
                            </motion.article>
                        )}

                        {/* Remaining Rooms: 2-Column Asymmetric Grid */}
                        {restRooms.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                                {restRooms.map((room, index) => (
                                    <motion.article
                                        key={room.id}
                                        {...getRevealProps(Math.min((index % 2) * 0.05 + 0.04, 0.16))}
                                        className="bg-surface border border-hairline rounded-card overflow-hidden flex flex-col justify-between shadow-card group"
                                    >
                                        <div>
                                            <button
                                                type="button"
                                                tabIndex={-1}
                                                aria-hidden="true"
                                                onClick={() => handleOpenDetail?.(room)}
                                                className="w-full block bg-surface-recessed overflow-hidden text-left cursor-pointer"
                                            >
                                                <RoomPhoto
                                                    src={room.image}
                                                    alt={`${room.name} - Phòng ${room.id}`}
                                                    className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                                />
                                            </button>

                                            <div className="p-6 flex flex-col gap-4">
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="font-mono text-mono-xs uppercase tracking-[0.08em] text-on-surface-subtle tabular-nums">
                                                        PHÒNG {room.id} · {room.type}
                                                    </span>
                                                    {renderAvailabilityBadge(room)}
                                                </div>

                                                {resolveAvailabilityState(room) === 'MAINTENANCE' ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenDetail?.(room)}
                                                        className="text-left cursor-pointer"
                                                    >
                                                        <h3 className="font-headline text-title-md text-on-surface text-balance group-hover:text-primary transition-colors">
                                                            {room.name}
                                                        </h3>
                                                    </button>
                                                ) : (
                                                    <h3
                                                        onClick={() => handleOpenDetail?.(room)}
                                                        className="font-headline text-title-md text-on-surface text-balance group-hover:text-primary transition-colors cursor-pointer"
                                                    >
                                                        {room.name}
                                                    </h3>
                                                )}

                                                <RoomSpecs room={room} iconSize={16} />

                                                {renderAvailabilityNote(room)}
                                            </div>
                                        </div>

                                        <footer className="px-6 py-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3 mt-auto">
                                            {renderPriceBlock(room, false)}
                                            {renderBookingButton(room)}
                                        </footer>
                                    </motion.article>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
