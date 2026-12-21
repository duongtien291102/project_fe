/**
 * Trình chỉnh sửa phân quyền từng vai trò dành cho màn hình di động (< md).
 */

import React from 'react';
import {
    FolderSimple,
    LockSimple,
    Trash,
} from '@phosphor-icons/react';
import { getRoleDisplayName } from '../../../utils/displayLabels.js';
import { Button } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export default function PermissionsMobileEditor({
    rolesConfig = [],
    permissionGroups = [],
    selectedRole,
    selectedIsSysAdmin,
    selectedIsSystemRole,
    selectedGrantedCount,
    totalPermissions,
    onSelectRoleId,
    onPermissionToggle,
    onDeleteRole,
    onRequestDeleteRole,
}) {
    const { locale, isEn, tx } = useI18n();
    const resolveRoleLabel = (r) =>
        !isEn && r.name && !/^ROLE_/i.test(r.name) ? r.name : getRoleDisplayName(r.id, rolesConfig, locale);
    return (
        <div className="md:hidden flex flex-col gap-4">
            {selectedRole && (
                <div className="bg-surface border border-hairline rounded-card p-3.5 flex flex-col gap-3">
                    <label
                        htmlFor="mobile-rbac-role-select"
                        className="font-mono text-mono-xs uppercase text-on-surface-subtle"
                    >
                        {tx('Chọn vai trò cấu hình', 'Select role to configure')}
                    </label>
                    <select
                        id="mobile-rbac-role-select"
                        value={selectedRole.id}
                        onChange={(e) => onSelectRoleId(e.target.value)}
                        className="min-h-[44px] w-full rounded-control border border-hairline bg-surface px-3 font-mono text-mono-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                        {rolesConfig.map((r) => (
                            <option key={r.id} value={r.id}>
                                {resolveRoleLabel(r)}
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
                            <span>{resolveRoleLabel(selectedRole)}</span>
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
                            {tx('{granted} / {total} quyền', '{granted} / {total} perms', {
                                granted: selectedGrantedCount,
                                total: totalPermissions,
                            })}
                        </span>
                    </div>

                    {selectedIsSysAdmin && (
                        <p className="font-body text-[12px] text-on-surface-subtle">
                            {tx('Vai trò hệ thống này luôn giữ toàn quyền và không thể tắt quyền.', 'This system role always retains full permissions and cannot be disabled.')}
                        </p>
                    )}

                    {!selectedIsSystemRole && onDeleteRole && (
                        <Button
                            variant="danger"
                            size="sm"
                            leftIcon={<Trash size={15} weight="regular" aria-hidden="true" />}
                            onClick={() => onRequestDeleteRole(selectedRole)}
                            className="self-start"
                        >
                            {tx('Xóa vai trò', 'Delete role')}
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
                                        aria-label={tx('{perm} cho vai trò {role}', '{perm} for role {role}', {
                                            perm: perm.label,
                                            role: resolveRoleLabel(selectedRole),
                                        })}
                                        className="w-5 h-5 rounded-[4px] border-hairline accent-[#0F5132] shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                    />
                                </label>
                            );
                        })}
                    </section>
                ))}
        </div>
    );
}
