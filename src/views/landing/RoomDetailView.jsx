/**
 * Trang chi tiết phòng nghỉ: hiển thị đầy đủ thông tin kiến trúc, tiện nghi,
 * dịch vụ đi kèm, lịch trống trực tiếp theo tháng và dự toán chi phí trước khi
 * khách bấm "Bắt đầu đặt phòng".
 */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
    ArrowLeft,
    Bed,
    CarProfile,
    FlowerLotus,
    ForkKnife,
} from '@phosphor-icons/react';
import { ADDON_PRICES } from '../../models/BookingModel.js';
import { formatVND } from '../../models/TransactionModel.js';
import {
    addDaysIso,
    getHotelTodayIso,
    parseIsoYmd,
} from '../../utils/dateUtils.js';
import { getRoomAmenities } from '../../utils/roomUtils.js';
import {
    Button,
    EmptyState,
    RoomCardSkeleton,
    StatusPill,
} from '../../components/ui/index.js';
import {
    computeRoomAvailabilityFlags,
    readPersistedSelection,
    resolveRoomStatusPillSpec,
    savePersistedSelection,
} from './room-detail/roomDetailStorage.js';
import {
    RoomDetailGalleryAndSpecs,
    RoomDetailRelatedRooms,
} from './room-detail/RoomDetailGalleryAndSpecs.jsx';
import { RoomDetailBookingSidebar } from './room-detail/RoomDetailBookingSidebar.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { translateAddonName } from '../../i18n/domainTranslations.js';

const SPRING = { type: 'spring', stiffness: 100, damping: 20 };

export default function RoomDetailView({
    room,
    roomId,
    otherRooms = [],
    searchParams = null,
    currentUser = null,
    isLoading = false,
    onBack,
    onSelectOtherRoom,
    onStartBooking,
}) {
    const { locale, tx } = useI18n();
    const shouldReduceMotion = useReducedMotion();
    const formId = useId();
    const todayIso = getHotelTodayIso();
    const tomorrowIso = addDaysIso(todayIso, 1);
    const activeRoomId = String(room?.id || roomId || '');

    const initialSelection = useMemo(
        () => readPersistedSelection(activeRoomId, searchParams, todayIso, tomorrowIso),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        []
    );

    const [checkIn, setCheckIn] = useState(initialSelection.checkIn);
    const [checkOut, setCheckOut] = useState(initialSelection.checkOut);
    const [guests, setGuests] = useState(() => {
        const requested = Number(initialSelection.guests) || 2;
        const cap = Number(room?.maxGuests) || 0;
        if (cap > 0) return String(Math.min(Math.max(1, requested), cap));
        return String(Math.max(1, requested));
    });
    const [calendarMeta, setCalendarMeta] = useState({
        bookedConflicts: [],
        heldConflicts: [],
        hasLoadedRange: false,
        isLoading: false,
        suggestedNextAvailableDate: '',
    });

    const lastRoomIdRef = useRef(activeRoomId);
    const headingRef = useRef(null);
    const backButtonRef = useRef(null);
    const lastFocusedRoomIdRef = useRef(null);
    const enterTriggeredBtnRef = useRef(null);
    const hasRoom = Boolean(room);
    const lastSearchRef = useRef({
        checkIn: searchParams?.checkIn || '',
        checkOut: searchParams?.checkOut || '',
        guests: searchParams?.guests != null ? String(searchParams.guests) : '',
    });

    useEffect(() => {
        if (!activeRoomId || !hasRoom) return undefined;
        if (lastFocusedRoomIdRef.current === activeRoomId) return undefined;
        if (document.querySelector('[role="dialog"]')) return undefined;
        const rafId = window.requestAnimationFrame(() => {
            const target = headingRef.current || backButtonRef.current;
            if (target && typeof target.focus === 'function') {
                try {
                    target.focus({ preventScroll: true });
                } catch {
                    target.focus();
                }
                lastFocusedRoomIdRef.current = activeRoomId;
            }
        });
        return () => window.cancelAnimationFrame(rafId);
    }, [activeRoomId, hasRoom]);

    // Re-sync when actually navigating to another room or when searchParams genuinely changes externally
    useEffect(() => {
        const prevSearch = lastSearchRef.current;
        const nextSearchIn = searchParams?.checkIn || '';
        const nextSearchOut = searchParams?.checkOut || '';
        const nextSearchGuests = searchParams?.guests != null ? String(searchParams.guests) : '';

        const roomChanged = activeRoomId !== lastRoomIdRef.current;
        const searchDatesChanged =
            nextSearchIn !== prevSearch.checkIn || nextSearchOut !== prevSearch.checkOut;

        if (roomChanged) {
            const restored = readPersistedSelection(activeRoomId, searchParams, todayIso, tomorrowIso);
            setCheckIn(restored.checkIn);
            setCheckOut(restored.checkOut);
            const cap = Number(room?.maxGuests) || 0;
            const reqG = Number(restored.guests) || 2;
            setGuests(cap > 0 ? String(Math.min(Math.max(1, reqG), cap)) : String(Math.max(1, reqG)));
            setCalendarMeta({
                bookedConflicts: [],
                heldConflicts: [],
                hasLoadedRange: false,
                isLoading: false,
                suggestedNextAvailableDate: '',
            });
            lastRoomIdRef.current = activeRoomId;
        } else if (searchDatesChanged) {
            const nextIn = nextSearchIn || todayIso;
            const nextOut = nextSearchOut || addDaysIso(nextIn, 1);
            setCheckIn(nextIn);
            setCheckOut(nextOut);
        }

        if (nextSearchGuests !== prevSearch.guests && !roomChanged) {
            const cap = Number(room?.maxGuests) || 0;
            const reqG = Number(nextSearchGuests) || 2;
            setGuests(cap > 0 ? String(Math.min(Math.max(1, reqG), cap)) : String(Math.max(1, reqG)));
        }

        lastSearchRef.current = {
            checkIn: nextSearchIn,
            checkOut: nextSearchOut,
            guests: nextSearchGuests,
        };
    }, [activeRoomId, room?.maxGuests, searchParams, todayIso, tomorrowIso]);

    // Clamp guests once room capacity finishes loading without overwriting checkIn/checkOut
    useEffect(() => {
        const cap = Number(room?.maxGuests) || 0;
        if (cap <= 0) return;
        setGuests((prev) => {
            const current = Number(prev) || 1;
            const clamped = Math.min(Math.max(1, current), cap);
            return String(clamped) === String(prev) ? prev : String(clamped);
        });
    }, [room?.maxGuests]);

    // Persist checkIn/checkOut/guests across F5 using sessionStorage
    useEffect(() => {
        if (!parseIsoYmd(checkIn) || !parseIsoYmd(checkOut) || checkIn < todayIso || checkOut <= checkIn) {
            return;
        }
        savePersistedSelection({
            roomId: activeRoomId,
            checkIn,
            checkOut,
            guests,
            baseSearchIn: searchParams?.checkIn || todayIso,
            baseSearchOut: searchParams?.checkOut || tomorrowIso,
        });
    }, [activeRoomId, checkIn, checkOut, guests, searchParams?.checkIn, searchParams?.checkOut, todayIso, tomorrowIso]);

    const handleAvailabilityChange = useCallback((summary) => {
        setCalendarMeta(summary);
    }, []);

    const maxGuests = Math.max(1, Number(room?.maxGuests) || 2);
    const requestedGuests = Number(searchParams?.guests) || 0;
    const isGuestCountCapped = requestedGuests > maxGuests;

    const {
        isDateRangeValid,
        nights,
        isMaintenance,
        hasBookedConflicts,
        hasHeldConflicts,
        isRoomHeldForCurrentRange,
        isRoomBlockedByInitialState,
        effectiveNextAvailableDate,
        canStartBooking,
    } = computeRoomAvailabilityFlags({
        room,
        searchParams,
        checkIn,
        checkOut,
        todayIso,
        calendarMeta,
    });

    const nightlyPrice = Number(room?.price) || 0;
    const estimatedTotal = nightlyPrice * nights;

    const amenities = useMemo(() => getRoomAmenities(room, locale), [room, locale]);
    const addonsPreview = useMemo(
        () => [
            {
                Icon: ForkKnife,
                name: translateAddonName('Buffet Sáng Michelin', locale),
                priceLabel: `${formatVND(ADDON_PRICES['Buffet Sáng Michelin'])} / ${tx('đêm', 'night')}`,
            },
            {
                Icon: CarProfile,
                name: translateAddonName('Đưa Đón Sân Bay', locale),
                priceLabel: `${formatVND(ADDON_PRICES['Đưa Đón Sân Bay'])} / ${tx('lượt', 'trip')}`,
            },
            {
                Icon: FlowerLotus,
                name: translateAddonName('Lotus Spa', locale),
                priceLabel: `${formatVND(ADDON_PRICES['Lotus Spa'])} / ${tx('gói', 'package')}`,
            },
        ],
        [locale, tx]
    );

    const relatedRooms = useMemo(() => {
        if (!Array.isArray(otherRooms)) return [];
        return otherRooms
            .filter((r) => String(r.id) !== String(room?.id || roomId))
            .slice(0, 3);
    }, [otherRooms, room?.id, roomId]);

    const handleCheckInChange = (nextVal) => {
        setCheckIn(nextVal);
        if (nextVal && (!checkOut || checkOut <= nextVal)) {
            setCheckOut(addDaysIso(nextVal, 1));
        }
    };

    const handleCalendarRangeSelect = ({ checkIn: calIn, checkOut: calOut }) => {
        if (calIn) setCheckIn(calIn);
        if (calOut) setCheckOut(calOut);
    };

    const handleApplyNextAvailable = () => {
        if (!effectiveNextAvailableDate) return;
        const nextIn = effectiveNextAvailableDate;
        const nextOut = addDaysIso(nextIn, nights);
        setCheckIn(nextIn);
        if (nextOut) setCheckOut(nextOut);
    };

    const renderStatusBadge = (targetRoom, useLiveCalendar = false) => {
        const spec = resolveRoomStatusPillSpec(
            targetRoom,
            useLiveCalendar
                ? {
                      isMaintenance,
                      hasBookedConflicts,
                      isRoomBlockedByInitialState,
                      isRoomHeldForCurrentRange,
                      hasLoadedRange: calendarMeta.hasLoadedRange,
                      isDateRangeValid,
                  }
                : null
        );
        return <StatusPill tone={spec.tone} label={spec.label} />;
    };

    if (isLoading && !room) {
        return (
            <section className="py-10 md:py-14 bg-canvas">
                <div className="max-w-[1400px] mx-auto px-4 md:px-8 flex flex-col gap-6">
                    <div className="h-10 w-48 rounded-control bg-surface-recessed animate-pulse" />
                    <RoomCardSkeleton featured />
                </div>
            </section>
        );
    }

    if (!room) {
        return (
            <section className="py-12 md:py-16 bg-canvas">
                <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                    <EmptyState
                        icon={Bed}
                        title={tx('Không tìm thấy thông tin phòng', 'Room not found')}
                        description={tx(
                            `Phòng ${roomId || ''} không tồn tại hoặc dữ liệu đang được đồng bộ lại.`,
                            `Room ${roomId || ''} does not exist or is currently syncing.`
                        )}
                        actionLabel={tx('Quay lại danh sách phòng', 'Back to rooms')}
                        onAction={() => onBack?.('#rooms')}
                    />
                </div>
            </section>
        );
    }

    const currentStatusBadge = renderStatusBadge(room, true);
    const motionProps = shouldReduceMotion
        ? {}
        : {
              initial: { opacity: 0, y: 12 },
              animate: { opacity: 1, y: 0 },
              transition: SPRING,
          };

    return (
        <section aria-label={tx(`Chi tiết phòng ${room.name}`, `${room.name} details`)} className="py-8 md:py-12 bg-canvas">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8 flex flex-col gap-8">
                {/* Top Back & Breadcrumb Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-hairline">
                    <Button
                        ref={backButtonRef}
                        variant="secondary"
                        size="md"
                        leftIcon={<ArrowLeft size={18} weight="regular" aria-hidden="true" />}
                        onClick={() => onBack?.('#rooms')}
                    >
                        {tx('Quay lại danh sách phòng', 'Back to rooms')}
                    </Button>

                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-mono-xs text-on-surface-subtle">
                        <button
                            type="button"
                            onClick={() => onBack?.('#home')}
                            className="hover:text-on-surface transition-colors cursor-pointer"
                        >
                            {tx('Trang chủ', 'Home')}
                        </button>
                        <span>/</span>
                        <button
                            type="button"
                            onClick={() => onBack?.('#rooms')}
                            className="hover:text-on-surface transition-colors cursor-pointer"
                        >
                            {tx('Phòng nghỉ', 'Rooms')}
                        </button>
                        <span>/</span>
                        <span className="text-on-surface font-semibold tabular-nums">
                            {tx('Phòng', 'Room')} {room.id}
                        </span>
                    </nav>
                </div>

                {/* Main 12-Column Detail Layout */}
                <motion.div {...motionProps} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <RoomDetailGalleryAndSpecs
                        room={room}
                        headingRef={headingRef}
                        statusBadge={currentStatusBadge}
                        maxGuests={maxGuests}
                        amenities={amenities}
                        addonsPreview={addonsPreview}
                        checkIn={checkIn}
                        checkOut={checkOut}
                        nights={nights}
                        todayIso={todayIso}
                        onSelectRange={handleCalendarRangeSelect}
                        onAvailabilityChange={handleAvailabilityChange}
                    />

                    <RoomDetailBookingSidebar
                        room={room}
                        formId={formId}
                        currentUser={currentUser}
                        nightlyPrice={nightlyPrice}
                        estimatedTotal={estimatedTotal}
                        nights={nights}
                        statusBadge={currentStatusBadge}
                        todayIso={todayIso}
                        tomorrowIso={tomorrowIso}
                        checkIn={checkIn}
                        checkOut={checkOut}
                        guests={guests}
                        maxGuests={maxGuests}
                        isGuestCountCapped={isGuestCountCapped}
                        isMaintenance={isMaintenance}
                        isDateRangeValid={isDateRangeValid}
                        hasBookedConflicts={hasBookedConflicts}
                        hasHeldConflicts={hasHeldConflicts}
                        isRoomBlockedByInitialState={isRoomBlockedByInitialState}
                        isRoomHeldForCurrentRange={isRoomHeldForCurrentRange}
                        calendarMeta={calendarMeta}
                        effectiveNextAvailableDate={effectiveNextAvailableDate}
                        canStartBooking={canStartBooking}
                        enterTriggeredBtnRef={enterTriggeredBtnRef}
                        onCheckInChange={handleCheckInChange}
                        onCheckOutChange={setCheckOut}
                        onGuestsChange={setGuests}
                        onApplyNextAvailable={handleApplyNextAvailable}
                        onStartBooking={onStartBooking}
                    />
                </motion.div>

                <RoomDetailRelatedRooms
                    relatedRooms={relatedRooms}
                    renderStatusBadge={renderStatusBadge}
                    onBack={onBack}
                    onSelectOtherRoom={onSelectOtherRoom}
                />
            </div>
        </section>
    );
}
