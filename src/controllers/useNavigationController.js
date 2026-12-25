/**
 * Quản lý điều hướng hash routing (admin tabs / room detail / policy detail),
 * RBAC route guard, tìm kiếm phòng khả dụng và lọc hạng phòng.
 */

import { useState, useEffect, useRef } from 'react';
import { ApiService } from '../models/ApiService.js';
import { addDaysIso, getHotelTodayIso } from '../utils/dateUtils.js';
import { tr } from '../i18n/localeStore.js';
import {
    ADMIN_TAB_ORDER,
    buildAdminHash,
    getCleanLandingUrl,
    hasUserAdminAccess,
    parseAdminTabFromHash,
    parsePolicySlugFromHash,
    parseRoomIdFromHash,
    scrollToHashTarget
} from './controllerUtils.js';

export function useNavigationController({
    rooms,
    roomsRef,
    currentUser,
    currentUserRef,
    authTokenRef,
    authResolvedRef,
    isSysAdminUser,
    activeStaffId,
    rolesConfig,
    addToast,
    actionsRef
}) {
    const [viewMode, setViewMode] = useState('landing');
    const [selectedRoomId, setSelectedRoomId] = useState(() => parseRoomIdFromHash());
    const [selectedPolicySlug, setSelectedPolicySlug] = useState(() => parsePolicySlugFromHash());
    const [adminTab, setAdminTab] = useState(() => parseAdminTabFromHash() || 'dashboard');
    const [currentFilter, setCurrentFilter] = useState('ALL');

    const todayStr = getHotelTodayIso();
    const tomorrowStr = addDaysIso(todayStr, 1);
    const [searchParams, setSearchParams] = useState({
        checkIn: todayStr,
        checkOut: tomorrowStr,
        roomType: 'ALL',
        guests: '2'
    });

    const [availabilityRooms, setAvailabilityRooms] = useState([]);
    const [hasAvailabilityData, setHasAvailabilityData] = useState(false);
    const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);

    const viewModeRef = useRef(viewMode);
    const adminTabRef = useRef(adminTab);
    const searchParamsRef = useRef(searchParams);
    const availabilityAbortRef = useRef(null);
    const availabilityDebounceRef = useRef(null);
    const lastAvailabilityKeyRef = useRef({ key: '', inFlight: false, fetchedAt: 0 });
    const availabilityReqIdRef = useRef(0);
    const hasAvailabilityFromApiRef = useRef(false);

    useEffect(() => {
        viewModeRef.current = viewMode;
    }, [viewMode]);

    useEffect(() => {
        adminTabRef.current = adminTab;
    }, [adminTab]);

    useEffect(() => {
        searchParamsRef.current = searchParams;
    }, [searchParams]);

    // Hash routing listener cho admin tabs, room detail và policy detail
    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const syncHash = () => {
            const adminHashTab = parseAdminTabFromHash();
            if (adminHashTab) {
                if (hasUserAdminAccess(currentUserRef.current)) {
                    setSelectedRoomId(null);
                    setSelectedPolicySlug(null);
                    setAdminTab(adminHashTab);
                    setViewMode('admin');
                } else {
                    setViewMode('landing');
                    setSelectedRoomId(null);
                    setSelectedPolicySlug(null);
                    if (authResolvedRef.current && window.location.hash) {
                        window.history.replaceState(null, '', getCleanLandingUrl());
                    }
                }
                return;
            }
            setViewMode('landing');
            setSelectedRoomId(parseRoomIdFromHash());
            setSelectedPolicySlug(parsePolicySlugFromHash());
        };
        window.addEventListener('hashchange', syncHash);
        window.addEventListener('popstate', syncHash);
        return () => {
            window.removeEventListener('hashchange', syncHash);
            window.removeEventListener('popstate', syncHash);
        };
    }, []);

    const fetchAvailability = async (params = searchParamsRef.current, options = {}) => {
        const { force = false } = options || {};
        const effective = params || searchParamsRef.current || {};
        const { checkIn, checkOut, guests } = effective;
        if (!checkIn || !checkOut || checkIn >= checkOut) {
            if (!hasAvailabilityFromApiRef.current) {
                setAvailabilityRooms(roomsRef.current);
            }
            return null;
        }

        const reqKey = `${checkIn}|${checkOut}|${guests ?? ''}`;
        if (!force && lastAvailabilityKeyRef.current.inFlight && lastAvailabilityKeyRef.current.key === reqKey) {
            return null;
        }

        if (availabilityAbortRef.current) {
            availabilityAbortRef.current.abort();
        }
        const controller = new AbortController();
        availabilityAbortRef.current = controller;

        const reqId = ++availabilityReqIdRef.current;
        lastAvailabilityKeyRef.current = {
            key: reqKey,
            inFlight: true,
            fetchedAt: lastAvailabilityKeyRef.current.fetchedAt
        };
        setIsLoadingAvailability(true);
        try {
            const data = await ApiService.getRoomsAvailability(
                {
                    checkIn,
                    checkOut,
                    type: 'ALL',
                    guests
                },
                { signal: controller.signal }
            );
            if (controller.signal.aborted || data?.__aborted || reqId !== availabilityReqIdRef.current) {
                return null;
            }
            if (Array.isArray(data)) {
                hasAvailabilityFromApiRef.current = true;
                setHasAvailabilityData(true);
                setAvailabilityRooms(data);
                lastAvailabilityKeyRef.current = { key: reqKey, inFlight: false, fetchedAt: Date.now() };
                return data;
            }
            hasAvailabilityFromApiRef.current = false;
            setHasAvailabilityData(false);
            setAvailabilityRooms(roomsRef.current);
            lastAvailabilityKeyRef.current = { key: reqKey, inFlight: false, fetchedAt: 0 };
            return null;
        } finally {
            if (reqId === availabilityReqIdRef.current) {
                setIsLoadingAvailability(false);
                if (availabilityAbortRef.current === controller) {
                    availabilityAbortRef.current = null;
                }
                if (lastAvailabilityKeyRef.current.key === reqKey) {
                    lastAvailabilityKeyRef.current.inFlight = false;
                }
            }
        }
    };

    useEffect(() => {
        const reqKey = `${searchParams.checkIn}|${searchParams.checkOut}|${searchParams.guests ?? ''}`;
        if (
            lastAvailabilityKeyRef.current.key === reqKey &&
            Date.now() - lastAvailabilityKeyRef.current.fetchedAt < 500
        ) {
            return undefined;
        }
        clearTimeout(availabilityDebounceRef.current);
        availabilityDebounceRef.current = setTimeout(() => {
            fetchAvailability({
                checkIn: searchParams.checkIn,
                checkOut: searchParams.checkOut,
                guests: searchParams.guests
            });
        }, 220);
        return () => {
            clearTimeout(availabilityDebounceRef.current);
        };
    }, [searchParams.checkIn, searchParams.checkOut, searchParams.guests]);

    useEffect(() => () => {
        clearTimeout(availabilityDebounceRef.current);
        if (availabilityAbortRef.current) {
            availabilityAbortRef.current.abort();
        }
    }, []);

    useEffect(() => {
        if (!hasAvailabilityFromApiRef.current) {
            setAvailabilityRooms(rooms);
        }
    }, [rooms]);

    const handleSearch = async () => {
        const currentToday = getHotelTodayIso();
        if (!searchParams.checkIn || !searchParams.checkOut || searchParams.checkIn >= searchParams.checkOut) {
            addToast(
                tr('Ngày không hợp lệ', 'Invalid dates'),
                tr('Ngày trả phòng phải sau ngày nhận phòng.', 'Check-out date must be after check-in date.'),
                'danger'
            );
            return;
        }
        if (searchParams.checkIn < currentToday) {
            addToast(
                tr('Ngày không hợp lệ', 'Invalid dates'),
                tr('Ngày nhận phòng không được ở trong quá khứ.', 'Check-in date cannot be in the past.'),
                'danger'
            );
            return;
        }

        setCurrentFilter(searchParams.roomType !== 'ALL' ? searchParams.roomType : 'ALL');
        setSelectedRoomId(null);
        clearTimeout(availabilityDebounceRef.current);
        await fetchAvailability(searchParams, { force: true });

        const roomSection = document.getElementById('rooms');
        if (roomSection) roomSection.scrollIntoView({ behavior: 'smooth' });
        addToast(
            tr('Tìm kiếm thành công', 'Search updated'),
            tr('Đã cập nhật danh sách các phòng khả dụng.', 'Available rooms list has been updated.'),
            'info'
        );
    };

    const handleApplySuggestedDates = async (nextCheckIn, nights = 1) => {
        if (!nextCheckIn) return;
        const safeNights = Math.max(1, Number(nights) || 1);
        const nextCheckOut = addDaysIso(nextCheckIn, safeNights);
        if (!nextCheckOut) return;

        const nextParams = {
            ...searchParamsRef.current,
            checkIn: nextCheckIn,
            checkOut: nextCheckOut
        };
        setSearchParams(nextParams);
        clearTimeout(availabilityDebounceRef.current);
        await fetchAvailability(nextParams, { force: true });
        addToast(
            tr('Đã cập nhật ngày lưu trú', 'Stay dates updated'),
            tr(
                `Đã chuyển sang ${nextCheckIn} – ${nextCheckOut} (${safeNights} đêm).`,
                `Switched to ${nextCheckIn} – ${nextCheckOut} (${safeNights} ${safeNights === 1 ? 'night' : 'nights'}).`
            ),
            'info'
        );
    };

    const handleSelectRoomDetail = (roomOrId) => {
        const roomId = typeof roomOrId === 'object' && roomOrId !== null ? roomOrId.id : roomOrId;
        if (!roomId) return;
        const normalizedId = String(roomId);
        setSelectedPolicySlug(null);
        setSelectedRoomId(normalizedId);
        if (typeof window !== 'undefined') {
            const targetHash = `#room/${encodeURIComponent(normalizedId)}`;
            if (window.location.hash !== targetHash) {
                window.history.pushState(null, '', targetHash);
            }
            window.scrollTo({ top: 0, behavior: 'instant' });
        }
    };

    const handleCloseRoomDetail = (targetHash = null) => {
        setSelectedRoomId(null);
        scrollToHashTarget(targetHash || '#rooms');
    };

    const handleSelectPolicy = (slug) => {
        if (!slug || typeof slug !== 'string') return;
        const normalizedSlug = slug.trim();
        if (!normalizedSlug) return;
        setSelectedRoomId(null);
        setSelectedPolicySlug(normalizedSlug);
        if (typeof window !== 'undefined') {
            const targetHash = `#policy/${encodeURIComponent(normalizedSlug)}`;
            if (window.location.hash !== targetHash) {
                window.history.pushState(null, '', targetHash);
            }
            window.scrollTo({ top: 0, behavior: 'instant' });
        }
    };

    const handleClosePolicy = (targetHash = null) => {
        setSelectedPolicySlug(null);
        setSelectedRoomId(null);
        scrollToHashTarget(targetHash || '#home');
    };

    // Admin Navigation Guard (RBAC Auto-Redirect & Hide)
    const canAccessAdminTab = tabId => {
        const checkPerm = actionsRef.current.checkPermission || (() => false);
        const canSaga = actionsRef.current.canAccessSagaMonitor || (() => false);
        switch (tabId) {
            case 'dashboard':
                return checkPerm('view_kpi') || checkPerm('view_revenue');
            case 'rooms-management':
                return checkPerm('manage_rooms') || checkPerm('room_checkin_checkout') || checkPerm('room_cleaning');
            case 'bookings-management':
                return checkPerm('manage_bookings');
            case 'saga-monitor':
                return canSaga();
            case 'financial-ledger':
                return checkPerm('manage_finances');
            case 'users-management':
                return checkPerm('view_staff') || checkPerm('manage_staff');
            case 'permissions-config':
                return checkPerm('config_permissions');
            case 'audit-logs':
                return isSysAdminUser;
            default:
                return true;
        }
    };

    useEffect(() => {
        if (!hasUserAdminAccess(currentUser)) return;
        if (!canAccessAdminTab(adminTab)) {
            const firstAllowed = ADMIN_TAB_ORDER.find(t => canAccessAdminTab(t));
            if (firstAllowed) {
                setAdminTab(firstAllowed);
                if (viewMode === 'admin' && typeof window !== 'undefined') {
                    const targetHash = buildAdminHash(firstAllowed);
                    if (window.location.hash !== targetHash) {
                        window.history.replaceState(null, '', targetHash);
                    }
                }
            }
        }
    }, [activeStaffId, rolesConfig, adminTab, currentUser, viewMode]);

    const handleTabChange = tabId => {
        if (!canAccessAdminTab(tabId)) return;
        setAdminTab(tabId);
        if (typeof window !== 'undefined') {
            const targetHash = buildAdminHash(tabId);
            if (window.location.hash !== targetHash) {
                window.history.pushState(null, '', targetHash);
            }
        }
        if (tabId === 'saga-monitor') {
            actionsRef.current.fetchSagas?.();
        }
        if (tabId === 'audit-logs' && isSysAdminUser) {
            actionsRef.current.fetchAuditLogs?.();
        }
        if (['dashboard', 'rooms-management', 'bookings-management', 'financial-ledger'].includes(tabId)) {
            actionsRef.current.syncAtlasData?.(currentUserRef.current, authTokenRef.current, {
                notifyNewBookings: true,
                lightSync: true
            });
        }
    };

    const handleSetViewMode = mode => {
        if (mode === 'admin') {
            if (!hasUserAdminAccess(currentUser)) {
                addToast(
                    tr('Từ chối truy cập', 'Access denied'),
                    tr('Bạn chưa được cấp quyền vào trang quản trị.', 'You do not have permission to access the admin portal.'),
                    'danger'
                );
                return;
            }
            setSelectedRoomId(null);
            setSelectedPolicySlug(null);
            const targetTab = canAccessAdminTab(adminTabRef.current)
                ? adminTabRef.current
                : ADMIN_TAB_ORDER.find(t => canAccessAdminTab(t)) || 'dashboard';
            setAdminTab(targetTab);
            setViewMode('admin');
            if (typeof window !== 'undefined') {
                const targetHash = buildAdminHash(targetTab);
                if (window.location.hash !== targetHash) {
                    window.history.pushState(null, '', targetHash);
                }
            }
        } else {
            setSelectedRoomId(null);
            setSelectedPolicySlug(null);
            setViewMode('landing');
            if (typeof window !== 'undefined' && parseAdminTabFromHash()) {
                window.history.pushState(null, '', getCleanLandingUrl());
            }
        }
        actionsRef.current.syncLight?.();
        fetchAvailability(searchParamsRef.current);
    };

    return {
        viewMode,
        selectedRoomId,
        selectedPolicySlug,
        adminTab,
        currentFilter,
        searchParams,
        availabilityRooms,
        hasAvailabilityData,
        isLoadingAvailability,
        setCurrentFilter,
        setSearchParams,
        handleSearch,
        handleApplySuggestedDates,
        handleSelectRoomDetail,
        handleCloseRoomDetail,
        handleSelectPolicy,
        handleClosePolicy,
        handleTabChange,
        handleSetViewMode,
        // Internal-only (not exposed by useHotelController facade)
        setViewMode,
        viewModeRef,
        setSelectedRoomId,
        setSelectedPolicySlug,
        setAdminTab,
        adminTabRef,
        searchParamsRef,
        canAccessAdminTab,
        fetchAvailability
    };
}
