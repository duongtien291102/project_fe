/**
 * Điều phối đồng bộ dữ liệu tổng thể với máy chủ (syncAtlasData)
 * và các query tài chính, giao dịch phân trang, Saga và Audit Logs.
 */

import { useEffect, useRef } from 'react';
import { StorageService, STORAGE_KEYS } from '../models/StorageService.js';
import { dedupeRoles } from '../models/UserModel.js';
import { buildDynamicHistoricalRevenue } from '../models/RevenueModel.js';
import { ApiService } from '../models/ApiService.js';
import {
    SESSION_HINT_KEY,
    buildAdminHash,
    buildRolesSnapshot,
    checkIsSysAdmin,
    getCleanLandingUrl,
    normalizeAuthUser,
    parseAdminTabFromHash,
    parsePolicySlugFromHash,
    parseRoomIdFromHash
} from './controllerUtils.js';

export function useAtlasSync({
    authToken,
    authTokenRef,
    currentUserRef,
    isSysAdminUser,
    authResolvedRef,
    markAuthResolved,
    setCurrentUser,
    setActiveStaffId,
    setRooms,
    setRoomsError,
    setBookings,
    setBookingsError,
    setRolesConfig,
    setRolesError,
    savedRolesSnapshotRef,
    setStaffUsers,
    setStaffError,
    setTransactions,
    setHistoricalRevenue,
    setFinancialSummary,
    setFinancialSummaryError,
    setTransactionsPage,
    setIsLoadingTransactionsPage,
    setSagas,
    setIsLoadingSagas,
    setAuditLogs,
    setAuditLogsError,
    setIsLoadingAuditLogs,
    setCustomers,
    setCustomersKpi,
    setCustomersError,
    setIsLoadingCustomers,
    setLastSyncedAt,
    setIsSyncing,
    setAdminTab,
    setSelectedRoomId,
    setSelectedPolicySlug,
    setViewMode,
    adminTabRef,
    clearLocalAuthState,
    processSyncNotifications,
    canAccessSagaMonitor
}) {
    const isSyncInFlightRef = useRef(false);
    const pendingSyncAfterFlightRef = useRef(false);
    const txPageAbortRef = useRef(null);

    const resolveAuth = () => {
        if (typeof markAuthResolved === 'function') {
            markAuthResolved();
        } else {
            authResolvedRef.current = true;
        }
    };

    useEffect(() => () => {
        if (txPageAbortRef.current) txPageAbortRef.current.abort();
    }, []);

    const loadPublicRooms = async dbRoomsPromise => {
        const dbRooms = await dbRoomsPromise;
        if (Array.isArray(dbRooms)) {
            setRooms(dbRooms);
            setRoomsError(false);
            setLastSyncedAt(new Date());
        } else {
            setRoomsError(true);
        }
    };

    async function syncAtlasData(knownUser = null, tokenOverride = null, options = {}) {
        const { notifyNewBookings = false, lightSync = false, forceFollowUp = false } = options;
        if (isSyncInFlightRef.current) {
            if (forceFollowUp) pendingSyncAfterFlightRef.current = true;
            return;
        }
        isSyncInFlightRef.current = true;
        setIsSyncing(true);
        try {
            const token = tokenOverride || authToken;
            const dbRoomsPromise = ApiService.getRooms();

            let effectiveUser = knownUser;
            if (!effectiveUser) {
                const hasSessionHint = Boolean(
                    StorageService.get(SESSION_HINT_KEY, false) ||
                    StorageService.get(STORAGE_KEYS.ACTIVE_STAFF_ID, '')
                );
                if (!token && !hasSessionHint) {
                    resolveAuth();
                    if (typeof window !== 'undefined' && parseAdminTabFromHash()) {
                        window.history.replaceState(null, '', getCleanLandingUrl());
                    }
                    await loadPublicRooms(dbRoomsPromise);
                    return;
                }
                const meRes = await ApiService.getMe(token, { skipUnauthorized: !currentUserRef.current });
                if (meRes) {
                    if (meRes.ok && meRes.data) {
                        StorageService.set(SESSION_HINT_KEY, true);
                        effectiveUser = normalizeAuthUser(meRes.data);
                        setCurrentUser(effectiveUser);
                        if (effectiveUser?.hasAdminAccess && effectiveUser.id) {
                            setActiveStaffId(prev => (checkIsSysAdmin(effectiveUser) && prev) ? prev : effectiveUser.id);
                            const adminHashTab = parseAdminTabFromHash();
                            const hasLandingSubpageHash = Boolean(parseRoomIdFromHash() || parsePolicySlugFromHash());
                            if (adminHashTab) {
                                setAdminTab(adminHashTab);
                                setSelectedRoomId(null);
                                setSelectedPolicySlug(null);
                                setViewMode('admin');
                            } else if (!hasLandingSubpageHash) {
                                setViewMode(prev => (prev === 'landing' ? 'admin' : prev));
                                if (typeof window !== 'undefined') {
                                    const targetHash = buildAdminHash(adminTabRef.current);
                                    if (window.location.hash !== targetHash) {
                                        window.history.replaceState(null, '', targetHash);
                                    }
                                }
                            }
                        } else if (typeof window !== 'undefined' && parseAdminTabFromHash()) {
                            setViewMode('landing');
                            window.history.replaceState(null, '', getCleanLandingUrl());
                        }
                        resolveAuth();
                    } else if (meRes.status === 401 || meRes.status === 403) {
                        resolveAuth();
                        clearLocalAuthState();
                        await loadPublicRooms(dbRoomsPromise);
                        return;
                    }
                }
            }

            if (!effectiveUser) {
                resolveAuth();
                if (typeof window !== 'undefined' && parseAdminTabFromHash()) {
                    window.history.replaceState(null, '', getCleanLandingUrl());
                }
                await loadPublicRooms(dbRoomsPromise);
                return;
            }

            const hasStaffAccess = Boolean(effectiveUser?.hasAdminAccess);
            const userRoles = Array.isArray(effectiveUser?.roles) ? effectiveUser.roles : [];
            const effectivePerms = effectiveUser?.effectivePermissions || {};
            const canFetchRolesOrStaff = hasStaffAccess && (
                checkIsSysAdmin(effectiveUser) ||
                userRoles.some(r => ['ROLE_SYSADMIN', 'ROLE_ADMIN', 'ROLE_MANAGER'].includes(r)) ||
                Boolean(effectivePerms.view_staff || effectivePerms.manage_staff || effectivePerms.config_permissions)
            );
            const canFetchFinance = hasStaffAccess && (
                checkIsSysAdmin(effectiveUser) ||
                userRoles.some(r => ['ROLE_SYSADMIN', 'ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_CASHIER'].includes(r)) ||
                Boolean(effectivePerms.manage_finances || effectivePerms.view_revenue)
            );

            const [dbRooms, dbBookings, dbRoles, dbTransactions, dbStaff, dbFinancialSummary] = await Promise.all([
                dbRoomsPromise,
                ApiService.getBookings().catch(() => null),
                (canFetchRolesOrStaff && !lightSync) ? ApiService.getRoles().catch(() => null) : Promise.resolve(null),
                canFetchFinance ? ApiService.getTransactions().catch(() => null) : Promise.resolve(null),
                (canFetchRolesOrStaff && !lightSync) ? ApiService.getStaff().catch(() => null) : Promise.resolve(null),
                canFetchFinance ? ApiService.fetchFinancialSummary().catch(() => null) : Promise.resolve(null)
            ]);

            if (Array.isArray(dbRooms)) {
                setRooms(dbRooms);
                setRoomsError(false);
            } else {
                setRoomsError(true);
            }
            if (Array.isArray(dbBookings)) {
                setBookingsError(false);
                setBookings(dbBookings);
            } else {
                setBookingsError(true);
            }
            if (Array.isArray(dbRoles)) {
                const dedupedRoles = dedupeRoles(dbRoles);
                setRolesConfig(dedupedRoles);
                setRolesError(false);
                savedRolesSnapshotRef.current = buildRolesSnapshot(dedupedRoles);
            } else if (canFetchRolesOrStaff && !lightSync) {
                setRolesError(true);
            }
            if (canFetchFinance) {
                if (dbFinancialSummary) {
                    setFinancialSummary(dbFinancialSummary);
                    setFinancialSummaryError(false);
                } else {
                    setFinancialSummaryError(true);
                }
            }
            if (Array.isArray(dbTransactions)) {
                setTransactions(dbTransactions);
                setHistoricalRevenue(buildDynamicHistoricalRevenue(dbTransactions, dbBookings || [], dbRooms || []));
            }
            processSyncNotifications({ dbBookings, dbTransactions, notifyNewBookings, hasStaffAccess });
            if (Array.isArray(dbStaff)) {
                setStaffUsers(dbStaff);
                setStaffError(false);
                if (effectiveUser?.id) {
                    setActiveStaffId(prev => (checkIsSysAdmin(effectiveUser) && prev) ? prev : effectiveUser.id);
                }
            } else if (canFetchRolesOrStaff && !lightSync) {
                setStaffError(true);
            }
            if (dbRooms || dbBookings || dbTransactions || dbStaff || dbRoles || dbFinancialSummary) {
                setLastSyncedAt(new Date());
            }
        } catch (err) {
            setRoomsError(true);
            if (currentUserRef.current) setBookingsError(true);
            if (import.meta.env.DEV) console.warn('[useHotelController] Lỗi nạp dữ liệu:', err);
        } finally {
            if (!authResolvedRef.current) {
                resolveAuth();
            }
            setIsSyncing(false);
            isSyncInFlightRef.current = false;
            if (pendingSyncAfterFlightRef.current) {
                pendingSyncAfterFlightRef.current = false;
                syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: false, lightSync: true });
            }
        }
    }

    const syncLight = () =>
        syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: false, lightSync: true });

    const fetchFinancialSummary = async () => {
        const data = await ApiService.fetchFinancialSummary();
        if (data) {
            setFinancialSummary(data);
            setFinancialSummaryError(false);
            return data;
        }
        setFinancialSummaryError(true);
        return null;
    };

    const fetchTransactionsPaged = async (params = {}) => {
        if (txPageAbortRef.current) txPageAbortRef.current.abort();
        const controller = new AbortController();
        txPageAbortRef.current = controller;
        setIsLoadingTransactionsPage(true);
        try {
            const data = await ApiService.fetchTransactionsPaged(params, { signal: controller.signal });
            if (controller.signal.aborted || data?.__aborted) return { __aborted: true };
            if (data) {
                setTransactionsPage(data);
                return data;
            }
            return null;
        } finally {
            if (txPageAbortRef.current === controller) {
                txPageAbortRef.current = null;
                setIsLoadingTransactionsPage(false);
            }
        }
    };

    const fetchSagas = async () => {
        if (!canAccessSagaMonitor()) return null;
        setIsLoadingSagas(true);
        try {
            const data = await ApiService.getSagas();
            if (Array.isArray(data)) {
                setSagas(data);
                return data;
            }
            return null;
        } finally {
            setIsLoadingSagas(false);
        }
    };

    const fetchAuditLogs = async (params = {}) => {
        if (!isSysAdminUser) return null;
        setIsLoadingAuditLogs(true);
        try {
            const data = await ApiService.getAuditLogs(params);
            if (Array.isArray(data)) {
                setAuditLogs(data);
                setAuditLogsError(false);
                return data;
            }
            setAuditLogsError(true);
            return null;
        } finally {
            setIsLoadingAuditLogs(false);
        }
    };

    const fetchCustomers = async (params = {}) => {
        setIsLoadingCustomers(true);
        try {
            const res = await ApiService.getCustomers(params);
            if (res?.ok && res.data) {
                setCustomers(Array.isArray(res.data.items) ? res.data.items : []);
                setCustomersKpi(res.data.kpi || null);
                setCustomersError(false);
                return res.data;
            }
            setCustomersError(true);
            return null;
        } finally {
            setIsLoadingCustomers(false);
        }
    };

    const retryRoomsAndBookings = async () => {
        await syncLight();
    };

    return {
        syncAtlasData,
        syncLight,
        fetchFinancialSummary,
        fetchTransactionsPaged,
        fetchSagas,
        fetchAuditLogs,
        fetchCustomers,
        retryRoomsAndBookings
    };
}
