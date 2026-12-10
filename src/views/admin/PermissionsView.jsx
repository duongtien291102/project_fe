/**
 * ============================================================================
 * VIEW: PermissionsView
 * ============================================================================
 * Ma trận cấu hình phân quyền chi tiết cho từng vai trò chức danh
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
    ArrowCounterClockwise,
    FloppyDisk,
    FolderSimple,
    LockSimple,
    Plus,
    ShieldCheck,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { Button, EmptyState } from '../../components/ui/index.js';

export default function PermissionsView({
    rolesConfig = [],
    permissionGroups = [],
    onPermissionToggle,
    onOpenNewRoleModal,
    onResetRolesMatrix,
    onSavePermissions,
}) {
    const [selectedRoleId, setSelectedRoleId] = useState('');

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

    const selectedIsSysAdmin =
        Boolean(selectedRole) && normalizeRoleId(selectedRole.id) === 'ROLE_SYSADMIN';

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
        <div id="permissions-config" className="flex flex-col gap-5">
            {/* Toolbar */}
            <div className="bg-surface border border-hairline rounded-card p-4 sm:p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-headline text-title-md text-on-surface">
                            Ma trận phân quyền RBAC
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-recessed border border-hairline font-mono text-mono-xs text-on-surface-muted tabular-nums">
                            {totalPermissions} quyền · {permissionGroups.length} nhóm · {rolesConfig.length} vai trò
                        </span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        ROLE_SYSADMIN luôn giữ toàn quyền và được bảo vệ khỏi chỉnh sửa trực tiếp.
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
                        leftIcon={<FloppyDisk size={16} weight="regular" aria-hidden="true" />}
                        onClick={onSavePermissions}
                    >
                        Lưu cấu hình
                    </Button>
                </div>
            </div>

            {rolesConfig.length === 0 ? (
                <EmptyState
                    icon={ShieldCheck}
                    title="Chưa tải được cấu hình vai trò RBAC"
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
                        <div className="overflow-x-auto">
                            <table
                                id="permissionsMatrixTable"
                                className="w-full text-left border-collapse"
                            >
                                <thead>
                                    <tr className="bg-surface-recessed border-b border-hairline">
                                        <th className="sticky left-0 z-20 bg-surface-recessed border-r border-hairline px-4 py-3 min-w-[290px] font-mono text-mono-xs uppercase text-on-surface-muted">
                                            Nhóm &amp; Quyền hạn
                                        </th>
                                        {rolesConfig.map((r) => {
                                            const isSysAdmin =
                                                normalizeRoleId(r.id) === 'ROLE_SYSADMIN';
                                            return (
                                                <th
                                                    key={r.id}
                                                    className="min-w-[144px] px-3 py-3 text-center align-middle"
                                                >
                                                    <div className="flex flex-col items-center gap-1">
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-hairline font-label text-[12px] font-medium text-on-surface whitespace-nowrap">
                                                            <span
                                                                aria-hidden="true"
                                                                className="w-2 h-2 rounded-full shrink-0"
                                                                style={{
                                                                    backgroundColor:
                                                                        r.badgeColor || '#0F5132',
                                                                }}
                                                            />
                                                            <span>{r.name}</span>
                                                            {isSysAdmin && (
                                                                <LockSimple
                                                                    size={12}
                                                                    weight="fill"
                                                                    aria-label="Vai trò được bảo vệ"
                                                                    className="text-primary shrink-0"
                                                                />
                                                            )}
                                                        </span>
                                                        <span className="font-mono text-mono-xs text-on-surface-subtle font-normal">
                                                            {r.id}
                                                        </span>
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
                                                <td className="sticky left-0 z-10 bg-canvas border-r border-hairline px-4 py-2 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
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
                                                    <td className="sticky left-0 z-10 bg-surface group-hover:bg-canvas border-r border-hairline px-4 py-3 align-top transition-colors duration-150">
                                                        <div className="font-body text-body-sm font-medium text-on-surface">
                                                            {perm.label}
                                                        </div>
                                                        {perm.desc && (
                                                            <div className="font-body text-[12px] leading-[17px] text-on-surface-subtle mt-0.5">
                                                                {perm.desc}
                                                            </div>
                                                        )}
                                                        <div className="font-mono text-mono-xs text-on-surface-subtle mt-1">
                                                            {perm.key}
                                                        </div>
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
                                                                className="px-3 py-2 text-center align-middle"
                                                            >
                                                                <label
                                                                    className={[
                                                                        'min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-control transition-colors duration-150',
                                                                        isSysAdmin
                                                                            ? 'cursor-not-allowed'
                                                                            : 'cursor-pointer hover:bg-primary-soft/60',
                                                                    ].join(' ')}
                                                                    title={
                                                                        isSysAdmin
                                                                            ? 'ROLE_SYSADMIN luôn giữ toàn quyền'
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
                                                                        aria-label={`${perm.label} (${perm.key}) cho vai trò ${r.name}`}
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
                                            {r.name} ({r.id})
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
                                                    <div className="font-mono text-mono-xs text-on-surface-subtle mt-0.5">
                                                        {perm.key}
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
                                                    aria-label={`${perm.label} (${perm.key}) cho vai trò ${selectedRole.name}`}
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
        </div>
    );
}
