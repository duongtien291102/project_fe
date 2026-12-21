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
import { useI18n } from '../../i18n/I18nContext.jsx';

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
    const { tx } = useI18n();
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
                        <span>{tx('Không thể cập nhật cấu hình phân quyền mới nhất từ máy chủ.', 'Unable to refresh permissions from the server.')}</span>
                    </div>
                    {onRetry && (
                        <Button
                            variant="secondary"
                            size="sm"
                            loading={isRetrying}
                            leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                            onClick={handleRetry}
                        >
                            {tx('Thử lại', 'Retry')}
                        </Button>
                    )}
                </div>
            )}

            {/* Toolbar — dính ngay dưới topbar h-16 để không bị che khi cuộn */}
            <div className="scroll-mt-20 md:sticky md:top-16 z-20 bg-surface/95 backdrop-blur-sm [@media(prefers-reduced-transparency:reduce)]:bg-surface border border-hairline rounded-card p-4 sm:p-5 shadow-card flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-headline text-title-md text-on-surface">
                            {tx('Ma trận phân quyền vai trò', 'Role Permission Matrix')}
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-recessed border border-hairline font-mono text-mono-xs text-on-surface-muted tabular-nums">
                            {tx('{p} quyền · {g} nhóm · {r} vai trò', '{p} perms · {g} groups · {r} roles', {
                                p: totalPermissions,
                                g: permissionGroups.length,
                                r: rolesConfig.length,
                            })}
                        </span>
                        {dirtyRolesCount > 0 && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-status-pending-bg border border-status-pending-dot/40 font-mono text-mono-xs font-semibold text-status-pending-text tabular-nums">
                                {tx('{n} vai trò chưa lưu', '{n} unsaved roles', { n: dirtyRolesCount })}
                            </span>
                        )}
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        {tx('7 vai trò mặc định được bảo vệ khỏi xóa; Quản trị hệ thống luôn giữ toàn quyền.', 'The 7 default roles cannot be deleted; System Administrator always retains full access.')}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                        variant="secondary"
                        size="md"
                        leftIcon={<Plus size={16} weight="bold" aria-hidden="true" />}
                        onClick={onOpenNewRoleModal}
                    >
                        {tx('Tạo vai trò mới', 'New role')}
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
                        {tx('Khôi phục gốc', 'Reset defaults')}
                    </Button>
                    <Button
                        variant="primary"
                        size="md"
                        loading={isSavingPermissions}
                        leftIcon={<FloppyDisk size={16} weight="regular" aria-hidden="true" />}
                        onClick={onSavePermissions}
                    >
                        {tx('Lưu cấu hình', 'Save changes')}
                    </Button>
                </div>
            </div>

            {error && rolesConfig.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-6">
                    <EmptyState
                        icon={WarningCircle}
                        title={tx('Không thể tải cấu hình phân quyền', 'Unable to load permissions')}
                        description={tx('Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng thử lại.', 'A server connection error occurred. Please try again.')}
                        action={
                            onRetry ? (
                                <Button
                                    variant="primary"
                                    size="md"
                                    loading={isRetrying}
                                    leftIcon={<ArrowsClockwise size={16} weight="regular" aria-hidden="true" />}
                                    onClick={handleRetry}
                                >
                                    {tx('Thử lại', 'Retry')}
                                </Button>
                            ) : undefined
                        }
                    />
                </div>
            ) : rolesConfig.length === 0 ? (
                <EmptyState
                    icon={ShieldCheck}
                    title={tx('Chưa tải được cấu hình phân quyền', 'No role configuration loaded')}
                    description={tx('Danh sách vai trò hiện đang trống. Hãy đồng bộ lại từ máy chủ hoặc tạo vai trò chức danh mới.', 'The role list is empty. Reset defaults or create a new role.')}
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
                                {tx('Khôi phục gốc', 'Reset defaults')}
                            </Button>
                            <Button
                                variant="primary"
                                size="md"
                                leftIcon={<Plus size={16} weight="bold" aria-hidden="true" />}
                                onClick={onOpenNewRoleModal}
                            >
                                {tx('Tạo vai trò mới', 'New role')}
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
                        ? tx('Xóa vai trò "{name}"?', 'Delete role "{name}"?', { name: rolePendingDelete.name })
                        : tx('Xóa vai trò?', 'Delete role?')
                }
                description={
                    rolePendingDelete
                        ? tx(
                              'Bạn có chắc muốn xóa vai trò tùy chỉnh "{name}"? Thao tác sẽ bị từ chối nếu vẫn còn nhân sự hoặc tài khoản đang sử dụng vai trò này.',
                              'Are you sure you want to delete the custom role "{name}"? Deletion is blocked if any accounts still use it.',
                              { name: rolePendingDelete.name }
                          )
                        : ''
                }
                confirmLabel={tx('Xóa vai trò', 'Delete role')}
                cancelLabel={tx('Hủy bỏ', 'Cancel')}
                isLoading={isDeletingRole}
            />
        </div>
    );
}
