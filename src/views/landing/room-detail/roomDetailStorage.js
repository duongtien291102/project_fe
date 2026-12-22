import { SESSION_STORAGE_KEYS } from '../../../models/StorageService.js';
import { addDaysIso, daysBetweenIso, parseIsoYmd } from '../../../utils/dateUtils.js';
import { resolveAvailabilityState } from '../../../utils/roomUtils.js';
import { tr } from '../../../i18n/localeStore.js';

const SESSION_SELECTION_KEY = SESSION_STORAGE_KEYS.ROOM_DETAIL_SELECTION;

export function readPersistedSelection(targetRoomId, searchParams, todayIso, tomorrowIso) {
    const fallbackIn = searchParams?.checkIn || todayIso;
    const fallbackOut =
        searchParams?.checkOut && searchParams.checkOut > fallbackIn
            ? searchParams.checkOut
            : addDaysIso(fallbackIn, 1) || tomorrowIso;
    const fallbackGuests = String(searchParams?.guests || '2');

    if (typeof window === 'undefined') {
        return { checkIn: fallbackIn, checkOut: fallbackOut, guests: fallbackGuests };
    }

    try {
        const urlParams = new URLSearchParams(window.location.search || '');
        const qIn = urlParams.get('checkIn');
        const qOut = urlParams.get('checkOut');
        const qGuests = urlParams.get('guests');
        if (parseIsoYmd(qIn) && parseIsoYmd(qOut) && qIn >= todayIso && qOut > qIn) {
            return {
                checkIn: qIn,
                checkOut: qOut,
                guests: qGuests ? String(qGuests) : fallbackGuests,
            };
        }
    } catch {
        // Ignore malformed URL query
    }

    try {
        const raw = window.sessionStorage.getItem(SESSION_SELECTION_KEY);
        if (raw) {
            const saved = JSON.parse(raw);
            const hasValidSavedDates =
                saved &&
                parseIsoYmd(saved.checkIn) &&
                parseIsoYmd(saved.checkOut) &&
                saved.checkIn >= todayIso &&
                saved.checkOut > saved.checkIn;

            if (hasValidSavedDates) {
                const isSearchDefault =
                    fallbackIn === todayIso && fallbackOut === tomorrowIso;
                const matchesSavedBase =
                    saved.baseSearchIn === fallbackIn &&
                    saved.baseSearchOut === fallbackOut;
                const matchesRoom =
                    !targetRoomId || !saved.roomId || String(saved.roomId) === String(targetRoomId);

                if ((isSearchDefault || matchesSavedBase) && matchesRoom) {
                    return {
                        checkIn: saved.checkIn,
                        checkOut: saved.checkOut,
                        guests: saved.guests ? String(saved.guests) : fallbackGuests,
                    };
                }
            }
        }
    } catch {
        // Ignore storage access errors
    }

    return { checkIn: fallbackIn, checkOut: fallbackOut, guests: fallbackGuests };
}

export function savePersistedSelection(payload) {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(SESSION_SELECTION_KEY, JSON.stringify(payload));
    } catch {
        // Ignore storage quota/access errors
    }
}

export function computeRoomAvailabilityFlags({
    room,
    searchParams,
    checkIn,
    checkOut,
    todayIso,
    calendarMeta,
}) {
    const rawNights = daysBetweenIso(checkIn, checkOut);
    const maxAdvanceIso = addDaysIso(todayIso, 730);
    const isDateRangeValid = Boolean(
        parseIsoYmd(checkIn) &&
        parseIsoYmd(checkOut) &&
        checkIn >= todayIso &&
        (!maxAdvanceIso || checkIn <= maxAdvanceIso) &&
        rawNights > 0 &&
        rawNights <= 90
    );
    const nights = Math.max(1, rawNights || 1);

    const availabilityState = resolveAvailabilityState(room);
    const isMaintenance = availabilityState === 'MAINTENANCE';
    const isSameAsSearchRange = Boolean(
        searchParams?.checkIn &&
        searchParams?.checkOut &&
        checkIn === searchParams.checkIn &&
        checkOut === searchParams.checkOut
    );

    const hasBookedConflicts = calendarMeta.bookedConflicts.length > 0;
    const hasHeldConflicts = calendarMeta.heldConflicts.length > 0;
    const isRoomHeldForCurrentRange =
        hasHeldConflicts || (isSameAsSearchRange && availabilityState === 'HELD');
    const isRoomBlockedByInitialState =
        !calendarMeta.hasLoadedRange &&
        isSameAsSearchRange &&
        (availabilityState === 'BOOKED' ||
            availabilityState === 'OCCUPIED' ||
            availabilityState === 'CLEANING');
    const hasAnyConflict =
        hasBookedConflicts || isRoomHeldForCurrentRange || isRoomBlockedByInitialState;

    return {
        isDateRangeValid,
        nights,
        isMaintenance,
        hasBookedConflicts,
        hasHeldConflicts,
        isRoomHeldForCurrentRange,
        isRoomBlockedByInitialState,
        hasAnyConflict,
        effectiveNextAvailableDate:
            calendarMeta.suggestedNextAvailableDate || room?.nextAvailableDate || '',
        canStartBooking: !isMaintenance && isDateRangeValid && !hasAnyConflict,
    };
}

export function resolveRoomStatusPillSpec(targetRoom, liveFlags = null) {
    if (liveFlags && !liveFlags.isMaintenance) {
        if (liveFlags.hasBookedConflicts || liveFlags.isRoomBlockedByInitialState) {
            return { tone: 'occupied', label: tr('Đã kín ngày đã chọn', 'Unavailable') };
        }
        if (liveFlags.isRoomHeldForCurrentRange) {
            return { tone: 'pending', label: tr('Đang giữ chỗ', 'Held') };
        }
        if (liveFlags.hasLoadedRange && liveFlags.isDateRangeValid) {
            return { tone: 'available', label: tr('Còn trống', 'Available') };
        }
    }
    const state = resolveAvailabilityState(targetRoom);
    if (state === 'AVAILABLE') return { tone: 'available', label: tr('Còn trống', 'Available') };
    if (state === 'HELD') return { tone: 'pending', label: tr('Đang giữ chỗ', 'Held') };
    if (state === 'OCCUPIED') return { tone: 'occupied', label: tr('Đang thuê', 'Occupied') };
    if (state === 'CLEANING') return { tone: 'info', label: tr('Đang dọn', 'Cleaning') };
    if (state === 'MAINTENANCE') return { tone: 'neutral', label: tr('Bảo trì', 'Maintenance') };
    return { tone: 'occupied', label: tr('Đã kín ngày đã chọn', 'Unavailable') };
}
