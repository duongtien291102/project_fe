/**
 * ============================================================================
 * CONTROLLER: useHotelController
 * ============================================================================
 * Điều phối toàn bộ trạng thái dữ liệu (Models), logic nghiệp vụ khách sạn 5 sao,
 * và cung cấp dữ liệu + hành động cho các tầng hiển thị (Views).
 */

import { useState, useEffect, useRef } from 'react';
import { StorageService, STORAGE_KEYS } from '../models/StorageService.js';
import { createRoomInstance } from '../models/RoomModel.js';
import { hasPermission, normalizeRoleId, dedupeRoles } from '../models/UserModel.js';
import { formatVND } from '../models/TransactionModel.js';
import { generateDefaultHistoricalRevenue, buildDynamicHistoricalRevenue } from '../models/RevenueModel.js';
import { ApiService } from '../models/ApiService.js';
import { getAvatarInitials } from '../utils/avatarUtils.js';

const SESSION_HINT_KEY = 'grand_hotel_session_hint_v1';
const DEFAULT_TRANSACTIONS_PAGE = {
    items: [],
    totalElements: 0,
    totalPages: 0,
    page: 0,
    size: 50,
    hasNext: false,
    hasPrevious: false
};

function serializeRolePermissions(role) {
    if (!role) return '';
    const perms = role.permissions || {};
    const sortedPerms = Object.keys(perms)
        .sort()
        .reduce((acc, key) => {
            acc[key] = Boolean(perms[key]);
            return acc;
        }, {});
    return JSON.stringify({
        id: normalizeRoleId(role.id),
        name: role.name || '',
        badgeColor: role.badgeColor || '',
        description: role.description || '',
        permissions: sortedPerms
    });
}

function buildRolesSnapshot(roles) {
    const map = new Map();
    (Array.isArray(roles) ? roles : []).forEach(role => {
        const canonicalId = normalizeRoleId(role?.id);
        if (canonicalId) {
            map.set(canonicalId, serializeRolePermissions(role));
        }
    });
    return map;
}

function formatLocalDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function parseIsoParts(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
    if (!match) return null;
    return {
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3])
    };
}

function addDaysToIso(isoStr, days) {
    const parsed = parseIsoParts(isoStr);
    if (!parsed) return '';
    const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function daysBetweenIso(isoA, isoB) {
    const a = parseIsoParts(isoA);
    const b = parseIsoParts(isoB);
    if (!a || !b) return 0;
    const utcA = Date.UTC(a.year, a.month - 1, a.day);
    const utcB = Date.UTC(b.year, b.month - 1, b.day);
    return Math.round((utcB - utcA) / 86400000);
}

function checkIsSysAdmin(user) {
    return Boolean(
        user && (
            user.roleId === 'ROLE_SYSADMIN' ||
            (Array.isArray(user.roles) && user.roles.includes('ROLE_SYSADMIN'))
        )
    );
}

function generateUniqueId(prefix) {
    if (typeof window !== 'undefined' && window.crypto && typeof window.crypto.randomUUID === 'function') {
        return `${prefix}-${window.crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    }
    const rand = Math.floor(Math.random() * 0xFFFFFFFF).toString(16).toUpperCase().padStart(8, '0');
    return `${prefix}-${Date.now().toString(36).toUpperCase()}${rand.slice(0, 4)}`;
}

function normalizeAuthUser(authData) {
    if (!authData) return null;
    const roles = Array.isArray(authData.roles)
        ? [...new Set(authData.roles.map(normalizeRoleId).filter(Boolean))]
        : [];
    const isStaffOrAdmin = roles.some(r => r && r !== 'ROLE_USER');
    const resolvedRoleId = normalizeRoleId(authData.roleId) || (roles.includes('ROLE_SYSADMIN') ? 'ROLE_SYSADMIN' : (roles[0] || 'ROLE_USER'));
    const displayName = authData.name || authData.fullName || authData.username || '';
    return {
        id: authData.id,
        staffId: isStaffOrAdmin ? authData.id : null,
        username: authData.username,
        name: displayName,
        fullName: authData.fullName || displayName,
        email: authData.email || '',
        phone: authData.phone || '',
        dob: authData.dob || '',
        gender: authData.gender || 'Nam',
        nationality: authData.nationality || 'Việt Nam',
        address: authData.address || '',
        cccd: authData.cccd || '',
        cccdDate: authData.cccdDate || '',
        cccdPlace: authData.cccdPlace || '',
        cccdFront: authData.cccdFront || '',
        cccdBack: authData.cccdBack || '',
        avatar: authData.avatar || getAvatarInitials(displayName, 'U'),
        role: isStaffOrAdmin ? 'staff' : 'customer',
        roleId: resolvedRoleId,
        roleName: authData.roleName || (isStaffOrAdmin ? resolvedRoleId : 'Khách Hàng'),
        roles,
        effectivePermissions: authData.effectivePermissions || {},
        hasAdminAccess: isStaffOrAdmin
    };
}

export const ADMIN_TAB_TITLES = {
    'dashboard': 'Dashboard',
    'rooms-management': 'Quản Lý Danh Sách & Trạng Thái Phòng',
    'bookings-management': 'Quản Lý Đơn Đặt Phòng & Định Danh CCCD Khách Lưu Trú',
    'saga-monitor': 'Giám Sát Saga & Giao Dịch Phân Tán',
    'financial-ledger': 'Sổ Quỹ Thu Chi & Giao Dịch Tiền Tệ (VietQR, Tiền Mặt, Thẻ)',
    'users-management': 'Quản Trị Viên & Danh Sách Nhân Sự Nội Bộ',
    'permissions-config': 'Cấu Hình Ma Trận Phân Quyền Vai Trò',
    'audit-logs': 'Nhật Ký Hoạt Động Hệ Thống (SysAdmin)'
};

export function useHotelController() {
    // -------------------------------------------------------------
    // Global Models State (100% Real Data from Backend & MongoDB Atlas)
    // -------------------------------------------------------------
    const [rooms, setRooms] = useState([]);
    const [availabilityRooms, setAvailabilityRooms] = useState([]);
    const [hasAvailabilityData, setHasAvailabilityData] = useState(false);
    const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);
    const [bookings, setBookings] = useState([]);
    const [sagas, setSagas] = useState([]);
    const [isLoadingSagas, setIsLoadingSagas] = useState(false);
    const [auditLogs, setAuditLogs] = useState([]);
    const [isLoadingAuditLogs, setIsLoadingAuditLogs] = useState(false);
    const [staffUsers, setStaffUsers] = useState([]);
    const [rolesConfig, setRolesConfig] = useState([]);
    const [activeStaffId, setActiveStaffId] = useState(() => StorageService.get(STORAGE_KEYS.ACTIVE_STAFF_ID, ''));
    const [transactions, setTransactions] = useState([]);
    const [financialSummary, setFinancialSummary] = useState(null);
    const [transactionsPage, setTransactionsPage] = useState(DEFAULT_TRANSACTIONS_PAGE);
    const [isLoadingTransactionsPage, setIsLoadingTransactionsPage] = useState(false);
    const [isSavingPermissions, setIsSavingPermissions] = useState(false);
    const [historicalRevenue, setHistoricalRevenue] = useState(() => generateDefaultHistoricalRevenue());
    const [authToken, setAuthToken] = useState(null);
    const [currentUser, setCurrentUser] = useState(null);
    const [isBackendConnected, setIsBackendConnected] = useState(false);
    const isSysAdminUser = checkIsSysAdmin(currentUser);
    const [lastSyncedAt, setLastSyncedAt] = useState(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const knownBookingIdsRef = useRef(new Set());
    const hasLoadedBookingsRef = useRef(false);
    const knownTxIdsRef = useRef(new Set());
    const hasLoadedTxsRef = useRef(false);
    const hasSeededInitialNotifsRef = useRef(false);
    const isSyncInFlightRef = useRef(false);
    const pendingSyncAfterFlightRef = useRef(false);
    const currentUserRef = useRef(currentUser);
    const authTokenRef = useRef(authToken);
    const savedRolesSnapshotRef = useRef(new Map());
    const availabilityAbortRef = useRef(null);
    const availabilityDebounceRef = useRef(null);
    const lastAvailabilityKeyRef = useRef({ key: '', inFlight: false, fetchedAt: 0 });
    const txPageAbortRef = useRef(null);
    const [notifications, setNotifications] = useState([]);
    const [readNotificationIds, setReadNotificationIds] = useState(() => StorageService.get(STORAGE_KEYS.READ_NOTIFICATIONS, []));
    const readNotificationIdsRef = useRef(readNotificationIds);
    const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
    const isRealtimeConnectedRef = useRef(false);
    const [bellShakeTick, setBellShakeTick] = useState(0);
    const roomsRef = useRef(rooms);
    const availabilityReqIdRef = useRef(0);
    const hasAvailabilityFromApiRef = useRef(false);

    useEffect(() => { currentUserRef.current = currentUser; }, [currentUser]);
    useEffect(() => { authTokenRef.current = authToken; }, [authToken]);
    useEffect(() => { roomsRef.current = rooms; }, [rooms]);
    useEffect(() => { isRealtimeConnectedRef.current = isRealtimeConnected; }, [isRealtimeConnected]);
    useEffect(() => {
        readNotificationIdsRef.current = readNotificationIds;
        StorageService.set(STORAGE_KEYS.READ_NOTIFICATIONS, readNotificationIds.slice(-200));
    }, [readNotificationIds]);

    const pushNotification = notif => {
        if (!notif || !notif.id) return;
        setNotifications(prev => {
            const exists = prev.some(item => item.id === notif.id);
            if (exists) {
                return prev.map(item => (item.id === notif.id ? { ...item, ...notif } : item));
            }
            return [notif, ...prev].slice(0, 50);
        });
        if (!readNotificationIdsRef.current.includes(notif.id)) {
            setBellShakeTick(t => t + 1);
        }
    };

    // -------------------------------------------------------------
    // Live Sync with Backend Spring Boot & MongoDB Atlas (Auth-Aware)
    // -------------------------------------------------------------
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
                    const dbRooms = await dbRoomsPromise;
                    if (Array.isArray(dbRooms)) {
                        setRooms(dbRooms);
                        setIsBackendConnected(true);
                        setLastSyncedAt(new Date());
                    }
                    return;
                }
                const meRes = await ApiService.getMe(token);
                if (meRes) {
                    if (meRes.ok && meRes.data) {
                        StorageService.set(SESSION_HINT_KEY, true);
                        effectiveUser = normalizeAuthUser(meRes.data);
                        setCurrentUser(effectiveUser);
                        if (effectiveUser?.hasAdminAccess && effectiveUser.id) {
                            setActiveStaffId(prev => (checkIsSysAdmin(effectiveUser) && prev) ? prev : effectiveUser.id);
                            setViewMode(prev => (prev === 'landing' ? 'admin' : prev));
                        }
                    } else if (meRes.status === 401 || meRes.status === 403) {
                        StorageService.set(SESSION_HINT_KEY, null);
                        StorageService.set(STORAGE_KEYS.ACTIVE_STAFF_ID, '');
                        setAuthToken(null);
                        setCurrentUser(null);
                        setBookings([]);
                        setSagas([]);
                        setTransactions([]);
                        setFinancialSummary(null);
                        setTransactionsPage(DEFAULT_TRANSACTIONS_PAGE);
                        setStaffUsers([]);
                        setRolesConfig([]);
                        savedRolesSnapshotRef.current = new Map();
                        setViewMode('landing');
                        const dbRooms = await dbRoomsPromise;
                        if (Array.isArray(dbRooms)) {
                            setRooms(dbRooms);
                            setIsBackendConnected(true);
                            setLastSyncedAt(new Date());
                        }
                        return;
                    }
                }
            }

            if (!effectiveUser) {
                const dbRooms = await dbRoomsPromise;
                if (Array.isArray(dbRooms)) {
                    setRooms(dbRooms);
                    setIsBackendConnected(true);
                    setLastSyncedAt(new Date());
                }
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

            if (Array.isArray(dbRooms)) setRooms(dbRooms);
            if (Array.isArray(dbBookings)) {
                if (notifyNewBookings && hasLoadedBookingsRef.current && hasStaffAccess) {
                    const newPending = dbBookings.filter(
                        b => b && b.id && !knownBookingIdsRef.current.has(b.id) && b.status === 'Chờ check-in'
                    );
                    newPending.forEach(b => {
                        pushNotification({
                            id: `bk-pending-${b.id}`,
                            type: 'BOOKING_CREATED',
                            title: 'Đơn đặt phòng mới',
                            message: `Khách ${b.customerName} đặt Phòng ${b.roomId} (${b.id}) • ${formatVND(b.totalAmount)}`,
                            category: 'booking',
                            targetTab: 'bookings-management',
                            icon: 'fa-calendar-check',
                            timestamp: b.createdAtInstant || b.createdAt || new Date().toISOString()
                        });
                    });
                    if (newPending.length === 1) {
                        addToast(
                            'Có đơn đặt phòng mới!',
                            `Khách ${newPending[0].customerName} vừa đặt Phòng ${newPending[0].roomId} (${newPending[0].id}).`,
                            'info'
                        );
                    } else if (newPending.length > 1) {
                        addToast(
                            'Có đơn đặt phòng mới!',
                            `Có ${newPending.length} đơn đặt phòng mới đang chờ check-in.`,
                            'info'
                        );
                    }
                }
                knownBookingIdsRef.current = new Set(dbBookings.map(b => b.id).filter(Boolean));
                hasLoadedBookingsRef.current = true;
                setBookings(dbBookings);
            }
            if (Array.isArray(dbRoles)) {
                const dedupedRoles = dedupeRoles(dbRoles);
                setRolesConfig(dedupedRoles);
                savedRolesSnapshotRef.current = buildRolesSnapshot(dedupedRoles);
            }
            if (dbFinancialSummary) {
                setFinancialSummary(dbFinancialSummary);
            }
            if (Array.isArray(dbTransactions)) {
                if (notifyNewBookings && hasLoadedTxsRef.current && hasStaffAccess) {
                    const newPendingTxs = dbTransactions.filter(
                        t => t && t.id && !knownTxIdsRef.current.has(t.id) && t.status === 'Chờ xác nhận'
                    );
                    newPendingTxs.forEach(t => {
                        pushNotification({
                            id: `tx-pending-${t.id}`,
                            type: 'TRANSACTION_CREATED',
                            title: 'Chuyển khoản VietQR chờ duyệt',
                            message: `${t.customerName} • ${formatVND(t.amount)} (${t.bookingId || t.id})`,
                            category: 'payment',
                            targetTab: 'financial-ledger',
                            icon: 'fa-qrcode',
                            timestamp: t.createdAtInstant || new Date().toISOString()
                        });
                    });
                    if (newPendingTxs.length === 1) {
                        addToast(
                            'Có giao dịch VietQR chờ duyệt!',
                            `${newPendingTxs[0].customerName} vừa báo chuyển ${formatVND(newPendingTxs[0].amount)}.`,
                            'info'
                        );
                    } else if (newPendingTxs.length > 1) {
                        addToast(
                            'Có giao dịch VietQR chờ duyệt!',
                            `Có ${newPendingTxs.length} giao dịch VietQR mới đang chờ xác nhận.`,
                            'info'
                        );
                    }
                }
                knownTxIdsRef.current = new Set(dbTransactions.map(t => t.id).filter(Boolean));
                hasLoadedTxsRef.current = true;
                setTransactions(dbTransactions);
                setHistoricalRevenue(buildDynamicHistoricalRevenue(dbTransactions, dbBookings || [], dbRooms || []));
            }
            if (!hasSeededInitialNotifsRef.current && hasStaffAccess && (Array.isArray(dbBookings) || Array.isArray(dbTransactions))) {
                hasSeededInitialNotifsRef.current = true;
                const initialNotifs = [];
                (dbTransactions || [])
                    .filter(t => t && t.id && t.status === 'Chờ xác nhận')
                    .slice(0, 15)
                    .forEach(t => {
                        initialNotifs.push({
                            id: `tx-pending-${t.id}`,
                            type: 'TRANSACTION_CREATED',
                            title: 'Chuyển khoản VietQR chờ duyệt',
                            message: `${t.customerName} • ${formatVND(t.amount)} (${t.bookingId || t.id})`,
                            category: 'payment',
                            targetTab: 'financial-ledger',
                            icon: 'fa-qrcode',
                            timestamp: t.createdAtInstant || new Date().toISOString()
                        });
                    });
                (dbBookings || [])
                    .filter(b => b && b.id && b.status === 'Chờ check-in')
                    .slice(0, 20)
                    .forEach(b => {
                        initialNotifs.push({
                            id: `bk-pending-${b.id}`,
                            type: 'BOOKING_CREATED',
                            title: 'Đơn đang chờ check-in',
                            message: `${b.customerName} • Phòng ${b.roomId} (${b.id}) • ${formatVND(b.totalAmount)}`,
                            category: 'booking',
                            targetTab: 'bookings-management',
                            icon: 'fa-calendar-check',
                            timestamp: b.createdAtInstant || b.createdAt || new Date().toISOString()
                        });
                    });
                if (initialNotifs.length > 0) {
                    setNotifications(prev => {
                        const existingIds = new Set(prev.map(x => x.id));
                        return [...prev, ...initialNotifs.filter(x => !existingIds.has(x.id))].slice(0, 50);
                    });
                }
            }
            if (Array.isArray(dbStaff)) {
                setStaffUsers(dbStaff);
                if (effectiveUser?.id) {
                    setActiveStaffId(prev => (checkIsSysAdmin(effectiveUser) && prev) ? prev : effectiveUser.id);
                }
            }

            if (dbRooms || dbBookings || dbTransactions || dbStaff || dbRoles || dbFinancialSummary) {
                setIsBackendConnected(true);
                setLastSyncedAt(new Date());
            }
        } catch (err) {
            console.warn('[useHotelController] Lỗi nạp dữ liệu từ Atlas:', err);
        } finally {
            setIsSyncing(false);
            isSyncInFlightRef.current = false;
            if (pendingSyncAfterFlightRef.current) {
                pendingSyncAfterFlightRef.current = false;
                syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: false, lightSync: true });
            }
        }
    }

    useEffect(() => {
        syncAtlasData();
    }, []);

    // Tự động tính toán lại dữ liệu doanh thu từ các giao dịch thực tế
    useEffect(() => {
        if (transactions && transactions.length > 0) {
            const dynamicRev = buildDynamicHistoricalRevenue(transactions, bookings, rooms);
            setHistoricalRevenue(dynamicRev);
        } else {
            setHistoricalRevenue(generateDefaultHistoricalRevenue());
        }
    }, [transactions, bookings, rooms]);

    // -------------------------------------------------------------
    // UI View Navigation State: Không phải quyền user -> Vào thẳng trang quản trị
    // -------------------------------------------------------------
    const parseRoomIdFromHash = () => {
        if (typeof window === 'undefined') return null;
        const match = /^#room\/([^/]+)$/.exec(window.location.hash || '');
        return match ? decodeURIComponent(match[1]) : null;
    };

    const parsePolicySlugFromHash = () => {
        if (typeof window === 'undefined') return null;
        const match = /^#policy\/([^/]+)$/.exec(window.location.hash || '');
        return match ? decodeURIComponent(match[1]) : null;
    };

    const [viewMode, setViewMode] = useState('landing');
    const [selectedRoomId, setSelectedRoomId] = useState(() => parseRoomIdFromHash());
    const [selectedPolicySlug, setSelectedPolicySlug] = useState(() => parsePolicySlugFromHash());
    const [adminTab, setAdminTab] = useState('dashboard');
    const [currentFilter, setCurrentFilter] = useState('ALL');
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const syncHash = () => {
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

    // Tự động đồng bộ đơn đặt phòng & giao dịch mới theo thời gian thực khi ở trang quản trị
    // Polling 8s chỉ chạy như cơ chế dự phòng khi SSE chưa kết nối.
    useEffect(() => {
        if (viewMode !== 'admin' || !currentUser?.hasAdminAccess) return undefined;

        if (hasLoadedBookingsRef.current) {
            syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: true });
        }

        const intervalId = setInterval(() => {
            if ((typeof document !== 'undefined' && document.hidden) || isRealtimeConnectedRef.current) return;
            syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: true });
        }, 8000);

        const handleFocusOrVisible = () => {
            if (typeof document !== 'undefined' && document.hidden) return;
            syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: false });
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('focus', handleFocusOrVisible);
            window.addEventListener('online', handleFocusOrVisible);
        }
        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', handleFocusOrVisible);
        }

        return () => {
            clearInterval(intervalId);
            if (typeof window !== 'undefined') {
                window.removeEventListener('focus', handleFocusOrVisible);
                window.removeEventListener('online', handleFocusOrVisible);
            }
            if (typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', handleFocusOrVisible);
            }
        };
    }, [viewMode, currentUser?.hasAdminAccess, currentUser?.id, authToken]);

    useEffect(() => {
        if (viewMode !== 'landing') return undefined;

        const handleLandingFocusOrVisible = () => {
            if (typeof document !== 'undefined' && document.hidden) return;
            syncAtlasData(currentUserRef.current, authTokenRef.current, {
                notifyNewBookings: false,
                lightSync: true
            });
            fetchAvailability(searchParamsRef.current);
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('focus', handleLandingFocusOrVisible);
            window.addEventListener('online', handleLandingFocusOrVisible);
        }
        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', handleLandingFocusOrVisible);
        }

        return () => {
            if (typeof window !== 'undefined') {
                window.removeEventListener('focus', handleLandingFocusOrVisible);
                window.removeEventListener('online', handleLandingFocusOrVisible);
            }
            if (typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', handleLandingFocusOrVisible);
            }
        };
    }, [viewMode]);

    // Kết nối SSE realtime nhận thông báo tức thì từ Backend khi có đơn/giao dịch/nhân sự/phân quyền mới
    // Hỗ trợ xác thực bằng HttpOnly cookie ngay cả khi authToken React state là null sau reload.
    useEffect(() => {
        if (viewMode !== 'admin' || !currentUser?.hasAdminAccess) {
            isRealtimeConnectedRef.current = false;
            setIsRealtimeConnected(false);
            return undefined;
        }

        let cancelled = false;
        let reconnectTimer = null;
        let activeAbort = null;
        let retryDelayMs = 3000;

        const connectSse = () => {
            if (cancelled) return;
            if (activeAbort) {
                activeAbort.abort();
            }
            const controller = new AbortController();
            activeAbort = controller;

            ApiService.subscribeNotifications(authTokenRef.current || authToken, {
                signal: controller.signal,
                onOpen: () => {
                    if (cancelled || controller.signal.aborted) return;
                    retryDelayMs = 3000;
                    isRealtimeConnectedRef.current = true;
                    setIsRealtimeConnected(true);
                    syncAtlasData(currentUserRef.current, authTokenRef.current, {
                        notifyNewBookings: false,
                        lightSync: false
                    });
                    if (adminTabRef.current === 'saga-monitor') {
                        fetchSagas();
                    }
                },
                onHeartbeat: () => {
                    if (cancelled || controller.signal.aborted) return;
                    if (!isRealtimeConnectedRef.current) {
                        retryDelayMs = 3000;
                        isRealtimeConnectedRef.current = true;
                        setIsRealtimeConnected(true);
                    }
                },
                onEvent: evt => {
                    if (cancelled) return;
                    const type = evt?.type;
                    const d = evt?.data || {};
                    const ts = evt?.timestamp || new Date().toISOString();

                    if (type === 'BOOKING_CREATED' && d.id) {
                        knownBookingIdsRef.current.add(d.id);
                        pushNotification({
                            id: `bk-pending-${d.id}`,
                            type,
                            title: 'Đơn đặt phòng mới',
                            message: `Khách ${d.customerName || 'Khách'} đặt Phòng ${d.roomId} (${d.id}) • ${formatVND(d.totalAmount)}`,
                            category: 'booking',
                            targetTab: 'bookings-management',
                            icon: 'fa-calendar-check',
                            timestamp: ts
                        });
                        addToast(
                            'Có đơn đặt phòng mới!',
                            `Khách ${d.customerName || ''} vừa đặt Phòng ${d.roomId} (${d.id}).`,
                            'info'
                        );
                    } else if (type === 'TRANSACTION_CREATED' && d.id) {
                        knownTxIdsRef.current.add(d.id);
                        const isPending = d.status === 'Chờ xác nhận';
                        pushNotification({
                            id: isPending ? `tx-pending-${d.id}` : `tx-new-${d.id}`,
                            type,
                            title: isPending ? 'Chuyển khoản VietQR chờ duyệt' : 'Giao dịch thu tiền mới',
                            message: `${d.customerName || 'Khách'} • ${formatVND(d.amount)} (${d.method || 'VietQR'})`,
                            category: 'payment',
                            targetTab: 'financial-ledger',
                            icon: isPending ? 'fa-qrcode' : 'fa-money-bill-wave',
                            timestamp: ts
                        });
                        if (isPending) {
                            addToast(
                                'Có giao dịch VietQR chờ duyệt!',
                                `${d.customerName || 'Khách'} vừa báo chuyển ${formatVND(d.amount)}.`,
                                'info'
                            );
                        }
                    } else if (type === 'BOOKING_UPDATED' && d.id) {
                        pushNotification({
                            id: `bk-upd-${d.id}-${d.status}-${evt.eventId || Date.now()}`,
                            type,
                            title: 'Cập nhật trạng thái đơn',
                            message: `Đơn ${d.id} (Phòng ${d.roomId} - ${d.customerName || ''}) → ${d.status}`,
                            category: 'booking',
                            targetTab: 'bookings-management',
                            icon: 'fa-bell',
                            timestamp: ts
                        });
                    } else if (type === 'BOOKING_HELD' && d.id) {
                        knownBookingIdsRef.current.add(d.id);
                        pushNotification({
                            id: `bk-held-${d.id}`,
                            type,
                            title: 'Đang giữ chỗ VietQR',
                            message: `Khách ${d.customerName || 'Khách'} giữ Phòng ${d.roomId} (${d.id}) chờ thanh toán VietQR`,
                            category: 'booking',
                            targetTab: 'bookings-management',
                            icon: 'fa-hourglass-half',
                            timestamp: ts
                        });
                    } else if (type === 'BOOKING_EXPIRED') {
                        pushNotification({
                            id: `bk-exp-${d.id || evt.eventId || Date.now()}`,
                            type,
                            title: 'Hết hạn giữ chỗ VietQR',
                            message: `Đơn ${d.id || ''} (Phòng ${d.roomId || ''}) đã hết hạn giữ chỗ và tự động nhả phòng.`,
                            category: 'booking',
                            targetTab: 'bookings-management',
                            icon: 'fa-clock',
                            timestamp: ts
                        });
                    } else if (type === 'WAITLIST_SLOT_AVAILABLE') {
                        if (d.userId && currentUserRef.current?.id === d.userId) {
                            addToast(
                                'Phòng danh sách chờ đã trống!',
                                `Phòng ${d.roomId} (${d.checkIn} → ${d.checkOut}) đang dành ưu tiên 10 phút cho bạn. Hãy đặt ngay!`,
                                'success'
                            );
                            fetchAvailability();
                        }
                    } else if (type === 'SAGA_COMPENSATED') {
                        pushNotification({
                            id: `saga-comp-${d.id || d.bookingId || evt.eventId || Date.now()}`,
                            type,
                            title: 'Saga Compensation đã kích hoạt',
                            message: `Saga ${d.id || ''} (Phòng ${d.roomId || ''}) đã bù trừ: ${d.failureReason || 'Nhả phòng tự động'}`,
                            category: 'booking',
                            targetTab: 'saga-monitor',
                            icon: 'fa-rotate-left',
                            timestamp: ts
                        });
                    } else if (type === 'TRANSACTION_CONFIRMED' && d.id) {
                        pushNotification({
                            id: `tx-conf-${d.id}`,
                            type,
                            title: 'Đã xác nhận nhận tiền cọc',
                            message: `Giao dịch ${d.id} (${d.customerName || ''} • ${formatVND(d.amount)}) đã hoàn tất.`,
                            category: 'payment',
                            targetTab: 'financial-ledger',
                            icon: 'fa-circle-check',
                            timestamp: ts
                        });
                    } else if (type === 'ROLES_UPDATED') {
                        pushNotification({
                            id: `role-upd-${d.id || evt.eventId || Date.now()}`,
                            type,
                            title: 'Cập nhật ma trận phân quyền',
                            message: `Vai trò ${d.name || d.id || ''} vừa được cập nhật quyền hạn.`,
                            category: 'system',
                            targetTab: 'permissions-config',
                            icon: 'fa-shield-halved',
                            timestamp: ts
                        });
                    } else if (type === 'STAFF_UPDATED' || type === 'STAFF_DELETED') {
                        pushNotification({
                            id: `staff-evt-${d.id || evt.eventId || Date.now()}`,
                            type,
                            title: type === 'STAFF_DELETED' ? 'Đã xóa nhân sự' : 'Cập nhật danh sách nhân sự',
                            message: type === 'STAFF_DELETED'
                                ? `Tài khoản nhân sự ${d.id || ''} đã được xóa.`
                                : `Thông tin nhân sự ${d.name || d.id || ''} vừa được cập nhật.`,
                            category: 'system',
                            targetTab: 'users-management',
                            icon: 'fa-users',
                            timestamp: ts
                        });
                    } else if (type === 'ROOM_DELETED' || type === 'BOOKING_DELETED') {
                        pushNotification({
                            id: `del-evt-${d.id || evt.eventId || Date.now()}`,
                            type,
                            title: type === 'ROOM_DELETED' ? 'Đã xóa phòng' : 'Đã xóa đơn đặt phòng',
                            message: type === 'ROOM_DELETED'
                                ? `Phòng ${d.id || ''} đã được xóa khỏi hệ thống.`
                                : `Đơn đặt phòng ${d.id || ''} đã được xóa.`,
                            category: type === 'ROOM_DELETED' ? 'room' : 'booking',
                            targetTab: type === 'ROOM_DELETED' ? 'rooms-management' : 'bookings-management',
                            icon: 'fa-trash',
                            timestamp: ts
                        });
                    }

                    if (
                        type === 'ROOM_UPDATED' ||
                        type === 'BOOKING_CREATED' ||
                        type === 'BOOKING_UPDATED' ||
                        type === 'BOOKING_HELD' ||
                        type === 'BOOKING_EXPIRED' ||
                        type === 'BOOKING_DELETED' ||
                        type === 'ROOM_DELETED' ||
                        type === 'SAGA_COMPENSATED'
                    ) {
                        fetchAvailability(searchParamsRef.current);
                        if (type === 'SAGA_COMPENSATED' || adminTabRef.current === 'saga-monitor') {
                            fetchSagas();
                        }
                    }

                    const needsFullStaffOrRoleSync =
                        type === 'ROLES_UPDATED' ||
                        type === 'STAFF_UPDATED' ||
                        type === 'STAFF_DELETED';

                    syncAtlasData(currentUserRef.current, authTokenRef.current, {
                        notifyNewBookings: false,
                        lightSync: !needsFullStaffOrRoleSync,
                        forceFollowUp: true
                    });
                },
                onError: err => {
                    if (cancelled || controller.signal.aborted) return;
                    isRealtimeConnectedRef.current = false;
                    setIsRealtimeConnected(false);
                    clearTimeout(reconnectTimer);
                    if (err?.status === 401 || err?.status === 403) {
                        return;
                    }
                    const nextDelay = retryDelayMs;
                    retryDelayMs = Math.min(15000, Math.round(retryDelayMs * 1.5));
                    reconnectTimer = setTimeout(connectSse, nextDelay);
                }
            });
        };

        connectSse();

        return () => {
            cancelled = true;
            clearTimeout(reconnectTimer);
            if (activeAbort) activeAbort.abort();
            isRealtimeConnectedRef.current = false;
            setIsRealtimeConnected(false);
        };
    }, [viewMode, currentUser?.hasAdminAccess, currentUser?.id, authToken]);

    // -------------------------------------------------------------
    // Modal Interaction State
    // -------------------------------------------------------------
    const [activeModal, setActiveModal] = useState(null);
    const [modalData, setModalData] = useState(null);
    const [pendingBookingPayment, setPendingBookingPayment] = useState(null);

    // -------------------------------------------------------------
    // Search Filter State (Landing Hero)
    // -------------------------------------------------------------
    const todayStr = formatLocalDate(new Date());
    const tomorrowStr = addDaysToIso(todayStr, 1);
    const [searchParams, setSearchParams] = useState({
        checkIn: todayStr,
        checkOut: tomorrowStr,
        roomType: 'ALL',
        guests: '2'
    });

    const searchParamsRef = useRef(searchParams);
    const adminTabRef = useRef(adminTab);
    const activeModalRef = useRef(activeModal);
    const pendingBookingPaymentRef = useRef(pendingBookingPayment);

    useEffect(() => { searchParamsRef.current = searchParams; }, [searchParams]);
    useEffect(() => { adminTabRef.current = adminTab; }, [adminTab]);
    useEffect(() => { activeModalRef.current = activeModal; }, [activeModal]);
    useEffect(() => { pendingBookingPaymentRef.current = pendingBookingPayment; }, [pendingBookingPayment]);

    // -------------------------------------------------------------
    // Sync auth session & active role with LocalStorage via StorageService
    // -------------------------------------------------------------
    useEffect(() => { StorageService.set(STORAGE_KEYS.ACTIVE_STAFF_ID, activeStaffId); }, [activeStaffId]);
    useEffect(() => {
        StorageService.set(STORAGE_KEYS.LEGACY_USER, null);
        StorageService.set(STORAGE_KEYS.LEGACY_AUTH_TOKEN, null);
    }, []);

    // -------------------------------------------------------------
    // Notification Service (Toast)
    // -------------------------------------------------------------
    const addToast = (title, message, type = 'success') => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, title, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 3600);
    };

    // -------------------------------------------------------------
    // Permission Verification Service (RBAC)
    // -------------------------------------------------------------
    const handleSetActiveStaffId = newStaffId => {
        if (!isSysAdminUser) {
            setActiveStaffId(currentUser?.id || '');
            return;
        }
        setActiveStaffId(newStaffId);
    };

    const checkPermission = permKey => {
        if (!currentUser || (currentUser.role === 'customer' && !currentUser.hasAdminAccess)) {
            return false;
        }
        if (isSysAdminUser) {
            const simulatedStaff = staffUsers.find(s => s.id === activeStaffId);
            if (simulatedStaff) {
                return hasPermission(simulatedStaff, rolesConfig, permKey);
            }
        }
        if (currentUser.effectivePermissions && currentUser.effectivePermissions[permKey] !== undefined) {
            return !!currentUser.effectivePermissions[permKey];
        }
        return hasPermission(currentUser, rolesConfig, permKey);
    };

    // -------------------------------------------------------------
    // Modal Helpers
    // -------------------------------------------------------------
    const openModal = (name, data = null) => {
        setActiveModal(name);
        setModalData(data);
    };

    const closeModal = () => {
        setActiveModal(null);
        setModalData(null);
    };

    // -------------------------------------------------------------
    // Business Logic: Availability, Finance & Saga Queries
    // -------------------------------------------------------------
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

    const fetchFinancialSummary = async () => {
        const data = await ApiService.fetchFinancialSummary();
        if (data) {
            setFinancialSummary(data);
            return data;
        }
        return null;
    };

    const fetchTransactionsPaged = async (params = {}) => {
        if (txPageAbortRef.current) {
            txPageAbortRef.current.abort();
        }
        const controller = new AbortController();
        txPageAbortRef.current = controller;
        setIsLoadingTransactionsPage(true);
        try {
            const data = await ApiService.fetchTransactionsPaged(params, { signal: controller.signal });
            if (controller.signal.aborted || data?.__aborted) {
                return null;
            }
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
                return data;
            }
            return null;
        } finally {
            setIsLoadingAuditLogs(false);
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
        if (txPageAbortRef.current) {
            txPageAbortRef.current.abort();
        }
    }, []);

    useEffect(() => {
        if (!hasAvailabilityFromApiRef.current) {
            setAvailabilityRooms(rooms);
        }
    }, [rooms]);

    useEffect(() => {
        if (viewMode === 'admin' && adminTab === 'saga-monitor' && currentUser?.hasAdminAccess) {
            fetchSagas();
        }
        if (viewMode === 'admin' && adminTab === 'audit-logs' && currentUser?.hasAdminAccess && isSysAdminUser) {
            fetchAuditLogs();
        }
    }, [viewMode, adminTab, currentUser?.hasAdminAccess, currentUser?.id, isSysAdminUser]);

    // -------------------------------------------------------------
    // Business Logic: Search
    // -------------------------------------------------------------
    const handleSearch = async () => {
        const todayStr = formatLocalDate(new Date());
        if (!searchParams.checkIn || !searchParams.checkOut || searchParams.checkIn >= searchParams.checkOut) {
            addToast('Ngày không hợp lệ', 'Ngày trả phòng phải sau ngày nhận phòng.', 'danger');
            return;
        }
        if (searchParams.checkIn < todayStr) {
            addToast('Ngày không hợp lệ', 'Ngày nhận phòng không được ở trong quá khứ.', 'danger');
            return;
        }

        if (searchParams.roomType !== 'ALL') {
            setCurrentFilter(searchParams.roomType);
        } else {
            setCurrentFilter('ALL');
        }

        setSelectedRoomId(null);
        clearTimeout(availabilityDebounceRef.current);
        await fetchAvailability(searchParams, { force: true });

        const roomSection = document.getElementById('rooms');
        if (roomSection) roomSection.scrollIntoView({ behavior: 'smooth' });
        addToast('Tìm kiếm thành công', 'Đã cập nhật danh sách các phòng khả dụng.', 'info');
    };

    const handleApplySuggestedDates = async (nextCheckIn, nights = 1) => {
        if (!nextCheckIn) return;
        const safeNights = Math.max(1, Number(nights) || 1);
        const nextCheckOut = addDaysToIso(nextCheckIn, safeNights);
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
            'Đã cập nhật ngày lưu trú',
            `Đã chuyển sang ${nextCheckIn} – ${nextCheckOut} (${safeNights} đêm).`,
            'info'
        );
    };

    // -------------------------------------------------------------
    // Business Logic: Authentication & Profile (100% Backend JWT Auth)
    // -------------------------------------------------------------
    const handleLoginSuccess = async ({ username, password }) => {
        if (!username || !username.trim() || !password) {
            addToast('Lỗi đăng nhập', 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.', 'danger');
            return;
        }

        const res = await ApiService.login(username.trim(), password);
        if (!res.ok || !res.data || !res.data.token) {
            addToast('Đăng nhập thất bại', res.message || 'Tài khoản hoặc mật khẩu không chính xác.', 'danger');
            return;
        }

        const userObj = normalizeAuthUser(res.data);
        StorageService.set(SESSION_HINT_KEY, true);
        setAuthToken(res.data.token);
        setCurrentUser(userObj);
        closeModal();

        if (userObj.hasAdminAccess) {
            setActiveStaffId(userObj.id);
            setViewMode('admin');
            addToast('Đăng nhập Quản Trị thành công', `Chào mừng ${userObj.roleName || 'Quản lý'} ${userObj.name} vào hệ thống quản trị.`);
        } else {
            setActiveStaffId('');
            setViewMode('landing');
            addToast('Đăng nhập thành công', `Chào mừng quý khách ${userObj.name} đến với Grand Hotel.`);
        }
        await syncAtlasData(userObj, res.data.token);
    };

    const handleRegisterSuccess = async newUser => {
        const payload = {
            username: newUser.username || newUser.email,
            password: newUser.password,
            fullName: newUser.fullName || newUser.name,
            email: newUser.email,
            phone: newUser.phone,
            dob: newUser.dob,
            gender: newUser.gender,
            nationality: newUser.nationality,
            address: newUser.address,
            cccd: newUser.cccd,
            cccdDate: newUser.cccdDate,
            cccdPlace: newUser.cccdPlace,
            cccdFront: newUser.cccdFront,
            cccdBack: newUser.cccdBack,
            avatar: newUser.avatar
        };

        const res = await ApiService.register(payload);
        if (!res.ok || !res.data || !res.data.token) {
            addToast('Đăng ký thất bại', res.message || 'Không thể đăng ký tài khoản trên máy chủ.', 'danger');
            return;
        }

        const userObj = normalizeAuthUser(res.data);
        StorageService.set(SESSION_HINT_KEY, true);
        setAuthToken(res.data.token);
        setCurrentUser(userObj);
        setActiveStaffId('');
        closeModal();
        setViewMode('landing');
        addToast('Đăng ký & Định danh CCCD hoàn tất!', `Hồ sơ căn cước của ${userObj.name} đã được kích hoạt trên hệ thống.`, 'success');
        await syncAtlasData(userObj, res.data.token);
    };

    const handleUpdateProfileSuccess = async updatedUser => {
        const res = await ApiService.updateProfile(authToken, {
            fullName: updatedUser.name,
            name: updatedUser.name,
            phone: updatedUser.phone,
            dob: updatedUser.dob,
            gender: updatedUser.gender,
            nationality: updatedUser.nationality,
            address: updatedUser.address,
            cccd: updatedUser.cccd,
            cccdDate: updatedUser.cccdDate,
            cccdPlace: updatedUser.cccdPlace,
            cccdFront: updatedUser.cccdFront,
            cccdBack: updatedUser.cccdBack,
            avatar: updatedUser.avatar
        });

        if (!res.ok || !res.data) {
            addToast('Cập nhật thất bại', res.message || 'Không thể lưu thay đổi hồ sơ lên cơ sở dữ liệu.', 'danger');
            return;
        }

        const userObj = normalizeAuthUser(res.data);
        setCurrentUser(userObj);
        closeModal();
        addToast('Cập nhật hồ sơ thành công', 'Thông tin cá nhân và ảnh CCCD đã được lưu trữ lên cơ sở dữ liệu.', 'success');
    };

    const handleLogout = () => {
        ApiService.logout();
        setAuthToken(null);
        StorageService.set(SESSION_HINT_KEY, null);
        StorageService.set(STORAGE_KEYS.ACTIVE_STAFF_ID, '');
        setCurrentUser(null);
        setActiveStaffId('');
        setBookings([]);
        setSagas([]);
        setTransactions([]);
        setFinancialSummary(null);
        setTransactionsPage(DEFAULT_TRANSACTIONS_PAGE);
        setStaffUsers([]);
        setRolesConfig([]);
        savedRolesSnapshotRef.current = new Map();
        setPendingBookingPayment(null);
        knownBookingIdsRef.current = new Set();
        hasLoadedBookingsRef.current = false;
        knownTxIdsRef.current = new Set();
        hasLoadedTxsRef.current = false;
        hasSeededInitialNotifsRef.current = false;
        setNotifications([]);
        setIsRealtimeConnected(false);
        setLastSyncedAt(null);
        setViewMode('landing');
        addToast('Đã đăng xuất', 'Quý khách đã đăng xuất an toàn khỏi hệ thống.', 'info');
    };

    // -------------------------------------------------------------
    // Business Logic: Booking & Payments (Saga Pattern)
    // -------------------------------------------------------------
    const handleRegisterWaitlist = async ({ roomId, checkIn, checkOut }) => {
        if (!currentUser) {
            addToast('Yêu cầu đăng nhập', 'Vui lòng đăng nhập để đăng ký danh sách chờ.', 'info');
            openModal('auth');
            return { ok: false };
        }
        const res = await ApiService.registerWaitlist({ roomId, checkIn, checkOut });
        if (!res.ok) {
            addToast('Đăng ký danh sách chờ thất bại', res.message || 'Không thể đăng ký danh sách chờ.', 'danger');
            return res;
        }
        addToast(
            'Đã vào danh sách chờ (Waitlist)',
            `Bạn sẽ nhận ưu tiên 10 phút khi Phòng ${roomId} (${checkIn} → ${checkOut}) có chỗ trống.`,
            'success'
        );
        return res;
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
        if (typeof window !== 'undefined') {
            const nextHash = targetHash || '#rooms';
            if (window.location.hash !== nextHash) {
                window.history.pushState(null, '', nextHash);
            }
            const sectionId = nextHash.replace(/^#/, '');
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                    if (!sectionId || sectionId === 'home') {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        return;
                    }
                    const el = document.getElementById(sectionId);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth' });
                    }
                });
            });
        }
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
        if (typeof window !== 'undefined') {
            const nextHash = targetHash || '#home';
            if (window.location.hash !== nextHash) {
                window.history.pushState(null, '', nextHash);
            }
            const sectionId = nextHash.replace(/^#/, '');
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                    if (!sectionId || sectionId === 'home') {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        return;
                    }
                    const el = document.getElementById(sectionId);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth' });
                    }
                });
            });
        }
    };

    const handleBookRoomClick = (room, options = {}) => {
        if (!currentUser) {
            addToast('Yêu cầu đăng nhập', 'Vui lòng đăng nhập hoặc đăng ký kèm CCCD để đặt phòng.', 'info');
            openModal('auth');
            return;
        }

        openModal('booking', {
            room,
            isWalkIn: Boolean(options.isWalkIn),
            initialCheckIn: options.checkIn || searchParams.checkIn,
            initialCheckOut: options.checkOut || searchParams.checkOut,
            guests: options.guests || searchParams.guests
        });
    };

    const handleStartBookingFromDetail = (room, options = {}) => {
        const nextCheckIn = options.checkIn || searchParams.checkIn;
        const nextCheckOut = options.checkOut || searchParams.checkOut;
        const nextGuests = options.guests || searchParams.guests;

        if (
            nextCheckIn !== searchParams.checkIn ||
            nextCheckOut !== searchParams.checkOut ||
            String(nextGuests) !== String(searchParams.guests)
        ) {
            const nextParams = {
                ...searchParams,
                checkIn: nextCheckIn,
                checkOut: nextCheckOut,
                guests: String(nextGuests)
            };
            setSearchParams(nextParams);
        }

        handleBookRoomClick(room, {
            ...options,
            checkIn: nextCheckIn,
            checkOut: nextCheckOut,
            guests: nextGuests
        });
    };

    const handleSubmitBooking = async bookingPayload => {
        const {
            room, customerName, phone, cccd, dob,
            cccdDate, cccdPlace, cccdFront, cccdBack,
            checkIn, checkOut, nights, guestCount, addons,
            grandTotal, depositNeeded, paymentMethod, paymentPlan, isWalkIn,
            idempotencyKey: providedIdempotencyKey
        } = bookingPayload;

        const bookingId = generateUniqueId('BK');
        const idempotencyKey = providedIdempotencyKey || generateUniqueId('IDEMP');
        const bookingStatus = isWalkIn ? 'Đã check-in' : 'Chờ check-in';
        const normalizedDeposit = Number(depositNeeded || 0);
        const resolvedPaymentPlan = paymentPlan || (
            normalizedDeposit <= 0
                ? 'PAY_AT_HOTEL'
                : normalizedDeposit >= Number(grandTotal || 0)
                    ? 'PREPAID_100'
                    : 'DEPOSIT_50'
        );
        const resolvedDepositMethod = !isWalkIn && normalizedDeposit <= 0
            ? 'Thanh toán tại khách sạn'
            : paymentMethod;
        const isDeferredDeposit = !isWalkIn && (
            resolvedDepositMethod === 'Tiền mặt' ||
            resolvedDepositMethod === 'Thanh toán tại khách sạn' ||
            (resolvedDepositMethod === 'VietQR' && normalizedDeposit > 0)
        );
        const paidAmount = isDeferredDeposit ? 0 : normalizedDeposit;

        const newBooking = {
            id: bookingId,
            userId: !isWalkIn ? (currentUser?.id || null) : null,
            username: !isWalkIn ? (currentUser?.username || null) : null,
            customerName,
            phone,
            cccd,
            cccdDate: cccdDate || (!isWalkIn ? (currentUser?.cccdDate || '') : ''),
            cccdPlace: cccdPlace || (!isWalkIn ? (currentUser?.cccdPlace || '') : ''),
            dob,
            cccdFront: cccdFront || (!isWalkIn ? (currentUser?.cccdFront || '') : ''),
            cccdBack: cccdBack || (!isWalkIn ? (currentUser?.cccdBack || '') : ''),
            roomId: room.id,
            roomName: room.name,
            checkIn,
            checkOut,
            nights,
            guestCount: guestCount != null && Number.isFinite(Number(guestCount)) ? Number(guestCount) : null,
            addons,
            minibar: 0,
            depositMethod: resolvedDepositMethod,
            depositAmount: normalizedDeposit,
            paymentPlan: resolvedPaymentPlan,
            ...(isWalkIn ? {
                totalAmount: grandTotal,
                paidAmount,
                remainingAmount: grandTotal - paidAmount,
                status: bookingStatus,
            } : {}),
            createdAt: formatLocalDate(new Date())
        };

        const res = await ApiService.createBooking(newBooking, {
            idempotencyKey,
            captchaToken: bookingPayload.captchaToken || null
        });
        if (!res.ok) {
            if (res.status === 409) {
                addToast(
                    'Trùng lịch đặt phòng',
                    res.message || 'Phòng đã được đặt hoặc giữ chỗ trong khoảng ngày này.',
                    'danger'
                );
                fetchAvailability();
                return {
                    ok: false,
                    status: 409,
                    message: res.message,
                    conflict: res.conflict
                };
            }
            addToast('Đặt phòng thất bại', res.message || 'Không thể tạo đơn đặt phòng.', 'danger');
            return {
                ok: false,
                status: res.status,
                message: res.message
            };
        }

        const created = res.data || newBooking;
        if (created.id) {
            knownBookingIdsRef.current.add(created.id);
        }
        setBookings(prev => [created, ...prev.filter(b => b.id !== created.id)]);

        const shouldShowQrModal =
            created.status === 'Đang giữ chỗ' && Number(created.depositAmount || 0) > 0;

        if (shouldShowQrModal) {
            const paymentInfo = {
                booking: created,
                amount: created.depositAmount ?? depositNeeded,
                bookingId: created.id,
                customerName: created.customerName || customerName,
                holdExpiresAt: created.holdExpiresAt || null,
                sagaId: created.sagaId || null
            };
            setPendingBookingPayment(paymentInfo);
            closeModal();
            openModal('qrPayment', paymentInfo);
            fetchAvailability();
            return { ok: true, booking: created };
        }

        if (isWalkIn && normalizedDeposit > 0) {
            const newTx = {
                id: generateUniqueId('TX'),
                bookingId: created.id || bookingId,
                customerName,
                type: `Thu cọc trực tiếp phòng ${room.id}`,
                method: resolvedDepositMethod,
                amount: normalizedDeposit,
                date: new Date().toLocaleString('vi-VN'),
                staff: staffUsers.find(s => s.id === activeStaffId)?.name || currentUser?.name || 'Nhân viên lễ tân',
                year: new Date().getFullYear(),
                month: new Date().getMonth() + 1,
                status: 'Đã hoàn tất'
            };
            setTransactions(prev => [newTx, ...prev]);
            try {
                await ApiService.createTransaction(newTx);
            } catch (err) {
                console.warn('[useHotelController] Lỗi ghi tx walk-in lên Atlas:', err);
            }
        }

        closeModal();
        const isNoDepositConfirmed =
            created.status === 'Chờ check-in' && Number(created.depositAmount || 0) === 0;
        addToast(
            created.status === 'Đã check-in' ? 'Check-in hoàn tất!' : 'Đặt phòng thành công!',
            isNoDepositConfirmed
                ? `Mã đơn: ${created.id}. Không cần đặt cọc — quý khách thanh toán khi trả phòng.`
                : `Mã đơn: ${created.id}. Định danh CCCD đã hoàn tất.`,
            'success'
        );
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
        return { ok: true, booking: created };
    };

    const handleConfirmQrPaid = async () => {
        const currentPending = pendingBookingPaymentRef.current || pendingBookingPayment;
        if (!currentPending) {
            return { ok: false, message: 'Không tìm thấy đơn giữ chỗ cần xác nhận.' };
        }

        const bookingObj = currentPending.booking || currentPending;
        const targetBookingId = currentPending.bookingId || bookingObj.id;
        const depositAmt = currentPending.amount ?? bookingObj.depositAmount ?? 0;
        const customerName = currentPending.customerName || bookingObj.customerName || currentUserRef.current?.name || '';

        // Chế độ QR giả lập khi đơn không ở trạng thái Saga giữ chỗ
        if (bookingObj.status !== 'Đang giữ chỗ') {
            setPendingBookingPayment(null);
            closeModal();
            addToast(
                'Đặt phòng thành công!',
                `Đã ghi nhận thông báo chuyển khoản ${formatVND(depositAmt)} qua VietQR (giả lập — chờ lễ tân xác nhận).`,
                'success'
            );
            syncAtlasData(currentUserRef.current, authTokenRef.current, {
                notifyNewBookings: false,
                lightSync: true
            });
            fetchAvailability();
            return { ok: true, simulated: true };
        }
        const now = new Date();
        const txPayload = {
            customerName,
            type: `Đặt cọc phòng (${formatVND(depositAmt)})`,
            method: 'VietQR',
            amount: depositAmt,
            date: now.toLocaleString('vi-VN'),
            year: now.getFullYear(),
            month: now.getMonth() + 1
        };

        const res = await ApiService.confirmBookingPayment(targetBookingId, txPayload);
        if (!res.ok) {
            addToast(
                'Xác nhận thanh toán thất bại',
                res.message || 'Thời gian giữ chỗ có thể đã hết hạn hoặc đơn đã bị hủy.',
                'danger'
            );
            setPendingBookingPayment(null);
            closeModal();
            await syncAtlasData(currentUserRef.current, authTokenRef.current, {
                notifyNewBookings: false,
                lightSync: true
            });
            await fetchAvailability();
            return { ok: false, status: res.status, message: res.message };
        }

        const updatedBooking = res.data?.booking;
        const createdTx = res.data?.transaction;

        if (updatedBooking && updatedBooking.id) {
            knownBookingIdsRef.current.add(updatedBooking.id);
            setBookings(prev => {
                const exists = prev.some(b => b.id === updatedBooking.id);
                return exists
                    ? prev.map(b => (b.id === updatedBooking.id ? updatedBooking : b))
                    : [updatedBooking, ...prev];
            });
        }
        if (createdTx && createdTx.id) {
            knownTxIdsRef.current.add(createdTx.id);
            setTransactions(prev => [createdTx, ...prev.filter(t => t.id !== createdTx.id)]);
        }

        setPendingBookingPayment(null);
        closeModal();
        addToast(
            'Đặt phòng thành công!',
            `Đã ghi nhận thông báo chuyển khoản ${formatVND(depositAmt)} qua VietQR (đang chờ lễ tân xác nhận).`,
            'info'
        );
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
        return { ok: true, data: res.data };
    };

    const handleCancelHeldBooking = async bookingId => {
        const currentPending = pendingBookingPaymentRef.current || pendingBookingPayment;
        const targetId = bookingId || currentPending?.bookingId || currentPending?.booking?.id;
        if (!targetId) return { ok: false };

        const res = await ApiService.updateBookingStatus(targetId, 'Đã hủy');
        if (!res.ok) {
            addToast('Không thể hủy giữ chỗ', res.message || 'Vui lòng thử lại sau.', 'danger');
            return res;
        }

        const updatedBooking = res.data;
        setBookings(prev =>
            prev.map(item => (item.id === targetId ? (updatedBooking || { ...item, status: 'Đã hủy' }) : item))
        );
        if (currentPending && (currentPending.bookingId === targetId || currentPending.booking?.id === targetId)) {
            setPendingBookingPayment(null);
        }
        if (activeModalRef.current === 'qrPayment') {
            closeModal();
        }
        addToast('Đã nhả phòng giữ chỗ', `Đơn ${targetId} đã được hủy và mở lại phòng trống.`, 'info');
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
        return res;
    };

    const handleResumeHeldBookingQr = booking => {
        if (!booking || !booking.id) return;
        const paymentInfo = {
            booking,
            amount: booking.depositAmount ?? 0,
            bookingId: booking.id,
            customerName: booking.customerName || currentUserRef.current?.name || '',
            holdExpiresAt: booking.holdExpiresAt || null,
            sagaId: booking.sagaId || null
        };
        setPendingBookingPayment(paymentInfo);
        openModal('qrPayment', paymentInfo);
    };

    const handleCustomerCancelBooking = async bookingId => {
        if (!bookingId) return { ok: false };
        const res = await ApiService.updateBookingStatus(bookingId, 'Đã hủy');
        if (!res.ok) {
            addToast('Không thể hủy đơn', res.message || 'Không thể hủy đơn đặt phòng này.', 'danger');
            return res;
        }

        const updatedBooking = res.data;
        setBookings(prev =>
            prev.map(item => (item.id === bookingId ? (updatedBooking || { ...item, status: 'Đã hủy' }) : item))
        );
        if (
            pendingBookingPaymentRef.current &&
            (pendingBookingPaymentRef.current.bookingId === bookingId ||
                pendingBookingPaymentRef.current.booking?.id === bookingId)
        ) {
            setPendingBookingPayment(null);
        }
        addToast('Đã hủy đơn đặt phòng', `Đơn ${bookingId} đã được hủy và giải phóng lịch phòng.`, 'info');
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
        return res;
    };

    // -------------------------------------------------------------
    // Business Logic: Admin Front-Desk & Room Operations
    // -------------------------------------------------------------
    const handleQuickCheckIn = roomId => {
        const targetRoom = roomId
            ? rooms.find(r => r.id === roomId)
            : (rooms.find(r => r.status === 'Trống') || rooms[0]);
        if (!targetRoom) {
            addToast('Không có phòng khả dụng', 'Hiện không có phòng trống để nhận khách trực tiếp.', 'danger');
            return;
        }
        openModal('booking', { room: targetRoom, isWalkIn: true });
    };

    const handleConfirmCheckIn = async (bookingIdOrRoomId, maybeRoomId) => {
        let targetBooking = bookings.find(b => b.id === bookingIdOrRoomId) || null;
        let targetRoomId = maybeRoomId || targetBooking?.roomId || null;

        if (!targetBooking) {
            targetRoomId = maybeRoomId || bookingIdOrRoomId;
            const today = formatLocalDate(new Date());
            const candidates = bookings.filter(
                b => b.roomId === targetRoomId && b.status === 'Chờ check-in'
            );
            if (candidates.length > 0) {
                candidates.sort((a, b) => {
                    const diffA = a.checkIn ? Math.abs(daysBetweenIso(today, a.checkIn)) : Number.MAX_SAFE_INTEGER;
                    const diffB = b.checkIn ? Math.abs(daysBetweenIso(today, b.checkIn)) : Number.MAX_SAFE_INTEGER;
                    return diffA - diffB;
                });
                targetBooking = candidates[0];
            }
        }

        if (targetBooking) {
            if (targetRoomId) {
                setRooms(prev =>
                    prev.map(r => (
                        r.id === targetRoomId
                            ? {
                                  ...r,
                                  status: 'Đang thuê',
                                  currentGuest: targetBooking?.customerName || r.currentGuest
                              }
                            : r
                    ))
                );
            }
            setBookings(prev =>
                prev.map(b => (b.id === targetBooking.id ? { ...b, status: 'Đã check-in' } : b))
            );
            const res = await ApiService.updateBookingStatus(targetBooking.id, 'Đã check-in');
            if (!res.ok) {
                addToast('Check-in thất bại', res.message || 'Không thể cập nhật trạng thái check-in.', 'danger');
                await syncAtlasData(currentUserRef.current, authTokenRef.current, {
                    notifyNewBookings: false,
                    lightSync: true
                });
                await fetchAvailability();
                return res;
            }
            if (res.data && res.data.id) {
                setBookings(prev => prev.map(b => (b.id === res.data.id ? res.data : b)));
            }
        } else if (targetRoomId) {
            const targetRoom = roomsRef.current.find(r => r.id === targetRoomId);
            if (!targetRoom) {
                addToast('Check-in thất bại', `Không tìm thấy thông tin phòng ${targetRoomId}.`, 'danger');
                return { ok: false };
            }
            const savedRoom = await ApiService.saveRoom({ ...targetRoom, status: 'Đang thuê' });
            if (!savedRoom) {
                addToast('Check-in thất bại', 'Không thể cập nhật trạng thái phòng lên máy chủ.', 'danger');
                await syncAtlasData(currentUserRef.current, authTokenRef.current, {
                    notifyNewBookings: false,
                    lightSync: true
                });
                await fetchAvailability();
                return { ok: false };
            }
            setRooms(prev => prev.map(r => (r.id === savedRoom.id ? savedRoom : r)));
        }

        addToast('Check-in thành công', `Đã giao chìa khóa phòng ${targetRoomId || ''} cho khách.`, 'success');
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
    };

    const handleCompleteCleaning = async roomId => {
        const targetRoom = roomsRef.current.find(r => r.id === roomId);
        if (!targetRoom) return { ok: false };

        const saved = await ApiService.saveRoom({ ...targetRoom, status: 'Trống', currentGuest: null });
        if (!saved) {
            addToast('Cập nhật thất bại', 'Không thể hoàn tất dọn phòng trên máy chủ.', 'danger');
            await syncAtlasData(currentUserRef.current, authTokenRef.current, {
                notifyNewBookings: false,
                lightSync: true
            });
            await fetchAvailability();
            return { ok: false };
        }

        setRooms(prev => prev.map(r => (r.id === saved.id ? saved : r)));
        if (saved.status === 'Đã đặt') {
            addToast(
                'Hoàn tất dọn phòng',
                `Phòng ${roomId} đã dọn xong và tự động chuyển sang Đã đặt cho khách ${saved.currentGuest || ''} hôm nay.`,
                'info'
            );
        } else {
            addToast('Hoàn tất dọn phòng', `Phòng ${roomId} đã sạch sẽ và sẵn sàng đón khách mới!`, 'info');
        }
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
        return { ok: true, data: saved };
    };

    const handleCancelBooking = async bookingId => {
        if (!confirm(`Quý quản lý có chắc chắn muốn hủy đơn đặt ${bookingId}?`)) return;

        const b = bookings.find(item => item.id === bookingId);
        if (!b) return;

        setBookings(prev =>
            prev.map(item => (item.id === bookingId ? { ...item, status: 'Đã hủy' } : item))
        );
        setRooms(prev =>
            prev.map(r => (r.id === b.roomId && r.status === 'Đã đặt' ? { ...r, status: 'Trống', currentGuest: null } : r))
        );

        const res = await ApiService.updateBookingStatus(bookingId, 'Đã hủy');
        if (!res.ok) {
            addToast('Hủy đơn thất bại', res.message || 'Không thể hủy đơn trên máy chủ.', 'danger');
            await syncAtlasData(currentUserRef.current, authTokenRef.current, {
                notifyNewBookings: false,
                lightSync: true
            });
            await fetchAvailability();
            return;
        }
        if (res.data && res.data.id) {
            setBookings(prev => prev.map(item => (item.id === res.data.id ? res.data : item)));
        }
        addToast('Đã hủy đơn', `Đơn ${bookingId} đã được hủy bỏ và mở lại phòng trống.`, 'info');
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
    };

    const handleOpenCheckoutModal = roomId => {
        const room = rooms.find(r => r.id === roomId);
        if (!room) return;
        const booking = bookings.find(b => b.roomId === roomId && b.status === 'Đã check-in') ||
                        bookings.find(b => b.roomId === roomId);
        openModal('checkout', { room, booking });
    };

    const handleOpenChangeRoomModal = booking => {
        if (!booking || !booking.id) return;
        openModal('changeRoom', { booking });
    };

    const handleConfirmChangeRoom = async (bookingId, targetRoomId) => {
        const res = await ApiService.changeBookingRoom(bookingId, targetRoomId);
        if (!res.ok) {
            addToast('Đổi phòng thất bại', res.message || 'Không thể chuyển sang phòng đã chọn.', 'danger');
            return res;
        }
        const updated = res.data;
        if (updated && updated.id) {
            setBookings(prev => prev.map(b => (b.id === updated.id ? updated : b)));
        }
        closeModal();
        addToast(
            'Đổi phòng thành công',
            `Đơn ${bookingId} đã được chuyển sang Phòng ${updated?.roomId || targetRoomId}.`,
            'success'
        );
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
        return res;
    };

    const handleFinalizeCheckout = async ({ room, booking, remaining, method, minibar }) => {
        let updatedRoom = { ...room, status: 'Đang dọn', currentGuest: null };

        let savedTx = null;
        if (remaining > 0) {
            const newTx = {
                id: generateUniqueId('TX'),
                bookingId: booking ? booking.id : `P-${room.id}`,
                customerName: booking ? booking.customerName : 'Khách Lưu Trú',
                type: `Quyết toán trả phòng ${room.id}`,
                method,
                amount: remaining,
                date: new Date().toLocaleString('vi-VN'),
                staff: staffUsers.find(s => s.id === activeStaffId)?.name || currentUser?.name || 'Lễ tân',
                year: new Date().getFullYear(),
                month: new Date().getMonth() + 1,
                status: 'Đã hoàn tất'
            };
            savedTx = await ApiService.createTransaction(newTx);
            if (!savedTx) {
                addToast(
                    'Trả phòng thất bại',
                    'Không thể ghi nhận giao dịch quyết toán lên máy chủ. Vui lòng thử lại.',
                    'danger'
                );
                return { ok: false };
            }
        }

        if (booking) {
            const statusOptions =
                minibar !== undefined && minibar !== null && Number.isFinite(Number(minibar)) && Number(minibar) >= 0
                    ? { minibar: Number(minibar) }
                    : undefined;
            const statusRes = await ApiService.updateBookingStatus(
                booking.id,
                'Đã hoàn thành',
                statusOptions
            );
            if (!statusRes.ok) {
                addToast('Trả phòng thất bại', statusRes.message || 'Không thể cập nhật trả phòng trên máy chủ.', 'danger');
                await syncAtlasData(currentUserRef.current, authTokenRef.current, {
                    notifyNewBookings: false,
                    lightSync: true
                });
                await fetchFinancialSummary().catch(() => null);
                await fetchAvailability();
                return statusRes;
            }
            const updatedBooking = statusRes.data && statusRes.data.id
                ? statusRes.data
                : { ...booking, status: 'Đã hoàn thành', paidAmount: booking.totalAmount, remainingAmount: 0 };
            setBookings(prev => prev.map(b => (b.id === updatedBooking.id ? updatedBooking : b)));
        } else {
            const savedRoom = await ApiService.saveRoom({ ...room, status: 'Đang dọn', currentGuest: null });
            if (!savedRoom) {
                addToast('Trả phòng thất bại', 'Không thể cập nhật trạng thái phòng sang Đang dọn trên máy chủ.', 'danger');
                await syncAtlasData(currentUserRef.current, authTokenRef.current, {
                    notifyNewBookings: false,
                    lightSync: true
                });
                await fetchFinancialSummary().catch(() => null);
                await fetchAvailability();
                return { ok: false };
            }
            updatedRoom = savedRoom;
        }

        setRooms(prev =>
            prev.map(r => (r.id === updatedRoom.id ? updatedRoom : r))
        );

        if (savedTx) {
            setTransactions(prev => [savedTx, ...prev.filter(t => t.id !== savedTx.id)]);
        }

        closeModal();
        addToast('Quyết toán hoàn tất!', `Phòng ${room.id} đã thu đủ tiền qua ${method} và chuyển sang buồng phòng dọn dẹp.`, 'success');

        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchFinancialSummary().catch(() => null);
        fetchAvailability();
        return { ok: true };
    };

    const handleSimulateSagaRollback = async room => {
        const targetRoom = room || roomsRef.current[0];
        if (!targetRoom) {
            addToast('Không thể mô phỏng Saga', 'Hệ thống chưa có phòng nào để chạy thử nghiệm.', 'danger');
            return { ok: false };
        }

        const simCheckIn = addDaysToIso(formatLocalDate(new Date()), 30);
        const simCheckOut = addDaysToIso(simCheckIn, 1);
        const price = Number(targetRoom.price) || 1000000;
        const simBooking = {
            id: generateUniqueId('BK-SIM'),
            userId: currentUserRef.current?.id || null,
            username: currentUserRef.current?.username || 'sysadmin',
            customerName: 'DEMO SAGA ROLLBACK',
            phone: '0900000000',
            cccd: '000000000000',
            dob: '1990-01-01',
            roomId: targetRoom.id,
            roomName: targetRoom.name || `Phòng ${targetRoom.id}`,
            checkIn: simCheckIn,
            checkOut: simCheckOut,
            nights: 1,
            addons: [],
            minibar: 0,
            totalAmount: price,
            depositAmount: Math.round(price * 0.5),
            depositMethod: 'VietQR',
            paidAmount: 0,
            remainingAmount: price,
            status: 'Chờ check-in',
            createdAt: formatLocalDate(new Date())
        };

        const res = await ApiService.createBooking(simBooking, {
            idempotencyKey: generateUniqueId('SIM-IDEMP'),
            simulatePaymentFailure: true
        });

        await Promise.all([fetchSagas(), fetchAvailability()]);

        if (!res.ok) {
            addToast(
                'Đã kích hoạt Saga Compensation!',
                res.message || 'Thanh toán mô phỏng thất bại — hệ thống đã tự động bù trừ và giải phóng đêm phòng.',
                'warning'
            );
        } else {
            addToast('Mô phỏng Saga hoàn tất', 'Đã ghi nhận Saga mới trong hệ thống.', 'info');
        }
        return res;
    };

    // -------------------------------------------------------------
    // Business Logic: Financial Ledger & Manual Transactions
    // -------------------------------------------------------------
    const handleCreateManualTx = async txPayload => {
        const newTx = {
            id: generateUniqueId('TX'),
            bookingId: 'THU-LE',
            customerName: txPayload.customerName,
            type: txPayload.reason,
            method: txPayload.method,
            amount: txPayload.amount,
            date: new Date().toLocaleString('vi-VN'),
            staff: staffUsers.find(s => s.id === activeStaffId)?.name || currentUser?.name || 'Thủ quỹ',
            year: new Date().getFullYear(),
            month: new Date().getMonth() + 1,
            status: 'Đã hoàn tất'
        };
        setTransactions(prev => [newTx, ...prev]);
        closeModal();
        addToast('Thu tiền thành công', `Đã ghi nhận +${formatVND(txPayload.amount)} từ ${txPayload.customerName} vào sổ quỹ.`, 'success');

        try {
            await ApiService.createTransaction(newTx);
        } catch (err) {
            console.warn('[useHotelController] Lỗi ghi manual tx lên Atlas:', err);
        }
    };

    const handleConfirmTransaction = async txId => {
        const res = await ApiService.confirmTransaction(txId);
        if (!res.ok) {
            addToast('Xác nhận thất bại', res.message || 'Không thể xác nhận giao dịch.', 'danger');
            return;
        }
        await syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: false, lightSync: true });
        fetchAvailability();
        addToast(
            'Đã xác nhận nhận tiền cọc',
            'Giao dịch VietQR đã được duyệt và trừ vào số tiền còn lại của đơn đặt phòng.',
            'success'
        );
    };

    // -------------------------------------------------------------
    // Business Logic: Room Creation, Update & Deletion
    // -------------------------------------------------------------
    const handleCreateRoom = async roomPayload => {
        if (rooms.some(r => r.id === roomPayload.id)) {
            addToast('Lỗi số phòng', `Phòng số ${roomPayload.id} đã tồn tại trong hệ thống.`, 'danger');
            return { ok: false };
        }

        const newRoom = createRoomInstance(roomPayload);
        const saved = await ApiService.saveRoom(newRoom);
        if (!saved) {
            addToast('Thêm phòng thất bại', 'Không thể lưu thông tin phòng mới lên máy chủ.', 'danger');
            return { ok: false };
        }

        setRooms(prev => [...prev.filter(r => r.id !== saved.id), saved]);
        closeModal();
        addToast('Thêm phòng thành công', `Đã kích hoạt phòng ${saved.id || roomPayload.id} trên toàn hệ thống.`, 'success');
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
        return { ok: true, data: saved };
    };

    const handleUpdateRoom = async roomPayload => {
        if (!roomPayload?.id) {
            addToast('Lỗi cập nhật phòng', 'Thiếu mã phòng cần cập nhật.', 'danger');
            return { ok: false };
        }
        const existing = roomsRef.current.find(r => r.id === roomPayload.id);
        const merged = {
            ...(existing || {}),
            ...roomPayload,
            id: String(roomPayload.id).trim(),
            price: roomPayload.price !== undefined ? Number(roomPayload.price) || 0 : (existing?.price ?? 0),
            maxGuests: roomPayload.maxGuests !== undefined ? Number(roomPayload.maxGuests) || 2 : (existing?.maxGuests ?? 2)
        };
        const saved = await ApiService.saveRoom(merged);
        if (!saved) {
            addToast('Cập nhật phòng thất bại', 'Không thể lưu thay đổi thông tin phòng lên máy chủ.', 'danger');
            return { ok: false };
        }

        setRooms(prev => prev.map(r => (r.id === saved.id ? saved : r)));
        closeModal();
        addToast('Cập nhật phòng thành công', `Đã cập nhật thông tin phòng ${saved.id}.`, 'success');
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
        return { ok: true, data: saved };
    };

    const handleDeleteRoom = async roomId => {
        if (!roomId) return { ok: false };
        const ok = await ApiService.deleteRoom(roomId);
        if (!ok) {
            addToast('Xóa phòng thất bại', `Không thể xóa phòng ${roomId} trên máy chủ.`, 'danger');
            return { ok: false };
        }
        setRooms(prev => prev.filter(r => r.id !== roomId));
        addToast('Đã xóa phòng', `Phòng ${roomId} đã được gỡ khỏi danh mục.`, 'info');
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability();
        return { ok: true };
    };

    // -------------------------------------------------------------
    // Business Logic: Staff Management
    // -------------------------------------------------------------
    const handleSaveStaff = async staffPayload => {
        const canonicalRoleId = normalizeRoleId(staffPayload.roleId);
        const matchedRole = rolesConfig.find(role => normalizeRoleId(role.id) === canonicalRoleId);
        const resolvedRoleName = matchedRole ? matchedRole.name : canonicalRoleId;

        if (staffPayload.editId) {
            setStaffUsers(prev =>
                prev.map(s =>
                    s.id === staffPayload.editId
                        ? {
                              ...s,
                              username: staffPayload.username || s.username,
                              name: staffPayload.name,
                              fullName: staffPayload.name,
                              email: staffPayload.email,
                              phone: staffPayload.phone,
                              roleId: canonicalRoleId,
                              roleName: resolvedRoleName,
                              status: staffPayload.status,
                              active: staffPayload.status === 'active'
                          }
                        : s
                )
            );
            if (currentUser && (currentUser.staffId === staffPayload.editId || currentUser.id === staffPayload.editId || currentUser.email === staffPayload.email)) {
                if (staffPayload.status === 'locked') {
                    StorageService.set(SESSION_HINT_KEY, null);
                    StorageService.set(STORAGE_KEYS.ACTIVE_STAFF_ID, '');
                    setAuthToken(null);
                    setCurrentUser(null);
                    setFinancialSummary(null);
                    setTransactionsPage(DEFAULT_TRANSACTIONS_PAGE);
                    savedRolesSnapshotRef.current = new Map();
                    setViewMode('landing');
                    addToast('Tài khoản bị khóa', 'Tài khoản của bạn đã bị Sysadmin tạm khóa.', 'danger');
                } else {
                    setCurrentUser(prev => ({
                        ...prev,
                        name: staffPayload.name,
                        fullName: staffPayload.name,
                        email: staffPayload.email,
                        phone: staffPayload.phone,
                        roleId: canonicalRoleId,
                        roleName: resolvedRoleName
                    }));
                }
            }
            const updatedStaff = {
                id: staffPayload.editId,
                username: staffPayload.username,
                name: staffPayload.name,
                fullName: staffPayload.name,
                email: staffPayload.email,
                phone: staffPayload.phone,
                roleId: canonicalRoleId,
                roleName: resolvedRoleName,
                status: staffPayload.status,
                active: staffPayload.status === 'active',
                ...(staffPayload.password ? { password: staffPayload.password } : {})
            };
            const saved = await ApiService.saveStaff(updatedStaff);
            if (saved && saved.id) {
                setStaffUsers(prev => prev.map(s => (s.id === saved.id ? saved : s)));
            }
            addToast('Cập nhật nhân sự', `Đã cập nhật thông tin cho ${staffPayload.name}.`, 'success');
        } else {
            const newId = generateUniqueId('NV');
            const newStaffPayload = {
                id: newId,
                username: staffPayload.username || staffPayload.email,
                password: staffPayload.password,
                name: staffPayload.name,
                fullName: staffPayload.name,
                email: staffPayload.email,
                phone: staffPayload.phone,
                roleId: canonicalRoleId,
                roleName: resolvedRoleName,
                status: staffPayload.status,
                active: staffPayload.status === 'active',
                lastLogin: 'Chưa đăng nhập'
            };
            const saved = await ApiService.saveStaff(newStaffPayload);
            if (saved) {
                setStaffUsers(prev => [...prev, saved]);
                addToast('Thêm nhân sự thành công', `Đã cấp tài khoản cho ${staffPayload.name} (${saved.id || newId}).`, 'success');
            } else {
                addToast('Lỗi lưu nhân sự', 'Không thể lưu thông tin nhân sự mới lên máy chủ.', 'danger');
            }
        }
        closeModal();
    };

    const handleToggleStaffStatus = async staffId => {
        const updated = await ApiService.toggleStaffStatus(staffId);
        if (!updated) {
            addToast('Thao tác bị từ chối', 'Không thể thay đổi trạng thái tài khoản này (tài khoản SysAdmin được bảo vệ hoặc thiếu quyền).', 'danger');
            return;
        }
        setStaffUsers(prev =>
            prev.map(s => {
                if (s.id === staffId) {
                    const newStatus = updated.status || (s.status === 'active' ? 'locked' : 'active');
                    if (currentUser && (currentUser.staffId === staffId || currentUser.id === staffId) && newStatus === 'locked') {
                        setCurrentUser(null);
                        setViewMode('landing');
                        addToast('Tài khoản bị khóa', 'Tài khoản của bạn đã bị Sysadmin tạm khóa.', 'danger');
                    }
                    return { ...s, ...updated, status: newStatus, active: newStatus === 'active' };
                }
                return s;
            })
        );
        addToast('Đổi trạng thái tài khoản', 'Trạng thái nhân sự đã được cập nhật.', 'info');
    };

    const handleDeleteStaffUser = async staffId => {
        if (!confirm(`Bạn có chắc muốn xóa tài khoản nhân viên ${staffId} khỏi hệ thống?`)) return;
        const ok = await ApiService.deleteStaff(staffId);
        if (!ok) {
            addToast('Thao tác bị từ chối', 'Không thể xóa tài khoản nhân sự này (tài khoản SysAdmin được bảo vệ hoặc thiếu quyền).', 'danger');
            return;
        }
        setStaffUsers(prev => prev.filter(s => s.id !== staffId));
        if (currentUser && (currentUser.staffId === staffId || currentUser.id === staffId)) {
            setCurrentUser(prev => ({ ...prev, role: 'customer', hasAdminAccess: false, staffId: null }));
            setViewMode('landing');
            addToast('Quyền hạn thay đổi', 'Tài khoản của bạn đã bị Sysadmin thu hồi quyền quản trị.', 'warning');
        }
        addToast('Đã xóa nhân sự', `Đã gỡ bỏ tài khoản ${staffId}.`, 'info');
    };

    const handleSetViewMode = mode => {
        if (mode === 'admin') {
            const hasAccess = Boolean(
                currentUser && (
                    currentUser.hasAdminAccess ||
                    currentUser.role === 'staff'
                )
            );
            if (!hasAccess) {
                addToast('Từ chối truy cập', 'Bạn không được Sysadmin cấp quyền vào trang quản trị.', 'danger');
                return;
            }
            setSelectedRoomId(null);
            setSelectedPolicySlug(null);
            if (
                typeof window !== 'undefined' &&
                (window.location.hash.startsWith('#room/') || window.location.hash.startsWith('#policy/'))
            ) {
                window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
            }
        }
        setViewMode(mode);
        syncAtlasData(currentUserRef.current, authTokenRef.current, {
            notifyNewBookings: false,
            lightSync: true
        });
        fetchAvailability(searchParamsRef.current);
    };

    // -------------------------------------------------------------
    // Business Logic: Roles & Permissions Matrix
    // -------------------------------------------------------------
    const dirtyRolesCount = rolesConfig.filter(role => {
        const canonicalId = normalizeRoleId(role?.id);
        if (!canonicalId || canonicalId === 'ROLE_SYSADMIN') return false;
        const snapshot = savedRolesSnapshotRef.current.get(canonicalId);
        return snapshot !== serializeRolePermissions(role);
    }).length;

    const handleCreateRole = async rolePayload => {
        const normalizedId = normalizeRoleId(rolePayload.id);
        if (!normalizedId) {
            addToast('Lỗi mã vai trò', 'Mã vai trò không hợp lệ. Vui lòng nhập chữ cái hoặc số không dấu.', 'danger');
            return { ok: false };
        }
        if (rolesConfig.some(r => normalizeRoleId(r.id) === normalizedId)) {
            addToast('Lỗi mã vai trò', `Mã vai trò '${normalizedId}' đã tồn tại trong hệ thống.`, 'danger');
            return { ok: false };
        }

        const newRole = {
            id: normalizedId,
            name: rolePayload.name,
            badgeColor: rolePayload.badgeColor,
            description: rolePayload.description,
            permissions: { view_kpi: true, manage_rooms: false, manage_bookings: true }
        };

        const saved = await ApiService.updateRole(newRole.id, newRole);
        if (!saved) {
            addToast('Tạo vai trò thất bại', `Không thể lưu vai trò '${rolePayload.name}' lên máy chủ.`, 'danger');
            return { ok: false };
        }

        const resolvedRole = { ...newRole, ...saved, id: normalizeRoleId(saved.id || newRole.id) };
        setRolesConfig(prev => dedupeRoles([...prev, resolvedRole]));
        savedRolesSnapshotRef.current.set(resolvedRole.id, serializeRolePermissions(resolvedRole));
        closeModal();
        addToast('Tạo vai trò mới', `Đã thêm vai trò '${resolvedRole.name}' (${resolvedRole.id}) vào ma trận quyền hạn.`, 'success');
        return { ok: true, data: resolvedRole };
    };

    const handleDeleteRole = async roleId => {
        const canonicalId = normalizeRoleId(roleId);
        if (!canonicalId) return { ok: false, message: 'Mã vai trò không hợp lệ.' };

        const res = await ApiService.deleteRole(canonicalId);
        if (!res.ok) {
            addToast('Không thể xóa vai trò', res.message || 'Không thể xóa vai trò này.', 'danger');
            return res;
        }

        setRolesConfig(prev => prev.filter(r => normalizeRoleId(r.id) !== canonicalId));
        savedRolesSnapshotRef.current.delete(canonicalId);
        addToast('Đã xóa vai trò', res.message || `Đã xóa vai trò ${canonicalId} khỏi hệ thống.`, 'success');
        return res;
    };

    const handlePermissionToggle = (roleId, permKey) => {
        setRolesConfig(prev => prev.map(r => {
            if (r.id === roleId) {
                return {
                    ...r,
                    permissions: {
                        ...r.permissions,
                        [permKey]: !r.permissions?.[permKey]
                    }
                };
            }
            return r;
        }));
    };

    const handleResetRolesMatrix = async () => {
        if (confirm('Tải lại ma trận phân quyền từ cơ sở dữ liệu MongoDB Atlas?')) {
            try {
                const dbRoles = await ApiService.getRoles();
                if (Array.isArray(dbRoles)) {
                    const dedupedRoles = dedupeRoles(dbRoles);
                    setRolesConfig(dedupedRoles);
                    savedRolesSnapshotRef.current = buildRolesSnapshot(dedupedRoles);
                    addToast('Đã đồng bộ', 'Ma trận quyền đã được tải mới nhất từ MongoDB Atlas.', 'info');
                }
            } catch (err) {
                console.error('Lỗi tải roles:', err);
            }
        }
    };

    const handleSavePermissions = async () => {
        const changedRoles = rolesConfig.filter(role => {
            const canonicalId = normalizeRoleId(role?.id);
            if (!canonicalId || canonicalId === 'ROLE_SYSADMIN') return false;
            return savedRolesSnapshotRef.current.get(canonicalId) !== serializeRolePermissions(role);
        });

        if (changedRoles.length === 0) {
            addToast('Không có thay đổi', 'Chưa có quyền nào thay đổi cần lưu.', 'info');
            return { ok: true, updatedCount: 0 };
        }

        setIsSavingPermissions(true);
        try {
            const results = await Promise.all(
                changedRoles.map(async role => ({
                    role,
                    saved: await ApiService.updateRole(role.id, role)
                }))
            );

            const succeeded = results.filter(item => Boolean(item.saved));
            const failed = results.filter(item => !item.saved);

            if (succeeded.length > 0) {
                const updatedById = new Map();
                succeeded.forEach(({ role, saved }) => {
                    const canonicalId = normalizeRoleId(saved.id || role.id);
                    const merged = { ...role, ...saved, id: canonicalId };
                    updatedById.set(canonicalId, merged);
                    savedRolesSnapshotRef.current.set(canonicalId, serializeRolePermissions(merged));
                });
                setRolesConfig(prev =>
                    dedupeRoles(prev.map(r => updatedById.get(normalizeRoleId(r.id)) || r))
                );
            }

            if (failed.length === results.length) {
                addToast('Lưu phân quyền thất bại', 'Không thể lưu các thay đổi lên máy chủ. Vui lòng thử lại.', 'danger');
                return { ok: false, updatedCount: 0, failedCount: failed.length };
            }

            if (failed.length > 0) {
                const failedNames = failed.map(f => f.role.name || f.role.id).join(', ');
                addToast(
                    'Lưu một phần',
                    `Đã lưu ${succeeded.length} vai trò. Lỗi với: ${failedNames}.`,
                    'warning'
                );
                return { ok: false, updatedCount: succeeded.length, failedCount: failed.length };
            }

            addToast(
                'Cấu hình thành công',
                `Đã lưu ${succeeded.length} vai trò thay đổi vào cơ sở dữ liệu MongoDB Atlas.`,
                'success'
            );
            return { ok: true, updatedCount: succeeded.length, failedCount: 0 };
        } finally {
            setIsSavingPermissions(false);
        }
    };

    // -------------------------------------------------------------
    // Business Logic: System Reset / Sync
    // -------------------------------------------------------------
    const handleResetDemoData = async () => {
        if (confirm('Tải lại và đồng bộ toàn bộ dữ liệu mới nhất trực tiếp từ cơ sở dữ liệu MongoDB Atlas?')) {
            await syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: false });
            await fetchAvailability();
            if (adminTabRef.current === 'saga-monitor') {
                await fetchSagas();
            }
            addToast('Đồng bộ thành công', 'Đã tải toàn bộ dữ liệu thời gian thực từ MongoDB Atlas!', 'success');
        }
    };

    const handleManualRefresh = async () => {
        await syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: false });
        await fetchAvailability();
        if (adminTabRef.current === 'saga-monitor') {
            await fetchSagas();
        }
        addToast('Đã đồng bộ dữ liệu', 'Danh sách phòng, đơn đặt phòng và sổ quỹ đã được cập nhật mới nhất.', 'info');
    };

    const handleMarkNotificationRead = notifId => {
        if (!notifId) return;
        setReadNotificationIds(prev => (prev.includes(notifId) ? prev : [...prev, notifId]));
    };

    const handleMarkAllNotificationsRead = () => {
        setReadNotificationIds(prev => {
            const set = new Set(prev);
            notifications.forEach(n => {
                if (n && n.id) set.add(n.id);
            });
            return Array.from(set);
        });
    };

    const handleNotificationClick = notif => {
        if (!notif) return;
        handleMarkNotificationRead(notif.id);
        if (notif.targetTab) {
            handleTabChange(notif.targetTab);
        }
    };

    const enrichedNotifications = notifications.map(n => ({
        ...n,
        isRead: readNotificationIds.includes(n.id)
    }));
    const unreadNotificationsCount = enrichedNotifications.filter(n => !n.isRead).length;

    // -------------------------------------------------------------
    // Admin Navigation Guard (RBAC Auto-Redirect & Hide)
    // -------------------------------------------------------------
    const canAccessAdminTab = tabId => {
        switch (tabId) {
            case 'dashboard':
                return checkPermission('view_kpi') || checkPermission('view_revenue');
            case 'rooms-management':
                return checkPermission('manage_rooms') || checkPermission('room_checkin_checkout') || checkPermission('room_cleaning');
            case 'bookings-management':
                return checkPermission('manage_bookings');
            case 'saga-monitor':
                return isSysAdminUser || checkPermission('manage_bookings') || checkPermission('config_permissions');
            case 'financial-ledger':
                return checkPermission('manage_finances');
            case 'users-management':
                return checkPermission('view_staff') || checkPermission('manage_staff');
            case 'permissions-config':
                return checkPermission('config_permissions');
            case 'audit-logs':
                return isSysAdminUser;
            default:
                return true;
        }
    };

    useEffect(() => {
        if (!canAccessAdminTab(adminTab)) {
            const tabOrder = [
                'dashboard',
                'rooms-management',
                'bookings-management',
                'saga-monitor',
                'financial-ledger',
                'users-management',
                'permissions-config',
                'audit-logs'
            ];
            const firstAllowed = tabOrder.find(t => canAccessAdminTab(t));
            if (firstAllowed) {
                setAdminTab(firstAllowed);
            }
        }
    }, [activeStaffId, rolesConfig, adminTab, currentUser]);

    const handleTabChange = tabId => {
        if (!canAccessAdminTab(tabId)) return;
        setAdminTab(tabId);
        if (tabId === 'saga-monitor') {
            fetchSagas();
        }
        if (tabId === 'audit-logs' && isSysAdminUser) {
            fetchAuditLogs();
        }
        if (['dashboard', 'rooms-management', 'bookings-management', 'financial-ledger'].includes(tabId)) {
            syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: true });
        }
    };

    return {
        // State
        rooms,
        availabilityRooms,
        hasAvailabilityData,
        isLoadingAvailability,
        bookings,
        sagas,
        isLoadingSagas,
        auditLogs,
        isLoadingAuditLogs,
        pendingBookingPayment,
        staffUsers,
        rolesConfig,
        activeStaffId,
        transactions,
        financialSummary,
        transactionsPage,
        isLoadingTransactionsPage,
        isSavingPermissions,
        dirtyRolesCount,
        historicalRevenue,
        currentUser,
        isSysAdminUser,
        isBackendConnected,
        lastSyncedAt,
        isSyncing,
        notifications: enrichedNotifications,
        unreadNotificationsCount,
        isRealtimeConnected,
        bellShakeTick,
        viewMode,
        selectedRoomId,
        selectedPolicySlug,
        adminTab,
        currentFilter,
        toasts,
        activeModal,
        modalData,
        searchParams,

        // Setters / Navigators
        setViewMode: handleSetViewMode,
        rawSetViewMode: setViewMode,
        setAdminTab,
        setCurrentFilter,
        setSearchParams,
        setActiveStaffId: handleSetActiveStaffId,

        // Actions
        addToast,
        checkPermission,
        canAccessAdminTab,
        openModal,
        closeModal,
        fetchAvailability,
        fetchFinancialSummary,
        fetchTransactionsPaged,
        fetchSagas,
        fetchAuditLogs,
        handleSearch,
        handleApplySuggestedDates,
        handleLoginSuccess,
        handleRegisterSuccess,
        handleUpdateProfileSuccess,
        handleLogout,
        handleBookRoomClick,
        handleSelectRoomDetail,
        handleCloseRoomDetail,
        handleSelectPolicy,
        handleClosePolicy,
        handleStartBookingFromDetail,
        handleSubmitBooking,
        handleRegisterWaitlist,
        handleConfirmQrPaid,
        handleCancelHeldBooking,
        handleResumeHeldBookingQr,
        handleCustomerCancelBooking,
        handleQuickCheckIn,
        handleConfirmCheckIn,
        handleCompleteCleaning,
        handleCancelBooking,
        handleOpenCheckoutModal,
        handleOpenChangeRoomModal,
        handleConfirmChangeRoom,
        handleFinalizeCheckout,
        handleSimulateSagaRollback,
        handleCreateManualTx,
        handleConfirmTransaction,
        handleCreateRoom,
        handleUpdateRoom,
        handleDeleteRoom,
        handleSaveStaff,
        handleToggleStaffStatus,
        handleDeleteStaffUser,
        handleCreateRole,
        handleDeleteRole,
        handlePermissionToggle,
        handleResetRolesMatrix,
        handleSavePermissions,
        handleResetDemoData,
        handleManualRefresh,
        handleMarkNotificationRead,
        handleMarkAllNotificationsRead,
        handleNotificationClick,
        handleTabChange,
        handleSetViewMode
    };
}
