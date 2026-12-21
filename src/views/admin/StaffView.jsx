/**
 * Danh sách nhân sự, phân gán vai trò và quản lý tài khoản nội bộ.
 * Chỉ hiển thị nút thêm và cột thao tác khi có quyền manage_staff.
 */

import React, { useMemo, useState } from 'react';
import {
    ArrowsClockwise,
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
    WarningCircle,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { getAvatarInitials } from '../../utils/avatarUtils.js';
import { getRoleDisplayName, sanitizeEntityIdForDisplay } from '../../utils/displayLabels.js';
import { Button, ConfirmDialog, EmptyState, StatusPill } from '../../components/ui/index.js';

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
            name: getRoleDisplayName(sRoleId, rolesConfig),
            badgeColor: '#52525B',
        },
    };
}

function getSafeStaffCode(staff) {
    const safeId = sanitizeEntityIdForDisplay(staff?.id);
    if (safeId) return safeId;
    return staff?.username ? `@${staff.username}` : '';
}

export default function StaffView({
    staffUsers = [],
    rolesConfig = [],
    error = false,
    onRetry,
    checkPermission,
    onOpenAddStaffModal,
    onOpenEditStaffModal,
    onToggleStaffStatus,
    onDeleteStaffUser,
}) {
    const [searchVal, setSearchVal] = useState('');
    const [filterRoleId, setFilterRoleId] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [confirmAction, setConfirmAction] = useState(null); // { type: 'toggle' | 'delete', staff, isLocked, displayName }
    const [isProcessingAction, setIsProcessingAction] = useState(false);
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetry = async () => {
        if (!onRetry || isRetrying) return;
        setIsRetrying(true);
        try {
            await onRetry();
        } finally {
            setIsRetrying(false);
        }
    };

    const canManageStaff = Boolean(checkPermission?.('manage_staff'));

    const roleOptions = useMemo(() => {
        const seen = new Set();
        return rolesConfig.reduce((acc, role) => {
            const canonicalId = normalizeRoleId(role?.id);
            if (!canonicalId || seen.has(canonicalId)) return acc;
            seen.add(canonicalId);
            acc.push({
                id: canonicalId,
                name: role.name && !/^ROLE_/i.test(role.name) ? role.name : getRoleDisplayName(canonicalId, rolesConfig),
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
            const isLocked = s.status === 'locked' || s.active === false;

            const matchSearch =
                !q || sName.includes(q) || sEmail.includes(q) || sId.includes(q);
            const matchRole =
                normalizedFilter === 'ALL' || sRoleId === normalizedFilter;
            const matchStatus =
                statusFilter === 'ALL' ||
                (statusFilter === 'locked' ? isLocked : !isLocked);
            return matchSearch && matchRole && matchStatus;
        });
    }, [staffUsers, searchVal, filterRoleId, statusFilter]);

    const hasActiveFilter = Boolean(
        searchVal.trim() || filterRoleId !== 'ALL' || statusFilter !== 'ALL'
    );

    const handleResetFilters = () => {
        setSearchVal('');
        setFilterRoleId('ALL');
        setStatusFilter('ALL');
    };

    const activeCount = staffUsers.filter(
        (s) => s.status !== 'locked' && s.active !== false
    ).length;
    const lockedCount = staffUsers.length - activeCount;

    const handleOpenToggleConfirm = (staff, displayName, isLocked) => {
        setConfirmAction({ type: 'toggle', staff, isLocked, displayName });
    };

    const handleOpenDeleteConfirm = (staff, displayName) => {
        setConfirmAction({ type: 'delete', staff, isLocked: false, displayName });
    };

    const handleConfirmStaffAction = async () => {
        if (!confirmAction || isProcessingAction) return;
        setIsProcessingAction(true);
        try {
            if (confirmAction.type === 'toggle') {
                await onToggleStaffStatus?.(confirmAction.staff.id);
            } else if (confirmAction.type === 'delete') {
                await onDeleteStaffUser?.(confirmAction.staff.id, { skipConfirm: true });
            }
        } finally {
            setIsProcessingAction(false);
            setConfirmAction(null);
        }
    };

    return (
        <div id="users-management" className="flex flex-col gap-5">
            {/* Error Banner when cached staff exist */}
            {error && staffUsers.length > 0 && (
                <div
                    role="alert"
                    className="bg-status-occupied-bg/60 border border-status-occupied-dot/30 rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                    <div className="flex items-center gap-2.5 text-status-occupied-text font-body text-body-sm">
                        <WarningCircle size={18} weight="fill" className="shrink-0" aria-hidden="true" />
                        <span>Không thể cập nhật danh sách nhân sự mới nhất từ máy chủ.</span>
                    </div>
                    {onRetry && (
                        <Button
                            variant="secondary"
                            size="sm"
                            loading={isRetrying}
                            leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                            onClick={handleRetry}
                        >
                            Thử lại
                        </Button>
                    )}
                </div>
            )}

            {/* Toolbar: Search, Role Filter, Status Filter & Add Action */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 flex-1 min-w-0">
                    <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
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
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[200px] rounded-control border border-hairline bg-surface px-3.5 font-mono text-mono-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả vai trò ({staffUsers.length})</option>
                        {roleOptions.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        aria-label="Lọc theo trạng thái tài khoản"
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[180px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả trạng thái ({staffUsers.length})</option>
                        <option value="active">Hoạt động ({activeCount})</option>
                        <option value="locked">Đã khóa ({lockedCount})</option>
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

            {error && staffUsers.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-6">
                    <EmptyState
                        icon={WarningCircle}
                        title="Không thể tải danh sách nhân sự"
                        description="Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng thử lại."
                        action={
                            onRetry ? (
                                <Button
                                    variant="primary"
                                    size="md"
                                    loading={isRetrying}
                                    leftIcon={<ArrowsClockwise size={16} weight="regular" aria-hidden="true" />}
                                    onClick={handleRetry}
                                >
                                    Thử lại
                                </Button>
                            ) : undefined
                        }
                    />
                </div>
            ) : filteredStaff.length === 0 ? (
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
                                                                    handleOpenToggleConfirm(s, sName, isLocked)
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
                                                                    handleOpenDeleteConfirm(s, sName)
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

                    {/* Mobile Card List View */}
                    <div className="md:hidden flex flex-col gap-3">
                        {filteredStaff.map((s) => {
                            const sName =
                                s.name || s.fullName || s.username || 'Nhân sự';
                            const safeStaffCode = getSafeStaffCode(s);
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
                                                onClick={() =>
                                                    handleOpenToggleConfirm(s, sName, isLocked)
                                                }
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
                                                onClick={() => handleOpenDeleteConfirm(s, sName)}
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

            {/* Confirm Dialog for Lock/Unlock & Delete */}
            <ConfirmDialog
                isOpen={Boolean(confirmAction)}
                onClose={() => {
                    if (!isProcessingAction) setConfirmAction(null);
                }}
                onConfirm={handleConfirmStaffAction}
                isLoading={isProcessingAction}
                tone={
                    confirmAction?.type === 'delete'
                        ? 'danger'
                        : confirmAction?.isLocked
                          ? 'primary'
                          : 'warning'
                }
                title={
                    confirmAction?.type === 'delete'
                        ? 'Xóa tài khoản nhân sự?'
                        : confirmAction?.isLocked
                          ? 'Mở khóa tài khoản nhân sự?'
                          : 'Tạm khóa tài khoản nhân sự?'
                }
                description={
                    confirmAction?.type === 'delete'
                        ? `Bạn có chắc chắn muốn xóa tài khoản "${confirmAction.displayName}" khỏi hệ thống? Thao tác này không thể hoàn tác.`
                        : confirmAction?.isLocked
                          ? `Mở khóa sẽ cho phép "${confirmAction.displayName}" đăng nhập và sử dụng lại hệ thống quản trị.`
                          : `Tạm khóa sẽ ngăn "${confirmAction?.displayName}" đăng nhập vào hệ thống cho tới khi được mở khóa lại.`
                }
                confirmLabel={
                    confirmAction?.type === 'delete'
                        ? 'Xóa nhân sự'
                        : confirmAction?.isLocked
                          ? 'Mở khóa tài khoản'
                          : 'Khóa tài khoản'
                }
                cancelLabel="Hủy bỏ"
            />
        </div>
    );
}
