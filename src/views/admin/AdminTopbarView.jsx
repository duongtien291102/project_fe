/**
 * ============================================================================
 * VIEW: AdminTopbarView
 * ============================================================================
 * Thanh công cụ phía trên của trang quản trị: Tiêu đề, chọn nhanh vai trò & đăng xuất
 */

import React, { useState, useEffect, useRef } from 'react';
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

export default function AdminTopbarView({
    title,
    staffUsers,
    rolesConfig,
    activeStaffId,
    currentUser,
    isSysAdminUser,
    onNavigateTab,
    onSwitchActiveStaff,
    onToggleSidebar,
    lastSyncedAt,
    isSyncing,
    onManualRefresh,
    notifications = [],
    unreadNotificationsCount = 0,
    isRealtimeConnected = false,
    bellShakeTick = 0,
    onNotificationClick,
    onMarkAllNotificationsRead
}) {
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [notifFilter, setNotifFilter] = useState('all');
    const [isRinging, setIsRinging] = useState(false);
    const notifWrapRef = useRef(null);

    useEffect(() => {
        if (bellShakeTick <= 0) return;
        setIsRinging(true);
        const timer = setTimeout(() => setIsRinging(false), 900);
        return () => clearTimeout(timer);
    }, [bellShakeTick]);

    useEffect(() => {
        if (!isNotifOpen) return;
        const handleOutside = e => {
            if (notifWrapRef.current && !notifWrapRef.current.contains(e.target)) {
                setIsNotifOpen(false);
            }
        };
        const handleEsc = e => {
            if (e.key === 'Escape') setIsNotifOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, [isNotifOpen]);

    const visibleNotifications = notifFilter === 'unread'
        ? notifications.filter(n => !n.isRead)
        : notifications;
    const canSwitchRoles = Boolean(
        isSysAdminUser ||
        currentUser?.roleId === 'ROLE_SYSADMIN' ||
        (Array.isArray(currentUser?.roles) && currentUser.roles.includes('ROLE_SYSADMIN'))
    );
    const activeStaff = (canSwitchRoles && staffUsers.find(s => s.id === activeStaffId)) || currentUser || staffUsers[0];
    const activeStaffName = activeStaff?.name || activeStaff?.fullName || activeStaff?.username || '';
    const activeStaffRoleId = normalizeRoleId(activeStaff?.roleId || (Array.isArray(activeStaff?.roles) && activeStaff.roles[0]) || '');
    const activeStaffRoles = Array.isArray(activeStaff?.roles) ? activeStaff.roles.map(normalizeRoleId).filter(Boolean) : [];
    const activeRole = rolesConfig.find(role => normalizeRoleId(role.id) === activeStaffRoleId || activeStaffRoles.includes(normalizeRoleId(role.id)));

    return (
        <header className="admin-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <button
                    className="admin-menu-toggle"
                    onClick={onToggleSidebar}
                    title="Mở menu quản trị"
                    aria-label="Toggle menu"
                >
                    <i className="fa-solid fa-bars"></i>
                </button>
                <h2 className="topbar-title" id="adminHeaderTitle">{title}</h2>
            </div>

            <div className="topbar-actions">
                <button
                    type="button"
                    className="btn-sync-live"
                    onClick={onManualRefresh}
                    disabled={isSyncing}
                    title="Tự động cập nhật đơn mới mỗi 8 giây. Bấm để tải mới ngay."
                >
                    <span className="sync-live-dot"></span>
                    <i className={`fa-solid fa-arrows-rotate ${isSyncing ? 'fa-spin' : ''}`}></i>
                    <span>
                        {isSyncing
                            ? 'Đang đồng bộ...'
                            : lastSyncedAt
                                ? `Đồng bộ ${lastSyncedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                                : 'Đồng bộ'}
                    </span>
                </button>

                {/* Thẻ định danh tài khoản Quản trị / Sysadmin */}
                <div
                    className="admin-user-pill"
                    onClick={() => onNavigateTab && onNavigateTab('users-management')}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '6px 14px',
                        background: '#f8fafc',
                        border: '1.5px solid var(--gold-primary)',
                        borderRadius: '30px',
                        boxShadow: '0 2px 8px rgba(212, 175, 55, 0.15)',
                        cursor: 'pointer'
                    }}
                    title="Bấm để mở trang Danh sách Quản Trị Viên & Nhân Sự"
                >
                    <div
                        className="user-avatar"
                        style={{
                            width: '32px',
                            height: '32px',
                            background: activeRole?.badgeColor || 'var(--gold-primary)',
                            color: '#ffffff',
                            fontWeight: 700,
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.85rem'
                        }}
                    >
                        {(currentUser?.name || currentUser?.fullName || activeStaffName || 'Q').charAt(0).toUpperCase()}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--navy-dark)' }}>
                            {currentUser?.name || currentUser?.fullName || currentUser?.username || activeStaffName || 'Quản Trị Viên'}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: activeRole?.badgeColor || 'var(--gold-dark)', fontWeight: 600 }}>
                            {activeRole?.name || currentUser?.roleName || activeStaffRoleId || 'Quản Trị Viên'}
                        </span>
                    </div>
                </div>

                {canSwitchRoles ? (
                    <div className="quick-role-switcher" title="Chuyển vai trò nhân sự để kiểm tra ma trận phân quyền thực tế">
                        <i className="fa-solid fa-user-shield" style={{ color: 'var(--gold-dark)' }}></i>
                        <select
                            id="activeRoleSelector"
                            value={activeStaffId}
                            onChange={e => onSwitchActiveStaff(e.target.value)}
                        >
                            {staffUsers.map(s => {
                                const sRoleId = normalizeRoleId(s.roleId || (Array.isArray(s.roles) && s.roles[0]) || '');
                                const sRoles = Array.isArray(s.roles) ? s.roles.map(normalizeRoleId).filter(Boolean) : [];
                                const r = rolesConfig.find(role => normalizeRoleId(role.id) === sRoleId || sRoles.includes(normalizeRoleId(role.id)));
                                const sName = s.name || s.fullName || s.username || s.id;
                                return (
                                    <option key={s.id} value={s.id}>
                                        {sName} ({r ? r.name : (sRoleId || 'Nhân sự')})
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                ) : (
                    <div className="quick-role-switcher" style={{ cursor: 'default' }} title="Vai trò làm việc hiện tại">
                        <i className="fa-solid fa-user-shield" style={{ color: 'var(--gold-dark)' }}></i>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--navy-dark)' }}>
                            {activeRole?.name || currentUser?.roleName || activeStaffRoleId || 'Nhân sự'}
                        </span>
                    </div>
                )}

                {/* Nút Chuông Thông Báo Realtime bên phải Header */}
                <div className="notification-bell-wrap" ref={notifWrapRef}>
                    <button
                        type="button"
                        className={`notification-bell-btn ${isNotifOpen ? 'active' : ''} ${isRinging ? 'ringing' : ''}`}
                        onClick={() => setIsNotifOpen(prev => !prev)}
                        title={isRealtimeConnected ? 'Thông báo realtime (Đang kết nối trực tiếp)' : 'Thông báo (Tự động đồng bộ)'}
                        aria-label="Thông báo"
                    >
                        <i className="fa-solid fa-bell"></i>
                        {unreadNotificationsCount > 0 && (
                            <span className="notification-bell-badge">
                                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                            </span>
                        )}
                        {isRealtimeConnected && <span className="notification-live-dot"></span>}
                    </button>

                    {isNotifOpen && (
                        <div className="notification-dropdown">
                            <div className="notification-dropdown-header">
                                <div className="notification-dropdown-title">
                                    <i className="fa-solid fa-bell" style={{ color: 'var(--gold-dark)' }}></i>
                                    <span>Thông Báo Realtime</span>
                                    <span className={`notification-status-pill ${isRealtimeConnected ? '' : 'polling'}`}>
                                        {isRealtimeConnected ? '● Trực tuyến' : '● Đồng bộ 8s'}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <button
                                        type="button"
                                        onClick={onManualRefresh}
                                        disabled={isSyncing}
                                        title="Làm mới ngay"
                                        style={{
                                            border: 'none',
                                            background: 'transparent',
                                            color: 'var(--text-secondary)',
                                            cursor: isSyncing ? 'wait' : 'pointer',
                                            padding: '4px'
                                        }}
                                    >
                                        <i className={`fa-solid fa-arrows-rotate ${isSyncing ? 'fa-spin' : ''}`}></i>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onMarkAllNotificationsRead}
                                        disabled={unreadNotificationsCount === 0}
                                        style={{
                                            border: 'none',
                                            background: 'transparent',
                                            color: unreadNotificationsCount > 0 ? 'var(--gold-dark)' : 'var(--text-muted)',
                                            fontSize: '0.76rem',
                                            fontWeight: 700,
                                            cursor: unreadNotificationsCount > 0 ? 'pointer' : 'default'
                                        }}
                                    >
                                        Đọc tất cả
                                    </button>
                                </div>
                            </div>

                            <div className="notification-tabs">
                                <button
                                    type="button"
                                    className={`notification-tab-btn ${notifFilter === 'all' ? 'active' : ''}`}
                                    onClick={() => setNotifFilter('all')}
                                >
                                    Tất cả ({notifications.length})
                                </button>
                                <button
                                    type="button"
                                    className={`notification-tab-btn ${notifFilter === 'unread' ? 'active' : ''}`}
                                    onClick={() => setNotifFilter('unread')}
                                >
                                    Chưa đọc ({unreadNotificationsCount})
                                </button>
                            </div>

                            <div className="notification-list">
                                {visibleNotifications.length === 0 ? (
                                    <div className="notification-empty">
                                        <i className="fa-regular fa-bell-slash" style={{ fontSize: '1.5rem', marginBottom: '8px', display: 'block' }}></i>
                                        {notifFilter === 'unread' ? 'Không có thông báo chưa đọc.' : 'Chưa có thông báo mới nào.'}
                                    </div>
                                ) : (
                                    visibleNotifications.map(notif => (
                                        <div
                                            key={notif.id}
                                            className={`notification-item ${notif.isRead ? '' : 'unread'}`}
                                            onClick={() => {
                                                if (onNotificationClick) onNotificationClick(notif);
                                                setIsNotifOpen(false);
                                            }}
                                        >
                                            <div className={`notification-item-icon ${notif.category === 'payment' ? 'payment' : 'booking'}`}>
                                                <i className={`fa-solid ${notif.icon || 'fa-bell'}`}></i>
                                            </div>
                                            <div className="notification-item-body">
                                                <div className="notification-item-title">{notif.title}</div>
                                                <div className="notification-item-msg">{notif.message}</div>
                                                <div className="notification-item-time">{formatNotificationTime(notif.timestamp)}</div>
                                            </div>
                                            {!notif.isRead && <span className="notification-unread-dot" title="Chưa đọc"></span>}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
