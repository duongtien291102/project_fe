/**
 * Ma trận cấu hình phân quyền chi tiết cho từng vai trò chức danh
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
    ArrowCounterClockwise,
    ArrowsClockwise,
    FloppyDisk,
    Plus,
    ShieldCheck,
    WarningCircle,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { Button, ConfirmDialog, EmptyState } from '../../components/ui/index.js';
import PermissionsDesktopMatrix, {
    PROTECTED_SYSTEM_ROLES,
} from './permissions/PermissionsDesktopMatrix.jsx';
import PermissionsMobileEditor from './permissions/PermissionsMobileEditor.jsx';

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
                    <PermissionsDesktopMatrix
                        rolesConfig={rolesConfig}
                        permissionGroups={permissionGroups}
                        onPermissionToggle={onPermissionToggle}
                        onDeleteRole={onDeleteRole}
                        onRequestDeleteRole={setRolePendingDelete}
                    />

                    <PermissionsMobileEditor
                        rolesConfig={rolesConfig}
                        permissionGroups={permissionGroups}
                        selectedRole={selectedRole}
                        selectedIsSysAdmin={selectedIsSysAdmin}
                        selectedIsSystemRole={selectedIsSystemRole}
                        selectedGrantedCount={selectedGrantedCount}
                        totalPermissions={totalPermissions}
                        onSelectRoleId={setSelectedRoleId}
                        onPermissionToggle={onPermissionToggle}
                        onDeleteRole={onDeleteRole}
                        onRequestDeleteRole={setRolePendingDelete}
                    />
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
