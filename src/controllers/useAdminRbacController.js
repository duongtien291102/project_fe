/**
 * Quản lý kiểm tra quyền RBAC, mô phỏng nhân sự (SysAdmin),
 * CRUD/toggle nhân sự, CRUD vai trò và cấu hình ma trận phân quyền.
 */

import { useState } from 'react';
import { hasPermission, normalizeRoleId, dedupeRoles } from '../models/UserModel.js';
import { ApiService } from '../models/ApiService.js';
import { buildRolesSnapshot, generateUniqueId, serializeRolePermissions } from './controllerUtils.js';
import { tr } from '../i18n/localeStore.js';

export function useAdminRbacController({
    currentUser,
    isSysAdminUser,
    staffUsers,
    setStaffUsers,
    setStaffError,
    rolesConfig,
    setRolesConfig,
    setRolesError,
    activeStaffId,
    setActiveStaffId,
    savedRolesSnapshotRef,
    setCurrentUser,
    setViewMode,
    clearLocalAuthState,
    openConfirmDialog,
    closeModal,
    addToast
}) {
    const [isSavingPermissions, setIsSavingPermissions] = useState(false);

    const handleSetActiveStaffId = newStaffId => {
        if (!isSysAdminUser) {
            setActiveStaffId(currentUser?.id || '');
            return;
        }
        setActiveStaffId(newStaffId);
    };

    const checkPermission = permKey => {
        if (!currentUser || (currentUser.role === 'customer' && !currentUser.hasAdminAccess)) {
            return false;
        }
        if (isSysAdminUser) {
            const simulatedStaff = staffUsers.find(s => s.id === activeStaffId);
            if (simulatedStaff) {
                return hasPermission(simulatedStaff, rolesConfig, permKey);
            }
        }
        if (currentUser.effectivePermissions && currentUser.effectivePermissions[permKey] !== undefined) {
            return !!currentUser.effectivePermissions[permKey];
        }
        return hasPermission(currentUser, rolesConfig, permKey);
    };

    // Ẩn màn hình Giám sát Saga khỏi khu vực quản trị web
    const canAccessSagaMonitor = () => false;

    const retryStaff = async () => {
        const dbStaff = await ApiService.getStaff();
        if (Array.isArray(dbStaff)) {
            setStaffUsers(dbStaff);
            setStaffError(false);
            return dbStaff;
        }
        setStaffError(true);
        return null;
    };

    const retryRoles = async () => {
        const dbRoles = await ApiService.getRoles();
        if (Array.isArray(dbRoles)) {
            const dedupedRoles = dedupeRoles(dbRoles);
            setRolesConfig(dedupedRoles);
            setRolesError(false);
            savedRolesSnapshotRef.current = buildRolesSnapshot(dedupedRoles);
            return dedupedRoles;
        }
        setRolesError(true);
        return null;
    };

    const handleSaveStaff = async staffPayload => {
        const canonicalRoleId = normalizeRoleId(staffPayload.roleId);
        const matchedRole = rolesConfig.find(role => normalizeRoleId(role.id) === canonicalRoleId);
        const resolvedRoleName = matchedRole ? matchedRole.name : canonicalRoleId;

        if (staffPayload.editId) {
            const saved = await ApiService.saveStaff({
                id: staffPayload.editId,
                username: staffPayload.username,
                name: staffPayload.name,
                fullName: staffPayload.name,
                email: staffPayload.email,
                phone: staffPayload.phone,
                roleId: canonicalRoleId,
                roleName: resolvedRoleName,
                status: staffPayload.status,
                active: staffPayload.status === 'active',
                ...(staffPayload.password ? { password: staffPayload.password } : {})
            });
            if (!saved) {
                addToast(
                    tr('Cập nhật nhân sự thất bại', 'Staff update failed'),
                    tr('Không thể cập nhật thông tin nhân sự trên máy chủ. Vui lòng kiểm tra lại dữ liệu.', 'Could not update staff account on the server. Please check the details.'),
                    'danger'
                );
                return { ok: false };
            }
            const nextStaffRecord = saved.id ? saved : {
                id: staffPayload.editId,
                username: staffPayload.username,
                name: staffPayload.name,
                fullName: staffPayload.name,
                email: staffPayload.email,
                phone: staffPayload.phone,
                roleId: canonicalRoleId,
                roleName: resolvedRoleName,
                status: staffPayload.status,
                active: staffPayload.status === 'active'
            };
            setStaffUsers(prev => prev.map(s => (s.id === staffPayload.editId ? { ...s, ...nextStaffRecord } : s)));
            if (currentUser && (currentUser.staffId === staffPayload.editId || currentUser.id === staffPayload.editId || currentUser.email === staffPayload.email)) {
                if (staffPayload.status === 'locked') {
                    clearLocalAuthState();
                    addToast(
                        tr('Tài khoản bị khóa', 'Account locked'),
                        tr('Tài khoản của bạn đã bị quản trị viên hệ thống tạm khóa.', 'Your account has been temporarily locked by a system administrator.'),
                        'danger'
                    );
                } else {
                    setCurrentUser(prev => ({
                        ...prev,
                        name: staffPayload.name,
                        fullName: staffPayload.name,
                        email: staffPayload.email,
                        phone: staffPayload.phone,
                        roleId: canonicalRoleId,
                        roleName: resolvedRoleName
                    }));
                }
            }
            addToast(
                tr('Cập nhật nhân sự', 'Staff updated'),
                tr(`Đã cập nhật thông tin cho ${staffPayload.name}.`, `Updated details for ${staffPayload.name}.`),
                'success'
            );
            closeModal();
            return { ok: true, data: nextStaffRecord };
        } else {
            const saved = await ApiService.saveStaff({
                id: generateUniqueId('NV'),
                username: staffPayload.username || staffPayload.email,
                password: staffPayload.password,
                name: staffPayload.name,
                fullName: staffPayload.name,
                email: staffPayload.email,
                phone: staffPayload.phone,
                roleId: canonicalRoleId,
                roleName: resolvedRoleName,
                status: staffPayload.status,
                active: staffPayload.status === 'active',
                lastLogin: 'Chưa đăng nhập'
            });
            if (saved) {
                setStaffUsers(prev => [...prev, saved]);
                addToast(
                    tr('Thêm nhân sự thành công', 'Staff added'),
                    tr(`Đã cấp tài khoản cho ${staffPayload.name}.`, `Created account for ${staffPayload.name}.`),
                    'success'
                );
                closeModal();
                return { ok: true, data: saved };
            }
            addToast(
                tr('Lỗi lưu nhân sự', 'Staff save error'),
                tr('Không thể lưu thông tin nhân sự mới lên máy chủ.', 'Could not save new staff account.'),
                'danger'
            );
            return { ok: false };
        }
        closeModal();
        return { ok: true };
    };

    const handleToggleStaffStatus = async staffId => {
        const updated = await ApiService.toggleStaffStatus(staffId);
        if (!updated) {
            addToast(
                tr('Thao tác bị từ chối', 'Action denied'),
                tr('Không thể thay đổi trạng thái tài khoản này (tài khoản Quản trị hệ thống được bảo vệ hoặc bạn chưa đủ quyền).', 'Cannot modify this account status (SysAdmin account is protected or insufficient permissions).'),
                'danger'
            );
            return;
        }
        setStaffUsers(prev => prev.map(s => {
            if (s.id === staffId) {
                const newStatus = updated.status || (s.status === 'active' ? 'locked' : 'active');
                if (currentUser && (currentUser.staffId === staffId || currentUser.id === staffId) && newStatus === 'locked') {
                    setCurrentUser(null);
                    setViewMode('landing');
                    addToast(
                        tr('Tài khoản bị khóa', 'Account locked'),
                        tr('Tài khoản của bạn đã bị quản trị viên hệ thống tạm khóa.', 'Your account has been locked by a system administrator.'),
                        'danger'
                    );
                }
                return { ...s, ...updated, status: newStatus, active: newStatus === 'active' };
            }
            return s;
        }));
        addToast(
            tr('Đổi trạng thái tài khoản', 'Status updated'),
            tr('Trạng thái nhân sự đã được cập nhật.', 'Staff account status has been updated.'),
            'info'
        );
    };

    const executeDeleteStaffUser = async staffId => {
        const ok = await ApiService.deleteStaff(staffId);
        if (!ok) {
            addToast(
                tr('Thao tác bị từ chối', 'Action denied'),
                tr('Không thể xóa tài khoản nhân sự này (tài khoản Quản trị hệ thống được bảo vệ hoặc bạn chưa đủ quyền).', 'Cannot delete this staff account (SysAdmin account is protected or insufficient permissions).'),
                'danger'
            );
            return { ok: false };
        }
        setStaffUsers(prev => prev.filter(s => s.id !== staffId));
        if (currentUser && (currentUser.staffId === staffId || currentUser.id === staffId)) {
            setCurrentUser(prev => ({ ...prev, role: 'customer', hasAdminAccess: false, staffId: null }));
            setViewMode('landing');
            addToast(
                tr('Quyền hạn thay đổi', 'Permissions changed'),
                tr('Tài khoản của bạn đã bị thu hồi quyền quản trị.', 'Admin access has been revoked from your account.'),
                'warning'
            );
        }
        addToast(
            tr('Đã xóa nhân sự', 'Staff deleted'),
            tr('Đã gỡ bỏ tài khoản nhân sự khỏi hệ thống.', 'Staff account removed from the system.'),
            'info'
        );
        return { ok: true };
    };

    const handleDeleteStaffUser = (staffId, options = {}) => {
        if (options?.skipConfirm) {
            return executeDeleteStaffUser(staffId);
        }
        openConfirmDialog({
            title: tr('Xóa tài khoản nhân sự?', 'Delete staff account?'),
            description: tr('Bạn có chắc chắn muốn xóa tài khoản nhân sự này khỏi hệ thống? Thao tác này không thể hoàn tác.', 'Are you sure you want to permanently delete this staff account? This cannot be undone.'),
            confirmLabel: tr('Xóa nhân sự', 'Delete staff'),
            cancelLabel: tr('Hủy bỏ', 'Cancel'),
            tone: 'danger',
            onConfirm: () => executeDeleteStaffUser(staffId)
        });
        return Promise.resolve({ ok: true, pendingConfirm: true });
    };

    const dirtyRolesCount = rolesConfig.filter(role => {
        const canonicalId = normalizeRoleId(role?.id);
        if (!canonicalId || canonicalId === 'ROLE_SYSADMIN') return false;
        const snapshot = savedRolesSnapshotRef.current.get(canonicalId);
        return snapshot !== serializeRolePermissions(role);
    }).length;

    const handleCreateRole = async rolePayload => {
        const normalizedId = normalizeRoleId(rolePayload.id);
        if (!normalizedId) {
            addToast(
                tr('Lỗi mã vai trò', 'Invalid role code'),
                tr('Mã vai trò không hợp lệ. Vui lòng nhập chữ cái hoặc số không dấu.', 'Invalid role code. Use ASCII letters or digits only.'),
                'danger'
            );
            return { ok: false };
        }
        if (rolesConfig.some(r => normalizeRoleId(r.id) === normalizedId)) {
            addToast(
                tr('Lỗi mã vai trò', 'Duplicate role code'),
                tr(`Mã vai trò '${normalizedId}' đã tồn tại trong hệ thống.`, `Role code '${normalizedId}' already exists.`),
                'danger'
            );
            return { ok: false };
        }

        const newRole = {
            id: normalizedId,
            name: rolePayload.name,
            badgeColor: rolePayload.badgeColor,
            description: rolePayload.description,
            permissions: { view_kpi: true, manage_rooms: false, manage_bookings: true }
        };

        const saved = await ApiService.updateRole(newRole.id, newRole);
        if (!saved) {
            addToast(
                tr('Tạo vai trò thất bại', 'Role creation failed'),
                tr(`Không thể lưu vai trò '${rolePayload.name}' lên máy chủ.`, `Could not save role '${rolePayload.name}'.`),
                'danger'
            );
            return { ok: false };
        }

        const resolvedRole = { ...newRole, ...saved, id: normalizeRoleId(saved.id || newRole.id) };
        setRolesConfig(prev => dedupeRoles([...prev, resolvedRole]));
        savedRolesSnapshotRef.current.set(resolvedRole.id, serializeRolePermissions(resolvedRole));
        closeModal();
        addToast(
            tr('Tạo vai trò mới', 'Role created'),
            tr(`Đã thêm vai trò '${resolvedRole.name}' (${resolvedRole.id}) vào ma trận quyền hạn.`, `Added role '${resolvedRole.name}' (${resolvedRole.id}) to the matrix.`),
            'success'
        );
        return { ok: true, data: resolvedRole };
    };

    const handleDeleteRole = async roleId => {
        const canonicalId = normalizeRoleId(roleId);
        if (!canonicalId) return { ok: false, message: tr('Mã vai trò không hợp lệ.', 'Invalid role code.') };

        const res = await ApiService.deleteRole(canonicalId);
        if (!res.ok) {
            addToast(
                tr('Không thể xóa vai trò', 'Cannot delete role'),
                res.message || tr('Không thể xóa vai trò này.', 'Unable to delete this role.'),
                'danger'
            );
            return res;
        }

        setRolesConfig(prev => prev.filter(r => normalizeRoleId(r.id) !== canonicalId));
        savedRolesSnapshotRef.current.delete(canonicalId);
        addToast(
            tr('Đã xóa vai trò', 'Role deleted'),
            res.message || tr(`Đã xóa vai trò ${canonicalId} khỏi hệ thống.`, `Role ${canonicalId} removed.`),
            'success'
        );
        return res;
    };

    const handlePermissionToggle = (roleId, permKey) => {
        setRolesConfig(prev => prev.map(r => (
            r.id === roleId
                ? { ...r, permissions: { ...r.permissions, [permKey]: !r.permissions?.[permKey] } }
                : r
        )));
    };

    const handleResetRolesMatrix = () => {
        openConfirmDialog({
            title: tr('Khôi phục ma trận phân quyền?', 'Reload permission matrix?'),
            description: tr('Bạn có chắc chắn muốn tải lại ma trận phân quyền mới nhất từ hệ thống? Các thay đổi chưa lưu sẽ bị bỏ qua.', 'Reload the latest permission matrix from the server? Unsaved changes will be discarded.'),
            confirmLabel: tr('Tải lại cấu hình', 'Reload matrix'),
            cancelLabel: tr('Hủy bỏ', 'Cancel'),
            tone: 'warning',
            onConfirm: async () => {
                try {
                    const dbRoles = await ApiService.getRoles();
                    if (Array.isArray(dbRoles)) {
                        const dedupedRoles = dedupeRoles(dbRoles);
                        setRolesConfig(dedupedRoles);
                        setRolesError(false);
                        savedRolesSnapshotRef.current = buildRolesSnapshot(dedupedRoles);
                        addToast(
                            tr('Đã đồng bộ', 'Synced'),
                            tr('Ma trận quyền đã được tải mới nhất từ hệ thống.', 'Permission matrix reloaded from server.'),
                            'info'
                        );
                    } else {
                        setRolesError(true);
                        addToast(
                            tr('Tải lại thất bại', 'Reload failed'),
                            tr('Không thể tải ma trận quyền từ hệ thống. Vui lòng thử lại.', 'Could not reload permission matrix. Please try again.'),
                            'danger'
                        );
                    }
                } catch (err) {
                    setRolesError(true);
                    if (import.meta.env.DEV) {
                        console.error('Lỗi tải roles:', err);
                    }
                }
            }
        });
    };

    const handleSavePermissions = async () => {
        const changedRoles = rolesConfig.filter(role => {
            const canonicalId = normalizeRoleId(role?.id);
            if (!canonicalId || canonicalId === 'ROLE_SYSADMIN') return false;
            return savedRolesSnapshotRef.current.get(canonicalId) !== serializeRolePermissions(role);
        });

        if (changedRoles.length === 0) {
            addToast(
                tr('Không có thay đổi', 'No changes'),
                tr('Chưa có quyền nào thay đổi cần lưu.', 'No permission changes need saving.'),
                'info'
            );
            return { ok: true, updatedCount: 0 };
        }

        setIsSavingPermissions(true);
        try {
            const results = await Promise.all(
                changedRoles.map(async role => ({
                    role,
                    saved: await ApiService.updateRole(role.id, role)
                }))
            );

            const succeeded = results.filter(item => Boolean(item.saved));
            const failed = results.filter(item => !item.saved);

            if (succeeded.length > 0) {
                const updatedById = new Map();
                succeeded.forEach(({ role, saved }) => {
                    const canonicalId = normalizeRoleId(saved.id || role.id);
                    const merged = { ...role, ...saved, id: canonicalId };
                    updatedById.set(canonicalId, merged);
                    savedRolesSnapshotRef.current.set(canonicalId, serializeRolePermissions(merged));
                });
                setRolesConfig(prev => dedupeRoles(prev.map(r => updatedById.get(normalizeRoleId(r.id)) || r)));
            }

            if (failed.length === results.length) {
                addToast(
                    tr('Lưu phân quyền thất bại', 'Save failed'),
                    tr('Không thể lưu các thay đổi lên máy chủ. Vui lòng thử lại.', 'Could not save permission changes. Please try again.'),
                    'danger'
                );
                return { ok: false, updatedCount: 0, failedCount: failed.length };
            }

            if (failed.length > 0) {
                const failedNames = failed.map(f => f.role.name || f.role.id).join(', ');
                addToast(
                    tr('Lưu một phần', 'Partially saved'),
                    tr(`Đã lưu ${succeeded.length} vai trò. Lỗi với: ${failedNames}.`, `Saved ${succeeded.length} roles. Failed: ${failedNames}.`),
                    'warning'
                );
                return { ok: false, updatedCount: succeeded.length, failedCount: failed.length };
            }

            addToast(
                tr('Cấu hình thành công', 'Permissions saved'),
                tr(`Đã lưu ${succeeded.length} vai trò thay đổi vào hệ thống.`, `Saved changes for ${succeeded.length} role(s).`),
                'success'
            );
            return { ok: true, updatedCount: succeeded.length, failedCount: 0 };
        } finally {
            setIsSavingPermissions(false);
        }
    };

    return {
        isSavingPermissions,
        dirtyRolesCount,
        setActiveStaffId: handleSetActiveStaffId,
        checkPermission,
        retryStaff,
        retryRoles,
        handleSaveStaff,
        handleToggleStaffStatus,
        handleDeleteStaffUser,
        handleCreateRole,
        handleDeleteRole,
        handlePermissionToggle,
        handleResetRolesMatrix,
        handleSavePermissions,
        // Internal-only (not exposed by useHotelController facade)
        canAccessSagaMonitor
    };
}
