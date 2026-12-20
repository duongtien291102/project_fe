/**
 * ============================================================================
 * VIEW: AdminSidebarView
 * ============================================================================
 * Thanh sidebar điều hướng cho khu vực quản trị Admin (Unified Light Mode).
 * Chỉ hiển thị các chức năng/menu mà vai trò hiện tại được cấp quyền (RBAC).
 */

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
    CalendarCheck,
    ChartLineUp,
    ClockCounterClockwise,
    DoorOpen,
    GitBranch,
    Globe,
    Receipt,
    ShieldCheck,
    SignOut,
    UsersThree,
    X,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { formatCompactRoleOption, getAvatarInitials } from '../../utils/avatarUtils.js';
import { BrandMark } from '../../components/ui/index.js';

const DRAWER_SPRING = { type: 'spring', stiffness: 260, damping: 28 };

const NAV_ITEMS = [
    { id: 'dashboard', label: 'Tổng quan 3 năm', Icon: ChartLineUp, perm: 'view_kpi' },
    { id: 'rooms-management', label: 'Quản lý phòng', Icon: DoorOpen, perm: null },
    { id: 'bookings-management', label: 'Đặt phòng & CCCD', Icon: CalendarCheck, perm: 'manage_bookings' },
    { id: 'saga-monitor', label: 'Giám sát Saga', Icon: GitBranch, perm: 'config_permissions' },
    { id: 'financial-ledger', label: 'Sổ quỹ & VietQR', Icon: Receipt, perm: 'manage_finances' },
    { id: 'users-management', label: 'Nhân sự nội bộ', Icon: UsersThree, perm: 'view_staff' },
    { id: 'permissions-config', label: 'Phân quyền RBAC', Icon: ShieldCheck, perm: 'config_permissions' },
    { id: 'audit-logs', label: 'Nhật ký hoạt động', Icon: ClockCounterClockwise, perm: null },
];

export default function AdminSidebarView({
    adminTab,
    isSidebarOpen,
    onCloseSidebar,
    onTabChange,
    onViewCustomerLanding,
    checkPermission,
    isSysAdminUser = false,
    onLogout,
    pendingBookingsCount = 0,
    pendingTransactionsCount = 0,
    staffUsers = [],
    rolesConfig = [],
    activeStaffId = '',
    currentUser = null,
    onSwitchActiveStaff,
}) {
    const shouldReduceMotion = useReducedMotion();
    const closeBtnRef = useRef(null);

    const canSwitchRoles = Boolean(
        isSysAdminUser ||
            currentUser?.roleId === 'ROLE_SYSADMIN' ||
            (Array.isArray(currentUser?.roles) && currentUser.roles.includes('ROLE_SYSADMIN'))
    );
    const activeStaff =
        (canSwitchRoles && staffUsers.find((s) => s.id === activeStaffId)) ||
        currentUser ||
        staffUsers[0];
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
    const isSimulatingRole = Boolean(
        canSwitchRoles &&
            activeStaff &&
            currentUser &&
            activeStaff.id &&
            currentUser.id &&
            activeStaff.id !== currentUser.id
    );
    const drawerStaffName =
        activeStaff?.name || activeStaff?.fullName || activeStaff?.username || 'Quản Trị Viên';
    const drawerRoleName =
        activeRole?.name || activeStaff?.roleName || activeStaffRoleId || 'Quản Trị Viên';
    const drawerInitials = getAvatarInitials(drawerStaffName, 'QT');

    const SAGA_ALLOWED_ROLES = new Set(['ROLE_SYSADMIN', 'ROLE_ADMIN', 'ROLE_MANAGER']);
    const hasSagaRole =
        SAGA_ALLOWED_ROLES.has(activeStaffRoleId) ||
        activeStaffRoles.some((r) => SAGA_ALLOWED_ROLES.has(r)) ||
        (!isSimulatingRole && Boolean(isSysAdminUser));

    const canAccessTab = (item) => {
        if (!checkPermission) return true;
        switch (item.id) {
            case 'dashboard':
                return checkPermission('view_kpi') || checkPermission('view_revenue');
            case 'rooms-management':
                return (
                    checkPermission('manage_rooms') ||
                    checkPermission('room_checkin_checkout') ||
                    checkPermission('room_cleaning')
                );
            case 'bookings-management':
                return checkPermission('manage_bookings');
            case 'saga-monitor':
                return hasSagaRole || checkPermission('config_permissions');
            case 'financial-ledger':
                return checkPermission('manage_finances');
            case 'users-management':
                return checkPermission('view_staff') || checkPermission('manage_staff');
            case 'permissions-config':
                return checkPermission('config_permissions');
            case 'audit-logs':
                return Boolean(isSysAdminUser);
            default:
                return !item.perm || checkPermission(item.perm);
        }
    };

    const visibleNavItems = NAV_ITEMS.filter(canAccessTab);

    useEffect(() => {
        if (!isSidebarOpen || typeof window === 'undefined') return undefined;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const rafId = window.requestAnimationFrame(() => {
            closeBtnRef.current?.focus();
        });

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onCloseSidebar?.();
            }
        };

        const mql = window.matchMedia?.('(min-width: 1280px)');
        const handleMediaChange = (event) => {
            if (event.matches) {
                onCloseSidebar?.();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        mql?.addEventListener?.('change', handleMediaChange);

        return () => {
            window.cancelAnimationFrame(rafId);
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('keydown', handleKeyDown);
            mql?.removeEventListener?.('change', handleMediaChange);
        };
    }, [isSidebarOpen, onCloseSidebar]);

    const handleSelectTab = (tabId) => {
        onTabChange?.(tabId);
        onCloseSidebar?.();
    };

    const renderSidebarInner = ({ isMobile = false } = {}) => (
        <>
            <div className="flex flex-col min-h-0">
                <div className="h-16 px-5 border-b border-hairline flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <BrandMark size="sm" decorative />
                        <div className="flex flex-col leading-none min-w-0">
                            <span className="font-headline text-[15px] font-semibold tracking-[0.08em] text-on-surface truncate">
                                GRAND HOTEL
                            </span>
                            <span className="font-mono text-mono-xs text-on-surface-subtle tracking-[0.12em] mt-1 truncate">
                                OPERATIONS COCKPIT
                            </span>
                        </div>
                    </div>

                    {isMobile && (
                        <button
                            ref={closeBtnRef}
                            type="button"
                            onClick={onCloseSidebar}
                            aria-label="Đóng thanh điều hướng"
                            title="Đóng thanh điều hướng"
                            className="xl:hidden w-11 h-11 min-h-[44px] min-w-[44px] rounded-control border border-hairline bg-surface text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface flex items-center justify-center transition-colors duration-150 shrink-0 cursor-pointer"
                        >
                            <X size={18} weight="regular" aria-hidden="true" />
                        </button>
                    )}
                </div>

                {isMobile && canSwitchRoles && staffUsers.length > 0 && onSwitchActiveStaff && (
                    <div className="px-3.5 py-3 border-b border-hairline bg-canvas/80 flex flex-col gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span
                                className={[
                                    'w-8 h-8 rounded-[8px] border font-mono text-[11px] font-semibold flex items-center justify-center shrink-0',
                                    isSimulatingRole
                                        ? 'bg-status-pending-bg border-status-pending-dot/40 text-status-pending-text'
                                        : 'bg-primary-soft border-primary-border text-primary',
                                ].join(' ')}
                            >
                                {drawerInitials}
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="font-label text-[12px] font-semibold text-on-surface truncate">
                                        {drawerStaffName}
                                    </span>
                                    {isSimulatingRole && (
                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-status-pending-bg border border-status-pending-dot/40 text-status-pending-text font-mono text-[9px] leading-none font-semibold whitespace-nowrap shrink-0">
                                            Đang mô phỏng
                                        </span>
                                    )}
                                </div>
                                <div className="font-mono text-[10px] text-on-surface-subtle truncate">
                                    {drawerRoleName}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-1">
                            <label
                                htmlFor="mobileActiveRoleSelector"
                                className="font-mono text-[10px] uppercase tracking-wider text-on-surface-muted flex items-center gap-1.5"
                            >
                                <ShieldCheck size={13} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                <span>Mô phỏng vai trò</span>
                            </label>
                            <select
                                id="mobileActiveRoleSelector"
                                aria-label="Mô phỏng vai trò"
                                value={activeStaffId}
                                onChange={(e) => onSwitchActiveStaff?.(e.target.value)}
                                className={[
                                    'h-10 w-full rounded-control border bg-surface px-2.5 pr-7 py-2 font-mono text-[11px] leading-[1.45] text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer',
                                    isSimulatingRole ? 'border-status-pending-dot/60' : 'border-hairline',
                                ].join(' ')}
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
                                    return (
                                        <option key={s.id} value={s.id}>
                                            {formatCompactRoleOption(s, r)}
                                        </option>
                                    );
                                })}
                            </select>
                        </div>

                        {isSimulatingRole && currentUser?.id && (
                            <button
                                type="button"
                                onClick={() => onSwitchActiveStaff?.(currentUser.id)}
                                className="min-h-[34px] w-full px-2.5 rounded-control border border-hairline bg-surface hover:bg-surface-recessed font-label text-[12px] font-medium text-primary transition-colors cursor-pointer"
                            >
                                Về tài khoản SysAdmin
                            </button>
                        )}
                    </div>
                )}

                <nav aria-label="Điều hướng quản trị" className="p-3.5 flex flex-col gap-1">
                    {visibleNavItems.map((item) => {
                        const isActive = adminTab === item.id;
                        const { Icon } = item;
                        const badgeCount =
                            item.id === 'bookings-management'
                                ? pendingBookingsCount
                                : item.id === 'financial-ledger'
                                    ? pendingTransactionsCount
                                    : 0;
                        const badgeStyle =
                            item.id === 'financial-ledger'
                                ? 'bg-status-occupied-bg text-status-occupied-text'
                                : 'bg-status-pending-bg text-status-pending-text';
                        const badgeTitle =
                            item.id === 'bookings-management'
                                ? 'Đơn đang chờ check-in & đang giữ chỗ'
                                : 'Giao dịch VietQR chờ xác nhận';

                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSelectTab(item.id)}
                                aria-current={isActive ? 'page' : undefined}
                                className={[
                                    'min-h-[44px] w-full px-3 rounded-r-control rounded-l-[4px] border-l-[3px] flex items-center gap-3 font-label text-label-md text-left transition-colors duration-150 cursor-pointer',
                                    isActive
                                        ? 'bg-primary-soft text-primary border-primary font-semibold'
                                        : 'border-transparent text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface',
                                ].join(' ')}
                            >
                                <Icon
                                    size={19}
                                    weight={isActive ? 'fill' : 'regular'}
                                    aria-hidden="true"
                                    className="shrink-0"
                                />
                                <span className="truncate flex-1">{item.label}</span>
                                {badgeCount > 0 && (
                                    <span
                                        title={badgeTitle}
                                        className={`ml-auto min-w-[22px] h-[22px] px-1.5 rounded-full font-mono text-mono-xs font-semibold tabular-nums flex items-center justify-center shrink-0 ${badgeStyle}`}
                                    >
                                        {badgeCount}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </nav>
            </div>

            <div className="p-3.5 border-t border-hairline flex flex-col gap-1 shrink-0">
                <button
                    type="button"
                    onClick={() => {
                        onCloseSidebar?.();
                        onViewCustomerLanding?.();
                    }}
                    className="min-h-[44px] w-full px-3 rounded-control flex items-center gap-3 font-label text-label-md text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface transition-colors duration-150 text-left cursor-pointer"
                >
                    <Globe size={18} weight="regular" aria-hidden="true" className="shrink-0" />
                    <span className="truncate">Xem trang khách</span>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        onCloseSidebar?.();
                        onLogout?.();
                    }}
                    title="Đăng xuất khỏi hệ thống"
                    className="min-h-[44px] w-full px-3 rounded-control flex items-center gap-3 font-label text-label-md text-status-occupied-text hover:bg-status-occupied-bg/60 transition-colors duration-150 text-left cursor-pointer"
                >
                    <SignOut size={18} weight="regular" aria-hidden="true" className="shrink-0" />
                    <span className="truncate">Đăng xuất</span>
                </button>
            </div>
        </>
    );

    const mobileDrawerNode =
        typeof document !== 'undefined' &&
        createPortal(
            <AnimatePresence>
                {isSidebarOpen && (
                    <motion.div
                        key="admin-mobile-drawer-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={shouldReduceMotion ? { duration: 0.12 } : { duration: 0.2 }}
                        onClick={(event) => {
                            if (event.target === event.currentTarget) {
                                onCloseSidebar?.();
                            }
                        }}
                        className="fixed inset-0 z-50 xl:hidden bg-on-surface/40 backdrop-blur-[4px] flex justify-start overscroll-contain"
                    >
                        <motion.aside
                            id="adminSidebarMobile"
                            role="dialog"
                            aria-modal="true"
                            aria-label="Thanh điều hướng quản trị"
                            initial={shouldReduceMotion ? { opacity: 0 } : { x: '-100%' }}
                            animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { x: '-100%' }}
                            transition={shouldReduceMotion ? { duration: 0.14 } : DRAWER_SPRING}
                            className="w-[min(86vw,260px)] h-[100dvh] bg-surface border-r border-hairline shadow-modal flex flex-col justify-between overflow-y-auto"
                        >
                            {renderSidebarInner({ isMobile: true })}
                        </motion.aside>
                    </motion.div>
                )}
            </AnimatePresence>,
            document.body
        );

    return (
        <>
            <aside
                id="adminSidebar"
                aria-label="Thanh điều hướng quản trị"
                className="hidden xl:flex xl:sticky xl:top-0 xl:h-[100dvh] w-[260px] shrink-0 bg-surface border-r border-hairline flex-col justify-between overflow-y-auto"
            >
                {renderSidebarInner({ isMobile: false })}
            </aside>
            {mobileDrawerNode}
        </>
    );
}
