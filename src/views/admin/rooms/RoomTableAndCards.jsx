/**
 * Bảng phòng cho desktop, danh sách thẻ cho mobile, sentinel lazy-load và thanh phân trang.
 */

import React from 'react';
import {
    DoorOpen,
    Key,
    PencilSimple,
    Receipt,
    Sparkle,
    Trash,
    UserPlus,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { daysBetweenIso } from '../../../utils/dateUtils.js';
import {
    Button,
    EmptyState,
    SkeletonBlock,
    StatusPill,
    TableSkeletonRows,
} from '../../../components/ui/index.js';
import PaginationView from '../../common/PaginationView.jsx';
import { useI18n } from '../../../i18n/I18nContext.jsx';

function buildRoomMeta(room, tx) {
    return [
        room.type,
        room.size,
        room.maxGuests ? tx('{n} khách', '{n} guests', { n: room.maxGuests }) : null,
    ]
        .filter(Boolean)
        .join(' · ');
}

function UpcomingBadge({ count, onClick }) {
    const { tx } = useI18n();
    if (count <= 0) return null;
    return (
        <button
            type="button"
            onClick={onClick}
            title={tx('Xem lịch phòng 14 ngày', 'View 14-day room timeline')}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-info-bg text-status-info-text font-mono text-[11px] font-medium tabular-nums hover:opacity-85 transition-opacity cursor-pointer"
        >
            {tx('+{n} lịch sắp tới', '+{n} upcoming', { n: count })}
        </button>
    );
}

export default function RoomTableAndCards({
    visibleRooms = [],
    bookings = [],
    todayIso,
    upcomingCountByRoom,
    showActionColumn,
    canCheckInOut,
    canCreateBooking,
    canClean,
    canManageRooms,
    isRoomProtectedFromDelete,
    onQuickCheckIn,
    onConfirmCheckIn,
    onOpenCheckoutModal,
    onCompleteCleaning,
    onEditClick,
    onRequestDeleteRoom,
    onSwitchToTimeline,
    hasActiveFilter,
    onResetFilters,
    isLoadingMore,
    viewMode,
    hasMore,
    sentinelRef,
    currentPage,
    pageSize,
    totalItems,
    loadedCount,
    onPageChange,
    onLoadMore,
    onToggleViewMode,
}) {
    const { tx } = useI18n();
    const totalCols = showActionColumn ? 6 : 5;

    const renderRoomAction = (room, isMobile = false) => {
        const size = isMobile ? 'md' : 'sm';
        let operationalNode = null;

        if (room.status === 'Trống') {
            if (canCheckInOut || canCreateBooking) {
                operationalNode = (
                    <Button variant="primary" size={size} leftIcon={<UserPlus size={15} weight="regular" aria-hidden="true" />} onClick={() => onQuickCheckIn(room.id)}>
                        Check-in
                    </Button>
                );
            }
        } else if (room.status === 'Đã đặt') {
            if (canCheckInOut) {
                const pendingForRoom = bookings
                    .filter((b) => String(b.roomId) === String(room.id) && b.status === 'Chờ check-in')
                    .sort((a, b) => {
                        const diffA = a.checkIn ? Math.abs(daysBetweenIso(todayIso, a.checkIn, { fallback: Number.MAX_SAFE_INTEGER, allowPrefix: true })) : Number.MAX_SAFE_INTEGER;
                        const diffB = b.checkIn ? Math.abs(daysBetweenIso(todayIso, b.checkIn, { fallback: Number.MAX_SAFE_INTEGER, allowPrefix: true })) : Number.MAX_SAFE_INTEGER;
                        return diffA - diffB;
                    });
                const targetBooking = pendingForRoom[0];

                operationalNode = (
                    <Button variant="secondary" size={size} leftIcon={<Key size={15} weight="regular" aria-hidden="true" />} onClick={() => (targetBooking ? onConfirmCheckIn(targetBooking.id, room.id) : onConfirmCheckIn(room.id))}>
                        {tx('Giao chìa khóa', 'Check in')}
                    </Button>
                );
            }
        } else if (room.status === 'Đang thuê') {
            if (canCheckInOut) {
                operationalNode = (
                    <Button variant="secondary" size={size} leftIcon={<Receipt size={15} weight="regular" aria-hidden="true" />} onClick={() => onOpenCheckoutModal(room.id)}>
                        {tx('Trả phòng & Bill', 'Check out & Bill')}
                    </Button>
                );
            }
        } else if (room.status === 'Đang dọn') {
            if (canClean) {
                operationalNode = (
                    <Button variant="ghost" size={size} leftIcon={<Sparkle size={15} weight="regular" aria-hidden="true" />} onClick={() => onCompleteCleaning(room.id)} className="bg-primary-soft! text-primary! border! border-primary-border! hover:bg-primary! hover:text-on-primary!">
                        {tx('Đã dọn xong', 'Mark clean')}
                    </Button>
                );
            }
        }

        if (!canManageRooms) {
            return operationalNode;
        }

        const isProtected = isRoomProtectedFromDelete(room);
        const deleteTitle = isProtected
            ? tx('Không thể xóa phòng đang thuê, đã đặt hoặc còn đơn đặt phòng hoạt động', 'Cannot delete an occupied, reserved, or booked room')
            : tx('Xóa phòng {id}', 'Delete Room {id}', { id: room.id });

        return (
            <div className={isMobile ? 'flex flex-wrap items-center justify-end gap-2 w-full' : 'inline-flex items-center justify-end gap-1.5 flex-wrap'}>
                {operationalNode}
                <Button variant="secondary" size={size} leftIcon={<PencilSimple size={15} weight="regular" aria-hidden="true" />} onClick={() => onEditClick(room)} aria-label={tx('Sửa phòng {id}', 'Edit Room {id}', { id: room.id })} title={tx('Sửa thông tin phòng {id}', 'Edit Room {id}', { id: room.id })}>
                    {tx('Sửa', 'Edit')}
                </Button>
                <Button variant="ghost" size={size} disabled={isProtected} leftIcon={<Trash size={15} weight="regular" aria-hidden="true" />} onClick={() => onRequestDeleteRoom(room)} aria-label={tx('Xóa phòng {id}', 'Delete Room {id}', { id: room.id })} title={deleteTitle} className="text-status-occupied-text hover:bg-status-occupied-bg hover:text-status-occupied-text">
                    {tx('Xóa', 'Delete')}
                </Button>
            </div>
        );
    };

    return (
        <div className="flex flex-col gap-3 md:gap-0 md:bg-surface md:border md:border-hairline md:rounded-card md:overflow-hidden">
            {/* Desktop High-Density Table */}
            <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-surface-recessed border-b border-hairline">
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                {tx('Mã phòng', 'Room ID')}
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                {tx('Tên & Hạng', 'Name & Type')}
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                {tx('Giá / đêm', 'Rate / night')}
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                {tx('Khách hiện tại', 'Current guest')}
                            </th>
                            <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                {tx('Trạng thái', 'Status')}
                            </th>
                            {showActionColumn && (
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                    {tx('Thao tác vận hành', 'Actions')}
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                        {visibleRooms.length === 0 ? (
                            <tr>
                                <td colSpan={totalCols} className="p-2">
                                    <EmptyState
                                        compact
                                        icon={DoorOpen}
                                        title={tx('Không tìm thấy phòng phù hợp', 'No matching rooms')}
                                        description={tx('Thử thay đổi từ khóa tìm kiếm hoặc chọn trạng thái phòng khác.', 'Try adjusting your search or selecting another room status.')}
                                        actionLabel={hasActiveFilter ? tx('Đặt lại bộ lọc', 'Reset filters') : undefined}
                                        onAction={hasActiveFilter ? onResetFilters : undefined}
                                    />
                                </td>
                            </tr>
                        ) : (
                            visibleRooms.map((room) => {
                                const meta = buildRoomMeta(room, tx);
                                const actionNode = showActionColumn ? renderRoomAction(room, false) : null;
                                const upcomingCount = upcomingCountByRoom.get(String(room.id)) || 0;

                                return (
                                    <tr
                                        key={room.id}
                                        className="hover:bg-canvas transition-colors duration-150"
                                    >
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                            <span className="inline-flex items-center gap-1.5 font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                <Key
                                                    size={15}
                                                    weight="regular"
                                                    className="text-primary shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <span>{room.id}</span>
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="font-body text-body-sm font-medium text-on-surface">
                                                {room.name}
                                            </div>
                                            {meta && (
                                                <div className="font-mono text-mono-xs text-on-surface-subtle mt-0.5">
                                                    {meta}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono text-mono-md font-medium text-on-surface tabular-nums whitespace-nowrap">
                                            {formatVND(room.price)}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            {room.currentGuest ? (
                                                <span className="font-body text-body-sm font-medium text-on-surface">
                                                    {room.currentGuest}
                                                </span>
                                            ) : (
                                                <span className="font-body text-body-sm text-on-surface-subtle">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                                <div className="flex flex-col items-start gap-1">
                                                    <StatusPill status={room.status} size="sm" />
                                                    <UpcomingBadge count={upcomingCount} onClick={onSwitchToTimeline} />
                                                </div>
                                        </td>
                                        {showActionColumn && (
                                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                {actionNode || (
                                                    <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                        —
                                                    </span>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })
                        )}

                        {isLoadingMore && <TableSkeletonRows rows={2} columns={totalCols} />}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden flex flex-col gap-3">
                {visibleRooms.length === 0 ? (
                    <EmptyState
                        icon={DoorOpen}
                        title={tx('Không tìm thấy phòng phù hợp', 'No matching rooms')}
                        description={tx('Thử thay đổi từ khóa tìm kiếm hoặc chọn trạng thái phòng khác.', 'Try adjusting your search or selecting another room status.')}
                        actionLabel={hasActiveFilter ? tx('Đặt lại bộ lọc', 'Reset filters') : undefined}
                        onAction={hasActiveFilter ? onResetFilters : undefined}
                    />
                ) : (
                    visibleRooms.map((room) => {
                        const meta = buildRoomMeta(room, tx);
                        const actionNode = showActionColumn ? renderRoomAction(room, true) : null;
                        const upcomingCount = upcomingCountByRoom.get(String(room.id)) || 0;

                        return (
                            <article
                                key={room.id}
                                className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                            {room.id} · {room.name}
                                        </span>
                                        {meta && (
                                            <div className="font-mono text-mono-xs text-on-surface-subtle mt-0.5">
                                                {meta}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                        <StatusPill status={room.status} size="sm" />
                                        <UpcomingBadge count={upcomingCount} onClick={onSwitchToTimeline} />
                                    </div>
                                </div>

                                {room.currentGuest && (
                                    <p className="font-body text-body-sm text-on-surface-muted">
                                        {tx('Khách:', 'Guest:')}{' '}
                                        <strong className="font-medium text-on-surface">
                                            {room.currentGuest}
                                        </strong>
                                    </p>
                                )}

                                <div className="flex flex-col gap-2.5 pt-2.5 border-t border-hairline">
                                    <span className="font-mono text-mono-md font-medium text-on-surface tabular-nums">
                                        {formatVND(room.price)}
                                        <span className="text-mono-xs text-on-surface-subtle font-normal">
                                            {tx('/đêm', '/night')}
                                        </span>
                                    </span>
                                    {actionNode}
                                </div>
                            </article>
                        );
                    })
                )}

                {isLoadingMore &&
                    [0, 1].map((idx) => (
                        <div
                            key={`room-skeleton-${idx}`}
                            aria-hidden="true"
                            className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <SkeletonBlock className={idx === 0 ? 'h-5 w-44' : 'h-5 w-40'} />
                                <SkeletonBlock className="h-6 w-20" rounded="full" />
                            </div>
                            <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-hairline">
                                <SkeletonBlock className="h-5 w-28" />
                                <SkeletonBlock className="h-10 w-28" />
                            </div>
                        </div>
                    ))}
            </div>

            {/* Shared Lazy-Load Sentinel (outside hidden md:block / md:hidden) */}
            {viewMode === 'lazy' && hasMore && (
                <div ref={sentinelRef} className="h-1" aria-hidden="true" />
            )}

            {/* Pagination Footer */}
            <div className="bg-surface border border-hairline rounded-card overflow-hidden md:border-0 md:rounded-none [&_nav_button]:min-h-[44px] [&_nav_button]:min-w-[44px] sm:[&_nav_button]:min-h-[36px] sm:[&_nav_button]:min-w-[36px] [&_[role='group']_button]:min-h-[44px] sm:[&_[role='group']_button]:min-h-[36px]">
                <PaginationView
                    currentPage={currentPage}
                    pageSize={pageSize}
                    totalItems={totalItems}
                    loadedCount={loadedCount}
                    onPageChange={onPageChange}
                    onLoadMore={onLoadMore}
                    hasMore={hasMore}
                    isLoadingMore={isLoadingMore}
                    viewMode={viewMode}
                    onToggleViewMode={onToggleViewMode}
                    itemLabel={tx('phòng', 'rooms')}
                />
            </div>
        </div>
    );
}
