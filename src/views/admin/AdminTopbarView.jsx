/**
 * ============================================================================
 * VIEW: AdminTopbarView
 * ============================================================================
 * Thanh công cụ phía trên của trang quản trị (Unified Light Mode):
 * Tiêu đề, Live Sync, thẻ nhân sự, mô phỏng vai trò (SysAdmin) & chuông SSE.
 */

import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
    Bell,
    BellSlash,
    CalendarCheck,
    List,
    QrCode,
    ShieldCheck,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';

function formatNotificationTime(ts) {
    if (!ts) return 'Vừa xong';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 60 && diffSec >= 0) return 'Vừa xong';
    if (diffSec < 3600 && diffSec >= 0) return `${Math.floor(diffSec / 60)} phút trước`;
    return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

function getStaffInitials(name) {
    const cleaned = (name || 'QT').replace(/\([^)]*\)/g, ' ').trim();
    if (!cleaned) return 'QT';
    const parts = cleaned
        .split(/\s+/)
        .map(p => p.replace(/^[^\p{L}\p{N}]+/u, ''))
        .filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
    }
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }
    return 'QT';
}

export default function AdminTopbarView({
    title,
    staffUsers = [],
    rolesConfig = [],
    activeStaffId,
    currentUser,
    isSysAdminUser,
    onNavigateTab,
    onSwitchActiveStaff,
    onToggleSidebar,
    lastSyncedAt,
    notifications = [],
    unreadNotificationsCount = 0,
    isRealtimeConnected = false,
    bellShakeTick = 0,
    onNotificationClick,
    onMarkAllNotificationsRead,
}) {
    const shouldReduceMotion = useReducedMotion();
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [notifFilter, setNotifFilter] = useState('all');
    const [isRinging, setIsRinging] = useState(false);
    const notifWrapRef = useRef(null);

    useEffect(() => {
        if (bellShakeTick <= 0) return undefined;
        setIsRinging(true);
        const timer = setTimeout(() => setIsRinging(false), 900);
        return () => clearTimeout(timer);
    }, [bellShakeTick]);

    useEffect(() => {
        if (!isNotifOpen) return undefined;
        const handleOutside = (e) => {
            if (notifWrapRef.current && !notifWrapRef.current.contains(e.target)) {
                setIsNotifOpen(false);
            }
        };
        const handleEsc = (e) => {
            if (e.key === 'Escape') setIsNotifOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, [isNotifOpen]);

    const visibleNotifications =
        notifFilter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

    const canSwitchRoles = Boolean(
        isSysAdminUser ||
            currentUser?.roleId === 'ROLE_SYSADMIN' ||
            (Array.isArray(currentUser?.roles) && currentUser.roles.includes('ROLE_SYSADMIN'))
    );

    const activeStaff =
        (canSwitchRoles && staffUsers.find((s) => s.id === activeStaffId)) ||
        currentUser ||
        staffUsers[0];
    const activeStaffName = activeStaff?.name || activeStaff?.fullName || activeStaff?.username || '';
    const activeStaffRoleId = normalizeRoleId(
        activeStaff?.roleId || (Array.isArray(activeStaff?.roles) && activeStaff.roles[0]) || ''
    );
    const activeStaffRoles = Array.isArray(activeStaff?.roles)
        ? activeStaff.roles.map(normalizeRoleId).filter(Boolean)
        : [];
    const activeRole = rolesConfig.find(
        (role) =>
            normalizeRoleId(role.id) === activeStaffRoleId ||
            activeStaffRoles.includes(normalizeRoleId(role.id))
    );

    const displayName =
        currentUser?.name ||
        currentUser?.fullName ||
        currentUser?.username ||
        activeStaffName ||
        'Quản Trị Viên';
    const displayRoleName =
        activeRole?.name || currentUser?.roleName || activeStaffRoleId || 'Quản Trị Viên';
    const initials = getStaffInitials(displayName);
    const syncTimeText = lastSyncedAt
        ? lastSyncedAt.toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
          })
        : null;

    return (
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-surface border-b border-hairline px-4 lg:px-8 flex items-center justify-between gap-3">
            {/* Trái: Nút mở drawer mobile + tiêu đề */}
            <div className="flex items-center gap-3 min-w-0">
                <button
                    type="button"
                    onClick={onToggleSidebar}
                    title="Mở menu quản trị"
                    aria-label="Mở menu quản trị"
                    className="lg:hidden w-11 h-11 min-h-[44px] min-w-[44px] rounded-control border border-hairline bg-surface hover:bg-surface-recessed flex items-center justify-center text-on-surface transition-colors duration-150 shrink-0 cursor-pointer"
                >
                    <List size={20} weight="regular" aria-hidden="true" />
                </button>
                <h1
                    id="adminHeaderTitle"
                    className="font-headline text-[16px] sm:text-title-md text-on-surface truncate"
                >
                    {title}
                </h1>
            </div>

            {/* Phải: Realtime Status + Thẻ nhân sự + Mô phỏng vai trò (SysAdmin) + Chuông SSE */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                {/* Chỉ báo đồng bộ Realtime SSE (không nút bấm thủ công) */}
                <div
                    role="status"
                    aria-live="polite"
                    title={
                        isRealtimeConnected
                            ? `Đang đồng bộ thời gian thực (SSE)${syncTimeText ? ` • Cập nhật lúc ${syncTimeText}` : ''}`
                            : 'Mất kết nối SSE — đang tự động kết nối lại & đồng bộ nền'
                    }
                    className={[
                        'min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-3 rounded-full border inline-flex items-center gap-2 select-none transition-colors duration-150',
                        isRealtimeConnected
                            ? 'bg-primary-soft border-primary-border text-primary'
                            : 'bg-status-pending-bg border-hairline text-status-pending-text',
                    ].join(' ')}
                >
                    <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-full shrink-0 ${
                            isRealtimeConnected
                                ? 'bg-primary animate-pulse'
                                : 'bg-status-pending-dot'
                        }`}
                    />
                    <span className="font-mono text-mono-xs font-semibold whitespace-nowrap">
                        {isRealtimeConnected ? 'Realtime' : 'Đang kết nối lại...'}
                    </span>
                </div>

                {/* Thẻ định danh nhân sự (Squircle avatar + tên + vai trò) */}
                <button
                    type="button"
                    onClick={() => onNavigateTab && onNavigateTab('users-management')}
                    title="Bấm để mở trang Danh sách Quản Trị Viên & Nhân Sự"
                    className="hidden md:inline-flex items-center gap-2.5 min-h-[44px] px-2.5 pr-3.5 rounded-control border border-hairline bg-surface hover:bg-surface-recessed transition-colors duration-150 cursor-pointer text-left"
                >
                    <span className="w-8 h-8 rounded-control bg-primary-soft border border-primary-border text-primary font-mono text-mono-xs font-semibold flex items-center justify-center shrink-0">
                        {initials}
                    </span>
                    <span className="flex flex-col leading-tight min-w-0">
                        <span className="font-label text-label-md font-semibold text-on-surface truncate max-w-[140px]">
                            {displayName}
                        </span>
                        <span className="font-mono text-mono-xs text-on-surface-subtle truncate max-w-[140px]">
                            {displayRoleName}
                        </span>
                    </span>
                </button>

                {/* Dropdown Mô phỏng vai trò — CHỈ hiển thị khi isSysAdminUser / canSwitchRoles */}
                {canSwitchRoles && (
                    <div
                        className="inline-flex items-center gap-1.5"
                        title="Chuyển vai trò nhân sự để kiểm tra ma trận phân quyền thực tế"
                    >
                        <ShieldCheck
                            size={16}
                            weight="regular"
                            aria-hidden="true"
                            className="text-primary shrink-0 hidden xl:block"
                        />
                        <label htmlFor="activeRoleSelector" className="sr-only">
                            Mô phỏng vai trò
                        </label>
                        <select
                            id="activeRoleSelector"
                            aria-label="Mô phỏng vai trò"
                            value={activeStaffId}
                            onChange={(e) => onSwitchActiveStaff?.(e.target.value)}
                            className="min-h-[40px] sm:min-h-[44px] max-w-[148px] sm:max-w-[210px] rounded-control border border-hairline bg-surface px-2.5 sm:px-3 font-mono text-mono-xs text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                        >
                            {staffUsers.map((s) => {
                                const sRoleId = normalizeRoleId(
                                    s.roleId || (Array.isArray(s.roles) && s.roles[0]) || ''
                                );
                                const sRoles = Array.isArray(s.roles)
                                    ? s.roles.map(normalizeRoleId).filter(Boolean)
                                    : [];
                                const r = rolesConfig.find(
                                    (role) =>
                                        normalizeRoleId(role.id) === sRoleId ||
                                        sRoles.includes(normalizeRoleId(role.id))
                                );
                                const sName = s.name || s.fullName || s.username || s.id;
                                return (
                                    <option key={s.id} value={s.id}>
                                        {sName} ({r ? r.name : sRoleId || 'Nhân sự'})
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                )}

                {/* Chuông Thông Báo Realtime SSE */}
                <div className="relative" ref={notifWrapRef}>
                    <button
                        type="button"
                        onClick={() => setIsNotifOpen((prev) => !prev)}
                        aria-expanded={isNotifOpen}
                        aria-haspopup="menu"
                        aria-label="Thông báo thời gian thực"
                        title={
                            isRealtimeConnected
                                ? 'Thông báo realtime (Đang kết nối trực tiếp)'
                                : 'Thông báo (Tự động đồng bộ)'
                        }
                        className={[
                            'relative w-11 h-11 min-h-[44px] min-w-[44px] rounded-control border flex items-center justify-center transition-colors duration-150 cursor-pointer',
                            isNotifOpen
                                ? 'bg-primary-soft border-primary-border text-primary'
                                : 'bg-surface border-hairline text-on-surface hover:bg-surface-recessed',
                        ].join(' ')}
                    >
                        <motion.span
                            animate={
                                isRinging && !shouldReduceMotion
                                    ? { rotate: [0, -14, 14, -10, 10, -4, 4, 0] }
                                    : { rotate: 0 }
                            }
                            transition={{ duration: 0.6 }}
                            className="inline-flex items-center justify-center"
                        >
                            <Bell
                                size={20}
                                weight={isNotifOpen ? 'fill' : 'regular'}
                                aria-hidden="true"
                            />
                        </motion.span>

                        {unreadNotificationsCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-status-occupied-dot text-on-primary font-mono text-[10px] leading-none font-semibold flex items-center justify-center tabular-nums ring-2 ring-surface">
                                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                            </span>
                        )}

                        {isRealtimeConnected && (
                            <span
                                aria-hidden="true"
                                className="absolute bottom-1.5 right-1.5 flex h-2 w-2"
                            >
                                <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-status-available-dot opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-status-available-dot" />
                            </span>
                        )}
                    </button>

                    <AnimatePresence>
                        {isNotifOpen && (
                            <motion.div
                                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
                                transition={{ duration: 0.16 }}
                                role="region"
                                aria-label="Danh sách thông báo SSE"
                                className="absolute right-0 mt-2 w-[min(92vw,360px)] bg-surface border border-hairline rounded-card shadow-modal z-50 overflow-hidden"
                            >
                                {/* Dropdown Header */}
                                <div className="px-4 py-3 border-b border-hairline flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <Bell
                                            size={16}
                                            weight="fill"
                                            className="text-primary shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span className="font-label text-label-md font-semibold text-on-surface truncate">
                                            Thông báo SSE
                                        </span>
                                        <span
                                            className={[
                                                'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono text-[11px] leading-[14px] whitespace-nowrap',
                                                isRealtimeConnected
                                                    ? 'bg-status-available-bg text-status-available-text'
                                                    : 'bg-surface-recessed text-on-surface-muted',
                                            ].join(' ')}
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={`w-1.5 h-1.5 rounded-full ${
                                                    isRealtimeConnected
                                                        ? 'bg-status-available-dot'
                                                        : 'bg-on-surface-subtle'
                                                }`}
                                            />
                                            <span>{isRealtimeConnected ? 'Trực tuyến' : 'Đồng bộ 8s'}</span>
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            onClick={onMarkAllNotificationsRead}
                                            disabled={unreadNotificationsCount === 0}
                                            className="px-2 py-1 rounded-control font-label text-[12px] font-semibold text-primary hover:bg-primary-soft transition-colors cursor-pointer disabled:text-on-surface-subtle disabled:hover:bg-transparent disabled:cursor-default whitespace-nowrap"
                                        >
                                            Đọc tất cả
                                        </button>
                                    </div>
                                </div>

                                {/* Filter Tabs */}
                                <div className="px-3 py-2 border-b border-hairline bg-canvas flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setNotifFilter('all')}
                                        className={[
                                            'flex-1 min-h-[34px] px-3 rounded-control font-label text-[12px] transition-colors cursor-pointer whitespace-nowrap',
                                            notifFilter === 'all'
                                                ? 'bg-primary-soft text-primary font-semibold border border-primary-border'
                                                : 'text-on-surface-muted hover:bg-surface-recessed border border-transparent',
                                        ].join(' ')}
                                    >
                                        Tất cả (
                                        <span className="font-mono tabular-nums">{notifications.length}</span>)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setNotifFilter('unread')}
                                        className={[
                                            'flex-1 min-h-[34px] px-3 rounded-control font-label text-[12px] transition-colors cursor-pointer whitespace-nowrap',
                                            notifFilter === 'unread'
                                                ? 'bg-primary-soft text-primary font-semibold border border-primary-border'
                                                : 'text-on-surface-muted hover:bg-surface-recessed border border-transparent',
                                        ].join(' ')}
                                    >
                                        Chưa đọc (
                                        <span className="font-mono tabular-nums">
                                            {unreadNotificationsCount}
                                        </span>
                                        )
                                    </button>
                                </div>

                                {/* Notification List */}
                                <div className="divide-y divide-hairline max-h-80 overflow-y-auto">
                                    {visibleNotifications.length === 0 ? (
                                        <div className="py-10 px-4 flex flex-col items-center justify-center text-center">
                                            <div className="w-11 h-11 rounded-control bg-surface-recessed border border-hairline flex items-center justify-center text-on-surface-muted mb-2.5">
                                                <BellSlash size={22} weight="regular" aria-hidden="true" />
                                            </div>
                                            <p className="font-body text-body-sm text-on-surface-muted">
                                                {notifFilter === 'unread'
                                                    ? 'Không có thông báo chưa đọc.'
                                                    : 'Chưa có thông báo mới nào.'}
                                            </p>
                                        </div>
                                    ) : (
                                        visibleNotifications.map((notif) => {
                                            const isPayment = notif.category === 'payment';
                                            const Icon = isPayment ? QrCode : CalendarCheck;

                                            return (
                                                <button
                                                    key={notif.id}
                                                    type="button"
                                                    onClick={() => {
                                                        onNotificationClick?.(notif);
                                                        setIsNotifOpen(false);
                                                    }}
                                                    className={[
                                                        'w-full px-4 py-3 flex items-start gap-3 text-left transition-colors duration-150 cursor-pointer',
                                                        notif.isRead
                                                            ? 'bg-surface hover:bg-canvas'
                                                            : 'bg-primary-soft/35 hover:bg-primary-soft/60',
                                                    ].join(' ')}
                                                >
                                                    <span
                                                        className={[
                                                            'w-9 h-9 rounded-control flex items-center justify-center shrink-0 mt-0.5',
                                                            isPayment
                                                                ? 'bg-status-info-bg text-status-info-text'
                                                                : 'bg-primary-soft text-primary',
                                                        ].join(' ')}
                                                    >
                                                        <Icon size={17} weight="regular" aria-hidden="true" />
                                                    </span>

                                                    <span className="min-w-0 flex-1">
                                                        <span className="block font-label text-label-md font-semibold text-on-surface">
                                                            {notif.title}
                                                        </span>
                                                        <span className="block font-body text-[13px] leading-[18px] text-on-surface-muted mt-0.5 break-words">
                                                            {notif.message}
                                                        </span>
                                                        <span className="block font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-1">
                                                            {formatNotificationTime(notif.timestamp)}
                                                        </span>
                                                    </span>

                                                    {!notif.isRead && (
                                                        <span
                                                            title="Chưa đọc"
                                                            className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2"
                                                        />
                                                    )}
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </header>
    );
}
