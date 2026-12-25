/**
 * Danh sách quản lý phòng, tìm kiếm, lọc trạng thái, check-in, check-out.
 * Hỗ trợ phân trang 10 phòng/màn hình & Lazy loading tải tiếp khi người dùng cuộn xem.
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ApiService } from '../../models/ApiService.js';
import { getHotelTodayIso } from '../../utils/dateUtils.js';
import { ConfirmDialog } from '../../components/ui/index.js';
import NewRoomModal from '../modals/NewRoomModal.jsx';
import RoomTimelineView from './RoomTimelineView.jsx';
import RoomFilterBar from './rooms/RoomFilterBar.jsx';
import RoomTableAndCards from './rooms/RoomTableAndCards.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { translateStatus } from '../../i18n/domainTranslations.js';

const ACTIVE_BOOKING_STATUSES = new Set([
    'Đã check-in',
    'Chờ check-in',
    'Đang giữ chỗ',
    'Chờ xác nhận thanh toán',
]);

export default function RoomsView({
    rooms = [],
    bookings = [],
    timelineError = false,
    onRetryTimeline,
    checkPermission,
    onOpenNewRoomModal,
    onOpenEditRoomModal,
    onUpdateRoom,
    onDeleteRoom,
    onQuickCheckIn,
    onConfirmCheckIn,
    onOpenCheckoutModal,
    onCompleteCleaning,
    onCancelBooking,
}) {
    const { locale, tx } = useI18n();
    const PAGE_SIZE = 10;
    const [searchVal, setSearchVal] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [tierFilter, setTierFilter] = useState('ALL');
    const [displayMode, setDisplayMode] = useState('list'); // 'list' | 'timeline'
    const [currentPage, setCurrentPage] = useState(1);
    const [loadedCount, setLoadedCount] = useState(PAGE_SIZE);
    const [viewMode, setViewMode] = useState('paginate'); // 'paginate' | 'lazy'
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [editingRoom, setEditingRoom] = useState(null);
    const [roomToDelete, setRoomToDelete] = useState(null);
    const [isDeletingRoom, setIsDeletingRoom] = useState(false);
    const [actionError, setActionError] = useState('');
    const [localRoomPatches, setLocalRoomPatches] = useState({});
    const [localDeletedIds, setLocalDeletedIds] = useState(() => new Set());
    const sentinelRef = useRef(null);

    const todayIso = getHotelTodayIso();

    const effectiveRooms = useMemo(() => {
        return rooms
            .filter((room) => room && !localDeletedIds.has(String(room.id)))
            .map((room) => {
                const key = String(room.id);
                const patch = localRoomPatches[key];
                if (patch && room.updatedAt === patch.baseUpdatedAt) {
                    return { ...room, ...patch.data };
                }
                return room;
            });
    }, [rooms, localDeletedIds, localRoomPatches]);

    const upcomingCountByRoom = useMemo(() => {
        const counts = new Map();
        bookings.forEach((b) => {
            if (!b || !b.roomId) return;
            if (b.status !== 'Chờ check-in' && b.status !== 'Đang giữ chỗ') return;
            if (b.checkOut && b.checkOut <= todayIso) return;
            const key = String(b.roomId);
            counts.set(key, (counts.get(key) || 0) + 1);
        });
        return counts;
    }, [bookings, todayIso]);

    const activeBookingRoomIds = useMemo(() => {
        const ids = new Set();
        bookings.forEach((b) => {
            if (!b || !b.roomId) return;
            if (ACTIVE_BOOKING_STATUSES.has(b.status)) {
                ids.add(String(b.roomId));
            }
        });
        return ids;
    }, [bookings]);

    const isRoomProtectedFromDelete = (room) => {
        if (!room) return false;
        return (
            room.status === 'Đang thuê' ||
            room.status === 'Đã đặt' ||
            activeBookingRoomIds.has(String(room.id))
        );
    };

    const canCheckInOut = Boolean(checkPermission?.('room_checkin_checkout'));
    const canCreateBooking = Boolean(checkPermission?.('create_booking'));
    const canClean = Boolean(checkPermission?.('room_cleaning'));
    const canManageRooms = Boolean(checkPermission?.('manage_rooms'));
    const showActionColumn = canCheckInOut || canCreateBooking || canClean || canManageRooms;

    const statusCounts = effectiveRooms.reduce(
        (acc, room) => {
            if (room.status === 'Trống') acc.available += 1;
            else if (room.status === 'Đang thuê') acc.occupied += 1;
            else if (room.status === 'Đã đặt') acc.reserved += 1;
            else if (room.status === 'Đang dọn') acc.cleaning += 1;
            else if (room.status === 'Bảo trì') acc.maintenance += 1;
            return acc;
        },
        { available: 0, occupied: 0, reserved: 0, cleaning: 0, maintenance: 0 }
    );

    const tierCounts = effectiveRooms.reduce((acc, room) => {
        const key = String(room.type || '').trim();
        if (key) acc[key] = (acc[key] || 0) + 1;
        return acc;
    }, {});

    // Lọc danh sách phòng theo từ khóa, trạng thái và hạng phòng
    const filteredRooms = effectiveRooms.filter((room) => {
        const q = searchVal.trim().toLowerCase();
        const matchSearch =
            !q ||
            (room.id && String(room.id).toLowerCase().includes(q)) ||
            (room.name && room.name.toLowerCase().includes(q)) ||
            (room.type && room.type.toLowerCase().includes(q)) ||
            (room.currentGuest && room.currentGuest.toLowerCase().includes(q));
        const matchStatus = statusFilter === 'ALL' || room.status === statusFilter;
        const matchTier =
            tierFilter === 'ALL' ||
            String(room.type || '').toLowerCase() === tierFilter.toLowerCase();
        return matchSearch && matchStatus && matchTier;
    });

    // Tự động đưa về trang 1 và nạp lại 10 mục khi thay đổi điều kiện lọc
    useEffect(() => {
        setCurrentPage(1);
        setLoadedCount(PAGE_SIZE);
    }, [searchVal, statusFilter, tierFilter]);

    // Đảm bảo currentPage hợp lệ khi số trang giảm
    const totalPages = Math.max(1, Math.ceil(filteredRooms.length / PAGE_SIZE));
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    // Dữ liệu hiển thị: 10 phòng của trang hiện tại (nếu phân trang) hoặc lũy tiến (nếu lazy load)
    const visibleRooms =
        viewMode === 'paginate'
            ? filteredRooms.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
            : filteredRooms.slice(0, loadedCount);

    const hasMore = loadedCount < filteredRooms.length;
    const hasActiveFilter = Boolean(
        searchVal.trim() || statusFilter !== 'ALL' || tierFilter !== 'ALL'
    );

    const handleLoadMore = () => {
        if (isLoadingMore || !hasMore) return;
        setIsLoadingMore(true);
        setTimeout(() => {
            setLoadedCount((prev) => prev + PAGE_SIZE);
            setIsLoadingMore(false);
        }, 220);
    };

    // IntersectionObserver: Tự động nạp tiếp 10 dữ liệu khi người dùng cuộn đến đáy bảng trong chế độ Lazy Load
    useEffect(() => {
        if (viewMode !== 'lazy' || !sentinelRef.current || !hasMore) return undefined;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isLoadingMore && hasMore) {
                    handleLoadMore();
                }
            },
            { threshold: 0.1 }
        );

        observer.observe(sentinelRef.current);
        return () => observer.disconnect();
    }, [viewMode, hasMore, isLoadingMore, loadedCount, filteredRooms.length]);

    const handlePageChange = (page) => {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    };

    const handleResetFilters = () => {
        setSearchVal('');
        setStatusFilter('ALL');
        setTierFilter('ALL');
    };

    const handleEditClick = (room) => {
        setActionError('');
        if (onOpenEditRoomModal) {
            onOpenEditRoomModal(room);
            return;
        }
        setEditingRoom(room);
    };

    const handleSaveEditedRoom = async (payload) => {
        setActionError('');
        if (onUpdateRoom) {
            const res = await onUpdateRoom(payload);
            if (!res || res.ok !== false) {
                setEditingRoom(null);
            }
            return res;
        }
        const saved = await ApiService.saveRoom({
            ...(editingRoom || {}),
            ...payload,
        });
        if (!saved) {
            return {
                ok: false,
                message: tx('Không thể lưu thay đổi thông tin phòng lên máy chủ.', 'Unable to save room updates to the server.'),
            };
        }
        const key = String(saved.id || payload.id);
        setLocalRoomPatches((prev) => ({
            ...prev,
            [key]: {
                data: saved,
                baseUpdatedAt: editingRoom?.updatedAt,
            },
        }));
        setEditingRoom(null);
        return { ok: true, data: saved };
    };

    const handleRequestDeleteRoom = (room) => {
        setActionError('');
        if (isRoomProtectedFromDelete(room)) {
            setActionError(
                tx(
                    'Không thể xóa Phòng {id} vì phòng đang ở trạng thái "{status}" hoặc còn đơn đặt phòng đang hoạt động.',
                    'Cannot delete Room {id} while its status is "{status}" or it has active bookings.',
                    { id: room.id, status: translateStatus(room.status, locale) }
                )
            );
            return;
        }
        setRoomToDelete(room);
    };

    const handleConfirmDeleteRoom = async () => {
        if (!roomToDelete || isDeletingRoom) return;
        const target = roomToDelete;
        if (isRoomProtectedFromDelete(target)) {
            setRoomToDelete(null);
            setActionError(
                tx(
                    'Không thể xóa Phòng {id} vì phòng đang có khách thuê hoặc đơn đặt phòng đang hoạt động.',
                    'Cannot delete Room {id} while it is occupied or has active bookings.',
                    { id: target.id }
                )
            );
            return;
        }
        setIsDeletingRoom(true);
        setActionError('');
        try {
            if (onDeleteRoom) {
                const res = await onDeleteRoom(target.id);
                if (res && res.ok === false) {
                    setActionError(
                        res.message || tx('Không thể xóa Phòng {id} trên máy chủ.', 'Unable to delete Room {id} on the server.', { id: target.id })
                    );
                } else {
                    setLocalDeletedIds((prev) => {
                        const next = new Set(prev);
                        next.add(String(target.id));
                        return next;
                    });
                }
            } else {
                const ok = await ApiService.deleteRoom(target.id);
                if (!ok) {
                    setActionError(
                        tx('Không thể xóa Phòng {id} trên máy chủ. Vui lòng thử lại.', 'Unable to delete Room {id} on the server. Please try again.', { id: target.id })
                    );
                } else {
                    setLocalDeletedIds((prev) => {
                        const next = new Set(prev);
                        next.add(String(target.id));
                        return next;
                    });
                }
            }
        } finally {
            setIsDeletingRoom(false);
            setRoomToDelete(null);
        }
    };

    return (
        <div id="rooms-management" className="flex flex-col gap-5">
            <RoomFilterBar
                actionError={actionError}
                onClearError={() => setActionError('')}
                searchVal={searchVal}
                onSearchChange={setSearchVal}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                tierFilter={tierFilter}
                onTierFilterChange={setTierFilter}
                displayMode={displayMode}
                onDisplayModeChange={setDisplayMode}
                totalRoomsCount={effectiveRooms.length}
                statusCounts={statusCounts}
                tierCounts={tierCounts}
                canManageRooms={canManageRooms}
                onOpenNewRoomModal={onOpenNewRoomModal}
            />

            {displayMode === 'timeline' ? (
                <RoomTimelineView
                    rooms={filteredRooms}
                    bookings={bookings}
                    error={timelineError}
                    onRetry={onRetryTimeline}
                    onConfirmCheckIn={onConfirmCheckIn}
                    onOpenCheckoutModal={onOpenCheckoutModal}
                    onCancelBooking={onCancelBooking}
                    onQuickCheckIn={onQuickCheckIn}
                    checkPermission={checkPermission}
                />
            ) : (
                <RoomTableAndCards
                    visibleRooms={visibleRooms}
                    bookings={bookings}
                    todayIso={todayIso}
                    upcomingCountByRoom={upcomingCountByRoom}
                    showActionColumn={showActionColumn}
                    canCheckInOut={canCheckInOut}
                    canCreateBooking={canCreateBooking}
                    canClean={canClean}
                    canManageRooms={canManageRooms}
                    isRoomProtectedFromDelete={isRoomProtectedFromDelete}
                    onQuickCheckIn={onQuickCheckIn}
                    onConfirmCheckIn={onConfirmCheckIn}
                    onOpenCheckoutModal={onOpenCheckoutModal}
                    onCompleteCleaning={onCompleteCleaning}
                    onEditClick={handleEditClick}
                    onRequestDeleteRoom={handleRequestDeleteRoom}
                    onSwitchToTimeline={() => setDisplayMode('timeline')}
                    hasActiveFilter={hasActiveFilter}
                    onResetFilters={handleResetFilters}
                    isLoadingMore={isLoadingMore}
                    viewMode={viewMode}
                    hasMore={hasMore}
                    sentinelRef={sentinelRef}
                    currentPage={currentPage}
                    pageSize={PAGE_SIZE}
                    totalItems={filteredRooms.length}
                    loadedCount={loadedCount}
                    onPageChange={handlePageChange}
                    onLoadMore={handleLoadMore}
                    onToggleViewMode={setViewMode}
                />
            )}

            {/* Local Edit Room Modal fallback (when App.jsx doesn't supply onOpenEditRoomModal) */}
            {editingRoom && !onOpenEditRoomModal && (
                <NewRoomModal
                    isOpen
                    roomToEdit={editingRoom}
                    existingRooms={effectiveRooms}
                    onClose={() => setEditingRoom(null)}
                    onUpdateRoom={handleSaveEditedRoom}
                />
            )}

            {/* Delete Room Confirmation Dialog */}
            <ConfirmDialog
                isOpen={Boolean(roomToDelete)}
                onClose={() => {
                    if (!isDeletingRoom) setRoomToDelete(null);
                }}
                onConfirm={handleConfirmDeleteRoom}
                tone="danger"
                isLoading={isDeletingRoom}
                title={roomToDelete ? tx('Xóa phòng {id}?', 'Delete Room {id}?', { id: roomToDelete.id }) : tx('Xóa phòng?', 'Delete room?')}
                description={
                    roomToDelete
                        ? tx(
                              'Bạn có chắc chắn muốn gỡ Phòng {id} ({name}) khỏi danh mục hệ thống? Thao tác này không thể hoàn tác.',
                              'Are you sure you want to remove Room {id} ({name}) from inventory? This action cannot be undone.',
                              { id: roomToDelete.id, name: roomToDelete.name }
                          )
                        : undefined
                }
                confirmLabel={tx('Xóa phòng', 'Delete room')}
                cancelLabel={tx('Hủy bỏ', 'Cancel')}
            />
        </div>
    );
}
