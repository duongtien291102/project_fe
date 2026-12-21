/**
 * Thanh công cụ phía trên của trang quản trị (Unified Light Mode):
 * Tiêu đề, Live Sync, thẻ nhân sự, mô phỏng vai trò (SysAdmin) & chuông SSE.
 */

import React from 'react';
import { List } from '@phosphor-icons/react';
import NotificationsDropdown from './NotificationsDropdown.jsx';
import RoleSwitcher, { resolveActiveStaffState } from './RoleSwitcher.jsx';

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
    const {
        canSwitchRoles,
        isSimulatingRole,
        realUserName,
        displayName,
        displayRoleName,
        initials,
    } = resolveActiveStaffState({
        staffUsers,
        rolesConfig,
        activeStaffId,
        currentUser,
        isSysAdminUser,
    });

    const syncTimeText = lastSyncedAt
        ? lastSyncedAt.toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
          })
        : null;

    return (
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-surface border-b border-hairline px-3.5 sm:px-4 xl:px-8 flex items-center justify-between gap-2.5 sm:gap-3">
            {/* Trái: Nút mở drawer mobile + tiêu đề */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                <button
                    type="button"
                    onClick={onToggleSidebar}
                    title={isSimulatingRole ? `Mở menu quản trị (Đang mô phỏng: ${displayName})` : 'Mở menu quản trị'}
                    aria-label="Mở menu quản trị"
                    className="relative xl:hidden w-10 h-10 min-h-[40px] min-w-[40px] rounded-control border border-hairline bg-surface hover:bg-surface-recessed flex items-center justify-center text-on-surface transition-colors duration-150 shrink-0 cursor-pointer"
                >
                    <List size={20} weight="regular" aria-hidden="true" />
                    {isSimulatingRole && (
                        <span
                            aria-hidden="true"
                            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-status-pending-dot ring-2 ring-surface"
                        />
                    )}
                </button>
                <h1
                    id="adminHeaderTitle"
                    title={title}
                    className="font-headline text-[15px] sm:text-[17px] xl:text-[18px] 2xl:text-title-md text-on-surface truncate min-w-0"
                >
                    {title}
                </h1>
            </div>

            {/* Phải: Realtime Status + Thẻ nhân sự + Mô phỏng vai trò (Desktop) + Chuông SSE */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                {/* Chỉ báo đồng bộ Realtime SSE (không nút bấm thủ công) */}
                <div
                    role="status"
                    aria-live="polite"
                    title={
                        isRealtimeConnected
                            ? `Đang cập nhật trực tuyến${syncTimeText ? ` • Cập nhật lúc ${syncTimeText}` : ''}`
                            : 'Đang tự động kết nối lại và đồng bộ dữ liệu'
                    }
                    className={[
                        'h-9 sm:h-10 px-2.5 sm:px-3 rounded-full border inline-flex items-center gap-1.5 sm:gap-2 select-none transition-colors duration-150 shrink-0',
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
                        {isRealtimeConnected ? (
                            'Trực tuyến'
                        ) : (
                            <>
                                <span className="sm:hidden">Kết nối lại</span>
                                <span className="hidden sm:inline">Đang kết nối lại...</span>
                            </>
                        )}
                    </span>
                </div>

                {/* Thẻ định danh nhân sự (Squircle avatar + tên + vai trò / trạng thái mô phỏng) */}
                <button
                    type="button"
                    onClick={() => onNavigateTab && onNavigateTab('users-management')}
                    title={
                        isSimulatingRole
                            ? `Đang mô phỏng ${displayName} (${displayRoleName}) · Tài khoản thật: ${realUserName}`
                            : 'Bấm để mở trang Danh sách Quản Trị Viên & Nhân Sự'
                    }
                    className={[
                        'hidden lg:inline-flex items-center gap-2 h-10 px-2 pr-3 rounded-control border transition-colors duration-150 cursor-pointer text-left shrink-0',
                        isSimulatingRole
                            ? 'border-status-pending-dot/50 bg-status-pending-bg/50 hover:bg-status-pending-bg'
                            : 'border-hairline bg-surface hover:bg-surface-recessed',
                    ].join(' ')}
                >
                    <span
                        className={[
                            'w-7 h-7 rounded-[8px] border font-mono text-[10px] font-semibold flex items-center justify-center shrink-0',
                            isSimulatingRole
                                ? 'bg-status-pending-bg border-status-pending-dot/40 text-status-pending-text'
                                : 'bg-primary-soft border-primary-border text-primary',
                        ].join(' ')}
                    >
                        {initials}
                    </span>
                    <span className="flex flex-col leading-none min-w-0 gap-0.5">
                        <span className="flex items-center gap-1.5 min-w-0">
                            <span className="font-label text-[12px] leading-[15px] font-semibold text-on-surface truncate max-w-[132px]">
                                {displayName}
                            </span>
                            {isSimulatingRole && (
                                <span className="hidden xl:inline-flex items-center px-1.5 py-0.5 rounded-full bg-status-pending-bg border border-status-pending-dot/40 text-status-pending-text font-mono text-[9px] leading-none font-semibold whitespace-nowrap shrink-0">
                                    Đang mô phỏng
                                </span>
                            )}
                        </span>
                        <span className="font-mono text-[10px] leading-[13px] text-on-surface-subtle truncate max-w-[150px]">
                            {displayRoleName}
                        </span>
                    </span>
                </button>

                {/* Dropdown Mô phỏng vai trò — Desktop (xl+), mobile nằm gọn trong AdminSidebarView drawer */}
                {canSwitchRoles && (
                    <RoleSwitcher
                        variant="topbar"
                        staffUsers={staffUsers}
                        rolesConfig={rolesConfig}
                        activeStaffId={activeStaffId}
                        currentUser={currentUser}
                        isSimulatingRole={isSimulatingRole}
                        onSwitchActiveStaff={onSwitchActiveStaff}
                    />
                )}

                {/* Chuông Thông Báo Realtime SSE */}
                <NotificationsDropdown
                    notifications={notifications}
                    unreadNotificationsCount={unreadNotificationsCount}
                    isRealtimeConnected={isRealtimeConnected}
                    bellShakeTick={bellShakeTick}
                    onNotificationClick={onNotificationClick}
                    onMarkAllNotificationsRead={onMarkAllNotificationsRead}
                />
            </div>
        </header>
    );
}
