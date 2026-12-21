/**
 * Danh sách thẻ nhân sự dành cho màn hình di động (< md).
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
import { getAvatarInitials } from '../../../utils/avatarUtils.js';
import { Button, StatusPill } from '../../../components/ui/index.js';
import { getSafeStaffCode, resolveStaffRole } from './StaffTable.jsx';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export default function StaffMobileCards({
    filteredStaff = [],
    rolesConfig = [],
    canManageStaff = false,
    onOpenEditStaffModal,
    onOpenToggleConfirm,
    onOpenDeleteConfirm,
}) {
    const { locale, tx } = useI18n();
    return (
        <div className="md:hidden flex flex-col gap-3">
            {filteredStaff.map((s) => {
                const sName =
                    s.name || s.fullName || s.username || tx('Nhân sự', 'Staff');
                const safeStaffCode = getSafeStaffCode(s);
                const { sRoleId, role } = resolveStaffRole(s, rolesConfig, locale);
                const isLocked = s.status === 'locked' || s.active === false;
                const isSysAdmin = sRoleId === 'ROLE_SYSADMIN';

                return (
                    <article
                        key={s.id}
                        className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <span
                                    aria-hidden="true"
                                    className={[
                                        'w-10 h-10 rounded-control border font-mono text-mono-xs font-semibold flex items-center justify-center shrink-0',
                                        isSysAdmin
                                            ? 'bg-primary-soft border-primary-border text-primary'
                                            : 'bg-surface-recessed border-hairline text-on-surface',
                                    ].join(' ')}
                                >
                                    {getAvatarInitials(sName, 'NV')}
                                </span>
                                <div className="min-w-0">
                                    <h3 className="font-body text-body-sm font-medium text-on-surface truncate">
                                        {sName}
                                    </h3>
                                    {safeStaffCode && (
                                        <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                            {safeStaffCode}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <StatusPill
                                status={isLocked ? 'Đã khóa' : 'Hoạt động'}
                                size="sm"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-recessed border border-hairline font-label text-[12px] font-medium text-on-surface">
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

                        <div className="grid grid-cols-1 gap-1.5 text-on-surface-muted border-t border-hairline pt-2.5">
                            <div className="inline-flex items-center gap-2 font-body text-[13px] min-w-0">
                                <EnvelopeSimple
                                    size={14}
                                    weight="regular"
                                    aria-hidden="true"
                                    className="text-on-surface-subtle shrink-0"
                                />
                                <span className="truncate">{s.email || '—'}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="inline-flex items-center gap-2 font-mono text-mono-xs tabular-nums">
                                    <Phone
                                        size={13}
                                        weight="regular"
                                        aria-hidden="true"
                                        className="text-on-surface-subtle shrink-0"
                                    />
                                    <span>{s.phone || '—'}</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                    <Clock
                                        size={13}
                                        weight="regular"
                                        aria-hidden="true"
                                        className="shrink-0"
                                    />
                                    <span>{s.lastLogin || tx('Chưa đăng nhập', 'Never logged in')}</span>
                                </span>
                            </div>
                        </div>

                        {canManageStaff && (
                            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-hairline">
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
                                    className="min-h-[40px]"
                                >
                                    {tx('Sửa', 'Edit')}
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
                                    className="min-h-[40px]"
                                >
                                    {isLocked ? tx('Mở khóa', 'Unlock') : tx('Khóa', 'Lock')}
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
                                    onClick={() => onOpenDeleteConfirm(s, sName)}
                                    className="min-h-[40px] text-status-occupied-text hover:bg-status-occupied-bg/70 hover:text-status-occupied-text"
                                >
                                    {tx('Xóa', 'Delete')}
                                </Button>
                            </div>
                        )}
                    </article>
                );
            })}
        </div>
    );
}
