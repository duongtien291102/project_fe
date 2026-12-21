/**
 * Bảng ma trận phân quyền vai trò dành cho màn hình desktop (md+).
 */

import React from 'react';
import {
    FolderSimple,
    LockSimple,
    Trash,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../../models/UserModel.js';
import { getRoleDisplayName } from '../../../utils/displayLabels.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export const PROTECTED_SYSTEM_ROLES = new Set([
    'ROLE_SYSADMIN',
    'ROLE_ADMIN',
    'ROLE_MANAGER',
    'ROLE_RECEPTIONIST',
    'ROLE_CASHIER',
    'ROLE_HOUSEKEEPING',
    'ROLE_USER',
]);

export default function PermissionsDesktopMatrix({
    rolesConfig = [],
    permissionGroups = [],
    onPermissionToggle,
    onDeleteRole,
    onRequestDeleteRole,
}) {
    const { locale, isEn, tx } = useI18n();
    return (
        <div className="hidden md:block bg-surface border border-hairline rounded-card overflow-hidden">
            <div
                tabIndex={0}
                role="region"
                aria-label={tx('Ma trận phân quyền vai trò', 'Role permission matrix')}
                className="overflow-x-auto"
            >
                <table
                    id="permissionsMatrixTable"
                    className="w-full text-left border-collapse"
                >
                    <thead>
                        <tr className="bg-surface-recessed border-b border-hairline">
                            <th className="sticky left-0 z-20 bg-surface-recessed border-r border-hairline px-3.5 py-2.5 w-[232px] min-w-[216px] max-w-[250px] font-mono text-mono-xs uppercase text-on-surface-muted">
                                {tx('Nhóm & Quyền hạn', 'Group & Permission')}
                            </th>
                            {rolesConfig.map((r) => {
                                const canonicalId = normalizeRoleId(r.id);
                                const isSysAdmin = canonicalId === 'ROLE_SYSADMIN';
                                const isCustomRole = !PROTECTED_SYSTEM_ROLES.has(canonicalId);
                                const roleLabel =
                                    !isEn && r.name && !/^ROLE_/i.test(r.name)
                                        ? r.name
                                        : getRoleDisplayName(r.id, rolesConfig, locale);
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
                                                                r.badgeColor || '#0F5132',
                                                        }}
                                                    />
                                                    <span className="line-clamp-2 break-words">
                                                        {roleLabel}
                                                    </span>
                                                    {isSysAdmin && (
                                                        <LockSimple
                                                            size={11}
                                                            weight="fill"
                                                            aria-label={tx('Vai trò được bảo vệ', 'Protected role')}
                                                            className="text-primary shrink-0"
                                                        />
                                                    )}
                                                </span>
                                                {isCustomRole && onDeleteRole && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onRequestDeleteRole(r)}
                                                        title={tx('Xóa vai trò tùy chỉnh {name}', 'Delete custom role {name}', { name: roleLabel })}
                                                        aria-label={tx('Xóa vai trò {name}', 'Delete role {name}', { name: roleLabel })}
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
                                    <td colSpan={rolesConfig.length} className="bg-canvas" />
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
                                                normalizeRoleId(r.id) === 'ROLE_SYSADMIN';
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
                                                                ? tx('Quản trị hệ thống luôn giữ toàn quyền', 'System Administrator always retains full access')
                                                                : `${getRoleDisplayName(r.id, rolesConfig, locale)}: ${perm.label}`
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
                                                            aria-label={tx('{perm} cho vai trò {role}', '{perm} for role {role}', {
                                                                perm: perm.label,
                                                                role: getRoleDisplayName(r.id, rolesConfig, locale),
                                                            })}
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
    );
}
