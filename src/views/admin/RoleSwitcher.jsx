/**
 * Bộ chuyển đổi mô phỏng vai trò nhân sự dùng chung cho AdminTopbarView & AdminSidebarView.
 */

import React from 'react';
import { ShieldCheck } from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { formatCompactRoleOption, getAvatarInitials } from '../../utils/avatarUtils.js';
import { getRoleDisplayName } from '../../utils/displayLabels.js';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { getLocale, tr } from '../../i18n/localeStore.js';

export function resolveActiveStaffState({
    staffUsers = [],
    rolesConfig = [],
    activeStaffId = '',
    currentUser = null,
    isSysAdminUser = false,
}) {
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

    const isSimulatingRole = Boolean(
        canSwitchRoles &&
            activeStaff &&
            currentUser &&
            activeStaff.id &&
            currentUser.id &&
            activeStaff.id !== currentUser.id
    );

    const loc = getLocale();
    const en = loc === 'en';
    const realUserName =
        currentUser?.name || currentUser?.fullName || currentUser?.username || tr('Quản Trị Viên', 'Administrator', null, loc);
    const displayName = isSimulatingRole
        ? activeStaffName || realUserName
        : realUserName || activeStaffName || tr('Quản Trị Viên', 'Administrator', null, loc);
    const displayRoleName =
        (!en ? activeRole?.name || (isSimulatingRole ? activeStaff?.roleName : currentUser?.roleName) : null) ||
        getRoleDisplayName(activeStaffRoleId, rolesConfig, loc) ||
        tr('Quản trị viên', 'Administrator', null, loc);
    const initials = getAvatarInitials(displayName, 'QT');

    return {
        canSwitchRoles,
        activeStaff,
        activeStaffName,
        activeStaffRoleId,
        activeStaffRoles,
        activeRole,
        isSimulatingRole,
        realUserName,
        displayName,
        displayRoleName,
        initials,
    };
}

function renderRoleOptions(staffUsers, rolesConfig) {
    return staffUsers.map((s) => {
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
    });
}

export default function RoleSwitcher({
    variant = 'topbar',
    staffUsers = [],
    rolesConfig = [],
    activeStaffId = '',
    currentUser = null,
    isSimulatingRole = false,
    staffName = '',
    roleName = '',
    initials = 'QT',
    onSwitchActiveStaff,
}) {
    const { tx } = useI18n();
    if (variant === 'sidebar') {
        return (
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
                        {initials}
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-label text-[12px] font-semibold text-on-surface truncate">
                                {staffName}
                            </span>
                            {isSimulatingRole && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-status-pending-bg border border-status-pending-dot/40 text-status-pending-text font-mono text-[9px] leading-none font-semibold whitespace-nowrap shrink-0">
                                    {tx('Đang mô phỏng', 'Preview')}
                                </span>
                            )}
                        </div>
                        <div className="font-mono text-[10px] text-on-surface-subtle truncate">
                            {roleName}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-1">
                    <label
                        htmlFor="mobileActiveRoleSelector"
                        className="font-mono text-[10px] uppercase tracking-wider text-on-surface-muted flex items-center gap-1.5"
                    >
                        <ShieldCheck size={13} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                        <span>{tx('Mô phỏng vai trò', 'Role preview')}</span>
                    </label>
                    <select
                        id="mobileActiveRoleSelector"
                        aria-label={tx('Mô phỏng vai trò', 'Role preview')}
                        value={activeStaffId}
                        onChange={(e) => onSwitchActiveStaff?.(e.target.value)}
                        className={[
                            'h-10 w-full rounded-control border bg-surface px-2.5 pr-7 py-2 font-mono text-[11px] leading-[1.45] text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer',
                            isSimulatingRole ? 'border-status-pending-dot/60' : 'border-hairline',
                        ].join(' ')}
                    >
                        {renderRoleOptions(staffUsers, rolesConfig)}
                    </select>
                </div>

                {isSimulatingRole && currentUser?.id && (
                    <button
                        type="button"
                        onClick={() => onSwitchActiveStaff?.(currentUser.id)}
                        className="min-h-[34px] w-full px-2.5 rounded-control border border-hairline bg-surface hover:bg-surface-recessed font-label text-[12px] font-medium text-primary transition-colors cursor-pointer"
                    >
                        {tx('Về tài khoản Quản trị hệ thống', 'Return to System Admin')}
                    </button>
                )}
            </div>
        );
    }

    return (
        <div
            className="hidden xl:inline-flex items-center gap-1.5 shrink-0"
            title={tx('Chuyển vai trò nhân sự để kiểm tra ma trận phân quyền thực tế', 'Switch staff role to test actual permissions')}
        >
            <ShieldCheck
                size={16}
                weight="regular"
                aria-hidden="true"
                className="text-primary shrink-0 hidden xl:block"
            />
            <label htmlFor="activeRoleSelector" className="sr-only">
                {tx('Mô phỏng vai trò', 'Role preview')}
            </label>
            <select
                id="activeRoleSelector"
                aria-label={tx('Mô phỏng vai trò', 'Role preview')}
                value={activeStaffId}
                onChange={(e) => onSwitchActiveStaff?.(e.target.value)}
                className={[
                    'h-10 w-[200px] 2xl:w-[220px] max-w-[220px] rounded-control border bg-surface px-2.5 pr-7 py-2 font-mono text-[11px] leading-[1.45] text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer',
                    isSimulatingRole ? 'border-status-pending-dot/60' : 'border-hairline',
                ].join(' ')}
            >
                {renderRoleOptions(staffUsers, rolesConfig)}
            </select>
        </div>
    );
}
