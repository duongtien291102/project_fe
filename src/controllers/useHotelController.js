/**
 * Facade điều phối toàn bộ trạng thái dữ liệu (Models), ghép các sub-hook domain
 * và cung cấp giao diện thống nhất cho App.jsx.
 */

import { useState, useEffect, useRef } from 'react';
import { StorageService, STORAGE_KEYS } from '../models/StorageService.js';
import { generateDefaultHistoricalRevenue, buildDynamicHistoricalRevenue } from '../models/RevenueModel.js';
import { ApiService } from '../models/ApiService.js';
import {
    ADMIN_TAB_TITLES,
    DEFAULT_TRANSACTIONS_PAGE,
    checkIsSysAdmin,
    parseAdminTabFromHash,
    parsePolicySlugFromHash,
    parseRoomIdFromHash
} from './controllerUtils.js';
import { useNavigationController } from './useNavigationController.js';
import { useRealtimeSync } from './useRealtimeSync.js';
import { useAuthController } from './useAuthController.js';
import { useAdminRbacController } from './useAdminRbacController.js';
import { useAtlasSync } from './useAtlasSync.js';
import { useBookingController } from './useBookingController.js';
import { useBookingLifecycleController } from './useBookingLifecycleController.js';
import { useFrontDeskController } from './useFrontDeskController.js';

export { ADMIN_TAB_TITLES };

export function useHotelController() {
    // Global Models State (Dữ liệu thực từ máy chủ hệ thống)
    const [rooms, setRooms] = useState([]);
    const [roomsError, setRoomsError] = useState(false);
    const [bookings, setBookings] = useState([]);
    const [bookingsError, setBookingsError] = useState(false);
    const [sagas, setSagas] = useState([]);
    const [isLoadingSagas, setIsLoadingSagas] = useState(false);
    const [auditLogs, setAuditLogs] = useState([]);
    const [auditLogsError, setAuditLogsError] = useState(false);
    const [isLoadingAuditLogs, setIsLoadingAuditLogs] = useState(false);
    const [customers, setCustomers] = useState([]);
    const [customersKpi, setCustomersKpi] = useState(null);
    const [customersError, setCustomersError] = useState(false);
    const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);
    const [staffUsers, setStaffUsers] = useState([]);
    const [staffError, setStaffError] = useState(false);
    const [rolesConfig, setRolesConfig] = useState([]);
    const [rolesError, setRolesError] = useState(false);
    const [confirmDialog, setConfirmDialog] = useState(null);
    const [isConfirmLoading, setIsConfirmLoading] = useState(false);
    const [activeStaffId, setActiveStaffId] = useState(() => StorageService.get(STORAGE_KEYS.ACTIVE_STAFF_ID, '') || '');
    const [transactions, setTransactions] = useState([]);
    const [financialSummary, setFinancialSummary] = useState(null);
    const [financialSummaryError, setFinancialSummaryError] = useState(false);
    const [transactionsPage, setTransactionsPage] = useState(DEFAULT_TRANSACTIONS_PAGE);
    const [isLoadingTransactionsPage, setIsLoadingTransactionsPage] = useState(false);
    const [historicalRevenue, setHistoricalRevenue] = useState(() => generateDefaultHistoricalRevenue());
    const [authToken, setAuthToken] = useState(null);
    const [currentUser, setCurrentUser] = useState(null);
    const [isAuthResolved, setIsAuthResolved] = useState(false);
    const [hasAdminBootIntent] = useState(() => {
        if (typeof window === 'undefined') return false;
        if (parseAdminTabFromHash()) return true;
        const hasStaffHint = Boolean(StorageService.get(STORAGE_KEYS.ACTIVE_STAFF_ID, ''));
        const hasLandingSubpageHash = Boolean(parseRoomIdFromHash() || parsePolicySlugFromHash());
        return hasStaffHint && !hasLandingSubpageHash;
    });
    const [lastSyncedAt, setLastSyncedAt] = useState(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const [activeModal, setActiveModal] = useState(null);
    const [modalData, setModalData] = useState(null);
    const [pendingBookingPayment, setPendingBookingPayment] = useState(null);
    const [toasts, setToasts] = useState([]);

    const isSysAdminUser = checkIsSysAdmin(currentUser);

    // Shared refs chống race-condition và đồng bộ callback giữa các sub-hook
    const isConfirmRunningRef = useRef(false);
    const knownBookingIdsRef = useRef(new Set());
    const hasLoadedBookingsRef = useRef(false);
    const knownTxIdsRef = useRef(new Set());
    const hasLoadedTxsRef = useRef(false);
    const hasSeededInitialNotifsRef = useRef(false);
    const currentUserRef = useRef(currentUser);
    const authTokenRef = useRef(authToken);
    const savedRolesSnapshotRef = useRef(new Map());
    const authResolvedRef = useRef(false);
    const markAuthResolved = () => {
        authResolvedRef.current = true;
        setIsAuthResolved(true);
    };
    const isAdminAuthPending = !isAuthResolved && hasAdminBootIntent;
    const roomsRef = useRef(rooms);
    const activeModalRef = useRef(activeModal);
    const pendingBookingPaymentRef = useRef(pendingBookingPayment);
    const actionsRef = useRef({});
    const lifecycleRef = useRef(null);

    useEffect(() => { currentUserRef.current = currentUser; }, [currentUser]);
    useEffect(() => { authTokenRef.current = authToken; }, [authToken]);
    useEffect(() => { roomsRef.current = rooms; }, [rooms]);
    useEffect(() => { activeModalRef.current = activeModal; }, [activeModal]);
    useEffect(() => { pendingBookingPaymentRef.current = pendingBookingPayment; }, [pendingBookingPayment]);

    useEffect(() => {
        StorageService.set(STORAGE_KEYS.ACTIVE_STAFF_ID, activeStaffId ? activeStaffId : null);
    }, [activeStaffId]);
    useEffect(() => {
        StorageService.set(STORAGE_KEYS.LEGACY_USER, null);
        StorageService.set(STORAGE_KEYS.LEGACY_AUTH_TOKEN, null);
    }, []);
    useEffect(() => {
        if (transactions && transactions.length > 0) {
            setHistoricalRevenue(buildDynamicHistoricalRevenue(transactions, bookings, rooms));
        } else {
            setHistoricalRevenue(generateDefaultHistoricalRevenue());
        }
    }, [transactions, bookings, rooms]);

    // Root Feedback, Modal & Confirm Helpers
    const addToast = (title, message, type = 'success') => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, title, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 3600);
    };

    const openModal = (name, data = null) => {
        setActiveModal(name);
        setModalData(data);
    };

    const closeModal = () => {
        setActiveModal(null);
        setModalData(null);
    };

    const openConfirmDialog = config => {
        setConfirmDialog({
            title: config.title || 'Xác nhận thao tác',
            description: config.description || '',
            confirmLabel: config.confirmLabel || 'Xác nhận',
            cancelLabel: config.cancelLabel || 'Hủy bỏ',
            tone: config.tone || 'danger',
            onConfirm: config.onConfirm
        });
    };

    const closeConfirmDialog = () => {
        if (isConfirmRunningRef.current) return;
        setConfirmDialog(null);
    };

    const handleConfirmDialogConfirm = async () => {
        if (!confirmDialog || isConfirmRunningRef.current) return;
        isConfirmRunningRef.current = true;
        setIsConfirmLoading(true);
        try {
            await confirmDialog.onConfirm?.();
        } finally {
            isConfirmRunningRef.current = false;
            setIsConfirmLoading(false);
            setConfirmDialog(null);
        }
    };

    const refreshBookingsList = async () => {
        const freshBookings = await ApiService.getBookings();
        if (Array.isArray(freshBookings)) {
            knownBookingIdsRef.current = new Set(freshBookings.map(b => b.id).filter(Boolean));
            hasLoadedBookingsRef.current = true;
            setBookings(freshBookings);
            setBookingsError(false);
            return freshBookings;
        }
        setBookingsError(true);
        return null;
    };

    // Level-1 Domain Sub-Hooks (1–5)
    const nav = useNavigationController({
        rooms, roomsRef, currentUser, currentUserRef, authTokenRef, authResolvedRef,
        isSysAdminUser, activeStaffId, rolesConfig, addToast, actionsRef
    });

    const realtime = useRealtimeSync({
        viewMode: nav.viewMode, currentUser, currentUserRef, authToken, authTokenRef,
        adminTabRef: nav.adminTabRef, searchParamsRef: nav.searchParamsRef,
        hasLoadedBookingsRef, knownBookingIdsRef, hasLoadedTxsRef, knownTxIdsRef,
        hasSeededInitialNotifsRef, addToast, fetchAvailability: nav.fetchAvailability,
        handleTabChange: nav.handleTabChange, actionsRef
    });

    const resetScopedUserData = ({ includeRoomsAndDialog = false } = {}) => {
        setBookings([]);
        setBookingsError(false);
        if (includeRoomsAndDialog) setRoomsError(false);
        setSagas([]);
        setAuditLogs([]);
        setAuditLogsError(false);
        setCustomers([]);
        setCustomersKpi(null);
        setCustomersError(false);
        lifecycleRef.current?.resetRefundState?.();
        setTransactions([]);
        setFinancialSummary(null);
        setFinancialSummaryError(false);
        setTransactionsPage(DEFAULT_TRANSACTIONS_PAGE);
        setStaffUsers([]);
        setStaffError(false);
        setRolesConfig([]);
        setRolesError(false);
        if (includeRoomsAndDialog) setConfirmDialog(null);
        savedRolesSnapshotRef.current = new Map();
        setPendingBookingPayment(null);
        knownBookingIdsRef.current = new Set();
        hasLoadedBookingsRef.current = false;
        knownTxIdsRef.current = new Set();
        hasLoadedTxsRef.current = false;
        hasSeededInitialNotifsRef.current = false;
        realtime.setNotifications([]);
    };

    const auth = useAuthController({
        authTokenRef, setAuthToken, currentUserRef, setCurrentUser, setActiveStaffId,
        authResolvedRef, markAuthResolved, activeModalRef, adminTabRef: nav.adminTabRef,
        setViewMode: nav.setViewMode, setAdminTab: nav.setAdminTab,
        setSelectedRoomId: nav.setSelectedRoomId, setSelectedPolicySlug: nav.setSelectedPolicySlug,
        setLastSyncedAt, resetScopedUserData, resetRealtimeState: realtime.resetRealtimeState,
        openModal, closeModal, addToast, actionsRef
    });

    const rbac = useAdminRbacController({
        currentUser, isSysAdminUser, staffUsers, setStaffUsers, setStaffError,
        rolesConfig, setRolesConfig, setRolesError, activeStaffId, setActiveStaffId,
        savedRolesSnapshotRef, setCurrentUser, setViewMode: nav.setViewMode,
        clearLocalAuthState: auth.clearLocalAuthState, openConfirmDialog, closeModal, addToast
    });

    const atlas = useAtlasSync({
        authToken, authTokenRef, currentUserRef, isSysAdminUser, authResolvedRef, markAuthResolved,
        setCurrentUser, setActiveStaffId, setRooms, setRoomsError, setBookings, setBookingsError,
        setRolesConfig, setRolesError, savedRolesSnapshotRef, setStaffUsers, setStaffError,
        setTransactions, setHistoricalRevenue, setFinancialSummary, setFinancialSummaryError,
        setTransactionsPage, setIsLoadingTransactionsPage, setSagas, setIsLoadingSagas,
        setAuditLogs, setAuditLogsError, setIsLoadingAuditLogs,
        setCustomers, setCustomersKpi, setCustomersError, setIsLoadingCustomers,
        setLastSyncedAt, setIsSyncing,
        setAdminTab: nav.setAdminTab, setSelectedRoomId: nav.setSelectedRoomId,
        setSelectedPolicySlug: nav.setSelectedPolicySlug, setViewMode: nav.setViewMode,
        adminTabRef: nav.adminTabRef, clearLocalAuthState: auth.clearLocalAuthState,
        processSyncNotifications: realtime.processSyncNotifications,
        canAccessSagaMonitor: rbac.canAccessSagaMonitor
    });

    // Bridge cyclic callbacks synchronously during render (before effects/events)
    actionsRef.current = {
        syncAtlasData: atlas.syncAtlasData,
        syncLight: atlas.syncLight,
        fetchSagas: atlas.fetchSagas,
        fetchAuditLogs: atlas.fetchAuditLogs,
        fetchCustomers: atlas.fetchCustomers,
        fetchRefundRequests: (...args) => lifecycleRef.current?.fetchRefundRequests?.(...args),
        checkPermission: rbac.checkPermission,
        canAccessSagaMonitor: rbac.canAccessSagaMonitor
    };

    useEffect(() => {
        atlas.syncAtlasData();
    }, []);

    useEffect(() => {
        if (nav.viewMode === 'admin' && nav.adminTab === 'saga-monitor' && currentUser?.hasAdminAccess && rbac.canAccessSagaMonitor()) {
            atlas.fetchSagas();
        }
        if (nav.viewMode === 'admin' && nav.adminTab === 'audit-logs' && currentUser?.hasAdminAccess && isSysAdminUser) {
            atlas.fetchAuditLogs();
        }
        if (
            nav.viewMode === 'admin' &&
            nav.adminTab === 'customers-management' &&
            currentUser?.hasAdminAccess &&
            rbac.checkPermission('view_customers')
        ) {
            atlas.fetchCustomers();
        }
        if (
            nav.viewMode === 'admin' &&
            nav.adminTab === 'financial-ledger' &&
            currentUser?.hasAdminAccess &&
            (rbac.checkPermission('manage_finances') || rbac.checkPermission('approve_refund') || rbac.checkPermission('process_refund'))
        ) {
            lifecycleRef.current?.fetchRefundRequests?.();
        }
    }, [nav.viewMode, nav.adminTab, currentUser?.hasAdminAccess, currentUser?.id, isSysAdminUser]);

    // Level-1 Domain Sub-Hooks (6–7)
    const booking = useBookingController({
        currentUser, currentUserRef, staffUsers, activeStaffId,
        searchParams: nav.searchParams, setSearchParams: nav.setSearchParams,
        pendingBookingPayment, setPendingBookingPayment, pendingBookingPaymentRef,
        knownBookingIdsRef, knownTxIdsRef, activeModalRef,
        setBookings, setTransactions, openModal, closeModal, addToast,
        syncLight: atlas.syncLight, fetchAvailability: nav.fetchAvailability, refreshBookingsList
    });

    const frontDesk = useFrontDeskController({
        rooms, roomsRef, setRooms, bookings, setBookings, setTransactions,
        staffUsers, activeStaffId, currentUser, currentUserRef,
        openModal, closeModal, openConfirmDialog, addToast,
        syncLight: atlas.syncLight, fetchAvailability: nav.fetchAvailability,
        fetchFinancialSummary: atlas.fetchFinancialSummary, fetchSagas: atlas.fetchSagas
    });

    const lifecycle = useBookingLifecycleController({
        setBookings,
        openModal,
        closeModal,
        openConfirmDialog,
        addToast,
        syncLight: atlas.syncLight,
        fetchAvailability: nav.fetchAvailability,
        fetchFinancialSummary: atlas.fetchFinancialSummary
    });
    lifecycleRef.current = lifecycle;

    return {
        rooms, roomsError,
        availabilityRooms: nav.availabilityRooms, hasAvailabilityData: nav.hasAvailabilityData, isLoadingAvailability: nav.isLoadingAvailability,
        bookings, bookingsError, sagas, isLoadingSagas, auditLogs, auditLogsError, isLoadingAuditLogs,
        customers, customersKpi, customersError, isLoadingCustomers,
        staffUsers, staffError, rolesConfig, rolesError, confirmDialog, isConfirmLoading, activeStaffId,
        transactions, financialSummary, financialSummaryError, transactionsPage, isLoadingTransactionsPage,
        isSavingPermissions: rbac.isSavingPermissions, dirtyRolesCount: rbac.dirtyRolesCount, historicalRevenue,
        currentUser, isSysAdminUser, isAuthResolved, isAdminAuthPending, lastSyncedAt, isSyncing,
        notifications: realtime.notifications, unreadNotificationsCount: realtime.unreadNotificationsCount,
        isRealtimeConnected: realtime.isRealtimeConnected, bellShakeTick: realtime.bellShakeTick,
        viewMode: nav.viewMode, selectedRoomId: nav.selectedRoomId, selectedPolicySlug: nav.selectedPolicySlug,
        adminTab: nav.adminTab, currentFilter: nav.currentFilter, toasts, activeModal, modalData, searchParams: nav.searchParams,
        setViewMode: nav.handleSetViewMode, setCurrentFilter: nav.setCurrentFilter, setSearchParams: nav.setSearchParams,
        setActiveStaffId: rbac.setActiveStaffId, addToast, checkPermission: rbac.checkPermission, openModal, closeModal,
        fetchFinancialSummary: atlas.fetchFinancialSummary, fetchTransactionsPaged: atlas.fetchTransactionsPaged,
        fetchSagas: atlas.fetchSagas, fetchAuditLogs: atlas.fetchAuditLogs, fetchCustomers: atlas.fetchCustomers,
        handleOpenCustomerDetail: (customerId) => {
            if (typeof customerId === 'string' && customerId.trim()) {
                openModal('customerDetail', { customerId: customerId.trim() });
            }
        },
        retryBookings: refreshBookingsList, retryRoomsAndBookings: atlas.retryRoomsAndBookings,
        retryStaff: rbac.retryStaff, retryRoles: rbac.retryRoles,
        closeConfirmDialog, handleConfirmDialogConfirm,
        handleSearch: nav.handleSearch, handleApplySuggestedDates: nav.handleApplySuggestedDates,
        handleLoginSuccess: auth.handleLoginSuccess, handleRegisterSuccess: auth.handleRegisterSuccess,
        refreshCurrentUserProfile: auth.refreshCurrentUserProfile, handleUpdateProfileSuccess: auth.handleUpdateProfileSuccess, handleLogout: auth.handleLogout,
        handleSelectRoomDetail: nav.handleSelectRoomDetail, handleCloseRoomDetail: nav.handleCloseRoomDetail,
        handleSelectPolicy: nav.handleSelectPolicy, handleClosePolicy: nav.handleClosePolicy,
        ...booking, ...frontDesk, ...lifecycle,
        handleSaveStaff: rbac.handleSaveStaff, handleToggleStaffStatus: rbac.handleToggleStaffStatus, handleDeleteStaffUser: rbac.handleDeleteStaffUser,
        handleCreateRole: rbac.handleCreateRole, handleDeleteRole: rbac.handleDeleteRole, handlePermissionToggle: rbac.handlePermissionToggle,
        handleResetRolesMatrix: rbac.handleResetRolesMatrix, handleSavePermissions: rbac.handleSavePermissions,
        handleMarkAllNotificationsRead: realtime.handleMarkAllNotificationsRead, handleNotificationClick: realtime.handleNotificationClick,
        handleTabChange: nav.handleTabChange, handleSetViewMode: nav.handleSetViewMode
    };
}
