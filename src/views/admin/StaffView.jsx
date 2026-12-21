/**
 * Danh sách nhân sự, phân gán vai trò và quản lý tài khoản nội bộ.
 * Chỉ hiển thị nút thêm và cột thao tác khi có quyền manage_staff.
 */

import React, { useMemo, useState } from 'react';
import {
    ArrowsClockwise,
    MagnifyingGlass,
    UserPlus,
    UsersThree,
    WarningCircle,
} from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { getRoleDisplayName } from '../../utils/displayLabels.js';
import { Button, ConfirmDialog, EmptyState } from '../../components/ui/index.js';
import StaffTable from './staff/StaffTable.jsx';
import StaffMobileCards from './staff/StaffMobileCards.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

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
    const { locale, isEn, tx } = useI18n();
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
                name:
                    !isEn && role.name && !/^ROLE_/i.test(role.name)
                        ? role.name
                        : getRoleDisplayName(canonicalId, rolesConfig, locale),
            });
            return acc;
        }, []);
    }, [rolesConfig, locale, isEn]);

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
                        <span>{tx('Không thể cập nhật danh sách nhân sự mới nhất từ máy chủ.', 'Unable to refresh the latest staff directory from the server.')}</span>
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
                            placeholder={tx('Tìm họ tên, email hoặc mã NV...', 'Search name, email, or staff ID...')}
                            aria-label={tx('Tìm kiếm nhân sự', 'Search staff')}
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <select
                        value={filterRoleId}
                        onChange={(e) => setFilterRoleId(e.target.value)}
                        aria-label={tx('Lọc theo vai trò', 'Filter by role')}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[200px] rounded-control border border-hairline bg-surface px-3.5 font-mono text-mono-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">{tx('Tất cả vai trò ({n})', 'All roles ({n})', { n: staffUsers.length })}</option>
                        {roleOptions.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        aria-label={tx('Lọc theo trạng thái tài khoản', 'Filter by account status')}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[180px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">{tx('Tất cả trạng thái ({n})', 'All statuses ({n})', { n: staffUsers.length })}</option>
                        <option value="active">{tx('Hoạt động ({n})', 'Active ({n})', { n: activeCount })}</option>
                        <option value="locked">{tx('Đã khóa ({n})', 'Locked ({n})', { n: lockedCount })}</option>
                    </select>

                    <span className="inline-flex items-center self-start sm:self-auto px-3 py-1.5 rounded-full bg-surface-recessed border border-hairline font-mono text-mono-xs text-on-surface-muted tabular-nums whitespace-nowrap">
                        {tx('{shown} / {total} nhân sự · {active} hoạt động', '{shown} / {total} staff · {active} active', {
                            shown: filteredStaff.length,
                            total: staffUsers.length,
                            active: activeCount,
                        })}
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
                        {tx('Thêm nhân viên mới', 'Add staff member')}
                    </Button>
                )}
            </div>

            {error && staffUsers.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-6">
                    <EmptyState
                        icon={WarningCircle}
                        title={tx('Không thể tải danh sách nhân sự', 'Unable to load staff')}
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
            ) : filteredStaff.length === 0 ? (
                <EmptyState
                    icon={UsersThree}
                    title={
                        hasActiveFilter
                            ? tx('Không tìm thấy nhân sự phù hợp', 'No matching staff')
                            : tx('Chưa có tài khoản nhân sự nội bộ', 'No internal staff accounts yet')
                    }
                    description={
                        hasActiveFilter
                            ? tx('Thử thay đổi từ khóa tìm kiếm hoặc chọn lại vai trò khác.', 'Try changing your search keyword or role filter.')
                            : tx('Danh sách nhân viên nội bộ hiện đang trống. Thêm tài khoản đầu tiên để phân quyền vận hành.', 'Add your first staff account to assign operational roles.')
                    }
                    actionLabel={
                        hasActiveFilter
                            ? tx('Xóa bộ lọc', 'Clear filters')
                            : canManageStaff
                              ? tx('Thêm nhân viên mới', 'Add staff member')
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
                    <StaffTable
                        filteredStaff={filteredStaff}
                        rolesConfig={rolesConfig}
                        canManageStaff={canManageStaff}
                        onOpenEditStaffModal={onOpenEditStaffModal}
                        onOpenToggleConfirm={handleOpenToggleConfirm}
                        onOpenDeleteConfirm={handleOpenDeleteConfirm}
                    />

                    <StaffMobileCards
                        filteredStaff={filteredStaff}
                        rolesConfig={rolesConfig}
                        canManageStaff={canManageStaff}
                        onOpenEditStaffModal={onOpenEditStaffModal}
                        onOpenToggleConfirm={handleOpenToggleConfirm}
                        onOpenDeleteConfirm={handleOpenDeleteConfirm}
                    />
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
                        ? tx('Xóa tài khoản nhân sự?', 'Delete staff account?')
                        : confirmAction?.isLocked
                          ? tx('Mở khóa tài khoản nhân sự?', 'Unlock staff account?')
                          : tx('Tạm khóa tài khoản nhân sự?', 'Lock staff account?')
                }
                description={
                    confirmAction?.type === 'delete'
                        ? tx('Bạn có chắc chắn muốn xóa tài khoản "{name}" khỏi hệ thống? Thao tác này không thể hoàn tác.', 'Are you sure you want to delete "{name}"? This action cannot be undone.', { name: confirmAction.displayName })
                        : confirmAction?.isLocked
                          ? tx('Mở khóa sẽ cho phép "{name}" đăng nhập và sử dụng lại hệ thống quản trị.', 'Unlocking will allow "{name}" to sign in to the admin portal again.', { name: confirmAction.displayName })
                          : tx('Tạm khóa sẽ ngăn "{name}" đăng nhập vào hệ thống cho tới khi được mở khóa lại.', 'Locking will prevent "{name}" from signing in until unlocked.', { name: confirmAction?.displayName })
                }
                confirmLabel={
                    confirmAction?.type === 'delete'
                        ? tx('Xóa nhân sự', 'Delete staff')
                        : confirmAction?.isLocked
                          ? tx('Mở khóa tài khoản', 'Unlock account')
                          : tx('Khóa tài khoản', 'Lock account')
                }
                cancelLabel={tx('Hủy bỏ', 'Cancel')}
            />
        </div>
    );
}
