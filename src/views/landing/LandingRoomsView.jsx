/**
 * Bộ lọc danh mục phòng nghỉ và danh sách thẻ phòng bố cục bất đối xứng
 */

import React, { useMemo, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { Bed, CalendarBlank } from '@phosphor-icons/react';
import { daysBetweenIso, formatDateVi, getLocalTodayIso } from '../../utils/dateUtils.js';
import { resolveAvailabilityState } from '../../utils/roomUtils.js';
import { EmptyState, RoomCardSkeleton, StatusPill } from '../../components/ui/index.js';
import { RoomCard } from './rooms/RoomCard.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

const FILTER_OPTIONS = [
    { label: 'Tất cả', value: 'ALL' },
    { label: 'Standard', value: 'Standard' },
    { label: 'Superior', value: 'Superior' },
    { label: 'Suite', value: 'Suite' },
    { label: 'Villa', value: 'Villa' },
];

const SPRING = { type: 'spring', stiffness: 100, damping: 20 };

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
    const { tx } = useI18n();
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
            return Math.max(1, daysBetweenIso(searchParams.checkIn, searchParams.checkOut, { fallback: 1 }));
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

    return (
        <section id="rooms" className="py-[clamp(3rem,7vw,6rem)] border-t border-hairline bg-canvas">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                {/* Vertically Stacked Section Header (No eyebrow, no split header) */}
                <div className="flex flex-col gap-2.5 mb-8">
                    <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                        {tx('Bộ sưu tập phòng nghỉ', 'Rooms & Suites')}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-muted max-w-[60ch] text-pretty">
                        {tx(
                            'Không gian lưu trú được thiết kế theo tỷ lệ kiến trúc mở, đón ánh sáng tự nhiên và tầm nhìn vịnh biển.',
                            'Thoughtfully proportioned rooms flooded with natural light and framed for serene bay views.'
                        )}
                    </p>
                </div>

                {/* Filter Strip */}
                <div
                    role="tablist"
                    aria-label={tx('Lọc theo hạng phòng', 'Filter by room type')}
                    className="flex items-center gap-2 overflow-x-auto pb-2 mb-6"
                >
                    {FILTER_OPTIONS.map((opt) => {
                        const isActive = normalizedFilter === opt.value;
                        const label = opt.value === 'ALL' ? tx('Tất cả', 'All') : opt.label;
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
                                {label}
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
                                {tx('Lịch tìm kiếm:', 'Selected dates:')}
                            </span>
                            <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                {`${formatDateVi(searchParams.checkIn)} → ${formatDateVi(searchParams.checkOut)} (${nights} ${tx('đêm', nights === 1 ? 'night' : 'nights')})`}
                            </span>
                            {searchParams?.guests && (
                                <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                    {`· ${searchParams.guests} ${tx('khách', Number(searchParams.guests) === 1 ? 'guest' : 'guests')}`}
                                </span>
                            )}
                        </div>
                        {isLoadingAvailability ? (
                            <span className="font-mono text-mono-xs text-on-surface-subtle">
                                {tx('Đang kiểm tra lịch trống...', 'Checking availability...')}
                            </span>
                        ) : (
                            <StatusPill
                                tone={availableCount > 0 ? 'available' : 'occupied'}
                                label={tx(
                                    `${availableCount}/${filteredRooms.length} phòng còn trống`,
                                    `${availableCount}/${filteredRooms.length} rooms available`
                                )}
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
                                ? tx('Chưa có dữ liệu phòng nghỉ', 'No rooms available yet')
                                : tx('Không tìm thấy phòng phù hợp', 'No matching rooms found')
                        }
                        description={
                            sourceRooms.length === 0
                                ? tx(
                                      'Hệ thống đang đồng bộ danh sách phòng từ máy chủ. Quý khách vui lòng thử lại sau ít phút.',
                                      'Syncing room catalog from the server. Please try again shortly.'
                                  )
                                : tx(
                                      `Hiện không có hạng phòng ${normalizedFilter} trong danh mục. Vui lòng chọn bộ lọc khác để tiếp tục.`,
                                      `No ${normalizedFilter} rooms are currently listed. Please choose another filter.`
                                  )
                        }
                        actionLabel={
                            sourceRooms.length > 0 && normalizedFilter !== 'ALL'
                                ? tx('Xem tất cả phòng', 'View all rooms')
                                : undefined
                        }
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
                            <RoomCard
                                key={leadRoom.id}
                                room={leadRoom}
                                isLead
                                nights={nights}
                                searchIncludesToday={searchIncludesToday}
                                revealProps={getRevealProps(0)}
                                enterTriggeredBtnRef={enterTriggeredBtnRef}
                                onOpenDetail={handleOpenDetail}
                                onBookRoom={onBookRoom}
                                onApplySuggestedDates={onApplySuggestedDates}
                            />
                        )}

                        {/* Remaining Rooms: 2-Column Asymmetric Grid */}
                        {restRooms.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                                {restRooms.map((room, index) => (
                                    <RoomCard
                                        key={room.id}
                                        room={room}
                                        nights={nights}
                                        searchIncludesToday={searchIncludesToday}
                                        revealProps={getRevealProps(Math.min((index % 2) * 0.05 + 0.04, 0.16))}
                                        enterTriggeredBtnRef={enterTriggeredBtnRef}
                                        onOpenDetail={handleOpenDetail}
                                        onBookRoom={onBookRoom}
                                        onApplySuggestedDates={onApplySuggestedDates}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
