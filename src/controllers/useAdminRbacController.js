/**
 * Quản lý kiểm tra quyền RBAC, mô phỏng nhân sự (SysAdmin),
 * CRUD/toggle nhân sự, CRUD vai trò và cấu hình ma trận phân quyền.
 */

import { useState } from 'react';
import { hasPermission, normalizeRoleId, dedupeRoles } from '../models/UserModel.js';
import { ApiService } from '../models/ApiService.js';
import { buildRolesSnapshot, generateUniqueId, serializeRolePermissions } from './controllerUtils.js';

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

    const canAccessSagaMonitor = () => {
        const effectiveStaff =
            (isSysAdminUser && staffUsers.find(s => s.id === activeStaffId)) || currentUser;
        if (!effectiveStaff) return false;
        const allowedRoles = ['ROLE_SYSADMIN', 'ROLE_ADMIN', 'ROLE_MANAGER'];
        const staffRoleId = normalizeRoleId(
            effectiveStaff.roleId || (Array.isArray(effectiveStaff.roles) && effectiveStaff.roles[0]) || ''
        );
        const staffRoles = Array.isArray(effectiveStaff.roles)
            ? effectiveStaff.roles.map(normalizeRoleId).filter(Boolean)
            : [];
        const hasSagaRole =
            allowedRoles.includes(staffRoleId) ||
            staffRoles.some(r => allowedRoles.includes(r)) ||
            (isSysAdminUser && (!effectiveStaff.id || effectiveStaff.id === currentUser?.id));
        return hasSagaRole || checkPermission('config_permissions');
    };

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
            setStaffUsers(prev => prev.map(s => (
                s.id === staffPayload.editId
                    ? {
                        ...s,
                        username: staffPayload.username || s.username,
                        name: staffPayload.name,
                        fullName: staffPayload.name,
                        email: staffPayload.email,
                        phone: staffPayload.phone,
                        roleId: canonicalRoleId,
                        roleName: resolvedRoleName,
                        status: staffPayload.status,
                        active: staffPayload.status === 'active'
                    }
                    : s
            )));
            if (currentUser && (currentUser.staffId === staffPayload.editId || currentUser.id === staffPayload.editId || currentUser.email === staffPayload.email)) {
                if (staffPayload.status === 'locked') {
                    clearLocalAuthState();
                    addToast('Tài khoản bị khóa', 'Tài khoản của bạn đã bị quản trị viên hệ thống tạm khóa.', 'danger');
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
            if (saved && saved.id) {
                setStaffUsers(prev => prev.map(s => (s.id === saved.id ? saved : s)));
            }
            addToast('Cập nhật nhân sự', `Đã cập nhật thông tin cho ${staffPayload.name}.`, 'success');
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
                addToast('Thêm nhân sự thành công', `Đã cấp tài khoản cho ${staffPayload.name}.`, 'success');
                closeModal();
                return { ok: true, data: saved };
            }
            addToast('Lỗi lưu nhân sự', 'Không thể lưu thông tin nhân sự mới lên máy chủ.', 'danger');
            return { ok: false };
        }
        closeModal();
        return { ok: true };
    };

    const handleToggleStaffStatus = async staffId => {
        const updated = await ApiService.toggleStaffStatus(staffId);
        if (!updated) {
            addToast('Thao tác bị từ chối', 'Không thể thay đổi trạng thái tài khoản này (tài khoản Quản trị hệ thống được bảo vệ hoặc bạn chưa đủ quyền).', 'danger');
            return;
        }
        setStaffUsers(prev => prev.map(s => {
            if (s.id === staffId) {
                const newStatus = updated.status || (s.status === 'active' ? 'locked' : 'active');
                if (currentUser && (currentUser.staffId === staffId || currentUser.id === staffId) && newStatus === 'locked') {
                    setCurrentUser(null);
                    setViewMode('landing');
                    addToast('Tài khoản bị khóa', 'Tài khoản của bạn đã bị quản trị viên hệ thống tạm khóa.', 'danger');
                }
                return { ...s, ...updated, status: newStatus, active: newStatus === 'active' };
            }
            return s;
        }));
        addToast('Đổi trạng thái tài khoản', 'Trạng thái nhân sự đã được cập nhật.', 'info');
    };

    const executeDeleteStaffUser = async staffId => {
        const ok = await ApiService.deleteStaff(staffId);
        if (!ok) {
            addToast('Thao tác bị từ chối', 'Không thể xóa tài khoản nhân sự này (tài khoản Quản trị hệ thống được bảo vệ hoặc bạn chưa đủ quyền).', 'danger');
            return { ok: false };
        }
        setStaffUsers(prev => prev.filter(s => s.id !== staffId));
        if (currentUser && (currentUser.staffId === staffId || currentUser.id === staffId)) {
            setCurrentUser(prev => ({ ...prev, role: 'customer', hasAdminAccess: false, staffId: null }));
            setViewMode('landing');
            addToast('Quyền hạn thay đổi', 'Tài khoản của bạn đã bị thu hồi quyền quản trị.', 'warning');
        }
        addToast('Đã xóa nhân sự', 'Đã gỡ bỏ tài khoản nhân sự khỏi hệ thống.', 'info');
        return { ok: true };
    };

    const handleDeleteStaffUser = (staffId, options = {}) => {
        if (options?.skipConfirm) {
            return executeDeleteStaffUser(staffId);
        }
        openConfirmDialog({
            title: 'Xóa tài khoản nhân sự?',
            description: 'Bạn có chắc chắn muốn xóa tài khoản nhân sự này khỏi hệ thống? Thao tác này không thể hoàn tác.',
            confirmLabel: 'Xóa nhân sự',
            cancelLabel: 'Hủy bỏ',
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
            addToast('Lỗi mã vai trò', 'Mã vai trò không hợp lệ. Vui lòng nhập chữ cái hoặc số không dấu.', 'danger');
            return { ok: false };
        }
        if (rolesConfig.some(r => normalizeRoleId(r.id) === normalizedId)) {
            addToast('Lỗi mã vai trò', `Mã vai trò '${normalizedId}' đã tồn tại trong hệ thống.`, 'danger');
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
            addToast('Tạo vai trò thất bại', `Không thể lưu vai trò '${rolePayload.name}' lên máy chủ.`, 'danger');
            return { ok: false };
        }

        const resolvedRole = { ...newRole, ...saved, id: normalizeRoleId(saved.id || newRole.id) };
        setRolesConfig(prev => dedupeRoles([...prev, resolvedRole]));
        savedRolesSnapshotRef.current.set(resolvedRole.id, serializeRolePermissions(resolvedRole));
        closeModal();
        addToast('Tạo vai trò mới', `Đã thêm vai trò '${resolvedRole.name}' (${resolvedRole.id}) vào ma trận quyền hạn.`, 'success');
        return { ok: true, data: resolvedRole };
    };

    const handleDeleteRole = async roleId => {
        const canonicalId = normalizeRoleId(roleId);
        if (!canonicalId) return { ok: false, message: 'Mã vai trò không hợp lệ.' };

        const res = await ApiService.deleteRole(canonicalId);
        if (!res.ok) {
            addToast('Không thể xóa vai trò', res.message || 'Không thể xóa vai trò này.', 'danger');
            return res;
        }

        setRolesConfig(prev => prev.filter(r => normalizeRoleId(r.id) !== canonicalId));
        savedRolesSnapshotRef.current.delete(canonicalId);
        addToast('Đã xóa vai trò', res.message || `Đã xóa vai trò ${canonicalId} khỏi hệ thống.`, 'success');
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
            title: 'Khôi phục ma trận phân quyền?',
            description: 'Bạn có chắc chắn muốn tải lại ma trận phân quyền mới nhất từ hệ thống? Các thay đổi chưa lưu sẽ bị bỏ qua.',
            confirmLabel: 'Tải lại cấu hình',
            cancelLabel: 'Hủy bỏ',
            tone: 'warning',
            onConfirm: async () => {
                try {
                    const dbRoles = await ApiService.getRoles();
                    if (Array.isArray(dbRoles)) {
                        const dedupedRoles = dedupeRoles(dbRoles);
                        setRolesConfig(dedupedRoles);
                        setRolesError(false);
                        savedRolesSnapshotRef.current = buildRolesSnapshot(dedupedRoles);
                        addToast('Đã đồng bộ', 'Ma trận quyền đã được tải mới nhất từ hệ thống.', 'info');
                    } else {
                        setRolesError(true);
                        addToast('Tải lại thất bại', 'Không thể tải ma trận quyền từ hệ thống. Vui lòng thử lại.', 'danger');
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
            addToast('Không có thay đổi', 'Chưa có quyền nào thay đổi cần lưu.', 'info');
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
                addToast('Lưu phân quyền thất bại', 'Không thể lưu các thay đổi lên máy chủ. Vui lòng thử lại.', 'danger');
                return { ok: false, updatedCount: 0, failedCount: failed.length };
            }

            if (failed.length > 0) {
                const failedNames = failed.map(f => f.role.name || f.role.id).join(', ');
                addToast('Lưu một phần', `Đã lưu ${succeeded.length} vai trò. Lỗi với: ${failedNames}.`, 'warning');
                return { ok: false, updatedCount: succeeded.length, failedCount: failed.length };
            }

            addToast('Cấu hình thành công', `Đã lưu ${succeeded.length} vai trò thay đổi vào hệ thống.`, 'success');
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
