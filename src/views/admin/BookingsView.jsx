/**
 * Danh sách toàn bộ đơn đặt phòng, tiền cọc và nút xem chi tiết ảnh CCCD.
 * Hỗ trợ phân trang 10 đơn/màn hình & Lazy loading chỉ nạp dữ liệu người dùng nhìn thấy.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
    ArrowsClockwise,
    ClockCountdown,
    MagnifyingGlass,
    Plus,
    WarningCircle,
} from '@phosphor-icons/react';
import { Button, EmptyState } from '../../components/ui/index.js';
import PaginationView from '../common/PaginationView.jsx';
import BookingsDesktopTable from './bookings/BookingsDesktopTable.jsx';
import BookingsMobileCards from './bookings/BookingsMobileCards.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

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
    onOpenRescheduleModal,
    onOpenNoShowModal,
    onReinstateNoShow,
    onCancelBooking,
}) {
    const { tx } = useI18n();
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
            else if (b.status === 'Không đến') acc.noShow += 1;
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
            noShow: 0,
        }
    );

    const pendingDepositCount =
        financialSummary?.pendingDepositConfirmationCount ??
        bookings.filter((b) => b.status === 'Chờ xác nhận thanh toán').length;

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

    useEffect(() => {
        setCurrentPage(1);
        setLoadedCount(PAGE_SIZE);
    }, [searchVal, statusFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    const visibleBookings =
        viewMode === 'paginate'
            ? filteredBookings.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
            : filteredBookings.slice(0, loadedCount);

    const hasMore = loadedCount < filteredBookings.length;
    const hasActiveFilter = Boolean(searchVal.trim() || statusFilter !== 'ALL');

    const handleLoadMore = () => {
        if (isLoadingMore || !hasMore) return;
        setIsLoadingMore(true);
        setTimeout(() => {
            setLoadedCount((prev) => prev + PAGE_SIZE);
            setIsLoadingMore(false);
        }, 220);
    };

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
                        <span>{tx('Không thể cập nhật danh sách đơn đặt phòng mới nhất từ máy chủ.', 'Unable to refresh the latest bookings from the server.')}</span>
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
                        {tx('Có ', 'There are ')}
                        <strong className="font-mono tabular-nums">{pendingDepositCount}</strong>{' '}
                        {tx('đơn đặt phòng đang chờ xác nhận tiền cọc từ sổ cái.', 'bookings awaiting deposit verification in the ledger.')}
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
                            aria-label={tx('Tìm kiếm đơn đặt phòng', 'Search bookings')}
                            placeholder={tx('Tìm mã đơn, tên khách, SĐT, CCCD, phòng...', 'Search booking ID, guest, phone, ID, room...')}
                            value={searchVal}
                            onChange={(e) => setSearchVal(e.target.value)}
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <select
                        aria-label={tx('Lọc theo trạng thái đơn', 'Filter by booking status')}
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[210px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">{tx('Tất cả trạng thái ({n})', 'All statuses ({n})', { n: bookings.length })}</option>
                        <option value="Đang giữ chỗ">{tx('Đang giữ chỗ ({n})', 'Holding ({n})', { n: statusCounts.holding })}</option>
                        <option value="Chờ xác nhận thanh toán">
                            {tx('Chờ xác nhận thanh toán ({n})', 'Awaiting payment verification ({n})', { n: statusCounts.pendingPayment })}
                        </option>
                        <option value="Chờ check-in">{tx('Chờ check-in ({n})', 'Pending check-in ({n})', { n: statusCounts.pendingCheckIn })}</option>
                        <option value="Đã check-in">{tx('Đã check-in ({n})', 'Checked in ({n})', { n: statusCounts.checkedIn })}</option>
                        <option value="Đã hoàn thành">{tx('Đã hoàn thành ({n})', 'Completed ({n})', { n: statusCounts.completed })}</option>
                        <option value="Hết hạn giữ chỗ">{tx('Hết hạn giữ chỗ ({n})', 'Hold expired ({n})', { n: statusCounts.expiredHold })}</option>
                        <option value="Không đến">{tx('Không đến / No-Show ({n})', 'No-Show ({n})', { n: statusCounts.noShow })}</option>
                        <option value="Đã hủy">{tx('Đã hủy ({n})', 'Cancelled ({n})', { n: statusCounts.cancelled })}</option>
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
                        {tx('Tạo đơn Walk-in', 'New walk-in')}
                    </Button>
                )}
            </div>

            {/* Responsive Bookings List + Pagination */}
            {error && bookings.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-6">
                    <EmptyState
                        icon={WarningCircle}
                        title={tx('Không thể tải danh sách đơn đặt phòng', 'Unable to load bookings')}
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
            ) : (
                <div className="flex flex-col gap-3 md:gap-0 md:bg-surface md:border md:border-hairline md:rounded-card md:overflow-hidden">
                    <BookingsDesktopTable
                        visibleBookings={visibleBookings}
                        canViewRev={canViewRev}
                        canCheckInOut={canCheckInOut}
                        canCancel={canCancel}
                        showActionColumn={showActionColumn}
                        hasActiveFilter={hasActiveFilter}
                        isLoadingMore={isLoadingMore}
                        onResetFilters={handleResetFilters}
                        onOpenCccdView={onOpenCccdView}
                        onConfirmCheckIn={onConfirmCheckIn}
                        onOpenChangeRoomModal={onOpenChangeRoomModal}
                        onOpenRescheduleModal={onOpenRescheduleModal}
                        onOpenNoShowModal={onOpenNoShowModal}
                        onReinstateNoShow={onReinstateNoShow}
                        onCancelBooking={onCancelBooking}
                        onOpenCheckoutModal={onOpenCheckoutModal}
                    />

                    <BookingsMobileCards
                        visibleBookings={visibleBookings}
                        canViewRev={canViewRev}
                        canCheckInOut={canCheckInOut}
                        canCancel={canCancel}
                        showActionColumn={showActionColumn}
                        hasActiveFilter={hasActiveFilter}
                        isLoadingMore={isLoadingMore}
                        onResetFilters={handleResetFilters}
                        onOpenCccdView={onOpenCccdView}
                        onConfirmCheckIn={onConfirmCheckIn}
                        onOpenChangeRoomModal={onOpenChangeRoomModal}
                        onOpenRescheduleModal={onOpenRescheduleModal}
                        onOpenNoShowModal={onOpenNoShowModal}
                        onReinstateNoShow={onReinstateNoShow}
                        onCancelBooking={onCancelBooking}
                        onOpenCheckoutModal={onOpenCheckoutModal}
                    />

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
                            itemLabel={tx('đơn đặt phòng', 'bookings')}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
