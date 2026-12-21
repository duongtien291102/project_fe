import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ArrowsClockwise,
    CalendarBlank,
    CaretLeft,
    CaretRight,
    MagnifyingGlass,
    WarningCircle,
    X,
} from '@phosphor-icons/react';
import { formatDateVi } from '../../utils/dateUtils.js';
import {
    Button,
    ConfirmDialog,
    EmptyState,
    FormInput,
    FormSelect,
    ModalShell,
} from '../../components/ui/index.js';
import { PAGE_SIZE, STATUS_FILTER_OPTIONS } from './my-bookings/bookingDisplayUtils.js';
import { MyBookingsTable } from './my-bookings/MyBookingsTable.jsx';
import { MyBookingCard } from './my-bookings/MyBookingCard.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { translateStatus } from '../../i18n/domainTranslations.js';

export default function MyBookingsModal({
    isOpen = true,
    currentUser,
    bookings = [],
    error = false,
    onRetry,
    onClose,
    onCancelCustomerBooking,
    onRequestCancelPolicy,
    onRequestReschedule,
    onResumeQrPayment,
}) {
    const { locale, tx } = useI18n();
    const [cancelTarget, setCancelTarget] = useState(null);
    const [isCancellingConfirm, setIsCancellingConfirm] = useState(false);
    const [isRetrying, setIsRetrying] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [currentPage, setCurrentPage] = useState(1);
    const isCancellingRef = useRef(false);

    const handleRetry = async () => {
        if (!onRetry || isRetrying) return;
        setIsRetrying(true);
        try {
            await onRetry();
        } finally {
            setIsRetrying(false);
        }
    };

    const myBookings = useMemo(
        () =>
            (bookings || []).filter((b) => {
                if (!currentUser) return false;
                if (b.userId && currentUser.id && b.userId === currentUser.id) return true;
                if (
                    b.username &&
                    currentUser.username &&
                    b.username.toLowerCase() === currentUser.username.toLowerCase()
                ) {
                    return true;
                }
                if (currentUser.cccd && b.cccd && b.cccd === currentUser.cccd) return true;
                return false;
            }),
        [bookings, currentUser]
    );

    const { statusCounts, availableStatuses } = useMemo(() => {
        const counts = new Map();
        myBookings.forEach((b) => {
            const st = b.status || '';
            if (!st) return;
            counts.set(st, (counts.get(st) || 0) + 1);
        });
        const extras = Array.from(counts.keys()).filter(
            (st) => !STATUS_FILTER_OPTIONS.includes(st)
        );
        return {
            statusCounts: counts,
            availableStatuses: [...STATUS_FILTER_OPTIONS, ...extras],
        };
    }, [myBookings]);

    const filteredBookings = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return myBookings.filter((b) => {
            if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
            if (!q) return true;
            const haystacks = [
                b.id,
                String(b.roomId || ''),
                b.roomName,
                b.customerName,
                b.phone,
                b.checkIn,
                b.checkOut,
                formatDateVi(b.checkIn, ''),
                formatDateVi(b.checkOut, ''),
            ];
            return haystacks.some((val) =>
                String(val || '')
                    .toLowerCase()
                    .includes(q)
            );
        });
    }, [myBookings, statusFilter, searchQuery]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const startIdx = filteredBookings.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
    const endIdx = Math.min(filteredBookings.length, safePage * PAGE_SIZE);
    const paginatedBookings = filteredBookings.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE
    );

    const handleBrowseRooms = () => {
        onClose?.();
        if (typeof document !== 'undefined') {
            document.getElementById('rooms')?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handleResetFilters = () => {
        setSearchQuery('');
        setStatusFilter('ALL');
        setCurrentPage(1);
    };

    const handleActionCancel = (booking) => {
        if (!booking) return;
        if (booking.status !== 'Đang giữ chỗ' && onRequestCancelPolicy) {
            onRequestCancelPolicy(booking);
            return;
        }
        setCancelTarget(booking);
    };

    const handleConfirmCancelBooking = async () => {
        if (!cancelTarget?.id || isCancellingRef.current) return;
        isCancellingRef.current = true;
        setIsCancellingConfirm(true);
        try {
            await onCancelCustomerBooking?.(cancelTarget.id);
        } finally {
            isCancellingRef.current = false;
            setIsCancellingConfirm(false);
            setCancelTarget(null);
        }
    };

    const isCancelTargetHold = cancelTarget?.status === 'Đang giữ chỗ';

    return (
        <>
            <ModalShell
                isOpen={isOpen}
                onClose={onClose}
                closeOnEsc={!cancelTarget}
                size="xl"
                title={tx('Đơn đặt phòng của quý khách', 'My Reservations')}
                subtitle={
                    currentUser?.name
                        ? `${tx('KHÁCH HÀNG', 'GUEST')} · ${currentUser.name}`
                        : undefined
                }
                headerBadge={
                    myBookings.length > 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-recessed border border-hairline font-mono text-mono-xs text-on-surface-muted tabular-nums">
                            {tx(`${myBookings.length} đơn`, `${myBookings.length} bookings`)}
                        </span>
                    ) : null
                }
                footer={
                    <div className="flex justify-end">
                        <Button variant="secondary" onClick={onClose}>
                            {tx('Đóng', 'Close')}
                        </Button>
                    </div>
                }
            >
                {error && myBookings.length === 0 ? (
                    <EmptyState
                        icon={WarningCircle}
                        title={tx('Không thể tải danh sách đơn đặt phòng', 'Unable to load bookings')}
                        description={tx(
                            'Đã xảy ra lỗi kết nối khi tải đơn đặt phòng của quý khách. Vui lòng thử lại.',
                            'A connection error occurred while loading your reservations. Please try again.'
                        )}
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
                ) : myBookings.length === 0 ? (
                    <EmptyState
                        icon={CalendarBlank}
                        title={tx('Quý khách chưa có đơn đặt phòng nào', 'No reservations yet')}
                        description={tx(
                            'Hãy chọn hạng phòng phù hợp trong bộ sưu tập và hoàn tất đặt phòng trực tuyến.',
                            'Explore our rooms and suites to create your first online reservation.'
                        )}
                        actionLabel={tx('Xem danh sách phòng', 'Browse rooms')}
                        actionVariant="primary"
                        onAction={handleBrowseRooms}
                    />
                ) : (
                    <>
                        {error && (
                            <div
                                role="alert"
                                className="mb-4 bg-status-occupied-bg/60 border border-status-occupied-dot/30 rounded-control px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-2 text-status-occupied-text font-body text-body-sm">
                                    <WarningCircle size={17} weight="fill" className="shrink-0" aria-hidden="true" />
                                    <span>{tx('Không thể cập nhật danh sách đơn đặt phòng mới nhất.', 'Unable to refresh the latest bookings.')}</span>
                                </div>
                                {onRetry && (
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        loading={isRetrying}
                                        leftIcon={<ArrowsClockwise size={14} weight="regular" aria-hidden="true" />}
                                        onClick={handleRetry}
                                    >
                                        {tx('Thử lại', 'Retry')}
                                    </Button>
                                )}
                            </div>
                        )}

                        {/* Search & Status Filter Toolbar */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 mb-4">
                            <div className="relative flex-1 min-w-0">
                                <MagnifyingGlass
                                    size={16}
                                    weight="regular"
                                    aria-hidden="true"
                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-subtle pointer-events-none"
                                />
                                <FormInput
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={tx(
                                        'Tìm theo mã đơn, phòng, tên khách, SĐT...',
                                        'Search by code, room, guest name, phone...'
                                    )}
                                    aria-label={tx('Tìm kiếm đơn đặt phòng', 'Search bookings')}
                                    className="pl-10 pr-10"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        aria-label={tx('Xóa từ khóa tìm kiếm', 'Clear search')}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[6px] flex items-center justify-center text-on-surface-subtle hover:text-on-surface hover:bg-surface-recessed transition-colors cursor-pointer"
                                    >
                                        <X size={14} weight="regular" aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                            <div className="sm:w-64 shrink-0">
                                <FormSelect
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    aria-label={tx('Lọc theo trạng thái đơn', 'Filter by booking status')}
                                >
                                    <option value="ALL">
                                        {tx(`Tất cả trạng thái (${myBookings.length})`, `All statuses (${myBookings.length})`)}
                                    </option>
                                    {availableStatuses.map((status) => (
                                        <option key={status} value={status}>
                                            {`${translateStatus(status, locale)} (${statusCounts.get(status) || 0})`}
                                        </option>
                                    ))}
                                </FormSelect>
                            </div>
                        </div>

                        {filteredBookings.length === 0 ? (
                            <EmptyState
                                icon={MagnifyingGlass}
                                title={tx('Không tìm thấy đơn đặt phòng phù hợp', 'No matching reservations')}
                                description={tx(
                                    'Thử thay đổi từ khóa tìm kiếm hoặc chọn trạng thái khác.',
                                    'Try adjusting your search keywords or selecting another status.'
                                )}
                                actionLabel={tx('Xóa bộ lọc', 'Clear filters')}
                                actionVariant="secondary"
                                onAction={handleResetFilters}
                            />
                        ) : (
                            <>
                                <MyBookingsTable
                                    bookings={paginatedBookings}
                                    onResumeQrPayment={onResumeQrPayment}
                                    onRequestCancel={handleActionCancel}
                                    onRequestReschedule={onRequestReschedule}
                                />

                                <div className="flex flex-col gap-3 lg:hidden">
                                    {paginatedBookings.map((b) => (
                                        <MyBookingCard
                                            key={b.id}
                                            booking={b}
                                            onResumeQrPayment={onResumeQrPayment}
                                            onRequestCancel={handleActionCancel}
                                            onRequestReschedule={onRequestReschedule}
                                        />
                                    ))}
                                </div>

                                {/* Pagination Footer */}
                                <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-body-sm">
                                    <span className="font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                        {tx(
                                            `Hiển thị ${startIdx}–${endIdx} / ${filteredBookings.length} đơn`,
                                            `Showing ${startIdx}–${endIdx} of ${filteredBookings.length}`
                                        )}
                                    </span>
                                    {totalPages > 1 && (
                                        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                disabled={safePage <= 1}
                                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                                leftIcon={<CaretLeft size={14} weight="bold" aria-hidden="true" />}
                                                className="min-h-[44px] sm:min-h-[36px]"
                                            >
                                                {tx('Trang trước', 'Previous')}
                                            </Button>
                                            <span className="font-mono text-mono-xs text-on-surface tabular-nums whitespace-nowrap px-1">
                                                {tx(`Trang ${safePage} / ${totalPages}`, `Page ${safePage} / ${totalPages}`)}
                                            </span>
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                disabled={safePage >= totalPages}
                                                onClick={() =>
                                                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                                                }
                                                rightIcon={<CaretRight size={14} weight="bold" aria-hidden="true" />}
                                                className="min-h-[44px] sm:min-h-[36px]"
                                            >
                                                {tx('Trang sau', 'Next')}
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </>
                )}
            </ModalShell>

            <ConfirmDialog
                isOpen={Boolean(cancelTarget)}
                onClose={() => !isCancellingConfirm && setCancelTarget(null)}
                onCancel={() => setCancelTarget(null)}
                onConfirm={handleConfirmCancelBooking}
                isLoading={isCancellingConfirm}
                tone="danger"
                title={
                    isCancelTargetHold
                        ? tx('Xác nhận hủy giữ chỗ', 'Confirm release of hold')
                        : tx('Xác nhận hủy đơn đặt phòng', 'Confirm cancellation')
                }
                description={
                    cancelTarget
                        ? isCancelTargetHold
                            ? tx(
                                  `Quý khách có chắc muốn hủy giữ chỗ cho đơn ${cancelTarget.id} (Phòng ${cancelTarget.roomId} · ${cancelTarget.roomName})? Phòng sẽ được mở lại ngay lập tức cho khách khác.`,
                                  `Release the hold for booking ${cancelTarget.id} (Room ${cancelTarget.roomId} · ${cancelTarget.roomName})? The room will immediately become available again.`
                              )
                            : tx(
                                  `Quý khách có chắc muốn hủy đơn ${cancelTarget.id} (Phòng ${cancelTarget.roomId} · ${cancelTarget.roomName})? Lịch phòng sẽ được mở lại ngay lập tức.`,
                                  `Cancel booking ${cancelTarget.id} (Room ${cancelTarget.roomId} · ${cancelTarget.roomName})? The dates will immediately reopen.`
                              )
                        : ''
                }
                confirmLabel={
                    isCancelTargetHold
                        ? tx('Xác nhận hủy giữ chỗ', 'Release hold')
                        : tx('Xác nhận hủy đơn', 'Cancel booking')
                }
                cancelLabel={
                    isCancelTargetHold
                        ? tx('Tiếp tục giữ chỗ', 'Keep hold')
                        : tx('Giữ lại đơn', 'Keep booking')
                }
            />
        </>
    );
}
