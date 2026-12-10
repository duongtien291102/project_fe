/**
 * ============================================================================
 * VIEW: StaffView
 * ============================================================================
 * Danh sách nhân sự, phân gán vai trò và quản lý tài khoản nội bộ.
 * Chỉ hiển thị nút thêm và cột thao tác khi có quyền manage_staff.
 */

import React, { useMemo, useState } from 'react';
import {
    Clock,
    EnvelopeSimple,
    LockSimple,
    LockSimpleOpen,
    MagnifyingGlass,
    PencilSimple,
    Phone,
    Trash,
    UserPlus,
    UsersThree,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { Button, EmptyState, StatusPill } from '../../components/ui/index.js';

function getInitials(name) {
    const tokens = String(name || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (tokens.length === 0) return 'NV';
    if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
    return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
}

function resolveStaffRole(staff, rolesConfig) {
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
            name: sRoleId || 'Nhân sự',
            badgeColor: '#52525B',
        },
    };
}

export default function StaffView({
    staffUsers = [],
    rolesConfig = [],
    checkPermission,
    onOpenAddStaffModal,
    onOpenEditStaffModal,
    onToggleStaffStatus,
    onDeleteStaffUser,
}) {
    const [searchVal, setSearchVal] = useState('');
    const [filterRoleId, setFilterRoleId] = useState('ALL');

    const canManageStaff = Boolean(checkPermission?.('manage_staff'));

    const roleOptions = useMemo(() => {
        const seen = new Set();
        return rolesConfig.reduce((acc, role) => {
            const canonicalId = normalizeRoleId(role?.id);
            if (!canonicalId || seen.has(canonicalId)) return acc;
            seen.add(canonicalId);
            acc.push({
                id: canonicalId,
                name: role.name || canonicalId,
            });
            return acc;
        }, []);
    }, [rolesConfig]);

    const filteredStaff = useMemo(() => {
        const q = searchVal.trim().toLowerCase();
        const normalizedFilter =
            filterRoleId === 'ALL' ? 'ALL' : normalizeRoleId(filterRoleId);

        return staffUsers.filter((s) => {
            const sName = (s.name || s.fullName || s.username || '').toLowerCase();
            const sEmail = (s.email || '').toLowerCase();
            const sId = (s.id || '').toLowerCase();
            const sRoleId = normalizeRoleId(
                s.roleId || (Array.isArray(s.roles) && s.roles[0]) || ''
            );

            const matchSearch =
                !q || sName.includes(q) || sEmail.includes(q) || sId.includes(q);
            const matchRole =
                normalizedFilter === 'ALL' || sRoleId === normalizedFilter;
            return matchSearch && matchRole;
        });
    }, [staffUsers, searchVal, filterRoleId]);

    const hasActiveFilter = Boolean(searchVal.trim() || filterRoleId !== 'ALL');

    const handleResetFilters = () => {
        setSearchVal('');
        setFilterRoleId('ALL');
    };

    const activeCount = staffUsers.filter(
        (s) => s.status !== 'locked' && s.active !== false
    ).length;

    return (
        <div id="users-management" className="flex flex-col gap-5">
            {/* Toolbar: Search, Role Filter & Add Action */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
                    <div className="relative flex-1 sm:max-w-xs">
                        <MagnifyingGlass
                            size={17}
                            weight="regular"
                            aria-hidden="true"
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-subtle pointer-events-none"
                        />
                        <input
                            type="text"
                            value={searchVal}
                            onChange={(e) => setSearchVal(e.target.value)}
                            placeholder="Tìm họ tên, email hoặc mã NV..."
                            aria-label="Tìm kiếm nhân sự"
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <select
                        value={filterRoleId}
                        onChange={(e) => setFilterRoleId(e.target.value)}
                        aria-label="Lọc theo vai trò"
                        className="min-h-[44px] sm:w-64 rounded-control border border-hairline bg-surface px-3.5 font-mono text-mono-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                        <option value="ALL">Tất cả vai trò ({staffUsers.length})</option>
                        {roleOptions.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.name} ({r.id})
                            </option>
                        ))}
                    </select>

                    <span className="inline-flex items-center self-start sm:self-auto px-3 py-1.5 rounded-full bg-surface-recessed border border-hairline font-mono text-mono-xs text-on-surface-muted tabular-nums whitespace-nowrap">
                        {filteredStaff.length} / {staffUsers.length} nhân sự · {activeCount} hoạt động
                    </span>
                </div>

                {canManageStaff && (
                    <Button
                        variant="primary"
                        size="md"
                        leftIcon={<UserPlus size={18} weight="regular" aria-hidden="true" />}
                        onClick={onOpenAddStaffModal}
                        className="w-full sm:w-auto shrink-0"
                    >
                        Thêm nhân viên mới
                    </Button>
                )}
            </div>

            {filteredStaff.length === 0 ? (
                <EmptyState
                    icon={UsersThree}
                    title={
                        hasActiveFilter
                            ? 'Không tìm thấy nhân sự phù hợp'
                            : 'Chưa có tài khoản nhân sự nội bộ'
                    }
                    description={
                        hasActiveFilter
                            ? 'Thử thay đổi từ khóa tìm kiếm hoặc chọn lại vai trò khác.'
                            : 'Danh sách nhân viên nội bộ hiện đang trống. Thêm tài khoản đầu tiên để phân quyền vận hành.'
                    }
                    actionLabel={
                        hasActiveFilter
                            ? 'Xóa bộ lọc'
                            : canManageStaff
                              ? 'Thêm nhân viên mới'
                              : undefined
                    }
                    actionVariant={hasActiveFilter ? 'secondary' : 'primary'}
                    actionIcon={
                        !hasActiveFilter && canManageStaff ? (
                            <UserPlus size={17} weight="regular" aria-hidden="true" />
                        ) : undefined
                    }
                    onAction={
                        hasActiveFilter
                            ? handleResetFilters
                            : canManageStaff
                              ? onOpenAddStaffModal
                              : undefined
                    }
                />
            ) : (
                <>
                    {/* Desktop Table View */}
                    <div className="hidden md:block bg-surface border border-hairline rounded-card overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-surface-recessed border-b border-hairline">
                                        <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                            Nhân sự
                                        </th>
                                        <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                            Email &amp; SĐT
                                        </th>
                                        <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                            Vai trò
                                        </th>
                                        <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                            Đăng nhập cuối
                                        </th>
                                        <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                            Trạng thái
                                        </th>
                                        {canManageStaff && (
                                            <th className="px-4 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right">
                                                Thao tác
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {filteredStaff.map((s) => {
                                        const sName =
                                            s.name || s.fullName || s.username || s.id || 'Nhân sự';
                                        const { sRoleId, role } = resolveStaffRole(s, rolesConfig);
                                        const isLocked = s.status === 'locked' || s.active === false;
                                        const isSysAdmin = sRoleId === 'ROLE_SYSADMIN';

                                        return (
                                            <tr
                                                key={s.id}
                                                className="hover:bg-canvas transition-colors duration-150"
                                            >
                                                <td className="px-4 py-3.5 align-middle">
                                                    <div className="flex items-center gap-3">
                                                        <span
                                                            aria-hidden="true"
                                                            className={[
                                                                'w-9 h-9 rounded-control border font-mono text-mono-xs font-semibold flex items-center justify-center shrink-0',
                                                                isSysAdmin
                                                                    ? 'bg-primary-soft border-primary-border text-primary'
                                                                    : 'bg-surface-recessed border-hairline text-on-surface',
                                                            ].join(' ')}
                                                        >
                                                            {getInitials(sName)}
                                                        </span>
                                                        <div className="min-w-0">
                                                            <div className="font-body text-body-sm font-medium text-on-surface truncate">
                                                                {sName}
                                                            </div>
                                                            <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                                {s.id}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3.5 align-middle">
                                                    <div className="flex flex-col gap-0.5">
                                                        <div className="inline-flex items-center gap-1.5 font-body text-body-sm text-on-surface">
                                                            <EnvelopeSimple
                                                                size={14}
                                                                weight="regular"
                                                                aria-hidden="true"
                                                                className="text-on-surface-subtle shrink-0"
                                                            />
                                                            <span className="truncate max-w-[220px]">
                                                                {s.email || '—'}
                                                            </span>
                                                        </div>
                                                        <div className="inline-flex items-center gap-1.5 font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                            <Phone
                                                                size={13}
                                                                weight="regular"
                                                                aria-hidden="true"
                                                                className="shrink-0"
                                                            />
                                                            <span>{s.phone || '—'}</span>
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
                                                        {sRoleId && (
                                                            <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                                {sRoleId}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3.5 align-middle font-mono text-mono-xs text-on-surface-muted tabular-nums whitespace-nowrap">
                                                    {s.lastLogin || 'Chưa đăng nhập'}
                                                </td>

                                                <td className="px-4 py-3.5 align-middle">
                                                    <StatusPill
                                                        status={isLocked ? 'Đã khóa' : 'Hoạt động'}
                                                    />
                                                </td>

                                                {canManageStaff && (
                                                    <td className="px-4 py-3.5 align-middle text-right">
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
                                                                onClick={() => onToggleStaffStatus(s.id)}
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
                                                                onClick={() => onDeleteStaffUser(s.id)}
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

                    {/* Mobile Card List View */}
                    <div className="md:hidden flex flex-col gap-3">
                        {filteredStaff.map((s) => {
                            const sName =
                                s.name || s.fullName || s.username || s.id || 'Nhân sự';
                            const { sRoleId, role } = resolveStaffRole(s, rolesConfig);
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
                                                {getInitials(sName)}
                                            </span>
                                            <div className="min-w-0">
                                                <h3 className="font-body text-body-sm font-medium text-on-surface truncate">
                                                    {sName}
                                                </h3>
                                                <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                    {s.id}
                                                </p>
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
                                        {sRoleId && (
                                            <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                {sRoleId}
                                            </span>
                                        )}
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
                                                <span>{s.lastLogin || 'Chưa đăng nhập'}</span>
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
                                                onClick={() => onToggleStaffStatus(s.id)}
                                                className="min-h-[40px]"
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
                                                onClick={() => onDeleteStaffUser(s.id)}
                                                className="min-h-[40px] text-status-occupied-text hover:bg-status-occupied-bg/70 hover:text-status-occupied-text"
                                            >
                                                Xóa
                                            </Button>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}
