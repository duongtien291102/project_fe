/**
 * Nút chuông và danh sách thông báo thời gian thực SSE trên thanh công cụ quản trị.
 */

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
    Bell,
    BellSlash,
    CalendarCheck,
    QrCode,
} from '@phosphor-icons/react';
import { useI18n } from '../../i18n/I18nContext.jsx';

function formatNotificationTime(ts, dateLocaleTag, tx) {
    if (!ts) return tx('Vừa xong', 'Just now');
    const d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 60 && diffSec >= 0) return tx('Vừa xong', 'Just now');
    if (diffSec < 3600 && diffSec >= 0) {
        return tx('{m} phút trước', '{m}m ago', { m: Math.floor(diffSec / 60) });
    }
    return d.toLocaleString(dateLocaleTag, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

export default function NotificationsDropdown({
    notifications = [],
    unreadNotificationsCount = 0,
    isRealtimeConnected = false,
    bellShakeTick = 0,
    onNotificationClick,
    onMarkAllNotificationsRead,
}) {
    const { dateLocaleTag, tx } = useI18n();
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

    return (
        <div className="relative" ref={notifWrapRef}>
            <button
                type="button"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                aria-expanded={isNotifOpen}
                aria-haspopup="menu"
                aria-label={tx('Thông báo thời gian thực', 'Live notifications')}
                title={
                    isRealtimeConnected
                        ? tx('Thông báo trực tuyến', 'Live notifications')
                        : tx('Thông báo (Tự động cập nhật)', 'Notifications (auto-sync)')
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
                        aria-label={tx('Danh sách thông báo', 'Notification list')}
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
                                    {tx('Thông báo', 'Notifications')}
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
                                    <span>{isRealtimeConnected ? tx('Trực tuyến', 'Live') : tx('Tự động cập nhật', 'Auto-sync')}</span>
                                </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={onMarkAllNotificationsRead}
                                    disabled={unreadNotificationsCount === 0}
                                    className="px-2 py-1 rounded-control font-label text-[12px] font-semibold text-primary hover:bg-primary-soft transition-colors cursor-pointer disabled:text-on-surface-subtle disabled:hover:bg-transparent disabled:cursor-default whitespace-nowrap"
                                >
                                    {tx('Đọc tất cả', 'Mark all read')}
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
                                {tx('Tất cả', 'All')} (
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
                                {tx('Chưa đọc', 'Unread')} (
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
                                            ? tx('Không có thông báo chưa đọc.', 'No unread notifications.')
                                            : tx('Chưa có thông báo mới nào.', 'No notifications yet.')}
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
                                                    {formatNotificationTime(notif.timestamp, dateLocaleTag, tx)}
                                                </span>
                                            </span>

                                            {!notif.isRead && (
                                                <span
                                                    title={tx('Chưa đọc', 'Unread')}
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
    );
}
