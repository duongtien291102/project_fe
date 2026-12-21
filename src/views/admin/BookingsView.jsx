/**
 * Danh sách toàn bộ đơn đặt phòng, tiền cọc và nút xem chi tiết ảnh CCCD.
 * Hỗ trợ phân trang 10 đơn/màn hình & Lazy loading chỉ nạp dữ liệu người dùng nhìn thấy.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
    ArrowsClockwise,
    ArrowsLeftRight,
    CalendarBlank,
    Check,
    Checks,
    ClockCountdown,
    IdentificationCard,
    MagnifyingGlass,
    Plus,
    Receipt,
    WarningCircle,
    X,
} from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { formatDateVi } from '../../utils/dateUtils.js';
import {
    Button,
    EmptyState,
    SkeletonBlock,
    StatusPill,
    TableSkeletonRows,
} from '../../components/ui/index.js';
import PaginationView from '../common/PaginationView.jsx';

function getBookingFinancials(booking) {
    const paidAmt =
        booking.paidAmount !== undefined && booking.paidAmount !== null
            ? Math.max(0, Number(booking.paidAmount) || 0)
            : 0;
    const registeredDep = Math.max(0, Number(booking.depositAmount) || 0);
    const isPendingDeposit =
        booking.status === 'Chờ xác nhận thanh toán' ||
        (registeredDep > 0 && registeredDep > paidAmt && booking.status === 'Đang giữ chỗ');
    const remainingAmt =
        booking.remainingAmount !== undefined && booking.remainingAmount !== null
            ? Number(booking.remainingAmount)
            : Math.max(0, (Number(booking.totalAmount) || 0) - paidAmt);

    return { paidAmt, registeredDep, isPendingDeposit, remainingAmt };
}

function formatHoldExpiry(isoInstant) {
    if (!isoInstant) return '';
    const dt = new Date(isoInstant);
    if (Number.isNaN(dt.getTime())) return String(isoInstant);
    const pad2 = (n) => String(n).padStart(2, '0');
    return `${pad2(dt.getHours())}:${pad2(dt.getMinutes())} ${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}`;
}

export default function BookingsView({
    bookings = [],
    error = false,
    onRetry,
    financialSummary = null,
    checkPermission,
    onQuickWalkInBooking,
    onOpenCccdView,
    onConfirmCheckIn,
    onOpenCheckoutModal,
    onOpenChangeRoomModal,
    onCancelBooking,
}) {
    const PAGE_SIZE = 10;
    const [searchVal, setSearchVal] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [currentPage, setCurrentPage] = useState(1);
    const [loadedCount, setLoadedCount] = useState(PAGE_SIZE);
    const [viewMode, setViewMode] = useState('paginate'); // 'paginate' | 'lazy'
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [isRetrying, setIsRetrying] = useState(false);
    const sentinelRef = useRef(null);

    const handleRetry = async () => {
        if (!onRetry || isRetrying) return;
        setIsRetrying(true);
        try {
            await onRetry();
        } finally {
            setIsRetrying(false);
        }
    };

    const canCheckInOut = Boolean(checkPermission?.('room_checkin_checkout'));
    const canCancel = Boolean(checkPermission?.('cancel_booking'));
    const canViewRev = Boolean(checkPermission?.('view_revenue'));
    const canCreateBooking = Boolean(checkPermission?.('create_booking'));
    const showActionColumn = canCheckInOut || canCancel;

    const statusCounts = bookings.reduce(
        (acc, b) => {
            if (b.status === 'Đang giữ chỗ') acc.holding += 1;
            else if (b.status === 'Chờ xác nhận thanh toán') acc.pendingPayment += 1;
            else if (b.status === 'Chờ check-in') acc.pendingCheckIn += 1;
            else if (b.status === 'Đã check-in') acc.checkedIn += 1;
            else if (b.status === 'Đã hoàn thành') acc.completed += 1;
            else if (b.status === 'Hết hạn giữ chỗ') acc.expiredHold += 1;
            else if (b.status === 'Đã hủy') acc.cancelled += 1;
            return acc;
        },
        {
            holding: 0,
            pendingPayment: 0,
            pendingCheckIn: 0,
            checkedIn: 0,
            completed: 0,
            expiredHold: 0,
            cancelled: 0,
        }
    );

    const pendingDepositCount =
        financialSummary?.pendingDepositConfirmationCount ??
        bookings.filter((b) => b.status === 'Chờ xác nhận thanh toán').length;

    // Lọc danh sách đơn đặt phòng theo từ khóa và trạng thái
    const filteredBookings = bookings.filter((b) => {
        const q = searchVal.trim().toLowerCase();
        const matchSearch =
            !q ||
            (b.id && String(b.id).toLowerCase().includes(q)) ||
            (b.customerName && b.customerName.toLowerCase().includes(q)) ||
            (b.phone && String(b.phone).toLowerCase().includes(q)) ||
            (b.cccd && String(b.cccd).toLowerCase().includes(q)) ||
            (b.roomId && String(b.roomId).toLowerCase().includes(q)) ||
            (b.roomName && b.roomName.toLowerCase().includes(q));
        const matchStatus = statusFilter === 'ALL' || b.status === statusFilter;
        return matchSearch && matchStatus;
    });

    // Reset về trang 1 và nạp lại 10 mục đầu khi điều kiện tìm kiếm/lọc thay đổi
    useEffect(() => {
        setCurrentPage(1);
        setLoadedCount(PAGE_SIZE);
    }, [searchVal, statusFilter]);

    // Đảm bảo số trang hợp lệ khi kết quả lọc thay đổi
    const totalPages = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    // Dữ liệu hiển thị: 10 đơn của trang hiện tại (nếu phân trang) hoặc lũy tiến (nếu lazy load)
    const visibleBookings =
        viewMode === 'paginate'
            ? filteredBookings.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
            : filteredBookings.slice(0, loadedCount);

    const hasMore = loadedCount < filteredBookings.length;
    const hasActiveFilter = Boolean(searchVal.trim() || statusFilter !== 'ALL');

    // Xử lý nạp thêm 10 đơn tiếp theo
    const handleLoadMore = () => {
        if (isLoadingMore || !hasMore) return;
        setIsLoadingMore(true);
        setTimeout(() => {
            setLoadedCount((prev) => prev + PAGE_SIZE);
            setIsLoadingMore(false);
        }, 220);
    };

    // IntersectionObserver: Tự động nạp tiếp 10 đơn khi người dùng cuộn đến đáy bảng trong chế độ Lazy Load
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
    }, [viewMode, hasMore, isLoadingMore, loadedCount, filteredBookings.length]);

    const handlePageChange = (page) => {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    };

    const handleResetFilters = () => {
        setSearchVal('');
        setStatusFilter('ALL');
    };

    const renderBookingActions = (b, isMobile = false) => {
        const size = isMobile ? 'md' : 'sm';

        const renderPendingActionButtons = () => (
            <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                {canCheckInOut && (
                    <Button
                        variant="primary"
                        size={size}
                        leftIcon={<Check size={15} weight="bold" aria-hidden="true" />}
                        onClick={() => onConfirmCheckIn(b.id, b.roomId)}
                        className={isMobile ? 'flex-1' : ''}
                    >
                        Check-in
                    </Button>
                )}
                {canCheckInOut && onOpenChangeRoomModal && (
                    <Button
                        variant="secondary"
                        size={size}
                        leftIcon={<ArrowsLeftRight size={15} weight="regular" aria-hidden="true" />}
                        onClick={() => onOpenChangeRoomModal(b)}
                        title="Đổi phòng"
                    >
                        Đổi phòng
                    </Button>
                )}
                {canCancel && (
                    <Button
                        variant="danger"
                        size={size}
                        leftIcon={<X size={15} weight="bold" aria-hidden="true" />}
                        onClick={() => onCancelBooking(b.id)}
                        title="Hủy đơn"
                    >
                        Hủy đơn
                    </Button>
                )}
            </div>
        );

        if (b.status === 'Đang giữ chỗ') {
            if (!canCancel && !canCheckInOut) {
                return isMobile ? null : (
                    <span className="font-mono text-mono-xs text-on-surface-subtle">—</span>
                );
            }
            return (
                <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                    {canCheckInOut && onOpenChangeRoomModal && (
                        <Button
                            variant="secondary"
                            size={size}
                            leftIcon={<ArrowsLeftRight size={15} weight="regular" aria-hidden="true" />}
                            onClick={() => onOpenChangeRoomModal(b)}
                            title="Đổi phòng"
                        >
                            Đổi phòng
                        </Button>
                    )}
                    {canCancel && (
                        <Button
                            variant="danger"
                            size={size}
                            leftIcon={<X size={15} weight="bold" aria-hidden="true" />}
                            onClick={() => onCancelBooking(b.id)}
                            title="Hủy giữ chỗ"
                            className={isMobile ? 'flex-1' : ''}
                        >
                            Hủy giữ chỗ
                        </Button>
                    )}
                </div>
            );
        }

        if (b.status === 'Chờ xác nhận thanh toán') {
            const pendingBadge = (
                <span
                    className={
                        isMobile
                            ? 'px-2.5 py-1 rounded-control bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium inline-flex items-center gap-1.5'
                            : 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium whitespace-nowrap'
                    }
                >
                    <ClockCountdown size={12} weight="regular" aria-hidden="true" />
                    <span>Chờ duyệt giao dịch ở Sổ quỹ</span>
                </span>
            );

            if (!canCheckInOut && !canCancel) {
                return pendingBadge;
            }

            if (isMobile) {
                return (
                    <div className="w-full flex flex-col gap-2">
                        {pendingBadge}
                        {renderPendingActionButtons()}
                    </div>
                );
            }

            return (
                <div className="flex flex-col items-end gap-1.5">
                    {renderPendingActionButtons()}
                    {pendingBadge}
                </div>
            );
        }

        if (b.status === 'Chờ check-in') {
            if (!canCheckInOut && !canCancel) return null;
            return renderPendingActionButtons();
        }

        if (b.status === 'Đã check-in') {
            if (!canCheckInOut) {
                return isMobile ? null : (
                    <span className="font-mono text-mono-xs text-on-surface-subtle">—</span>
                );
            }
            return (
                <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                    {onOpenChangeRoomModal && (
                        <Button
                            variant="secondary"
                            size={size}
                            leftIcon={<ArrowsLeftRight size={15} weight="regular" aria-hidden="true" />}
                            onClick={() => onOpenChangeRoomModal(b)}
                            title="Đổi phòng"
                        >
                            Đổi phòng
                        </Button>
                    )}
                    <Button
                        variant="primary"
                        size={size}
                        leftIcon={<Receipt size={15} weight="regular" aria-hidden="true" />}
                        onClick={() => onOpenCheckoutModal(b.roomId)}
                        className={isMobile ? 'flex-1' : ''}
                    >
                        Trả phòng &amp; Thu tiền
                    </Button>
                </div>
            );
        }

        if (isMobile) return null;

        const terminalLabel =
            b.status === 'Đã hủy'
                ? 'Đã hủy'
                : b.status === 'Hết hạn giữ chỗ'
                    ? 'Hết hạn giữ chỗ'
                    : 'Đã hoàn tất';

        return (
            <span className="inline-flex items-center gap-1 font-label text-[12px] text-on-surface-subtle whitespace-nowrap">
                <Checks size={15} weight="regular" aria-hidden="true" />
                <span>{terminalLabel}</span>
            </span>
        );
    };

    // Tính tổng số cột để colspan khi rỗng & skeleton
    const totalCols = 3 + (canViewRev ? 1 : 0) + (showActionColumn ? 1 : 0);

    return (
        <div id="bookings-management" className="flex flex-col gap-5">
            {/* Error Banner when cached bookings exist */}
            {error && bookings.length > 0 && (
                <div
                    role="alert"
                    className="bg-status-occupied-bg/60 border border-status-occupied-dot/30 rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                    <div className="flex items-center gap-2.5 text-status-occupied-text font-body text-body-sm">
                        <WarningCircle size={18} weight="fill" className="shrink-0" aria-hidden="true" />
                        <span>Không thể cập nhật danh sách đơn đặt phòng mới nhất từ máy chủ.</span>
                    </div>
                    {onRetry && (
                        <Button
                            variant="secondary"
                            size="sm"
                            loading={isRetrying}
                            leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                            onClick={handleRetry}
                        >
                            Thử lại
                        </Button>
                    )}
                </div>
            )}

            {/* Pending Deposit Callout */}
            {canViewRev && pendingDepositCount > 0 && (
                <div className="bg-status-pending-bg/60 border border-hairline rounded-card px-4 py-3 flex items-center gap-3">
                    <ClockCountdown
                        size={20}
                        weight="regular"
                        className="text-status-pending-text shrink-0"
                        aria-hidden="true"
                    />
                    <span className="font-body text-body-sm text-on-surface">
                        Có <strong className="font-mono tabular-nums">{pendingDepositCount}</strong>{' '}
                        đơn đặt phòng đang chờ xác nhận tiền cọc từ sổ cái.
                    </span>
                </div>
            )}

            {/* Filter & Action Bar */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 flex-1 min-w-0">
                    <div className="relative w-full sm:w-80 min-w-[180px]">
                        <MagnifyingGlass
                            size={17}
                            weight="regular"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-subtle"
                        />
                        <input
                            type="text"
                            aria-label="Tìm kiếm đơn đặt phòng"
                            placeholder="Tìm mã đơn, tên khách, SĐT, CCCD, phòng..."
                            value={searchVal}
                            onChange={(e) => setSearchVal(e.target.value)}
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <select
                        aria-label="Lọc theo trạng thái đơn"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[210px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả trạng thái ({bookings.length})</option>
                        <option value="Đang giữ chỗ">Đang giữ chỗ ({statusCounts.holding})</option>
                        <option value="Chờ xác nhận thanh toán">
                            Chờ xác nhận thanh toán ({statusCounts.pendingPayment})
                        </option>
                        <option value="Chờ check-in">Chờ check-in ({statusCounts.pendingCheckIn})</option>
                        <option value="Đã check-in">Đã check-in ({statusCounts.checkedIn})</option>
                        <option value="Đã hoàn thành">Đã hoàn thành ({statusCounts.completed})</option>
                        <option value="Hết hạn giữ chỗ">Hết hạn giữ chỗ ({statusCounts.expiredHold})</option>
                        <option value="Đã hủy">Đã hủy ({statusCounts.cancelled})</option>
                    </select>
                </div>

                {canCreateBooking && (
                    <Button
                        variant="primary"
                        size="md"
                        leftIcon={<Plus size={18} weight="bold" aria-hidden="true" />}
                        onClick={onQuickWalkInBooking}
                        className="w-full sm:w-auto"
                    >
                        Tạo đơn Walk-in
                    </Button>
                )}
            </div>

            {/* Responsive Bookings List + Pagination */}
            {error && bookings.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-6">
                    <EmptyState
                        icon={WarningCircle}
                        title="Không thể tải danh sách đơn đặt phòng"
                        description="Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng thử lại."
                        action={
                            onRetry ? (
                                <Button
                                    variant="primary"
                                    size="md"
                                    loading={isRetrying}
                                    leftIcon={<ArrowsClockwise size={16} weight="regular" aria-hidden="true" />}
                                    onClick={handleRetry}
                                >
                                    Thử lại
                                </Button>
                            ) : undefined
                        }
                    />
                </div>
            ) : (
            <div className="flex flex-col gap-3 md:gap-0 md:bg-surface md:border md:border-hairline md:rounded-card md:overflow-hidden">
                {/* Desktop Table */}
                <div
                    tabIndex={0}
                    role="region"
                    aria-label="Danh sách đơn đặt phòng"
                    className="hidden md:block overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                    <table className="w-full min-w-[960px] text-left border-separate border-spacing-0">
                        <thead>
                            <tr className="bg-surface-recessed">
                                <th className="px-3.5 py-3 border-b border-hairline min-w-[165px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Mã đơn &amp; Phòng
                                </th>
                                <th className="px-3.5 py-3 border-b border-hairline min-w-[235px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Khách hàng &amp; CCCD
                                </th>
                                {canViewRev && (
                                    <th className="px-3.5 py-3 border-b border-hairline min-w-[165px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                        Tài chính
                                    </th>
                                )}
                                <th className="px-3.5 py-3 border-b border-hairline min-w-[172px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Trạng thái
                                </th>
                                {showActionColumn && (
                                    <th className="min-w-[190px] xl:sticky xl:right-0 xl:z-20 bg-surface-recessed border-b border-hairline xl:border-l xl:border-hairline px-3.5 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap xl:shadow-[-8px_0_12px_-8px_rgba(24,24,27,0.14)]">
                                        Thao tác
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="[&_tr:not(:last-child)_td]:border-b [&_tr:not(:last-child)_td]:border-hairline">
                            {visibleBookings.length === 0 ? (
                                <tr>
                                    <td colSpan={totalCols} className="p-2">
                                        <EmptyState
                                            compact
                                            icon={CalendarBlank}
                                            title="Không tìm thấy đơn đặt phòng nào"
                                            description="Không có đơn đặt phòng phù hợp với từ khóa hoặc trạng thái đang chọn."
                                            actionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
                                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                                        />
                                    </td>
                                </tr>
                            ) : (
                                visibleBookings.map((b) => {
                                    const { paidAmt, registeredDep, isPendingDeposit, remainingAmt } =
                                        getBookingFinancials(b);

                                    return (
                                        <tr
                                            key={b.id}
                                            className="group hover:bg-canvas transition-colors duration-150"
                                        >
                                            <td className="px-3.5 py-3.5 align-top whitespace-nowrap">
                                                <div className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                    {b.id}
                                                </div>
                                                <div className="font-mono text-mono-xs font-medium text-on-surface-muted tabular-nums mt-0.5">
                                                    Phòng {b.roomId}
                                                </div>
                                                {(b.checkIn || b.checkOut) && (
                                                    <div className="font-mono text-[11px] text-on-surface-subtle tabular-nums mt-0.5">
                                                        {formatDateVi(b.checkIn)} → {formatDateVi(b.checkOut)}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-3.5 py-3.5 align-top">
                                                <div className="font-body text-body-sm font-medium text-on-surface">
                                                    {b.customerName}
                                                </div>
                                                <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5">
                                                    SĐT: {b.phone || '---'}
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                                    <span className="font-mono text-mono-xs text-on-surface tabular-nums">
                                                        CCCD: {b.cccd || '---'}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => onOpenCccdView(b)}
                                                        title="Xem CCCD và ảnh 2 mặt"
                                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border border-hairline bg-surface hover:bg-surface-recessed font-label text-[11px] font-medium text-on-surface transition-colors cursor-pointer whitespace-nowrap"
                                                    >
                                                        <IdentificationCard
                                                            size={13}
                                                            weight="regular"
                                                            aria-hidden="true"
                                                        />
                                                        <span>Xem CCCD</span>
                                                    </button>
                                                </div>
                                            </td>
                                            {canViewRev && (
                                                <td className="px-3.5 py-3.5 align-top text-right whitespace-nowrap">
                                                    <div className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                        {formatVND(b.totalAmount)}
                                                    </div>
                                                    <div className="flex flex-col items-end gap-0.5 mt-0.5 font-mono text-mono-xs tabular-nums">
                                                        <span className="text-primary">
                                                            {b.status === 'Đã hoàn thành' ? 'Đã thanh toán' : 'Đã thu'}: {formatVND(paidAmt)}
                                                        </span>
                                                        <span
                                                            className={
                                                                remainingAmt > 0
                                                                    ? 'font-semibold text-status-occupied-text'
                                                                    : 'text-on-surface-subtle'
                                                            }
                                                        >
                                                            Còn: {formatVND(remainingAmt)}
                                                        </span>
                                                    </div>
                                                    {isPendingDeposit && (
                                                        <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                                            <ClockCountdown
                                                                size={12}
                                                                weight="regular"
                                                                aria-hidden="true"
                                                            />
                                                            <span>
                                                                Chờ duyệt: {formatVND(registeredDep)}
                                                            </span>
                                                        </div>
                                                    )}
                                                </td>
                                            )}
                                            <td className="px-3.5 py-3.5 min-w-[172px] align-top whitespace-nowrap">
                                                <div className="flex flex-col items-start gap-1">
                                                    <StatusPill
                                                        status={b.status}
                                                        size="sm"
                                                        className="shrink-0 whitespace-nowrap"
                                                    />
                                                    {b.status === 'Đang giữ chỗ' && b.holdExpiresAt && (
                                                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-status-info-text tabular-nums">
                                                            <ClockCountdown
                                                                size={12}
                                                                weight="regular"
                                                                aria-hidden="true"
                                                            />
                                                            <span>
                                                                Giữ đến: {formatHoldExpiry(b.holdExpiresAt)}
                                                            </span>
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            {showActionColumn && (
                                                <td className="min-w-[190px] xl:sticky xl:right-0 xl:z-10 bg-surface group-hover:bg-canvas xl:border-l xl:border-hairline px-3.5 py-3.5 align-top text-right whitespace-nowrap xl:shadow-[-8px_0_12px_-8px_rgba(24,24,27,0.14)] transition-colors duration-150">
                                                    {renderBookingActions(b, false)}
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
                    {visibleBookings.length === 0 ? (
                        <EmptyState
                            icon={CalendarBlank}
                            title="Không tìm thấy đơn đặt phòng nào"
                            description="Không có đơn đặt phòng phù hợp với từ khóa hoặc trạng thái đang chọn."
                            actionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                        />
                    ) : (
                        visibleBookings.map((b) => {
                            const { paidAmt, registeredDep, isPendingDeposit, remainingAmt } =
                                getBookingFinancials(b);
                            const mobileActionNode = showActionColumn
                                ? renderBookingActions(b, true)
                                : null;

                            return (
                                <article
                                    key={b.id}
                                    className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                            {b.id}
                                        </span>
                                        <div className="flex flex-col items-end gap-1 shrink-0">
                                            <StatusPill status={b.status} size="sm" />
                                            {b.status === 'Đang giữ chỗ' && b.holdExpiresAt && (
                                                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-status-info-text tabular-nums">
                                                    <ClockCountdown
                                                        size={12}
                                                        weight="regular"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        Giữ đến: {formatHoldExpiry(b.holdExpiresAt)}
                                                    </span>
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <p className="font-body text-body-sm font-medium text-on-surface">
                                            {b.customerName} ·{' '}
                                            <span className="font-mono text-on-surface-muted">
                                                Phòng {b.roomId}
                                            </span>
                                        </p>
                                        <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                            SĐT: {b.phone || '---'} · CCCD: {b.cccd || '---'}
                                        </p>
                                        {(b.checkIn || b.checkOut) && (
                                            <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                Lưu trú: {formatDateVi(b.checkIn)} – {formatDateVi(b.checkOut)}
                                            </p>
                                        )}
                                    </div>

                                    {canViewRev && (
                                        <div className="flex flex-col gap-2">
                                            <div className="bg-canvas border border-hairline rounded-control p-2.5 grid grid-cols-3 gap-2">
                                                <div className="min-w-0">
                                                    <div className="font-mono text-[10px] uppercase text-on-surface-subtle">
                                                        Tổng tiền
                                                    </div>
                                                    <div className="font-mono text-mono-xs font-semibold text-on-surface tabular-nums mt-0.5 truncate">
                                                        {formatVND(b.totalAmount)}
                                                    </div>
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-mono text-[10px] uppercase text-on-surface-subtle">
                                                        {b.status === 'Đã hoàn thành' ? 'Đã thanh toán' : 'Đã thu'}
                                                    </div>
                                                    <div className="font-mono text-mono-xs font-semibold text-primary tabular-nums mt-0.5 truncate">
                                                        {formatVND(paidAmt)}
                                                    </div>
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-mono text-[10px] uppercase text-on-surface-subtle">
                                                        Còn lại
                                                    </div>
                                                    <div
                                                        className={`font-mono text-mono-xs font-semibold tabular-nums mt-0.5 truncate ${
                                                            remainingAmt > 0
                                                                ? 'text-status-occupied-text'
                                                                : 'text-on-surface-subtle'
                                                        }`}
                                                    >
                                                        {formatVND(remainingAmt)}
                                                    </div>
                                                </div>
                                            </div>

                                            {isPendingDeposit && (
                                                <div className="px-2.5 py-1.5 rounded-control bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums inline-flex items-center gap-1.5">
                                                    <ClockCountdown
                                                        size={14}
                                                        weight="regular"
                                                        className="shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        Chờ duyệt cọc: {formatVND(registeredDep)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-hairline">
                                        <Button
                                            variant="secondary"
                                            size="md"
                                            leftIcon={
                                                <IdentificationCard
                                                    size={16}
                                                    weight="regular"
                                                    aria-hidden="true"
                                                />
                                            }
                                            onClick={() => onOpenCccdView(b)}
                                            className="flex-1"
                                        >
                                            Xem CCCD
                                        </Button>
                                        {mobileActionNode}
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
                                    <SkeletonBlock className="h-5 w-32" />
                                    <SkeletonBlock className="h-6 w-24" rounded="full" />
                                </div>
                                <SkeletonBlock className="h-4 w-48" />
                                <SkeletonBlock className="h-12 w-full" />
                                <div className="flex gap-2 pt-2.5 border-t border-hairline">
                                    <SkeletonBlock className="h-11 flex-1" />
                                    <SkeletonBlock className="h-11 flex-1" />
                                </div>
                            </div>
                            <div
                                aria-hidden="true"
                                className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <SkeletonBlock className="h-5 w-28" />
                                    <SkeletonBlock className="h-6 w-24" rounded="full" />
                                </div>
                                <SkeletonBlock className="h-4 w-44" />
                                <SkeletonBlock className="h-12 w-full" />
                                <div className="flex gap-2 pt-2.5 border-t border-hairline">
                                    <SkeletonBlock className="h-11 flex-1" />
                                    <SkeletonBlock className="h-11 flex-1" />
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
                        totalItems={filteredBookings.length}
                        loadedCount={loadedCount}
                        onPageChange={handlePageChange}
                        onLoadMore={handleLoadMore}
                        hasMore={hasMore}
                        isLoadingMore={isLoadingMore}
                        viewMode={viewMode}
                        onToggleViewMode={setViewMode}
                        itemLabel="đơn đặt phòng"
                    />
                </div>
            </div>
            )}
        </div>
    );
}
