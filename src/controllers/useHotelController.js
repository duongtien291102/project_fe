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
        avatar: authData.avatar || (displayName ? displayName.charAt(0).toUpperCase() : 'U'),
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
    'financial-ledger': 'Sổ Quỹ Thu Chi & Giao Dịch Tiền Tệ (VietQR, Tiền Mặt, Thẻ)',
    'users-management': 'Quản Trị Viên & Danh Sách Nhân Sự Nội Bộ',
    'permissions-config': 'Cấu Hình Ma Trận Phân Quyền Vai Trò'
};

export function useHotelController() {
    // -------------------------------------------------------------
    // Global Models State (100% Real Data from Backend & MongoDB Atlas)
    // -------------------------------------------------------------
    const [rooms, setRooms] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [staffUsers, setStaffUsers] = useState([]);
    const [rolesConfig, setRolesConfig] = useState([]);
    const [activeStaffId, setActiveStaffId] = useState(() => StorageService.get(STORAGE_KEYS.ACTIVE_STAFF_ID, ''));
    const [transactions, setTransactions] = useState([]);
    const [historicalRevenue, setHistoricalRevenue] = useState(() => generateDefaultHistoricalRevenue());
    const [authToken, setAuthToken] = useState(() => StorageService.get(STORAGE_KEYS.AUTH_TOKEN, null));
    const [currentUser, setCurrentUser] = useState(() => {
        const token = StorageService.get(STORAGE_KEYS.AUTH_TOKEN, null);
        if (!token) return null;
        const u = StorageService.get(STORAGE_KEYS.USER, null);
        if (u) {
            if (u.role === 'customer' || u.role === 'user') {
                return {
                    ...u,
                    role: 'customer',
                    hasAdminAccess: false
                };
            }
            if (u.role === 'staff' || u.role === 'admin' || u.hasAdminAccess === true) {
                return {
                    ...u,
                    role: 'staff',
                    hasAdminAccess: true
                };
            }
        }
        return u;
    });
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
    const [notifications, setNotifications] = useState([]);
    const [readNotificationIds, setReadNotificationIds] = useState(() => StorageService.get(STORAGE_KEYS.READ_NOTIFICATIONS, []));
    const readNotificationIdsRef = useRef(readNotificationIds);
    const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
    const [bellShakeTick, setBellShakeTick] = useState(0);

    useEffect(() => { currentUserRef.current = currentUser; }, [currentUser]);
    useEffect(() => { authTokenRef.current = authToken; }, [authToken]);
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
            const token = tokenOverride || StorageService.get(STORAGE_KEYS.AUTH_TOKEN, null);
            const dbRoomsPromise = ApiService.getRooms();

            if (!token) {
                const dbRooms = await dbRoomsPromise;
                if (Array.isArray(dbRooms)) {
                    setRooms(dbRooms);
                    setIsBackendConnected(true);
                    setLastSyncedAt(new Date());
                }
                setBookings([]);
                setTransactions([]);
                setStaffUsers([]);
                setRolesConfig([]);
                return;
            }

            let effectiveUser = knownUser;
            if (!effectiveUser) {
                const meRes = await ApiService.getMe(token);
                if (meRes) {
                    if (meRes.ok && meRes.data) {
                        effectiveUser = normalizeAuthUser(meRes.data);
                        setCurrentUser(effectiveUser);
                        if (effectiveUser?.hasAdminAccess && effectiveUser.id) {
                            setActiveStaffId(prev => (checkIsSysAdmin(effectiveUser) && prev) ? prev : effectiveUser.id);
                        }
                    } else if (meRes.status === 401 || meRes.status === 403) {
                        setAuthToken(null);
                        StorageService.set(STORAGE_KEYS.AUTH_TOKEN, null);
                        setCurrentUser(null);
                        setBookings([]);
                        setTransactions([]);
                        setStaffUsers([]);
                        setRolesConfig([]);
                        setViewMode('landing');
                        const dbRooms = await dbRoomsPromise;
                        if (Array.isArray(dbRooms)) setRooms(dbRooms);
                        return;
                    }
                }
            }

            const hasStaffAccess = Boolean(effectiveUser?.hasAdminAccess);
            const [dbRooms, dbBookings, dbRoles, dbTransactions, dbStaff] = await Promise.all([
                dbRoomsPromise,
                ApiService.getBookings().catch(() => null),
                lightSync ? Promise.resolve(null) : ApiService.getRoles().catch(() => null),
                hasStaffAccess ? ApiService.getTransactions().catch(() => null) : Promise.resolve([]),
                (hasStaffAccess && !lightSync) ? ApiService.getStaff().catch(() => null) : Promise.resolve(null)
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
            if (Array.isArray(dbRoles)) setRolesConfig(dedupeRoles(dbRoles));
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

            if (dbRooms || dbBookings || dbTransactions || dbStaff || dbRoles) {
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
    const [viewMode, setViewMode] = useState(() => {
        const token = StorageService.get(STORAGE_KEYS.AUTH_TOKEN, null);
        const u = token ? StorageService.get(STORAGE_KEYS.USER, null) : null;
        if (u) {
            const isCustomer = u.role === 'customer' || u.role === 'user';
            if (!isCustomer && (u.role === 'staff' || u.role === 'admin' || u.hasAdminAccess === true)) {
                return 'admin';
            }
        }
        return 'landing';
    });
    const [adminTab, setAdminTab] = useState('dashboard');
    const [currentFilter, setCurrentFilter] = useState('ALL');
    const [toasts, setToasts] = useState([]);

    // Tự động đồng bộ đơn đặt phòng & giao dịch mới theo thời gian thực khi ở trang quản trị
    useEffect(() => {
        if (viewMode !== 'admin' || !currentUser?.hasAdminAccess || !authToken) return;

        if (hasLoadedBookingsRef.current) {
            syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: true });
        }

        const intervalId = setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return;
            syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: true });
        }, 8000);

        const handleFocusOrVisible = () => {
            if (typeof document !== 'undefined' && document.hidden) return;
            syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: true });
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('focus', handleFocusOrVisible);
        }
        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', handleFocusOrVisible);
        }

        return () => {
            clearInterval(intervalId);
            if (typeof window !== 'undefined') {
                window.removeEventListener('focus', handleFocusOrVisible);
            }
            if (typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', handleFocusOrVisible);
            }
        };
    }, [viewMode, currentUser?.hasAdminAccess, authToken]);

    // Kết nối SSE realtime nhận thông báo tức thì từ Backend khi có đơn/giao dịch mới
    useEffect(() => {
        if (viewMode !== 'admin' || !currentUser?.hasAdminAccess || !authToken) {
            setIsRealtimeConnected(false);
            return;
        }

        let cancelled = false;
        let reconnectTimer = null;
        let activeAbort = null;

        const connectSse = () => {
            if (cancelled) return;
            activeAbort = new AbortController();
            ApiService.subscribeNotifications(authTokenRef.current || authToken, {
                signal: activeAbort.signal,
                onOpen: () => {
                    if (!cancelled) setIsRealtimeConnected(true);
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
                    }

                    syncAtlasData(currentUserRef.current, authTokenRef.current, {
                        notifyNewBookings: false,
                        lightSync: true,
                        forceFollowUp: true
                    });
                },
                onError: () => {
                    if (cancelled) return;
                    setIsRealtimeConnected(false);
                    clearTimeout(reconnectTimer);
                    reconnectTimer = setTimeout(connectSse, 3500);
                }
            });
        };

        connectSse();

        return () => {
            cancelled = true;
            clearTimeout(reconnectTimer);
            if (activeAbort) activeAbort.abort();
            setIsRealtimeConnected(false);
        };
    }, [viewMode, currentUser?.hasAdminAccess, authToken]);

    // -------------------------------------------------------------
    // Modal Interaction State
    // -------------------------------------------------------------
    const [activeModal, setActiveModal] = useState(null);
    const [modalData, setModalData] = useState(null);
    const [pendingBookingPayment, setPendingBookingPayment] = useState(null);

    // -------------------------------------------------------------
    // Search Filter State (Landing Hero)
    // -------------------------------------------------------------
    const todayStr = new Date().toISOString().split('T')[0];
    const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const [searchParams, setSearchParams] = useState({
        checkIn: todayStr,
        checkOut: tomorrowStr,
        roomType: 'ALL',
        guests: '2'
    });

    // -------------------------------------------------------------
    // Sync auth session & active role with LocalStorage via StorageService
    // -------------------------------------------------------------
    useEffect(() => { StorageService.set(STORAGE_KEYS.ACTIVE_STAFF_ID, activeStaffId); }, [activeStaffId]);
    useEffect(() => { StorageService.set(STORAGE_KEYS.USER, currentUser); }, [currentUser]);
    useEffect(() => { StorageService.set(STORAGE_KEYS.AUTH_TOKEN, authToken); }, [authToken]);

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
    // Business Logic: Search
    // -------------------------------------------------------------
    const handleSearch = () => {
        if (searchParams.checkIn && searchParams.checkOut && searchParams.checkIn >= searchParams.checkOut) {
            addToast('Ngày không hợp lệ', 'Ngày trả phòng phải sau ngày nhận phòng.', 'danger');
            return;
        }

        if (searchParams.roomType !== 'ALL') {
            setCurrentFilter(searchParams.roomType);
        } else {
            setCurrentFilter('ALL');
        }

        const roomSection = document.getElementById('rooms');
        if (roomSection) roomSection.scrollIntoView({ behavior: 'smooth' });
        addToast('Tìm kiếm thành công', 'Đã cập nhật danh sách các phòng khả dụng.', 'info');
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
        setAuthToken(res.data.token);
        StorageService.set(STORAGE_KEYS.AUTH_TOKEN, res.data.token);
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
        setAuthToken(res.data.token);
        StorageService.set(STORAGE_KEYS.AUTH_TOKEN, res.data.token);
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
        setAuthToken(null);
        StorageService.set(STORAGE_KEYS.AUTH_TOKEN, null);
        StorageService.set(STORAGE_KEYS.ACTIVE_STAFF_ID, '');
        setCurrentUser(null);
        setActiveStaffId('');
        setBookings([]);
        setTransactions([]);
        setStaffUsers([]);
        setRolesConfig([]);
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
    // Business Logic: Booking & Payments
    // -------------------------------------------------------------
    const handleBookRoomClick = room => {
        if (!currentUser) {
            addToast('Yêu cầu đăng nhập', 'Vui lòng đăng nhập hoặc đăng ký kèm CCCD để đặt phòng.', 'info');
            openModal('auth');
            return;
        }

        if (room.status !== 'Trống') {
            addToast('Thông báo', 'Phòng này hiện không còn khả dụng.', 'danger');
            return;
        }

        openModal('booking', { room });
    };

    const handleSubmitBooking = async bookingPayload => {
        const {
            room, customerName, phone, cccd, dob,
            cccdDate, cccdPlace, cccdFront, cccdBack,
            checkIn, checkOut, nights, addons,
            grandTotal, depositNeeded, paymentMethod, isWalkIn
        } = bookingPayload;
        const bookingId = generateUniqueId('BK');
        const bookingStatus = isWalkIn ? 'Đã check-in' : 'Chờ check-in';
        const isPendingOnlineVietQR = paymentMethod === 'VietQR' && !isWalkIn && !currentUser?.hasAdminAccess;
        const paidAmount = ((paymentMethod === 'Tiền mặt' && !isWalkIn) || isPendingOnlineVietQR) ? 0 : depositNeeded;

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
            addons,
            minibar: 0,
            totalAmount: grandTotal,
            depositAmount: depositNeeded,
            depositMethod: paymentMethod,
            paidAmount,
            remainingAmount: grandTotal - paidAmount,
            status: bookingStatus,
            createdAt: new Date().toISOString().split('T')[0]
        };

        if (paymentMethod === 'VietQR' && depositNeeded > 0 && !isWalkIn) {
            setPendingBookingPayment(newBooking);
            closeModal();
            openModal('qrPayment', {
                amount: depositNeeded,
                bookingId,
                customerName
            });
        } else {
            await finalizeBooking(newBooking);
            if (isWalkIn && depositNeeded > 0) {
                const newTx = {
                    id: generateUniqueId('TX'),
                    bookingId,
                    customerName,
                    type: `Thu cọc trực tiếp phòng ${room.id}`,
                    method: paymentMethod,
                    amount: depositNeeded,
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
        }
    };

    const handleConfirmQrPaid = async () => {
        if (!pendingBookingPayment) return;

        const savedBooking = await finalizeBooking(pendingBookingPayment);
        const targetBookingId = savedBooking?.id || pendingBookingPayment.id;
        const newTx = {
            id: generateUniqueId('TX'),
            bookingId: targetBookingId,
            customerName: pendingBookingPayment.customerName,
            type: `Đặt cọc phòng (${formatVND(pendingBookingPayment.depositAmount)})`,
            method: 'VietQR',
            amount: pendingBookingPayment.depositAmount,
            date: new Date().toLocaleString('vi-VN'),
            staff: 'Cổng Online VietQR',
            year: new Date().getFullYear(),
            month: new Date().getMonth() + 1,
            status: 'Chờ xác nhận'
        };

        setTransactions(prev => [newTx, ...prev]);
        setPendingBookingPayment(null);
        closeModal();
        addToast(
            'Đặt phòng thành công!',
            `Đã ghi nhận thông báo chuyển khoản ${formatVND(pendingBookingPayment.depositAmount)} qua VietQR (đang chờ lễ tân xác nhận).`,
            'info'
        );

        try {
            await ApiService.createTransaction(newTx);
        } catch (err) {
            console.warn('[useHotelController] Lỗi ghi tx lên Atlas:', err);
        }
    };

    const finalizeBooking = async booking => {
        const nextRoomStatus = booking.status === 'Đã check-in' ? 'Đang thuê' : 'Đã đặt';
        if (booking.id) knownBookingIdsRef.current.add(booking.id);
        setBookings(prev => [booking, ...prev]);
        setRooms(prev =>
            prev.map(r => (r.id === booking.roomId ? { ...r, status: nextRoomStatus, currentGuest: booking.customerName } : r))
        );

        let persisted = booking;
        try {
            const saved = await ApiService.createBooking(booking);
            if (saved && saved.id) {
                persisted = saved;
                knownBookingIdsRef.current.add(saved.id);
                setBookings(prev => [saved, ...prev.filter(b => b.id !== booking.id && b.id !== saved.id)]);
            }
        } catch (err) {
            console.warn('[useHotelController] Lỗi ghi booking lên Atlas:', err);
        }

        addToast(
            persisted.status === 'Đã check-in' ? 'Check-in hoàn tất!' : 'Đặt phòng thành công!',
            `Mã đơn: ${persisted.id}. Định danh CCCD đã hoàn tất.`,
            'success'
        );
        return persisted;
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

    const handleConfirmCheckIn = async roomId => {
        setRooms(prev =>
            prev.map(r => (r.id === roomId ? { ...r, status: 'Đang thuê' } : r))
        );
        const targetBooking = bookings.find(b => b.roomId === roomId && b.status === 'Chờ check-in');
        setBookings(prev =>
            prev.map(b => (b.roomId === roomId && b.status === 'Chờ check-in' ? { ...b, status: 'Đã check-in' } : b))
        );
        addToast('Check-in thành công', `Đã giao chìa khóa phòng ${roomId} cho khách.`, 'success');

        if (targetBooking) {
            try {
                await ApiService.updateBookingStatus(targetBooking.id, 'Đã check-in');
            } catch (err) {
                console.warn('[useHotelController] Lỗi cập nhật check-in:', err);
            }
        }
    };

    const handleCompleteCleaning = async roomId => {
        setRooms(prev =>
            prev.map(r => (r.id === roomId ? { ...r, status: 'Trống', currentGuest: null } : r))
        );
        addToast('Hoàn tất dọn phòng', `Phòng ${roomId} đã sạch sẽ và sẵn sàng đón khách mới!`, 'info');
        const targetRoom = rooms.find(r => r.id === roomId);
        if (targetRoom) {
            try {
                await ApiService.saveRoom({ ...targetRoom, status: 'Trống', currentGuest: null });
            } catch (err) {
                console.warn('[useHotelController] Lỗi cập nhật trạng thái phòng:', err);
            }
        }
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
        addToast('Đã hủy đơn', `Đơn ${bookingId} đã được hủy bỏ và mở lại phòng trống.`, 'info');

        try {
            await ApiService.updateBookingStatus(bookingId, 'Đã hủy');
        } catch (err) {
            console.warn('[useHotelController] Lỗi hủy đơn trên Atlas:', err);
        }
    };

    const handleOpenCheckoutModal = roomId => {
        const room = rooms.find(r => r.id === roomId);
        if (!room) return;
        const booking = bookings.find(b => b.roomId === roomId && b.status === 'Đã check-in') ||
                        bookings.find(b => b.roomId === roomId);
        openModal('checkout', { room, booking });
    };

    const handleFinalizeCheckout = async ({ room, booking, remaining, method }) => {
        setRooms(prev =>
            prev.map(r => (r.id === room.id ? { ...r, status: 'Đang dọn', currentGuest: null } : r))
        );

        if (booking) {
            setBookings(prev =>
                prev.map(b =>
                    b.id === booking.id
                        ? { ...b, status: 'Đã hoàn thành', paidAmount: b.totalAmount, remainingAmount: 0 }
                        : b
                )
            );
        }

        let newTx = null;
        if (remaining > 0) {
            newTx = {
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
            setTransactions(prev => [newTx, ...prev]);
        }

        closeModal();
        addToast('Quyết toán hoàn tất!', `Phòng ${room.id} đã thu đủ tiền qua ${method} và chuyển sang buồng phòng dọn dẹp.`, 'success');

        try {
            if (booking) {
                await ApiService.updateBookingStatus(booking.id, 'Đã hoàn thành', booking.totalAmount, 0);
            }
            await ApiService.saveRoom({ ...room, status: 'Đang dọn', currentGuest: null });
            if (newTx) {
                await ApiService.createTransaction(newTx);
            }
        } catch (err) {
            console.warn('[useHotelController] Lỗi cập nhật checkout lên Atlas:', err);
        }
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
        addToast(
            'Đã xác nhận nhận tiền cọc',
            'Giao dịch VietQR đã được duyệt và trừ vào số tiền còn lại của đơn đặt phòng.',
            'success'
        );
    };

    // -------------------------------------------------------------
    // Business Logic: Room Creation
    // -------------------------------------------------------------
    const handleCreateRoom = async roomPayload => {
        if (rooms.some(r => r.id === roomPayload.id)) {
            addToast('Lỗi số phòng', `Phòng số ${roomPayload.id} đã tồn tại trong hệ thống.`, 'danger');
            return;
        }

        const newRoom = createRoomInstance(roomPayload);
        setRooms(prev => [...prev, newRoom]);
        closeModal();
        addToast('Thêm phòng thành công', `Đã kích hoạt phòng ${roomPayload.id} trên toàn hệ thống.`, 'success');

        try {
            await ApiService.saveRoom(newRoom);
        } catch (err) {
            console.warn('[useHotelController] Lỗi lưu room lên Atlas:', err);
        }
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
                    setAuthToken(null);
                    StorageService.set(STORAGE_KEYS.AUTH_TOKEN, null);
                    setCurrentUser(null);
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
        }
        setViewMode(mode);
    };

    // -------------------------------------------------------------
    // Business Logic: Roles & Permissions Matrix
    // -------------------------------------------------------------
    const handleCreateRole = rolePayload => {
        const normalizedId = normalizeRoleId(rolePayload.id);
        if (!normalizedId) {
            addToast('Lỗi mã vai trò', 'Mã vai trò không hợp lệ. Vui lòng nhập chữ cái hoặc số không dấu.', 'danger');
            return;
        }
        if (rolesConfig.some(r => normalizeRoleId(r.id) === normalizedId)) {
            addToast('Lỗi mã vai trò', `Mã vai trò '${normalizedId}' đã tồn tại trong hệ thống.`, 'danger');
            return;
        }

        const newRole = {
            id: normalizedId,
            name: rolePayload.name,
            badgeColor: rolePayload.badgeColor,
            description: rolePayload.description,
            permissions: { view_kpi: true, manage_rooms: false, manage_bookings: true }
        };

        setRolesConfig(prev => dedupeRoles([...prev, newRole]));
        ApiService.updateRole(newRole.id, newRole);
        closeModal();
        addToast('Tạo vai trò mới', `Đã thêm vai trò '${rolePayload.name}' (${normalizedId}) vào ma trận quyền hạn.`, 'success');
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
                    setRolesConfig(dedupeRoles(dbRoles));
                    addToast('Đã đồng bộ', 'Ma trận quyền đã được tải mới nhất từ MongoDB Atlas.', 'info');
                }
            } catch (err) {
                console.error('Lỗi tải roles:', err);
            }
        }
    };

    const handleSavePermissions = () => {
        rolesConfig.forEach(r => {
            ApiService.updateRole(r.id, r);
        });
        addToast('Cấu hình thành công', 'Ma trận quyền hạn đã lưu an toàn vào cơ sở dữ liệu MongoDB Atlas.', 'success');
    };

    // -------------------------------------------------------------
    // Business Logic: System Reset / Sync
    // -------------------------------------------------------------
    const handleResetDemoData = async () => {
        if (confirm('Tải lại và đồng bộ toàn bộ dữ liệu mới nhất trực tiếp từ cơ sở dữ liệu MongoDB Atlas?')) {
            await syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: false });
            addToast('Đồng bộ thành công', 'Đã tải toàn bộ dữ liệu thời gian thực từ MongoDB Atlas!', 'success');
        }
    };

    const handleManualRefresh = async () => {
        await syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: false });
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
            case 'financial-ledger':
                return checkPermission('manage_finances');
            case 'users-management':
                return checkPermission('view_staff') || checkPermission('manage_staff');
            case 'permissions-config':
                return checkPermission('config_permissions');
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
                'financial-ledger',
                'users-management',
                'permissions-config'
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
        if (['dashboard', 'rooms-management', 'bookings-management', 'financial-ledger'].includes(tabId)) {
            syncAtlasData(currentUserRef.current, authTokenRef.current, { notifyNewBookings: true, lightSync: true });
        }
    };

    return {
        // State
        rooms,
        bookings,
        staffUsers,
        rolesConfig,
        activeStaffId,
        transactions,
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
        openModal,
        closeModal,
        handleSearch,
        handleLoginSuccess,
        handleRegisterSuccess,
        handleUpdateProfileSuccess,
        handleLogout,
        handleBookRoomClick,
        handleSubmitBooking,
        handleConfirmQrPaid,
        handleQuickCheckIn,
        handleConfirmCheckIn,
        handleCompleteCleaning,
        handleCancelBooking,
        handleOpenCheckoutModal,
        handleFinalizeCheckout,
        handleCreateManualTx,
        handleConfirmTransaction,
        handleCreateRoom,
        handleSaveStaff,
        handleToggleStaffStatus,
        handleDeleteStaffUser,
        handleCreateRole,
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
