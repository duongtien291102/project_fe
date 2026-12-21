/**
 * Quản lý đồng bộ thời gian thực (SSE + heartbeat + reconnect backoff),
 * polling dự phòng 8s khi ở Admin, resync theo focus/online/visibilitychange
 * và trạng thái thông báo (notifications) cùng lưu vết đã đọc.
 */

import { useState, useEffect, useRef } from 'react';
import { StorageService, STORAGE_KEYS } from '../models/StorageService.js';
import { ApiService } from '../models/ApiService.js';
import { formatVND } from '../models/TransactionModel.js';
import { formatDateVi } from '../utils/dateUtils.js';
import { tr } from '../i18n/localeStore.js';
import {
    SSE_AVAILABILITY_EVENTS,
    SSE_FULL_SYNC_EVENTS,
    buildPendingBookingNotif,
    buildPendingTxNotif,
    mapSseEventToNotification
} from './notificationUtils.js';

export function useRealtimeSync({
    viewMode,
    currentUser,
    currentUserRef,
    authToken,
    authTokenRef,
    adminTabRef,
    searchParamsRef,
    hasLoadedBookingsRef,
    knownBookingIdsRef,
    hasLoadedTxsRef,
    knownTxIdsRef,
    hasSeededInitialNotifsRef,
    addToast,
    fetchAvailability,
    handleTabChange,
    actionsRef
}) {
    const [notifications, setNotifications] = useState([]);
    const [readNotificationIds, setReadNotificationIds] = useState(() => {
        const stored = StorageService.get(STORAGE_KEYS.READ_NOTIFICATIONS, []);
        return Array.isArray(stored) ? stored : [];
    });
    const readNotificationIdsRef = useRef(readNotificationIds);
    const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
    const isRealtimeConnectedRef = useRef(false);
    const [bellShakeTick, setBellShakeTick] = useState(0);

    useEffect(() => {
        isRealtimeConnectedRef.current = isRealtimeConnected;
    }, [isRealtimeConnected]);

    useEffect(() => {
        readNotificationIdsRef.current = readNotificationIds;
        if (!Array.isArray(readNotificationIds) || readNotificationIds.length === 0) {
            StorageService.set(STORAGE_KEYS.READ_NOTIFICATIONS, null);
        } else {
            StorageService.set(STORAGE_KEYS.READ_NOTIFICATIONS, readNotificationIds.slice(-200));
        }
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

    const resetRealtimeState = () => {
        readNotificationIdsRef.current = [];
        setReadNotificationIds([]);
        setNotifications([]);
        isRealtimeConnectedRef.current = false;
        setIsRealtimeConnected(false);
    };

    const processSyncNotifications = ({ dbBookings, dbTransactions, notifyNewBookings, hasStaffAccess }) => {
        if (Array.isArray(dbBookings)) {
            if (notifyNewBookings && hasLoadedBookingsRef.current && hasStaffAccess) {
                const newPending = dbBookings.filter(
                    b => b && b.id && !knownBookingIdsRef.current.has(b.id) && b.status === 'Chờ check-in'
                );
                newPending.forEach(b => pushNotification(buildPendingBookingNotif(b)));
                if (newPending.length === 1) {
                    addToast(
                        tr('Có đơn đặt phòng mới!', 'New booking received!'),
                        tr(
                            `Khách ${newPending[0].customerName} vừa đặt Phòng ${newPending[0].roomId} (${newPending[0].id}).`,
                            `${newPending[0].customerName} just booked Room ${newPending[0].roomId} (${newPending[0].id}).`
                        ),
                        'info'
                    );
                } else if (newPending.length > 1) {
                    addToast(
                        tr('Có đơn đặt phòng mới!', 'New bookings received!'),
                        tr(
                            `Có ${newPending.length} đơn đặt phòng mới đang chờ check-in.`,
                            `${newPending.length} new bookings are pending check-in.`
                        ),
                        'info'
                    );
                }
            }
            knownBookingIdsRef.current = new Set(dbBookings.map(b => b.id).filter(Boolean));
            hasLoadedBookingsRef.current = true;
        }

        if (Array.isArray(dbTransactions)) {
            if (notifyNewBookings && hasLoadedTxsRef.current && hasStaffAccess) {
                const newPendingTxs = dbTransactions.filter(
                    t => t && t.id && !knownTxIdsRef.current.has(t.id) && t.status === 'Chờ xác nhận'
                );
                newPendingTxs.forEach(t => pushNotification(buildPendingTxNotif(t)));
                if (newPendingTxs.length === 1) {
                    addToast(
                        tr('Có giao dịch VietQR chờ duyệt!', 'VietQR payment awaiting approval!'),
                        tr(
                            `${newPendingTxs[0].customerName} vừa báo chuyển ${formatVND(newPendingTxs[0].amount)}.`,
                            `${newPendingTxs[0].customerName} reported transferring ${formatVND(newPendingTxs[0].amount)}.`
                        ),
                        'info'
                    );
                } else if (newPendingTxs.length > 1) {
                    addToast(
                        tr('Có giao dịch VietQR chờ duyệt!', 'VietQR payments awaiting approval!'),
                        tr(
                            `Có ${newPendingTxs.length} giao dịch VietQR mới đang chờ xác nhận.`,
                            `${newPendingTxs.length} new VietQR transfers are awaiting verification.`
                        ),
                        'info'
                    );
                }
            }
            knownTxIdsRef.current = new Set(dbTransactions.map(t => t.id).filter(Boolean));
            hasLoadedTxsRef.current = true;
        }

        if (!hasSeededInitialNotifsRef.current && hasStaffAccess && (Array.isArray(dbBookings) || Array.isArray(dbTransactions))) {
            hasSeededInitialNotifsRef.current = true;
            const initialNotifs = [];
            (dbTransactions || [])
                .filter(t => t && t.id && t.status === 'Chờ xác nhận')
                .slice(0, 15)
                .forEach(t => initialNotifs.push(buildPendingTxNotif(t)));
            (dbBookings || [])
                .filter(b => b && b.id && b.status === 'Chờ check-in')
                .slice(0, 20)
                .forEach(b => initialNotifs.push(buildPendingBookingNotif(b, { initial: true })));
            if (initialNotifs.length > 0) {
                setNotifications(prev => {
                    const existingIds = new Set(prev.map(x => x.id));
                    return [...prev, ...initialNotifs.filter(x => !existingIds.has(x.id))].slice(0, 50);
                });
            }
        }
    };

    // Tự động đồng bộ đơn đặt phòng & giao dịch mới theo thời gian thực khi ở trang quản trị
    // Polling 8s chỉ chạy như cơ chế dự phòng khi SSE chưa kết nối.
    useEffect(() => {
        if (viewMode !== 'admin' || !currentUser?.hasAdminAccess) return undefined;

        if (hasLoadedBookingsRef.current) {
            actionsRef.current.syncAtlasData?.(currentUserRef.current, authTokenRef.current, {
                notifyNewBookings: true,
                lightSync: true
            });
        }

        const intervalId = setInterval(() => {
            if ((typeof document !== 'undefined' && document.hidden) || isRealtimeConnectedRef.current) return;
            actionsRef.current.syncAtlasData?.(currentUserRef.current, authTokenRef.current, {
                notifyNewBookings: true,
                lightSync: true
            });
        }, 8000);

        const handleFocusOrVisible = () => {
            if (typeof document !== 'undefined' && document.hidden) return;
            actionsRef.current.syncAtlasData?.(currentUserRef.current, authTokenRef.current, {
                notifyNewBookings: true,
                lightSync: false
            });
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
            actionsRef.current.syncAtlasData?.(currentUserRef.current, authTokenRef.current, {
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
                    actionsRef.current.syncAtlasData?.(currentUserRef.current, authTokenRef.current, {
                        notifyNewBookings: false,
                        lightSync: false
                    });
                    if (adminTabRef.current === 'saga-monitor' && actionsRef.current.canAccessSagaMonitor?.()) {
                        actionsRef.current.fetchSagas?.();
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

                    if ((type === 'BOOKING_CREATED' || type === 'BOOKING_HELD') && d.id) {
                        knownBookingIdsRef.current.add(d.id);
                    } else if (type === 'TRANSACTION_CREATED' && d.id) {
                        knownTxIdsRef.current.add(d.id);
                    }

                    if (type === 'WAITLIST_SLOT_AVAILABLE') {
                        if (d.userId && currentUserRef.current?.id === d.userId) {
                            addToast(
                                tr('Phòng danh sách chờ đã trống!', 'Waitlisted room is now available!'),
                                tr(
                                    `Phòng ${d.roomId} (${formatDateVi(d.checkIn)} → ${formatDateVi(d.checkOut)}) đang dành ưu tiên 10 phút cho quý khách. Vui lòng đặt ngay!`,
                                    `Room ${d.roomId} (${formatDateVi(d.checkIn)} → ${formatDateVi(d.checkOut)}) is reserved with 10-minute priority for you. Book now!`
                                ),
                                'success'
                            );
                            fetchAvailability();
                        }
                    } else {
                        const mapped = mapSseEventToNotification(evt);
                        if (mapped?.notif) pushNotification(mapped.notif);
                        if (mapped?.toast) addToast(...mapped.toast);
                    }

                    if (SSE_AVAILABILITY_EVENTS.has(type)) {
                        fetchAvailability(searchParamsRef.current);
                        if (
                            (type === 'SAGA_COMPENSATED' || adminTabRef.current === 'saga-monitor') &&
                            actionsRef.current.canAccessSagaMonitor?.()
                        ) {
                            actionsRef.current.fetchSagas?.();
                        }
                    }

                    const needsFullStaffOrRoleSync = SSE_FULL_SYNC_EVENTS.has(type);
                    if (
                        (type === 'CUSTOMER_UPDATED' || type === 'BOOKING_CREATED' || type === 'BOOKING_UPDATED') &&
                        adminTabRef.current === 'customers-management'
                    ) {
                        actionsRef.current.fetchCustomers?.();
                    }
                    if (type === 'REFUND_UPDATED') {
                        actionsRef.current.fetchRefundRequests?.();
                    }
                    actionsRef.current.syncAtlasData?.(currentUserRef.current, authTokenRef.current, {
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

    return {
        notifications: enrichedNotifications,
        unreadNotificationsCount,
        isRealtimeConnected,
        bellShakeTick,
        handleMarkAllNotificationsRead,
        handleNotificationClick,
        // Internal-only (not exposed by useHotelController facade)
        pushNotification,
        setNotifications,
        resetRealtimeState,
        processSyncNotifications
    };
}
