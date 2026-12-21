/**
 * Bảng danh sách nhân sự cho màn hình desktop (md+) và helper phân giải vai trò/mã NV.
 */

import React from 'react';
import {
    Clock,
    EnvelopeSimple,
    LockSimple,
    LockSimpleOpen,
    PencilSimple,
    Phone,
    Trash,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../../models/UserModel.js';
import { getAvatarInitials } from '../../../utils/avatarUtils.js';
import { getRoleDisplayName, sanitizeEntityIdForDisplay } from '../../../utils/displayLabels.js';
import { Button, StatusPill } from '../../../components/ui/index.js';

export function resolveStaffRole(staff, rolesConfig) {
    const sRoleId = normalizeRoleId(
        staff?.roleId || (Array.isArray(staff?.roles) && staff.roles[0]) || ''
    );
    const normRoles = Array.isArray(staff?.roles)
        ? staff.roles.map(normalizeRoleId).filter(Boolean)
        : [];
    const matched = rolesConfig.find(
        (r) =>
            normalizeRoleId(r.id) === sRoleId ||
            normRoles.includes(normalizeRoleId(r.id))
    );

    return {
        sRoleId,
        role: matched || {
            id: sRoleId || 'STAFF',
            name: getRoleDisplayName(sRoleId, rolesConfig),
            badgeColor: '#52525B',
        },
    };
}

export function getSafeStaffCode(staff) {
    const safeId = sanitizeEntityIdForDisplay(staff?.id);
    if (safeId) return safeId;
    return staff?.username ? `@${staff.username}` : '';
}

export default function StaffTable({
    filteredStaff = [],
    rolesConfig = [],
    canManageStaff = false,
    onOpenEditStaffModal,
    onOpenToggleConfirm,
    onOpenDeleteConfirm,
}) {
    return (
        <div className="hidden md:block bg-surface border border-hairline rounded-card overflow-hidden">
            <div
                tabIndex={0}
                role="region"
                aria-label="Danh sách nhân sự"
                className="overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-surface-recessed border-b border-hairline">
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted whitespace-nowrap">
                                Nhân sự &amp; Liên hệ
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted whitespace-nowrap">
                                Vai trò
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted whitespace-nowrap">
                                Trạng thái &amp; Đăng nhập
                            </th>
                            {canManageStaff && (
                                <th className="sticky right-0 z-10 bg-surface-recessed border-l border-hairline px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right whitespace-nowrap shadow-[-6px_0_12px_-8px_rgba(24,24,27,0.12)]">
                                    Thao tác
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                        {filteredStaff.map((s) => {
                            const sName =
                                s.name || s.fullName || s.username || 'Nhân sự';
                            const safeStaffCode = getSafeStaffCode(s);
                            const { sRoleId, role } = resolveStaffRole(s, rolesConfig);
                            const isLocked = s.status === 'locked' || s.active === false;
                            const isSysAdmin = sRoleId === 'ROLE_SYSADMIN';

                            return (
                                <tr
                                    key={s.id}
                                    className="group hover:bg-canvas transition-colors duration-150"
                                >
                                    <td className="px-4 py-3.5 align-middle">
                                        <div className="flex items-start gap-3">
                                            <span
                                                aria-hidden="true"
                                                className={[
                                                    'w-9 h-9 rounded-control border font-mono text-mono-xs font-semibold flex items-center justify-center shrink-0 mt-0.5',
                                                    isSysAdmin
                                                        ? 'bg-primary-soft border-primary-border text-primary'
                                                        : 'bg-surface-recessed border-hairline text-on-surface',
                                                ].join(' ')}
                                            >
                                                {getAvatarInitials(sName, 'NV')}
                                            </span>
                                            <div className="min-w-0 flex flex-col gap-0.5">
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                                    <span className="font-body text-body-sm font-medium text-on-surface">
                                                        {sName}
                                                    </span>
                                                    {safeStaffCode && (
                                                        <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                            {safeStaffCode}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-on-surface-muted">
                                                    <span className="inline-flex items-center gap-1 font-body text-[12px] min-w-0">
                                                        <EnvelopeSimple
                                                            size={13}
                                                            weight="regular"
                                                            aria-hidden="true"
                                                            className="text-on-surface-subtle shrink-0"
                                                        />
                                                        <span className="truncate max-w-[200px]">
                                                            {s.email || '—'}
                                                        </span>
                                                    </span>
                                                    <span className="inline-flex items-center gap-1 font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                        <Phone
                                                            size={12}
                                                            weight="regular"
                                                            aria-hidden="true"
                                                            className="shrink-0"
                                                        />
                                                        <span>{s.phone || '—'}</span>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="px-4 py-3.5 align-middle">
                                        <div className="flex flex-col items-start gap-1">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-recessed border border-hairline font-label text-[12px] font-medium text-on-surface whitespace-nowrap">
                                                <span
                                                    aria-hidden="true"
                                                    className="w-2 h-2 rounded-full shrink-0"
                                                    style={{
                                                        backgroundColor:
                                                            role.badgeColor || '#52525B',
                                                    }}
                                                />
                                                <span>{role.name}</span>
                                            </span>
                                        </div>
                                    </td>

                                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                                        <div className="flex flex-col items-start gap-1">
                                            <StatusPill
                                                status={isLocked ? 'Đã khóa' : 'Hoạt động'}
                                                size="sm"
                                            />
                                            <span className="inline-flex items-center gap-1 font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                <Clock
                                                    size={12}
                                                    weight="regular"
                                                    aria-hidden="true"
                                                    className="shrink-0"
                                                />
                                                <span>{s.lastLogin || 'Chưa đăng nhập'}</span>
                                            </span>
                                        </div>
                                    </td>

                                    {canManageStaff && (
                                        <td className="sticky right-0 z-10 bg-surface group-hover:bg-canvas border-l border-hairline px-4 py-3.5 align-middle text-right whitespace-nowrap shadow-[-6px_0_12px_-8px_rgba(24,24,27,0.12)] transition-colors duration-150">
                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    leftIcon={
                                                        <PencilSimple
                                                            size={14}
                                                            weight="regular"
                                                            aria-hidden="true"
                                                        />
                                                    }
                                                    onClick={() => onOpenEditStaffModal(s)}
                                                    aria-label={`Sửa nhân sự ${sName}`}
                                                >
                                                    Sửa
                                                </Button>
                                                <Button
                                                    variant={isLocked ? 'secondary' : 'danger'}
                                                    size="sm"
                                                    leftIcon={
                                                        isLocked ? (
                                                            <LockSimpleOpen
                                                                size={14}
                                                                weight="regular"
                                                                aria-hidden="true"
                                                            />
                                                        ) : (
                                                            <LockSimple
                                                                size={14}
                                                                weight="regular"
                                                                aria-hidden="true"
                                                            />
                                                        )
                                                    }
                                                    onClick={() =>
                                                        onOpenToggleConfirm(s, sName, isLocked)
                                                    }
                                                    aria-label={
                                                        isLocked
                                                            ? `Mở khóa tài khoản ${sName}`
                                                            : `Khóa tài khoản ${sName}`
                                                    }
                                                >
                                                    {isLocked ? 'Mở khóa' : 'Khóa'}
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    leftIcon={
                                                        <Trash
                                                            size={14}
                                                            weight="regular"
                                                            aria-hidden="true"
                                                        />
                                                    }
                                                    onClick={() =>
                                                        onOpenDeleteConfirm(s, sName)
                                                    }
                                                    aria-label={`Xóa nhân sự ${sName}`}
                                                    className="text-status-occupied-text hover:bg-status-occupied-bg/70 hover:text-status-occupied-text"
                                                >
                                                    Xóa
                                                </Button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
