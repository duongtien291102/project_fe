import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ArrowsClockwise,
    CalendarBlank,
    CaretLeft,
    CaretRight,
    Clock,
    MagnifyingGlass,
    Phone,
    QrCode,
    User,
    WarningCircle,
    X,
    XCircle,
} from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { formatDateVi } from '../../utils/dateUtils.js';
import {
    Button,
    ConfirmDialog,
    EmptyState,
    FormInput,
    FormSelect,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';

const PAGE_SIZE = 8;
const STATUS_FILTER_OPTIONS = [
    'Đang giữ chỗ',
    'Chờ xác nhận thanh toán',
    'Chờ check-in',
    'Đã check-in',
    'Đã hoàn thành',
    'Đã hủy',
    'Hết hạn giữ chỗ',
];

function formatHoldExpiry(isoStr) {
    if (!isoStr) return '';
    const date = new Date(isoStr);
    if (Number.isNaN(date.getTime())) return String(isoStr);
    return date.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        day: '2-digit',
        month: '2-digit',
    });
}

function resolveBookingNights(b) {
    const rawNights = Number(b?.nights);
    if (Number.isFinite(rawNights) && rawNights > 0) {
        return Math.round(rawNights);
    }
    const ciMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(b?.checkIn || '').trim());
    const coMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(b?.checkOut || '').trim());
    if (!ciMatch || !coMatch) return null;
    const utcIn = Date.UTC(Number(ciMatch[1]), Number(ciMatch[2]) - 1, Number(ciMatch[3]));
    const utcOut = Date.UTC(Number(coMatch[1]), Number(coMatch[2]) - 1, Number(coMatch[3]));
    const diff = Math.round((utcOut - utcIn) / 86400000);
    return diff > 0 ? diff : null;
}

function getBookingDisplayState(b) {
    const paidAmt = Math.max(0, Number(b.paidAmount ?? 0) || 0);
    const depositAmt = Math.max(0, Number(b.depositAmount) || 0);
    const remaining = Number(b.remainingAmount) || 0;
    const nights = resolveBookingNights(b);
    const isHeld = b.status === 'Đang giữ chỗ';
    const isPendingPayment = b.status === 'Chờ xác nhận thanh toán';
    const isPendingCheckIn = b.status === 'Chờ check-in';
    const isTerminal =
        b.status === 'Đã hủy' ||
        b.status === 'Hết hạn giữ chỗ' ||
        b.status === 'Đã hoàn thành';
    const isPendingDeposit = depositAmt > paidAmt && !isTerminal;
    const isNoDeposit = depositAmt === 0 && paidAmt === 0;
    const canCancelBooking = isPendingCheckIn || isPendingPayment;
    const pendingDepositLabel = isPendingDeposit
        ? isPendingPayment
            ? `Chờ duyệt: ${formatVND(depositAmt)}`
            : isHeld
                ? `Chờ thanh toán: ${formatVND(depositAmt)}`
                : `Cần cọc: ${formatVND(depositAmt)}`
        : null;
    const pendingDepositToneClass = isHeld
        ? 'text-status-info-text'
        : 'text-status-pending-text';

    return {
        paidAmt,
        depositAmt,
        remaining,
        nights,
        isHeld,
        isPendingPayment,
        isPendingDeposit,
        pendingDepositLabel,
        pendingDepositToneClass,
        isNoDeposit,
        canCancelBooking,
    };
}

export default function MyBookingsModal({
    isOpen = true,
    currentUser,
    bookings = [],
    error = false,
    onRetry,
    onClose,
    onCancelCustomerBooking,
    onResumeQrPayment,
}) {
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
                title="Đơn đặt phòng của quý khách"
                subtitle={currentUser?.name ? `KHÁCH HÀNG · ${currentUser.name}` : undefined}
                headerBadge={
                    myBookings.length > 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-recessed border border-hairline font-mono text-mono-xs text-on-surface-muted tabular-nums">
                            {myBookings.length} đơn
                        </span>
                    ) : null
                }
                footer={
                    <div className="flex justify-end">
                        <Button variant="secondary" onClick={onClose}>
                            Đóng
                        </Button>
                    </div>
                }
            >
                {error && myBookings.length === 0 ? (
                    <EmptyState
                        icon={WarningCircle}
                        title="Không thể tải danh sách đơn đặt phòng"
                        description="Đã xảy ra lỗi kết nối khi tải đơn đặt phòng của quý khách. Vui lòng thử lại."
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
                ) : myBookings.length === 0 ? (
                    <EmptyState
                        icon={CalendarBlank}
                        title="Quý khách chưa có đơn đặt phòng nào"
                        description="Hãy chọn hạng phòng phù hợp trong bộ sưu tập và hoàn tất đặt phòng trực tuyến."
                        actionLabel="Xem danh sách phòng"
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
                                    <span>Không thể cập nhật danh sách đơn đặt phòng mới nhất.</span>
                                </div>
                                {onRetry && (
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        loading={isRetrying}
                                        leftIcon={<ArrowsClockwise size={14} weight="regular" aria-hidden="true" />}
                                        onClick={handleRetry}
                                    >
                                        Thử lại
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
                                    placeholder="Tìm theo mã đơn, phòng, tên khách, SĐT..."
                                    aria-label="Tìm kiếm đơn đặt phòng"
                                    className="pl-10 pr-10"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        aria-label="Xóa từ khóa tìm kiếm"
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
                                    aria-label="Lọc theo trạng thái đơn"
                                >
                                    <option value="ALL">
                                        {`Tất cả trạng thái (${myBookings.length})`}
                                    </option>
                                    {availableStatuses.map((status) => (
                                        <option key={status} value={status}>
                                            {`${status} (${statusCounts.get(status) || 0})`}
                                        </option>
                                    ))}
                                </FormSelect>
                            </div>
                        </div>

                        {filteredBookings.length === 0 ? (
                            <EmptyState
                                icon={MagnifyingGlass}
                                title="Không tìm thấy đơn đặt phòng phù hợp"
                                description="Thử thay đổi từ khóa tìm kiếm hoặc chọn trạng thái khác."
                                actionLabel="Xóa bộ lọc"
                                actionVariant="secondary"
                                onAction={handleResetFilters}
                            />
                        ) : (
                            <>
                                {/* Desktop Table */}
                                <div className="hidden lg:block border border-hairline rounded-card overflow-hidden bg-surface">
                                    <div
                                        tabIndex={0}
                                        role="region"
                                        aria-label="Danh sách đơn đặt phòng"
                                        className="overflow-x-auto"
                                    >
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-surface-recessed border-b border-hairline">
                                                    <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted whitespace-nowrap">
                                                        Mã đơn
                                                    </th>
                                                    <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted">
                                                        Phòng &amp; Lưu trú
                                                    </th>
                                                    <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right whitespace-nowrap">
                                                        Tổng tiền
                                                    </th>
                                                    <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right whitespace-nowrap">
                                                        Đã cọc / Còn lại
                                                    </th>
                                                    <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted whitespace-nowrap">
                                                        Trạng thái
                                                    </th>
                                                    <th className="px-3 py-3 font-mono text-mono-xs uppercase text-on-surface-muted text-right whitespace-nowrap">
                                                        Thao tác
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-hairline">
                                                {paginatedBookings.map((b) => {
                                                    const {
                                                        paidAmt,
                                                        remaining,
                                                        nights,
                                                        isHeld,
                                                        isPendingPayment,
                                                        pendingDepositLabel,
                                                        pendingDepositToneClass,
                                                        isNoDeposit,
                                                        canCancelBooking,
                                                    } = getBookingDisplayState(b);

                                                    return (
                                                        <tr
                                                            key={b.id}
                                                            className="hover:bg-canvas/70 transition-colors"
                                                        >
                                                            <td className="px-3 py-3 font-mono text-[13px] leading-[18px] font-semibold text-on-surface whitespace-nowrap align-top">
                                                                {b.id}
                                                            </td>
                                                            <td className="px-3 py-3 align-top min-w-[230px]">
                                                                <div className="font-body text-body-sm font-medium text-on-surface leading-[20px]">
                                                                    {`Phòng ${b.roomId} · ${b.roomName}`}
                                                                </div>
                                                                {(b.checkIn || b.checkOut) && (
                                                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-mono-xs text-on-surface-subtle mt-0.5 tabular-nums">
                                                                        <span>{`${formatDateVi(b.checkIn)} → ${formatDateVi(b.checkOut)}`}</span>
                                                                        {nights && (
                                                                            <span className="px-1.5 py-0.5 rounded-[5px] bg-surface-recessed border border-hairline text-on-surface-muted font-semibold">
                                                                                {`${nights} đêm`}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                                {(b.customerName || b.phone) && (
                                                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[12px] leading-[16px] text-on-surface-muted">
                                                                        {b.customerName && (
                                                                            <span className="inline-flex items-center gap-1 min-w-0">
                                                                                <User size={12} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                                                                                <span className="font-body break-words">{b.customerName}</span>
                                                                            </span>
                                                                        )}
                                                                        {b.phone && (
                                                                            <span className="inline-flex items-center gap-1 font-mono text-mono-xs tabular-nums whitespace-nowrap">
                                                                                <Phone size={12} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                                                                                <span>{b.phone}</span>
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="px-3 py-3 font-mono text-[13px] leading-[18px] font-medium text-on-surface text-right tabular-nums whitespace-nowrap align-top">
                                                                {formatVND(b.totalAmount)}
                                                            </td>
                                                            <td className="px-3 py-3 text-right whitespace-nowrap align-top">
                                                                <div className="font-mono text-[13px] leading-[18px] font-medium text-primary tabular-nums">
                                                                    {`Đã cọc: ${formatVND(paidAmt)}`}
                                                                </div>
                                                                {pendingDepositLabel ? (
                                                                    <div className={`font-mono text-[11px] leading-[15px] tabular-nums mt-0.5 ${pendingDepositToneClass}`}>
                                                                        {pendingDepositLabel}
                                                                    </div>
                                                                ) : isNoDeposit ? (
                                                                    <div className="font-mono text-[11px] leading-[15px] text-on-surface-subtle mt-0.5">
                                                                        Không cọc
                                                                    </div>
                                                                ) : null}
                                                                <div
                                                                    className={[
                                                                        'font-mono text-[12px] leading-[16px] font-semibold tabular-nums mt-1',
                                                                        remaining > 0
                                                                            ? 'text-status-occupied-text'
                                                                            : 'text-on-surface-subtle',
                                                                    ].join(' ')}
                                                                >
                                                                    {`Còn lại: ${formatVND(b.remainingAmount)}`}
                                                                </div>
                                                            </td>
                                                            <td className="px-3 py-3 align-top">
                                                                <div className="flex flex-col items-start gap-1 max-w-[175px]">
                                                                    <StatusPill status={b.status} size="sm" />
                                                                    {isHeld && b.holdExpiresAt && (
                                                                        <span className="inline-flex items-start gap-1 font-mono text-mono-xs text-status-info-text tabular-nums leading-[15px]">
                                                                            <Clock size={12} weight="regular" className="shrink-0 mt-[1.5px]" aria-hidden="true" />
                                                                            <span>{`Hết hạn: ${formatHoldExpiry(b.holdExpiresAt)}`}</span>
                                                                        </span>
                                                                    )}
                                                                    {isPendingPayment && (
                                                                        <span className="inline-flex items-start gap-1 font-body text-[11px] leading-[15px] text-status-pending-text whitespace-normal">
                                                                            <Clock size={12} weight="regular" className="shrink-0 mt-[1.5px]" aria-hidden="true" />
                                                                            <span>Chờ lễ tân xác nhận VietQR</span>
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="px-3 py-3 text-right align-top">
                                                                {isHeld ? (
                                                                    <div className="inline-flex flex-col items-stretch gap-1.5 min-w-[132px]">
                                                                        <Button
                                                                            variant="primary"
                                                                            size="sm"
                                                                            onClick={() => onResumeQrPayment?.(b)}
                                                                            leftIcon={<QrCode size={14} weight="regular" aria-hidden="true" />}
                                                                            className="px-2.5 whitespace-nowrap"
                                                                        >
                                                                            Quét QR ngay
                                                                        </Button>
                                                                        <Button
                                                                            variant="danger"
                                                                            size="sm"
                                                                            onClick={() => setCancelTarget(b)}
                                                                            className="px-2.5 whitespace-nowrap"
                                                                        >
                                                                            Hủy giữ chỗ
                                                                        </Button>
                                                                    </div>
                                                                ) : canCancelBooking ? (
                                                                    <Button
                                                                        variant="danger"
                                                                        size="sm"
                                                                        onClick={() => setCancelTarget(b)}
                                                                        leftIcon={<XCircle size={14} weight="regular" aria-hidden="true" />}
                                                                        className="px-2.5 whitespace-nowrap"
                                                                    >
                                                                        Hủy đơn
                                                                    </Button>
                                                                ) : (
                                                                    <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                                        —
                                                                    </span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Responsive Card List (mobile & tablet < 1024px) */}
                                <div className="flex flex-col gap-3 lg:hidden">
                                    {paginatedBookings.map((b) => {
                                        const {
                                            paidAmt,
                                            remaining,
                                            nights,
                                            isHeld,
                                            isPendingPayment,
                                            pendingDepositLabel,
                                            pendingDepositToneClass,
                                            isNoDeposit,
                                            canCancelBooking,
                                        } = getBookingDisplayState(b);

                                        return (
                                            <article
                                                key={b.id}
                                                className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-3"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="font-mono text-mono-md font-semibold text-on-surface whitespace-nowrap">
                                                        {b.id}
                                                    </span>
                                                    <StatusPill status={b.status} size="sm" />
                                                </div>

                                                <div className="flex flex-col gap-1">
                                                    <h3 className="font-body text-body-sm font-medium text-on-surface">
                                                        {`Phòng ${b.roomId} · ${b.roomName}`}
                                                    </h3>
                                                    {(b.checkIn || b.checkOut) && (
                                                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                            <span>{`${formatDateVi(b.checkIn)} → ${formatDateVi(b.checkOut)}`}</span>
                                                            {nights && (
                                                                <span className="px-1.5 py-0.5 rounded-[5px] bg-surface-recessed border border-hairline text-on-surface-muted font-semibold">
                                                                    {`${nights} đêm`}
                                                                </span>
                                                            )}
                                                        </p>
                                                    )}
                                                    {(b.customerName || b.phone) && (
                                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] leading-[16px] text-on-surface-muted mt-0.5">
                                                            {b.customerName && (
                                                                <span className="inline-flex items-center gap-1 min-w-0">
                                                                    <User size={13} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                                                                    <span className="font-body break-words">{b.customerName}</span>
                                                                </span>
                                                            )}
                                                            {b.phone && (
                                                                <span className="inline-flex items-center gap-1 font-mono text-mono-xs tabular-nums whitespace-nowrap">
                                                                    <Phone size={13} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                                                                    <span>{b.phone}</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                    {isHeld && b.holdExpiresAt && (
                                                        <p className="inline-flex items-center gap-1.5 font-mono text-mono-xs text-status-info-text mt-0.5 tabular-nums">
                                                            <Clock size={13} weight="regular" className="shrink-0" aria-hidden="true" />
                                                            <span>{`Hết hạn giữ chỗ: ${formatHoldExpiry(b.holdExpiresAt)}`}</span>
                                                        </p>
                                                    )}
                                                    {isPendingPayment && (
                                                        <p className="inline-flex items-center gap-1.5 font-body text-[12px] leading-[16px] text-status-pending-text mt-0.5">
                                                            <Clock size={13} weight="regular" className="shrink-0" aria-hidden="true" />
                                                            <span>Đang chờ lễ tân xác nhận giao dịch VietQR</span>
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-3 border-t border-hairline">
                                                    <div className="flex sm:flex-col items-baseline sm:items-start justify-between gap-2 sm:gap-0.5">
                                                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle shrink-0">
                                                            Tổng tiền
                                                        </span>
                                                        <span className="font-mono text-[13px] leading-[18px] font-medium text-on-surface tabular-nums text-right sm:text-left">
                                                            {formatVND(b.totalAmount)}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-col gap-0.5">
                                                        <div className="flex sm:flex-col items-baseline sm:items-start justify-between gap-2 sm:gap-0.5">
                                                            <span className="font-mono text-mono-xs uppercase text-on-surface-subtle shrink-0">
                                                                Đã cọc
                                                            </span>
                                                            <span className="font-mono text-[13px] leading-[18px] font-medium text-primary tabular-nums text-right sm:text-left">
                                                                {formatVND(paidAmt)}
                                                            </span>
                                                        </div>
                                                        {pendingDepositLabel ? (
                                                            <span className={`font-mono text-[11px] leading-[15px] tabular-nums text-right sm:text-left ${pendingDepositToneClass}`}>
                                                                {pendingDepositLabel}
                                                            </span>
                                                        ) : isNoDeposit ? (
                                                            <span className="font-mono text-[11px] leading-[15px] text-on-surface-subtle text-right sm:text-left">
                                                                Không cọc
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                    <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-2 sm:gap-0.5">
                                                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle shrink-0">
                                                            Còn lại
                                                        </span>
                                                        <span
                                                            className={[
                                                                'font-mono text-[13px] leading-[18px] font-semibold tabular-nums text-right',
                                                                remaining > 0
                                                                    ? 'text-status-occupied-text'
                                                                    : 'text-on-surface-subtle',
                                                            ].join(' ')}
                                                        >
                                                            {formatVND(b.remainingAmount)}
                                                        </span>
                                                    </div>
                                                </div>

                                                {isHeld && (
                                                    <div className="pt-3 border-t border-hairline grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                        <Button
                                                            variant="primary"
                                                            size="md"
                                                            fullWidth
                                                            onClick={() => onResumeQrPayment?.(b)}
                                                            leftIcon={<QrCode size={16} weight="regular" aria-hidden="true" />}
                                                            className="min-h-[44px] whitespace-nowrap"
                                                        >
                                                            Quét QR ngay
                                                        </Button>
                                                        <Button
                                                            variant="danger"
                                                            size="md"
                                                            fullWidth
                                                            onClick={() => setCancelTarget(b)}
                                                            className="min-h-[44px] whitespace-nowrap"
                                                        >
                                                            Hủy giữ chỗ
                                                        </Button>
                                                    </div>
                                                )}

                                                {canCancelBooking && (
                                                    <div className="pt-3 border-t border-hairline flex sm:justify-end">
                                                        <Button
                                                            variant="danger"
                                                            size="md"
                                                            fullWidth
                                                            onClick={() => setCancelTarget(b)}
                                                            leftIcon={<XCircle size={16} weight="regular" aria-hidden="true" />}
                                                            className="min-h-[44px] sm:w-auto sm:min-w-[160px] whitespace-nowrap"
                                                        >
                                                            Hủy đơn
                                                        </Button>
                                                    </div>
                                                )}
                                            </article>
                                        );
                                    })}
                                </div>

                                {/* Pagination Footer */}
                                <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-body-sm">
                                    <span className="font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                        {`Hiển thị ${startIdx}–${endIdx} / ${filteredBookings.length} đơn`}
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
                                                Trang trước
                                            </Button>
                                            <span className="font-mono text-mono-xs text-on-surface tabular-nums whitespace-nowrap px-1">
                                                {`Trang ${safePage} / ${totalPages}`}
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
                                                Trang sau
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
                title={isCancelTargetHold ? 'Xác nhận hủy giữ chỗ' : 'Xác nhận hủy đơn đặt phòng'}
                description={
                    cancelTarget
                        ? isCancelTargetHold
                            ? `Quý khách có chắc muốn hủy giữ chỗ cho đơn ${cancelTarget.id} (Phòng ${cancelTarget.roomId} · ${cancelTarget.roomName})? Phòng sẽ được mở lại ngay lập tức cho khách khác.`
                            : `Quý khách có chắc muốn hủy đơn ${cancelTarget.id} (Phòng ${cancelTarget.roomId} · ${cancelTarget.roomName})? Lịch phòng sẽ được mở lại ngay lập tức.`
                        : ''
                }
                confirmLabel={isCancelTargetHold ? 'Xác nhận hủy giữ chỗ' : 'Xác nhận hủy đơn'}
                cancelLabel={isCancelTargetHold ? 'Tiếp tục giữ chỗ' : 'Giữ lại đơn'}
            />
        </>
    );
}
