/**
 * Quản lý xác thực đa tab (BroadcastChannel + localStorage fallback),
 * xử lý HTTP 401 toàn cục, đăng nhập / đăng ký / đăng xuất và cập nhật hồ sơ.
 */

import { useEffect, useRef } from 'react';
import { StorageService, STORAGE_KEYS, SESSION_STORAGE_KEYS } from '../models/StorageService.js';
import { ApiService } from '../models/ApiService.js';
import { formatCustomerGreeting } from '../utils/displayLabels.js';
import { tr } from '../i18n/localeStore.js';
import { translateRoleNameEn } from '../i18n/domainTranslations.js';
import {
    AUTH_SYNC_CHANNEL,
    AUTH_SYNC_STORAGE_KEY,
    SESSION_HINT_KEY,
    VALID_ADMIN_TABS,
    buildAdminHash,
    generateUniqueId,
    getCleanLandingUrl,
    normalizeAuthUser,
    parseAdminTabFromHash
} from './controllerUtils.js';

export function useAuthController({
    authTokenRef,
    setAuthToken,
    currentUserRef,
    setCurrentUser,
    setActiveStaffId,
    authResolvedRef,
    markAuthResolved,
    activeModalRef,
    adminTabRef,
    setViewMode,
    setAdminTab,
    setSelectedRoomId,
    setSelectedPolicySlug,
    setLastSyncedAt,
    resetScopedUserData,
    resetRealtimeState,
    openModal,
    closeModal,
    addToast,
    actionsRef
}) {
    const tabIdRef = useRef(generateUniqueId('TAB'));
    const authSyncChannelRef = useRef(null);
    const processedSyncEventsRef = useRef(new Set());
    const lastUnauthorizedAtRef = useRef(0);

    const resolveAuth = () => {
        if (typeof markAuthResolved === 'function') {
            markAuthResolved();
        } else {
            authResolvedRef.current = true;
        }
    };

    const clearLocalAuthState = () => {
        currentUserRef.current = null;
        authTokenRef.current = null;
        setAuthToken(null);
        StorageService.set(SESSION_HINT_KEY, null);
        StorageService.set(STORAGE_KEYS.ACTIVE_STAFF_ID, null);
        StorageService.set(STORAGE_KEYS.READ_NOTIFICATIONS, null);
        try {
            if (typeof window !== 'undefined' && window.sessionStorage) {
                window.sessionStorage.removeItem(SESSION_STORAGE_KEYS.ROOM_DETAIL_SELECTION);
            }
        } catch {
            // Ignore sessionStorage access errors
        }
        resetRealtimeState();
        setCurrentUser(null);
        setActiveStaffId('');
        resetScopedUserData({ includeRoomsAndDialog: true });
        setLastSyncedAt(null);
        setSelectedRoomId(null);
        setSelectedPolicySlug(null);
        setViewMode('landing');
        if (typeof window !== 'undefined' && parseAdminTabFromHash()) {
            window.history.replaceState(null, '', getCleanLandingUrl());
        }
    };

    const broadcastAuthEvent = (type, extra = {}) => {
        const payload = {
            eventId: generateUniqueId('EVT'),
            type,
            senderId: tabIdRef.current,
            ts: Date.now(),
            ...extra
        };
        try {
            authSyncChannelRef.current?.postMessage(payload);
        } catch {
            // Ignore BroadcastChannel post errors
        }
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                window.localStorage.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify(payload));
            }
        } catch {
            // Ignore storage quota/access errors
        }
    };

    // Đồng bộ trạng thái đăng xuất / đăng nhập / cập nhật hồ sơ giữa các tab trình duyệt
    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const handleAuthSyncPayload = async payload => {
            if (!payload || typeof payload !== 'object') return;
            if (!payload.type || payload.senderId === tabIdRef.current) return;
            if (payload.eventId) {
                if (processedSyncEventsRef.current.has(payload.eventId)) return;
                processedSyncEventsRef.current.add(payload.eventId);
                if (processedSyncEventsRef.current.size > 100) {
                    const first = processedSyncEventsRef.current.values().next().value;
                    processedSyncEventsRef.current.delete(first);
                }
            }

            if (payload.type === 'LOGOUT') {
                const wasLoggedIn = Boolean(currentUserRef.current);
                clearLocalAuthState();
                closeModal();
                if (wasLoggedIn) {
                    addToast(
                        tr('Đã đăng xuất', 'Signed out'),
                        tr('Tài khoản đã được đăng xuất ở tab khác.', 'Your account was signed out in another tab.'),
                        'info'
                    );
                }
                return;
            }

            if (payload.type === 'LOGIN') {
                // Xóa authToken cũ trong RAM để dùng chung HttpOnly cookie mới từ trình duyệt
                authTokenRef.current = null;
                setAuthToken(null);
                const meRes = await ApiService.getMe(null, { skipUnauthorized: true });
                if (meRes?.ok && meRes.data) {
                    const prevUser = currentUserRef.current;
                    const nextUser = normalizeAuthUser(meRes.data);
                    StorageService.set(SESSION_HINT_KEY, true);
                    currentUserRef.current = nextUser;
                    setCurrentUser(nextUser);
                    resolveAuth();

                    if (prevUser && prevUser.id !== nextUser.id) {
                        resetScopedUserData({ includeRoomsAndDialog: false });
                        closeModal();
                        setActiveStaffId(nextUser.hasAdminAccess ? nextUser.id : '');
                        setViewMode(nextUser.hasAdminAccess ? 'admin' : 'landing');
                        if (nextUser.hasAdminAccess) {
                            const targetHash = buildAdminHash(adminTabRef.current);
                            if (!parseAdminTabFromHash()) {
                                window.history.replaceState(null, '', targetHash);
                            }
                        } else if (parseAdminTabFromHash()) {
                            window.history.replaceState(null, '', getCleanLandingUrl());
                        }
                        addToast(
                            tr('Tài khoản đã thay đổi', 'Account switched'),
                            tr('Đã đồng bộ phiên đăng nhập mới từ tab khác.', 'Synced new session from another tab.'),
                            'info'
                        );
                    } else if (!prevUser) {
                        if (activeModalRef.current === 'auth') {
                            closeModal();
                        }
                        if (nextUser.hasAdminAccess && nextUser.id) {
                            setActiveStaffId(nextUser.id);
                            setViewMode('admin');
                            if (!parseAdminTabFromHash()) {
                                window.history.replaceState(null, '', buildAdminHash(adminTabRef.current));
                            }
                        } else {
                            setActiveStaffId('');
                            setViewMode('landing');
                            if (parseAdminTabFromHash()) {
                                window.history.replaceState(null, '', getCleanLandingUrl());
                            }
                        }
                        addToast(
                            tr('Đã đồng bộ đăng nhập', 'Session synced'),
                            `${formatCustomerGreeting(nextUser)}.`,
                            'info'
                        );
                    }

                    await actionsRef.current.syncAtlasData?.(nextUser, null, {
                        notifyNewBookings: false,
                        lightSync: false
                    });
                } else if (meRes?.status === 401) {
                    clearLocalAuthState();
                }
                return;
            }

            if (payload.type === 'PROFILE_UPDATED') {
                const meRes = await ApiService.getMe(null, { skipUnauthorized: true });
                if (meRes?.ok && meRes.data) {
                    const freshUser = normalizeAuthUser(meRes.data);
                    setCurrentUser(freshUser);
                }
            }
        };

        let channel = null;
        if (typeof window.BroadcastChannel === 'function') {
            try {
                channel = new window.BroadcastChannel(AUTH_SYNC_CHANNEL);
                authSyncChannelRef.current = channel;
                channel.onmessage = event => {
                    handleAuthSyncPayload(event?.data);
                };
            } catch {
                channel = null;
                authSyncChannelRef.current = null;
            }
        }

        const onStorage = event => {
            if (event.key !== AUTH_SYNC_STORAGE_KEY || !event.newValue) return;
            try {
                const parsed = JSON.parse(event.newValue);
                handleAuthSyncPayload(parsed);
            } catch {
                // Ignore malformed storage payload
            }
        };
        window.addEventListener('storage', onStorage);

        return () => {
            window.removeEventListener('storage', onStorage);
            if (channel) {
                try {
                    channel.close();
                } catch {
                    // Ignore close errors
                }
                if (authSyncChannelRef.current === channel) {
                    authSyncChannelRef.current = null;
                }
            }
        };
    }, []);

    // Xử lý HTTP 401 toàn cục: xóa phiên cục bộ, quay về Landing, thông báo hết phiên và mở AuthModal
    useEffect(() => {
        const unsubscribe = ApiService.onUnauthorized(() => {
            if (!currentUserRef.current) return;
            const now = Date.now();
            if (now - lastUnauthorizedAtRef.current < 1500) return;
            lastUnauthorizedAtRef.current = now;

            clearLocalAuthState();
            openModal('auth');
            addToast(
                tr('Phiên đăng nhập đã hết hạn', 'Session expired'),
                tr('Vui lòng đăng nhập lại để tiếp tục sử dụng.', 'Please sign in again to continue.'),
                'warning'
            );
            broadcastAuthEvent('LOGOUT', { reason: 'unauthorized' });
        });
        return unsubscribe;
    }, []);

    const handleLoginSuccess = async ({ username, password }) => {
        if (!username || !username.trim() || !password) {
            addToast(
                tr('Lỗi đăng nhập', 'Sign-in error'),
                tr('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.', 'Please enter both username and password.'),
                'danger'
            );
            return;
        }

        const res = await ApiService.login(username.trim(), password);
        if (!res.ok || !res.data || !res.data.token) {
            addToast(
                tr('Đăng nhập thất bại', 'Sign-in failed'),
                res.message || tr('Tài khoản hoặc mật khẩu không chính xác.', 'Invalid username or password.'),
                'danger'
            );
            return;
        }

        const userObj = normalizeAuthUser(res.data);
        resolveAuth();
        StorageService.set(SESSION_HINT_KEY, true);
        setAuthToken(res.data.token);
        setCurrentUser(userObj);
        closeModal();

        if (userObj.hasAdminAccess) {
            const targetTab = VALID_ADMIN_TABS.has(adminTabRef.current) ? adminTabRef.current : 'dashboard';
            setActiveStaffId(userObj.id);
            setSelectedRoomId(null);
            setSelectedPolicySlug(null);
            setAdminTab(targetTab);
            setViewMode('admin');
            if (typeof window !== 'undefined') {
                const targetHash = buildAdminHash(targetTab);
                if (window.location.hash !== targetHash) {
                    window.history.pushState(null, '', targetHash);
                }
            }
            addToast(
                tr('Đăng nhập Quản Trị thành công', 'Admin sign-in successful'),
                tr(
                    `Chào mừng ${userObj.roleName || 'Quản lý'} ${userObj.name} vào hệ thống quản trị.`,
                    `Welcome ${translateRoleNameEn(userObj.roleId || userObj.roleName)} ${userObj.name} to the admin portal.`
                )
            );
        } else {
            setActiveStaffId('');
            setViewMode('landing');
            if (typeof window !== 'undefined' && parseAdminTabFromHash()) {
                window.history.replaceState(null, '', getCleanLandingUrl());
            }
            addToast(
                tr('Đăng nhập thành công', 'Signed in'),
                userObj.isReturningLogin
                    ? tr(
                          `Chào mừng trở lại, ${userObj.name}. Rất vui được đón tiếp quý khách tại Grand Hotel.`,
                          `Welcome back, ${userObj.name}. We are delighted to host you at Grand Hotel.`
                      )
                    : tr(
                          `Xin chào, ${userObj.name}. Chào mừng quý khách đến với Grand Hotel.`,
                          `Hello, ${userObj.name}. Welcome to Grand Hotel.`
                      )
            );
        }
        broadcastAuthEvent('LOGIN', { userId: userObj.id, username: userObj.username });
        await actionsRef.current.syncAtlasData?.(userObj, res.data.token);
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
            addToast(
                tr('Đăng ký thất bại', 'Registration failed'),
                res.message || tr('Không thể đăng ký tài khoản trên máy chủ.', 'Could not register account on server.'),
                'danger'
            );
            return;
        }

        const userObj = normalizeAuthUser(res.data);
        StorageService.set(SESSION_HINT_KEY, true);
        resolveAuth();
        setAuthToken(res.data.token);
        setCurrentUser(userObj);
        setActiveStaffId('');
        closeModal();
        setViewMode('landing');
        broadcastAuthEvent('LOGIN', { userId: userObj.id, username: userObj.username });
        addToast(
            tr('Đăng ký & Định danh CCCD hoàn tất!', 'Registration & ID profile complete!'),
            tr(
                `Hồ sơ căn cước của ${userObj.name} đã được kích hoạt trên hệ thống.`,
                `${userObj.name}'s identity profile has been activated.`
            ),
            'success'
        );
        await actionsRef.current.syncAtlasData?.(userObj, res.data.token);
    };

    const refreshCurrentUserProfile = async () => {
        const meRes = await ApiService.getMe(authTokenRef.current);
        if (meRes?.ok && meRes.data) {
            const freshUser = normalizeAuthUser(meRes.data);
            setCurrentUser(freshUser);
            return { ok: true, status: meRes.status || 200, data: freshUser };
        }
        return {
            ok: false,
            status: meRes?.status || 0,
            data: null,
            message: meRes?.message || tr('Không thể tải thông tin hồ sơ mới nhất.', 'Could not fetch the latest profile.')
        };
    };

    const handleUpdateProfileSuccess = async updatedUser => {
        const res = await ApiService.updateProfile(authTokenRef.current, {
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
            avatar: updatedUser.avatar,
            profileVersion: updatedUser.profileVersion
        });

        if (!res.ok || !res.data) {
            if (res.status === 409) {
                const conflictMsg =
                    res.message ||
                    tr(
                        'Hồ sơ đã được cập nhật ở tab/thiết bị khác. Vui lòng tải lại trước khi lưu.',
                        'Profile was updated in another tab or device. Please reload before saving.'
                    );
                addToast(tr('Xung đột cập nhật hồ sơ', 'Profile update conflict'), conflictMsg, 'warning');
                return { ok: false, status: 409, message: conflictMsg };
            }
            if (res.status !== 401) {
                addToast(
                    tr('Cập nhật thất bại', 'Update failed'),
                    res.message || tr('Không thể lưu thay đổi hồ sơ lên cơ sở dữ liệu.', 'Could not save profile changes.'),
                    'danger'
                );
            }
            return { ok: false, status: res.status || 0, message: res.message };
        }

        const userObj = normalizeAuthUser(res.data);
        setCurrentUser(userObj);
        broadcastAuthEvent('PROFILE_UPDATED', { userId: userObj.id, profileVersion: userObj.profileVersion });
        closeModal();
        addToast(
            tr('Cập nhật hồ sơ thành công', 'Profile updated'),
            tr(
                'Thông tin cá nhân và ảnh CCCD đã được lưu trữ lên cơ sở dữ liệu.',
                'Personal information and ID photos have been saved.'
            ),
            'success'
        );
        return { ok: true, status: 200, data: userObj };
    };

    const handleLogout = () => {
        clearLocalAuthState();
        closeModal();
        ApiService.logout();
        broadcastAuthEvent('LOGOUT');
        addToast(
            tr('Đã đăng xuất', 'Signed out'),
            tr('Quý khách đã đăng xuất an toàn khỏi hệ thống.', 'You have signed out safely.'),
            'info'
        );
    };

    return {
        handleLoginSuccess,
        handleRegisterSuccess,
        refreshCurrentUserProfile,
        handleUpdateProfileSuccess,
        handleLogout,
        // Internal-only (not exposed by useHotelController facade)
        clearLocalAuthState,
        broadcastAuthEvent
    };
}
