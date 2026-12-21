/**
 * Ma trận cấu hình phân quyền chi tiết cho từng vai trò chức danh
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
    ArrowCounterClockwise,
    ArrowsClockwise,
    FloppyDisk,
    FolderSimple,
    LockSimple,
    Plus,
    ShieldCheck,
    Trash,
    WarningCircle,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { getRoleDisplayName } from '../../utils/displayLabels.js';
import { Button, ConfirmDialog, EmptyState } from '../../components/ui/index.js';

const PROTECTED_SYSTEM_ROLES = new Set([
    'ROLE_SYSADMIN',
    'ROLE_ADMIN',
    'ROLE_MANAGER',
    'ROLE_RECEPTIONIST',
    'ROLE_CASHIER',
    'ROLE_HOUSEKEEPING',
    'ROLE_USER',
]);

export default function PermissionsView({
    rolesConfig = [],
    permissionGroups = [],
    error = false,
    onRetry,
    onPermissionToggle,
    onOpenNewRoleModal,
    onResetRolesMatrix,
    onSavePermissions,
    onDeleteRole,
    isSavingPermissions = false,
    dirtyRolesCount = 0,
}) {
    const [selectedRoleId, setSelectedRoleId] = useState('');
    const [rolePendingDelete, setRolePendingDelete] = useState(null);
    const [isDeletingRole, setIsDeletingRole] = useState(false);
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

    useEffect(() => {
        if (rolesConfig.length === 0) {
            if (selectedRoleId !== '') setSelectedRoleId('');
            return;
        }
        const exists = rolesConfig.some((r) => r.id === selectedRoleId);
        if (!exists) {
            const firstEditable = rolesConfig.find(
                (r) => normalizeRoleId(r.id) !== 'ROLE_SYSADMIN'
            );
            setSelectedRoleId((firstEditable || rolesConfig[0]).id);
        }
    }, [rolesConfig, selectedRoleId]);

    const totalPermissions = useMemo(
        () =>
            permissionGroups.reduce(
                (sum, group) => sum + (group.permissions?.length || 0),
                0
            ),
        [permissionGroups]
    );

    const selectedRole = useMemo(
        () => rolesConfig.find((r) => r.id === selectedRoleId) || rolesConfig[0] || null,
        [rolesConfig, selectedRoleId]
    );

    const selectedCanonicalId = selectedRole ? normalizeRoleId(selectedRole.id) : '';
    const selectedIsSysAdmin = selectedCanonicalId === 'ROLE_SYSADMIN';
    const selectedIsSystemRole = PROTECTED_SYSTEM_ROLES.has(selectedCanonicalId);

    const handleConfirmDeleteRole = async () => {
        if (!rolePendingDelete || !onDeleteRole) return;
        setIsDeletingRole(true);
        try {
            const res = await onDeleteRole(rolePendingDelete.id);
            if (res?.ok !== false) {
                setRolePendingDelete(null);
            }
        } finally {
            setIsDeletingRole(false);
        }
    };

    const selectedGrantedCount = useMemo(() => {
        if (!selectedRole) return 0;
        return permissionGroups.reduce((count, group) => {
            const groupCount = (group.permissions || []).filter(
                (perm) => Boolean(selectedRole.permissions?.[perm.key])
            ).length;
            return count + groupCount;
        }, 0);
    }, [selectedRole, permissionGroups]);

    return (
        <div id="permissions-config" className="scroll-mt-20 flex flex-col gap-5">
            {/* Error Banner when cached roles exist */}
            {error && rolesConfig.length > 0 && (
                <div
                    role="alert"
                    className="bg-status-occupied-bg/60 border border-status-occupied-dot/30 rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                    <div className="flex items-center gap-2.5 text-status-occupied-text font-body text-body-sm">
                        <WarningCircle size={18} weight="fill" className="shrink-0" aria-hidden="true" />
                        <span>Không thể cập nhật cấu hình phân quyền mới nhất từ máy chủ.</span>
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

            {/* Toolbar — dính ngay dưới topbar h-16 để không bị che khi cuộn */}
            <div className="scroll-mt-20 md:sticky md:top-16 z-20 bg-surface/95 backdrop-blur-sm [@media(prefers-reduced-transparency:reduce)]:bg-surface border border-hairline rounded-card p-4 sm:p-5 shadow-card flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-headline text-title-md text-on-surface">
                            Ma trận phân quyền vai trò
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-recessed border border-hairline font-mono text-mono-xs text-on-surface-muted tabular-nums">
                            {totalPermissions} quyền · {permissionGroups.length} nhóm · {rolesConfig.length} vai trò
                        </span>
                        {dirtyRolesCount > 0 && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-status-pending-bg border border-status-pending-dot/40 font-mono text-mono-xs font-semibold text-status-pending-text tabular-nums">
                                {dirtyRolesCount} vai trò chưa lưu
                            </span>
                        )}
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        7 vai trò mặc định được bảo vệ khỏi xóa; Quản trị hệ thống luôn giữ toàn quyền.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                        variant="secondary"
                        size="md"
                        leftIcon={<Plus size={16} weight="bold" aria-hidden="true" />}
                        onClick={onOpenNewRoleModal}
                    >
                        Tạo vai trò mới
                    </Button>
                    <Button
                        variant="secondary"
                        size="md"
                        leftIcon={
                            <ArrowCounterClockwise
                                size={16}
                                weight="regular"
                                aria-hidden="true"
                            />
                        }
                        onClick={onResetRolesMatrix}
                    >
                        Khôi phục gốc
                    </Button>
                    <Button
                        variant="primary"
                        size="md"
                        loading={isSavingPermissions}
                        leftIcon={<FloppyDisk size={16} weight="regular" aria-hidden="true" />}
                        onClick={onSavePermissions}
                    >
                        Lưu cấu hình
                    </Button>
                </div>
            </div>

            {error && rolesConfig.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-6">
                    <EmptyState
                        icon={WarningCircle}
                        title="Không thể tải cấu hình phân quyền"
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
            ) : rolesConfig.length === 0 ? (
                <EmptyState
                    icon={ShieldCheck}
                    title="Chưa tải được cấu hình phân quyền"
                    description="Danh sách vai trò hiện đang trống. Hãy đồng bộ lại từ máy chủ hoặc tạo vai trò chức danh mới."
                    action={
                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                            <Button
                                variant="secondary"
                                size="md"
                                leftIcon={
                                    <ArrowCounterClockwise
                                        size={16}
                                        weight="regular"
                                        aria-hidden="true"
                                    />
                                }
                                onClick={onResetRolesMatrix}
                            >
                                Khôi phục gốc
                            </Button>
                            <Button
                                variant="primary"
                                size="md"
                                leftIcon={<Plus size={16} weight="bold" aria-hidden="true" />}
                                onClick={onOpenNewRoleModal}
                            >
                                Tạo vai trò mới
                            </Button>
                        </div>
                    }
                />
            ) : (
                <>
                    {/* Desktop Sticky Matrix Table */}
                    <div className="hidden md:block bg-surface border border-hairline rounded-card overflow-hidden">
                        <div
                            tabIndex={0}
                            role="region"
                            aria-label="Ma trận phân quyền vai trò"
                            className="overflow-x-auto"
                        >
                            <table
                                id="permissionsMatrixTable"
                                className="w-full text-left border-collapse"
                            >
                                <thead>
                                    <tr className="bg-surface-recessed border-b border-hairline">
                                        <th className="sticky left-0 z-20 bg-surface-recessed border-r border-hairline px-3.5 py-2.5 w-[232px] min-w-[216px] max-w-[250px] font-mono text-mono-xs uppercase text-on-surface-muted">
                                            Nhóm &amp; Quyền hạn
                                        </th>
                                        {rolesConfig.map((r) => {
                                            const canonicalId = normalizeRoleId(r.id);
                                            const isSysAdmin = canonicalId === 'ROLE_SYSADMIN';
                                            const isCustomRole =
                                                !PROTECTED_SYSTEM_ROLES.has(canonicalId);
                                            const roleLabel =
                                                r.name && !/^ROLE_/i.test(r.name)
                                                    ? r.name
                                                    : getRoleDisplayName(r.id, rolesConfig);
                                            return (
                                                <th
                                                    key={r.id}
                                                    className="min-w-[96px] max-w-[116px] px-1.5 py-2.5 text-center align-top"
                                                >
                                                    <div className="flex flex-col items-center gap-1">
                                                        <div className="flex items-center justify-center gap-1 max-w-full">
                                                            <span
                                                                title={roleLabel}
                                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface border border-hairline font-label text-[11px] leading-[14px] font-semibold text-on-surface max-w-full"
                                                            >
                                                                <span
                                                                    aria-hidden="true"
                                                                    className="w-2 h-2 rounded-full shrink-0"
                                                                    style={{
                                                                        backgroundColor:
                                                                            r.badgeColor ||
                                                                            '#0F5132',
                                                                    }}
                                                                />
                                                                <span className="line-clamp-2 break-words">
                                                                    {roleLabel}
                                                                </span>
                                                                {isSysAdmin && (
                                                                    <LockSimple
                                                                        size={11}
                                                                        weight="fill"
                                                                        aria-label="Vai trò được bảo vệ"
                                                                        className="text-primary shrink-0"
                                                                    />
                                                                )}
                                                            </span>
                                                            {isCustomRole && onDeleteRole && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setRolePendingDelete(r)
                                                                    }
                                                                    title={`Xóa vai trò tùy chỉnh ${roleLabel}`}
                                                                    aria-label={`Xóa vai trò ${roleLabel}`}
                                                                    className="w-6 h-6 rounded-[6px] inline-flex items-center justify-center text-on-surface-subtle hover:text-status-occupied-text hover:bg-status-occupied-bg transition-colors shrink-0 cursor-pointer"
                                                                >
                                                                    <Trash
                                                                        size={13}
                                                                        weight="regular"
                                                                        aria-hidden="true"
                                                                    />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </th>
                                            );
                                        })}
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-hairline">
                                    {permissionGroups.map((group, gIdx) => (
                                        <React.Fragment key={group.groupName || gIdx}>
                                            <tr className="bg-canvas">
                                                <td className="sticky left-0 z-10 bg-canvas border-r border-hairline px-3.5 py-2 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                                    <span className="inline-flex items-center gap-2">
                                                        <FolderSimple
                                                            size={14}
                                                            weight="regular"
                                                            aria-hidden="true"
                                                            className="text-primary shrink-0"
                                                        />
                                                        <span>{group.groupName}</span>
                                                    </span>
                                                </td>
                                                <td
                                                    colSpan={rolesConfig.length}
                                                    className="bg-canvas"
                                                />
                                            </tr>

                                            {(group.permissions || []).map((perm) => (
                                                <tr
                                                    key={perm.key}
                                                    className="group hover:bg-canvas/70 transition-colors duration-150"
                                                >
                                                    <td className="sticky left-0 z-10 bg-surface group-hover:bg-canvas border-r border-hairline px-3.5 py-2.5 align-top transition-colors duration-150">
                                                        <div className="font-body text-[13px] leading-[18px] font-medium text-on-surface">
                                                            {perm.label}
                                                        </div>
                                                        {perm.desc && (
                                                            <div className="font-body text-[11px] leading-[15px] text-on-surface-subtle mt-0.5">
                                                                {perm.desc}
                                                            </div>
                                                        )}
                                                    </td>

                                                    {rolesConfig.map((r) => {
                                                        const isSysAdmin =
                                                            normalizeRoleId(r.id) ===
                                                            'ROLE_SYSADMIN';
                                                        const isChecked = Boolean(
                                                            r.permissions && r.permissions[perm.key]
                                                        );

                                                        return (
                                                            <td
                                                                key={r.id}
                                                                className="px-1.5 py-1.5 text-center align-middle"
                                                            >
                                                                <label
                                                                    className={[
                                                                        'min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-control transition-colors duration-150',
                                                                        isSysAdmin
                                                                            ? 'cursor-not-allowed'
                                                                            : 'cursor-pointer hover:bg-primary-soft/60',
                                                                    ].join(' ')}
                                                                    title={
                                                                        isSysAdmin
                                                                            ? 'Quản trị hệ thống luôn giữ toàn quyền'
                                                                            : `${r.name}: ${perm.label}`
                                                                    }
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={isChecked}
                                                                        disabled={isSysAdmin}
                                                                        onChange={() =>
                                                                            onPermissionToggle(
                                                                                r.id,
                                                                                perm.key
                                                                            )
                                                                        }
                                                                        aria-label={`${perm.label} cho vai trò ${r.name}`}
                                                                        className="w-[18px] h-[18px] rounded-[4px] border-hairline accent-[#0F5132] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                                                    />
                                                                </label>
                                                            </td>
                                                        );
                                                    })}
                                                </tr>
                                            ))}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Mobile Role Selector + 6 Permission Group Cards */}
                    <div className="md:hidden flex flex-col gap-4">
                        {selectedRole && (
                            <div className="bg-surface border border-hairline rounded-card p-3.5 flex flex-col gap-3">
                                <label
                                    htmlFor="mobile-rbac-role-select"
                                    className="font-mono text-mono-xs uppercase text-on-surface-subtle"
                                >
                                    Chọn vai trò cấu hình
                                </label>
                                <select
                                    id="mobile-rbac-role-select"
                                    value={selectedRole.id}
                                    onChange={(e) => setSelectedRoleId(e.target.value)}
                                    className="min-h-[44px] w-full rounded-control border border-hairline bg-surface px-3 font-mono text-mono-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                                >
                                    {rolesConfig.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.name && !/^ROLE_/i.test(r.name) ? r.name : getRoleDisplayName(r.id, rolesConfig)}
                                        </option>
                                    ))}
                                </select>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline">
                                    <span className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface">
                                        <span
                                            aria-hidden="true"
                                            className="w-2.5 h-2.5 rounded-full shrink-0"
                                            style={{
                                                backgroundColor:
                                                    selectedRole.badgeColor || '#0F5132',
                                            }}
                                        />
                                        <span>{selectedRole.name}</span>
                                        {selectedIsSysAdmin && (
                                            <LockSimple
                                                size={13}
                                                weight="fill"
                                                aria-hidden="true"
                                                className="text-primary"
                                            />
                                        )}
                                    </span>

                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-soft text-primary border border-primary-border font-mono text-mono-xs tabular-nums">
                                        {selectedGrantedCount} / {totalPermissions} quyền
                                    </span>
                                </div>

                                {selectedIsSysAdmin && (
                                    <p className="font-body text-[12px] text-on-surface-subtle">
                                        Vai trò hệ thống này luôn giữ toàn quyền và không thể tắt quyền.
                                    </p>
                                )}

                                {!selectedIsSystemRole && onDeleteRole && (
                                    <Button
                                        variant="danger"
                                        size="sm"
                                        leftIcon={<Trash size={15} weight="regular" aria-hidden="true" />}
                                        onClick={() => setRolePendingDelete(selectedRole)}
                                        className="self-start"
                                    >
                                        Xóa vai trò
                                    </Button>
                                )}
                            </div>
                        )}

                        {selectedRole &&
                            permissionGroups.map((group, gIdx) => (
                                <section
                                    key={group.groupName || gIdx}
                                    className="bg-surface border border-hairline rounded-card overflow-hidden divide-y divide-hairline"
                                >
                                    <div className="px-4 py-2.5 bg-surface-recessed font-mono text-mono-xs uppercase text-on-surface-muted flex items-center gap-2">
                                        <FolderSimple
                                            size={14}
                                            weight="regular"
                                            aria-hidden="true"
                                            className="text-primary shrink-0"
                                        />
                                        <span>{group.groupName}</span>
                                    </div>

                                    {(group.permissions || []).map((perm) => {
                                        const isChecked = Boolean(
                                            selectedRole.permissions &&
                                                selectedRole.permissions[perm.key]
                                        );

                                        return (
                                            <label
                                                key={perm.key}
                                                className={[
                                                    'min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 transition-colors duration-150',
                                                    selectedIsSysAdmin
                                                        ? 'cursor-not-allowed'
                                                        : 'cursor-pointer active:bg-canvas',
                                                ].join(' ')}
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="font-body text-body-sm font-medium text-on-surface">
                                                        {perm.label}
                                                    </div>
                                                    {perm.desc && (
                                                        <div className="font-body text-[12px] leading-[17px] text-on-surface-subtle mt-0.5">
                                                            {perm.desc}
                                                        </div>
                                                    )}
                                                </div>

                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    disabled={selectedIsSysAdmin}
                                                    onChange={() =>
                                                        onPermissionToggle(
                                                            selectedRole.id,
                                                            perm.key
                                                        )
                                                    }
                                                    aria-label={`${perm.label} cho vai trò ${selectedRole.name}`}
                                                    className="w-5 h-5 rounded-[4px] border-hairline accent-[#0F5132] shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                                />
                                            </label>
                                        );
                                    })}
                                </section>
                            ))}
                    </div>
                </>
            )}

            <ConfirmDialog
                isOpen={Boolean(rolePendingDelete)}
                onClose={() => {
                    if (!isDeletingRole) setRolePendingDelete(null);
                }}
                onConfirm={handleConfirmDeleteRole}
                tone="danger"
                title={
                    rolePendingDelete
                        ? `Xóa vai trò "${rolePendingDelete.name}"?`
                        : 'Xóa vai trò?'
                }
                description={
                    rolePendingDelete
                        ? `Bạn có chắc muốn xóa vai trò tùy chỉnh "${rolePendingDelete.name}"? Thao tác sẽ bị từ chối nếu vẫn còn nhân sự hoặc tài khoản đang sử dụng vai trò này.`
                        : ''
                }
                confirmLabel="Xóa vai trò"
                cancelLabel="Hủy bỏ"
                isLoading={isDeletingRole}
            />
        </div>
    );
}
