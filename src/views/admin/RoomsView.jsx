/**
 * ============================================================================
 * VIEW: RoomsView
 * ============================================================================
 * Danh sách quản lý phòng, tìm kiếm, lọc trạng thái, check-in, check-out.
 * Hỗ trợ phân trang 10 phòng/màn hình & Lazy loading tải tiếp khi người dùng cuộn xem.
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    CalendarBlank,
    DoorOpen,
    Key,
    ListBullets,
    MagnifyingGlass,
    PencilSimple,
    Plus,
    Receipt,
    Sparkle,
    Trash,
    UserPlus,
    WarningCircle,
    X,
} from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { ApiService } from '../../models/ApiService.js';
import {
    Button,
    ConfirmDialog,
    EmptyState,
    SkeletonBlock,
    StatusPill,
    TableSkeletonRows,
} from '../../components/ui/index.js';
import PaginationView from '../common/PaginationView.jsx';
import NewRoomModal from '../modals/NewRoomModal.jsx';
import RoomTimelineView from './RoomTimelineView.jsx';

const ROOM_TIER_OPTIONS = [
    { value: 'Standard', label: 'Standard' },
    { value: 'Superior', label: 'Superior' },
    { value: 'Suite', label: 'Suite' },
    { value: 'Villa', label: 'Villa' },
];

const ACTIVE_BOOKING_STATUSES = new Set([
    'Đã check-in',
    'Chờ check-in',
    'Đang giữ chỗ',
    'Chờ xác nhận thanh toán',
]);

function getLocalTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function daysBetweenIso(isoA, isoB) {
    const mA = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoA || '').trim());
    const mB = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoB || '').trim());
    if (!mA || !mB) return Number.MAX_SAFE_INTEGER;
    const utcA = Date.UTC(Number(mA[1]), Number(mA[2]) - 1, Number(mA[3]));
    const utcB = Date.UTC(Number(mB[1]), Number(mB[2]) - 1, Number(mB[3]));
    return Math.round((utcB - utcA) / 86400000);
}

export default function RoomsView({
    rooms = [],
    bookings = [],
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

    const todayIso = getLocalTodayIso();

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

    // Xử lý nạp thêm 10 dữ liệu tiếp theo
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
                message: 'Không thể lưu thay đổi thông tin phòng lên máy chủ.',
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
                `Không thể xóa Phòng ${room.id} vì phòng đang ở trạng thái "${room.status}" hoặc còn đơn đặt phòng đang hoạt động.`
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
                `Không thể xóa Phòng ${target.id} vì phòng đang có khách thuê hoặc đơn đặt phòng đang hoạt động.`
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
                        res.message || `Không thể xóa Phòng ${target.id} trên máy chủ.`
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
                        `Không thể xóa Phòng ${target.id} trên máy chủ. Vui lòng thử lại.`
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

    const renderRoomAction = (room, isMobile = false) => {
        const size = isMobile ? 'md' : 'sm';
        let operationalNode = null;

        if (room.status === 'Trống') {
            if (canCheckInOut || canCreateBooking) {
                operationalNode = (
                    <Button
                        variant="primary"
                        size={size}
                        leftIcon={<UserPlus size={15} weight="regular" aria-hidden="true" />}
                        onClick={() => onQuickCheckIn(room.id)}
                    >
                        Check-in
                    </Button>
                );
            }
        } else if (room.status === 'Đã đặt') {
            if (canCheckInOut) {
                const pendingForRoom = bookings
                    .filter((b) => String(b.roomId) === String(room.id) && b.status === 'Chờ check-in')
                    .sort((a, b) => {
                        const diffA = a.checkIn ? Math.abs(daysBetweenIso(todayIso, a.checkIn)) : Number.MAX_SAFE_INTEGER;
                        const diffB = b.checkIn ? Math.abs(daysBetweenIso(todayIso, b.checkIn)) : Number.MAX_SAFE_INTEGER;
                        return diffA - diffB;
                    });
                const targetBooking = pendingForRoom[0];

                operationalNode = (
                    <Button
                        variant="secondary"
                        size={size}
                        leftIcon={<Key size={15} weight="regular" aria-hidden="true" />}
                        onClick={() =>
                            targetBooking
                                ? onConfirmCheckIn(targetBooking.id, room.id)
                                : onConfirmCheckIn(room.id)
                        }
                    >
                        Giao chìa khóa
                    </Button>
                );
            }
        } else if (room.status === 'Đang thuê') {
            if (canCheckInOut) {
                operationalNode = (
                    <Button
                        variant="secondary"
                        size={size}
                        leftIcon={<Receipt size={15} weight="regular" aria-hidden="true" />}
                        onClick={() => onOpenCheckoutModal(room.id)}
                    >
                        Trả phòng &amp; Bill
                    </Button>
                );
            }
        } else if (room.status === 'Đang dọn') {
            if (canClean) {
                operationalNode = (
                    <Button
                        variant="ghost"
                        size={size}
                        leftIcon={<Sparkle size={15} weight="regular" aria-hidden="true" />}
                        onClick={() => onCompleteCleaning(room.id)}
                        className="bg-primary-soft! text-primary! border! border-primary-border! hover:bg-primary! hover:text-on-primary!"
                    >
                        Đã dọn xong
                    </Button>
                );
            }
        }

        if (!canManageRooms) {
            return operationalNode;
        }

        const isProtected = isRoomProtectedFromDelete(room);
        const deleteTitle = isProtected
            ? `Không thể xóa phòng đang thuê, đã đặt hoặc còn đơn đặt phòng hoạt động`
            : `Xóa phòng ${room.id}`;

        return (
            <div
                className={
                    isMobile
                        ? 'flex flex-wrap items-center justify-end gap-2 w-full'
                        : 'inline-flex items-center justify-end gap-1.5 flex-wrap'
                }
            >
                {operationalNode}
                <Button
                    variant="secondary"
                    size={size}
                    leftIcon={<PencilSimple size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => handleEditClick(room)}
                    aria-label={`Sửa phòng ${room.id}`}
                    title={`Sửa thông tin phòng ${room.id}`}
                >
                    Sửa
                </Button>
                <Button
                    variant="ghost"
                    size={size}
                    disabled={isProtected}
                    leftIcon={<Trash size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => handleRequestDeleteRoom(room)}
                    aria-label={`Xóa phòng ${room.id}`}
                    title={deleteTitle}
                    className="text-status-occupied-text hover:bg-status-occupied-bg hover:text-status-occupied-text"
                >
                    Xóa
                </Button>
            </div>
        );
    };

    const buildRoomMeta = (room) =>
        [
            room.type,
            room.size,
            room.maxGuests ? `${room.maxGuests} khách` : null,
        ]
            .filter(Boolean)
            .join(' · ');

    const totalCols = showActionColumn ? 6 : 5;

    return (
        <div id="rooms-management" className="flex flex-col gap-5">
            {actionError && (
                <div
                    role="alert"
                    className="bg-status-occupied-bg border border-status-occupied-dot/35 rounded-card px-4 py-3 flex items-start justify-between gap-3 text-status-occupied-text"
                >
                    <div className="flex items-start gap-2.5 font-body text-body-sm">
                        <WarningCircle
                            size={18}
                            weight="fill"
                            className="shrink-0 mt-0.5 text-status-occupied-dot"
                            aria-hidden="true"
                        />
                        <span>{actionError}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setActionError('')}
                        aria-label="Đóng thông báo lỗi"
                        className="w-8 h-8 rounded-control flex items-center justify-center hover:bg-surface/60 cursor-pointer shrink-0"
                    >
                        <X size={15} weight="bold" aria-hidden="true" />
                    </button>
                </div>
            )}

            {/* Filter & Action Bar */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(220px,1.4fr)_minmax(185px,1fr)_minmax(175px,1fr)] gap-2.5">
                    <div className="relative min-w-[180px] md:col-span-2 lg:col-span-1">
                        <MagnifyingGlass
                            size={17}
                            weight="regular"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-subtle"
                        />
                        <input
                            type="text"
                            aria-label="Tìm kiếm phòng"
                            placeholder="Tìm số phòng, tên phòng hoặc khách đang ở..."
                            value={searchVal}
                            onChange={(e) => setSearchVal(e.target.value)}
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <select
                        aria-label="Lọc theo trạng thái phòng"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="min-h-[44px] w-full min-w-[180px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả trạng thái ({effectiveRooms.length})</option>
                        <option value="Trống">Trống ({statusCounts.available})</option>
                        <option value="Đang thuê">Đang thuê ({statusCounts.occupied})</option>
                        <option value="Đã đặt">Đã đặt ({statusCounts.reserved})</option>
                        <option value="Đang dọn">Đang dọn ({statusCounts.cleaning})</option>
                        <option value="Bảo trì">Bảo trì ({statusCounts.maintenance})</option>
                    </select>

                    <select
                        aria-label="Lọc theo hạng phòng"
                        value={tierFilter}
                        onChange={(e) => setTierFilter(e.target.value)}
                        className="min-h-[44px] w-full min-w-[170px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả hạng phòng ({effectiveRooms.length})</option>
                        {ROOM_TIER_OPTIONS.map((tier) => (
                            <option key={tier.value} value={tier.value}>
                                {tier.label} ({tierCounts[tier.value] || 0})
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-hairline/70">
                    <div
                        role="group"
                        aria-label="Chế độ xem phòng"
                        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-control bg-surface-recessed border border-hairline w-full sm:w-auto"
                    >
                        <button
                            type="button"
                            onClick={() => setDisplayMode('list')}
                            aria-pressed={displayMode === 'list'}
                            className={[
                                'min-h-[40px] sm:min-h-[36px] flex-1 sm:flex-initial px-2.5 sm:px-3 rounded-[8px] inline-flex items-center justify-center gap-1.5 font-label text-[13px] transition-colors duration-150 cursor-pointer whitespace-nowrap',
                                displayMode === 'list'
                                    ? 'bg-surface text-on-surface font-semibold shadow-xs'
                                    : 'text-on-surface-muted hover:text-on-surface',
                            ].join(' ')}
                        >
                            <ListBullets size={16} weight="regular" aria-hidden="true" />
                            <span className="sm:hidden">Danh sách</span>
                            <span className="hidden sm:inline">Danh sách phòng</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setDisplayMode('timeline')}
                            aria-pressed={displayMode === 'timeline'}
                            className={[
                                'min-h-[40px] sm:min-h-[36px] flex-1 sm:flex-initial px-2.5 sm:px-3 rounded-[8px] inline-flex items-center justify-center gap-1.5 font-label text-[13px] transition-colors duration-150 cursor-pointer whitespace-nowrap',
                                displayMode === 'timeline'
                                    ? 'bg-surface text-primary font-semibold shadow-xs'
                                    : 'text-on-surface-muted hover:text-on-surface',
                            ].join(' ')}
                        >
                            <CalendarBlank size={16} weight="regular" aria-hidden="true" />
                            <span className="sm:hidden">Timeline 14 ngày</span>
                            <span className="hidden sm:inline">Lịch phòng 14 ngày (Timeline)</span>
                        </button>
                    </div>

                    {canManageRooms && (
                        <Button
                            variant="primary"
                            size="md"
                            leftIcon={<Plus size={18} weight="bold" aria-hidden="true" />}
                            onClick={onOpenNewRoomModal}
                            className="w-full sm:w-auto shrink-0"
                        >
                            Thêm phòng mới
                        </Button>
                    )}
                </div>
            </div>

            {displayMode === 'timeline' ? (
                <RoomTimelineView
                    rooms={filteredRooms}
                    bookings={bookings}
                    onConfirmCheckIn={onConfirmCheckIn}
                    onOpenCheckoutModal={onOpenCheckoutModal}
                    onCancelBooking={onCancelBooking}
                    onQuickCheckIn={onQuickCheckIn}
                    checkPermission={checkPermission}
                />
            ) : (
            /* Responsive Rooms List + Pagination */
            <div className="flex flex-col gap-3 md:gap-0 md:bg-surface md:border md:border-hairline md:rounded-card md:overflow-hidden">
                {/* Desktop High-Density Table */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-surface-recessed border-b border-hairline">
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    Mã phòng
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    Tên &amp; Hạng
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    Giá / đêm
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    Khách hiện tại
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    Trạng thái
                                </th>
                                {showActionColumn && (
                                    <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                        Thao tác vận hành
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
                                            title="Không tìm thấy phòng phù hợp"
                                            description="Thử thay đổi từ khóa tìm kiếm hoặc chọn trạng thái phòng khác."
                                            actionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
                                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                                        />
                                    </td>
                                </tr>
                            ) : (
                                visibleRooms.map((room) => {
                                    const meta = buildRoomMeta(room);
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
                                                    {upcomingCount > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setDisplayMode('timeline')}
                                                            title="Xem lịch phòng 14 ngày"
                                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-info-bg text-status-info-text font-mono text-[11px] font-medium tabular-nums hover:opacity-85 transition-opacity cursor-pointer"
                                                        >
                                                            +{upcomingCount} lịch sắp tới
                                                        </button>
                                                    )}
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
                            title="Không tìm thấy phòng phù hợp"
                            description="Thử thay đổi từ khóa tìm kiếm hoặc chọn trạng thái phòng khác."
                            actionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                        />
                    ) : (
                        visibleRooms.map((room) => {
                            const meta = buildRoomMeta(room);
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
                                            {upcomingCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setDisplayMode('timeline')}
                                                    title="Xem lịch phòng 14 ngày"
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-info-bg text-status-info-text font-mono text-[11px] font-medium tabular-nums hover:opacity-85 transition-opacity cursor-pointer"
                                                >
                                                    +{upcomingCount} lịch sắp tới
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {room.currentGuest && (
                                        <p className="font-body text-body-sm text-on-surface-muted">
                                            Khách:{' '}
                                            <strong className="font-medium text-on-surface">
                                                {room.currentGuest}
                                            </strong>
                                        </p>
                                    )}

                                    <div className="flex flex-col gap-2.5 pt-2.5 border-t border-hairline">
                                        <span className="font-mono text-mono-md font-medium text-on-surface tabular-nums">
                                            {formatVND(room.price)}
                                            <span className="text-mono-xs text-on-surface-subtle font-normal">
                                                /đêm
                                            </span>
                                        </span>
                                        {actionNode}
                                    </div>
                                </article>
                            );
                        })
                    )}

                    {isLoadingMore && (
                        <>
                            <div
                                aria-hidden="true"
                                className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <SkeletonBlock className="h-5 w-44" />
                                    <SkeletonBlock className="h-6 w-20" rounded="full" />
                                </div>
                                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-hairline">
                                    <SkeletonBlock className="h-5 w-28" />
                                    <SkeletonBlock className="h-10 w-28" />
                                </div>
                            </div>
                            <div
                                aria-hidden="true"
                                className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <SkeletonBlock className="h-5 w-40" />
                                    <SkeletonBlock className="h-6 w-20" rounded="full" />
                                </div>
                                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-hairline">
                                    <SkeletonBlock className="h-5 w-28" />
                                    <SkeletonBlock className="h-10 w-28" />
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Shared Lazy-Load Sentinel (outside hidden md:block / md:hidden) */}
                {viewMode === 'lazy' && hasMore && (
                    <div ref={sentinelRef} className="h-1" aria-hidden="true" />
                )}

                {/* Pagination Footer */}
                <div className="bg-surface border border-hairline rounded-card overflow-hidden md:border-0 md:rounded-none [&_nav_button]:min-h-[44px] [&_nav_button]:min-w-[44px] sm:[&_nav_button]:min-h-[36px] sm:[&_nav_button]:min-w-[36px] [&_[role='group']_button]:min-h-[44px] sm:[&_[role='group']_button]:min-h-[36px]">
                    <PaginationView
                        currentPage={currentPage}
                        pageSize={PAGE_SIZE}
                        totalItems={filteredRooms.length}
                        loadedCount={loadedCount}
                        onPageChange={handlePageChange}
                        onLoadMore={handleLoadMore}
                        hasMore={hasMore}
                        isLoadingMore={isLoadingMore}
                        viewMode={viewMode}
                        onToggleViewMode={setViewMode}
                        itemLabel="phòng"
                    />
                </div>
            </div>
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
                title={roomToDelete ? `Xóa phòng ${roomToDelete.id}?` : 'Xóa phòng?'}
                description={
                    roomToDelete
                        ? `Bạn có chắc chắn muốn gỡ Phòng ${roomToDelete.id} (${roomToDelete.name}) khỏi danh mục hệ thống? Thao tác này không thể hoàn tác.`
                        : undefined
                }
                confirmLabel="Xóa phòng"
                cancelLabel="Hủy bỏ"
            />
        </div>
    );
}
