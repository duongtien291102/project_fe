/**
 * Thanh sidebar điều hướng cho khu vực quản trị Admin (Unified Light Mode).
 * Chỉ hiển thị các chức năng/menu mà vai trò hiện tại được cấp quyền (RBAC).
 */

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
    AddressBook,
    CalendarCheck,
    ChartLineUp,
    ClockCounterClockwise,
    DoorOpen,
    Globe,
    Receipt,
    ShieldCheck,
    SignOut,
    UsersThree,
    X,
} from '@phosphor-icons/react';
import { getAvatarInitials } from '../../utils/avatarUtils.js';
import { getRoleDisplayName } from '../../utils/displayLabels.js';
import { BrandMark, LanguageSwitcher } from '../../components/ui/index.js';
import RoleSwitcher, { resolveActiveStaffState } from './RoleSwitcher.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

const DRAWER_SPRING = { type: 'spring', stiffness: 260, damping: 28 };

const NAV_ITEMS = [
    { id: 'dashboard', labelVi: 'Tổng quan 3 năm', labelEn: '3-Year Overview', Icon: ChartLineUp, perm: 'view_kpi' },
    { id: 'rooms-management', labelVi: 'Quản lý phòng', labelEn: 'Rooms', Icon: DoorOpen, perm: null },
    { id: 'bookings-management', labelVi: 'Đặt phòng & CCCD', labelEn: 'Bookings & ID', Icon: CalendarCheck, perm: 'manage_bookings' },
    { id: 'customers-management', labelVi: 'Khách hàng & CSKH', labelEn: 'Customers & CRM', Icon: AddressBook, perm: 'view_customers' },
    { id: 'financial-ledger', labelVi: 'Sổ quỹ & VietQR', labelEn: 'Ledger & VietQR', Icon: Receipt, perm: 'manage_finances' },
    { id: 'users-management', labelVi: 'Nhân sự nội bộ', labelEn: 'Staff', Icon: UsersThree, perm: 'view_staff' },
    { id: 'permissions-config', labelVi: 'Phân quyền vai trò', labelEn: 'Permissions', Icon: ShieldCheck, perm: 'config_permissions' },
    { id: 'audit-logs', labelVi: 'Nhật ký hoạt động', labelEn: 'Audit Logs', Icon: ClockCounterClockwise, perm: null },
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
    const { locale, isEn, tx } = useI18n();
    const shouldReduceMotion = useReducedMotion();
    const closeBtnRef = useRef(null);

    const {
        canSwitchRoles,
        activeStaff,
        activeStaffRoleId,
        activeRole,
        isSimulatingRole,
    } = resolveActiveStaffState({
        staffUsers,
        rolesConfig,
        activeStaffId,
        currentUser,
        isSysAdminUser,
    });

    const drawerStaffName =
        activeStaff?.name || activeStaff?.fullName || activeStaff?.username || tx('Quản Trị Viên', 'Administrator');
    const drawerRoleName =
        (!isEn ? activeRole?.name || activeStaff?.roleName : null) ||
        getRoleDisplayName(activeStaffRoleId, rolesConfig, locale) ||
        tx('Quản trị viên', 'Administrator');
    const drawerInitials = getAvatarInitials(drawerStaffName, 'QT');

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
            case 'customers-management':
                return (
                    checkPermission('view_customers') ||
                    checkPermission('manage_customers') ||
                    checkPermission('manage_customer_tier')
                );
            case 'saga-monitor':
                return false;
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
                            aria-label={tx('Đóng thanh điều hướng', 'Close navigation menu')}
                            title={tx('Đóng thanh điều hướng', 'Close navigation menu')}
                            className="xl:hidden w-11 h-11 min-h-[44px] min-w-[44px] rounded-control border border-hairline bg-surface text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface flex items-center justify-center transition-colors duration-150 shrink-0 cursor-pointer"
                        >
                            <X size={18} weight="regular" aria-hidden="true" />
                        </button>
                    )}
                </div>

                {isMobile && canSwitchRoles && staffUsers.length > 0 && onSwitchActiveStaff && (
                    <RoleSwitcher
                        variant="sidebar"
                        staffUsers={staffUsers}
                        rolesConfig={rolesConfig}
                        activeStaffId={activeStaffId}
                        currentUser={currentUser}
                        isSimulatingRole={isSimulatingRole}
                        staffName={drawerStaffName}
                        roleName={drawerRoleName}
                        initials={drawerInitials}
                        onSwitchActiveStaff={onSwitchActiveStaff}
                    />
                )}

                <nav aria-label={tx('Điều hướng quản trị', 'Admin navigation')} className="p-3.5 flex flex-col gap-1">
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
                                ? tx('Đơn đang chờ check-in & đang giữ chỗ', 'Bookings pending check-in & holding')
                                : tx('Giao dịch VietQR chờ xác nhận', 'VietQR transactions awaiting verification');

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
                                <span className="truncate flex-1">{tx(item.labelVi, item.labelEn)}</span>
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

            <div className="p-3.5 border-t border-hairline flex flex-col gap-2 shrink-0">
                <div className="flex items-center justify-between gap-2 px-2">
                    <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                        {tx('Ngôn ngữ', 'Language')}
                    </span>
                    <LanguageSwitcher size="sm" />
                </div>

                <button
                    type="button"
                    onClick={() => {
                        onCloseSidebar?.();
                        onViewCustomerLanding?.();
                    }}
                    className="min-h-[44px] w-full px-3 rounded-control flex items-center gap-3 font-label text-label-md text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface transition-colors duration-150 text-left cursor-pointer"
                >
                    <Globe size={18} weight="regular" aria-hidden="true" className="shrink-0" />
                    <span className="truncate">{tx('Xem trang khách', 'View guest site')}</span>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        onCloseSidebar?.();
                        onLogout?.();
                    }}
                    title={tx('Đăng xuất khỏi hệ thống', 'Sign out')}
                    className="min-h-[44px] w-full px-3 rounded-control flex items-center gap-3 font-label text-label-md text-status-occupied-text hover:bg-status-occupied-bg/60 transition-colors duration-150 text-left cursor-pointer"
                >
                    <SignOut size={18} weight="regular" aria-hidden="true" className="shrink-0" />
                    <span className="truncate">{tx('Đăng xuất', 'Sign out')}</span>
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
                            aria-label={tx('Thanh điều hướng quản trị', 'Admin navigation sidebar')}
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
                aria-label={tx('Thanh điều hướng quản trị', 'Admin navigation sidebar')}
                className="hidden xl:flex xl:sticky xl:top-0 xl:h-[100dvh] w-[260px] shrink-0 bg-surface border-r border-hairline flex-col justify-between overflow-y-auto"
            >
                {renderSidebarInner({ isMobile: false })}
            </aside>
            {mobileDrawerNode}
        </>
    );
}
