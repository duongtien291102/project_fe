/**
 * ============================================================================
 * VIEW: LedgerView
 * ============================================================================
 * Sổ quỹ thu chi, dòng tiền VietQR / Tiền mặt / Thẻ POS và ghi nhận giao dịch
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ArrowsClockwise,
    Checks,
    ClockCountdown,
    CreditCard,
    MagnifyingGlass,
    Money,
    Plus,
    QrCode,
    Receipt,
    Vault,
    Wallet,
    WarningCircle,
} from '@phosphor-icons/react';
import { formatVND, isConfirmedTransaction } from '../../models/TransactionModel.js';
import { formatTransactionDateTime } from '../../models/RevenueModel.js';
import {
    Button,
    EmptyState,
    SkeletonBlock,
    StatusPill,
    TableSkeletonRows,
} from '../../components/ui/index.js';
import PaginationView from '../common/PaginationView.jsx';

const PAGE_SIZE = 15;

function isCardMethod(method) {
    return method === 'Thẻ tín dụng' || method === 'Thẻ POS' || method === 'POS';
}

function renderMethodBadge(method) {
    if (method === 'VietQR') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-info-bg text-status-info-text font-label text-[11px] leading-[14px] font-medium whitespace-nowrap">
                <QrCode size={13} weight="regular" aria-hidden="true" />
                <span>VietQR</span>
            </span>
        );
    }

    if (method === 'Tiền mặt') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-soft text-primary font-label text-[11px] leading-[14px] font-medium whitespace-nowrap">
                <Money size={13} weight="regular" aria-hidden="true" />
                <span>Tiền mặt</span>
            </span>
        );
    }

    if (isCardMethod(method)) {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-recessed text-on-surface-muted font-label text-[11px] leading-[14px] font-medium whitespace-nowrap">
                <CreditCard size={13} weight="regular" aria-hidden="true" />
                <span>Thẻ POS</span>
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-recessed text-on-surface-muted font-label text-[11px] leading-[14px] font-medium whitespace-nowrap">
            <span>{method || 'Khác'}</span>
        </span>
    );
}

export default function LedgerView({
    transactions = [],
    bookings = [],
    financialSummary = null,
    financialSummaryError = false,
    transactionsPage = null,
    isLoadingTransactionsPage = false,
    fetchTransactionsPaged,
    fetchFinancialSummary,
    checkPermission,
    onOpenManualTxModal,
    onConfirmTransaction,
}) {
    const [searchVal, setSearchVal] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [methodFilter, setMethodFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [currentPage, setCurrentPage] = useState(1);
    const [serverPagingReady, setServerPagingReady] = useState(false);
    const [serverPagingError, setServerPagingError] = useState(false);
    const [isRetryingServer, setIsRetryingServer] = useState(false);
    const [refreshTick, setRefreshTick] = useState(0);

    const hasFetchPaged = typeof fetchTransactionsPaged === 'function';
    const fetchPagedRef = useRef(fetchTransactionsPaged);
    const fetchSummaryRef = useRef(fetchFinancialSummary);
    fetchPagedRef.current = fetchTransactionsPaged;
    fetchSummaryRef.current = fetchFinancialSummary;

    const prevSummaryKeyRef = useRef(null);
    const prevTopTxIdRef = useRef(null);

    const canConfirmPayment = checkPermission
        ? checkPermission('manage_finances') || checkPermission('room_checkin_checkout')
        : true;

    // Debounce từ khóa tìm kiếm 250ms & quay về trang 1 khi thay đổi
    useEffect(() => {
        const next = searchVal.trim();
        if (next === debouncedSearch) return undefined;
        const timer = setTimeout(() => {
            setDebouncedSearch(next);
            setCurrentPage(1);
        }, 250);
        return () => clearTimeout(timer);
    }, [searchVal, debouncedSearch]);

    // Nạp danh sách giao dịch phân trang phía server
    useEffect(() => {
        if (!hasFetchPaged || typeof fetchPagedRef.current !== 'function') {
            setServerPagingReady(false);
            return undefined;
        }
        let cancelled = false;
        fetchPagedRef
            .current({
                page: currentPage - 1,
                size: PAGE_SIZE,
                search: debouncedSearch,
                method: methodFilter,
                status: statusFilter,
            })
            .then((res) => {
                if (cancelled || res?.__aborted) return;
                if (res && Array.isArray(res.items)) {
                    setServerPagingReady(true);
                    setServerPagingError(false);
                } else {
                    setServerPagingReady(false);
                    setServerPagingError(true);
                }
            })
            .catch(() => {
                if (cancelled) return;
                setServerPagingReady(false);
                setServerPagingError(true);
            });
        return () => {
            cancelled = true;
        };
    }, [hasFetchPaged, currentPage, debouncedSearch, methodFilter, statusFilter, refreshTick]);

    // Đồng bộ lại trang hiện tại khi financialSummary thay đổi sau lần nạp đầu
    const summaryKey = financialSummary
        ? `${financialSummary.totalTransactionCount ?? 0}-${financialSummary.approvedTransactionCount ?? 0}-${financialSummary.pendingTransactionCount ?? 0}-${financialSummary.totalCollected ?? 0}`
        : '';

    useEffect(() => {
        if (prevSummaryKeyRef.current === null) {
            prevSummaryKeyRef.current = summaryKey;
            return;
        }
        if (summaryKey && prevSummaryKeyRef.current !== summaryKey) {
            prevSummaryKeyRef.current = summaryKey;
            setRefreshTick((t) => t + 1);
        }
    }, [summaryKey]);

    // Đồng bộ lại summary & phân trang khi phát hiện giao dịch mới ở đầu danh sách (ví dụ vừa tạo phiếu thu thủ công)
    const topTxId = transactions[0]?.id || '';
    useEffect(() => {
        if (prevTopTxIdRef.current === null) {
            prevTopTxIdRef.current = topTxId;
            return undefined;
        }
        if (topTxId && prevTopTxIdRef.current !== topTxId) {
            prevTopTxIdRef.current = topTxId;
            const timer = setTimeout(() => {
                fetchSummaryRef.current?.();
                setRefreshTick((t) => t + 1);
            }, 650);
            return () => clearTimeout(timer);
        }
        return undefined;
    }, [topTxId]);

    // Tính KPI từ financialSummary (chính xác toàn bộ DB) với fallback an toàn phía client
    const kpi = useMemo(() => {
        if (financialSummary) {
            const channels = financialSummary.channels || {};
            const vietQrChannel = channels['VietQR'] || {};
            const cashChannel = channels['Tiền mặt'] || {};
            const cardChannel = channels['Thẻ tín dụng'] || {};
            const otherChannel = channels['Khác'] || {};

            return {
                totalCollected: Number(financialSummary.totalCollected) || 0,
                approvedTxCount: Number(financialSummary.approvedTransactionCount) || 0,
                vietQrTotal: Number(vietQrChannel.totalAmount ?? financialSummary.vietQrTotal ?? 0),
                vietQrApprovedCount: Number(vietQrChannel.approvedCount) || 0,
                pendingVietQrCount: Number(
                    vietQrChannel.pendingCount ?? financialSummary.pendingVietQrCount ?? 0
                ),
                cashTotal: Number(cashChannel.totalAmount ?? financialSummary.cashTotal ?? 0),
                cashApprovedCount: Number(cashChannel.approvedCount) || 0,
                cardTotal: Number(cardChannel.totalAmount ?? financialSummary.cardTotal ?? 0),
                cardApprovedCount: Number(cardChannel.approvedCount) || 0,
                cardPendingCount: Number(cardChannel.pendingCount) || 0,
                otherChannelTotal: Number(
                    otherChannel.totalAmount ?? financialSummary.otherChannelTotal ?? 0
                ),
                totalDepositHolding: Number(financialSummary.totalDepositHolding) || 0,
                pendingTxCount: Number(financialSummary.pendingTransactionCount) || 0,
                pendingDepositConfirmationCount:
                    Number(financialSummary.pendingDepositConfirmationCount) || 0,
            };
        }

        const confirmedTxs = transactions.filter(isConfirmedTransaction);
        const pendingTxs = transactions.filter((t) => t.status === 'Chờ xác nhận');
        const vietQrTxs = confirmedTxs.filter((t) => t.method === 'VietQR');
        const cashTxs = confirmedTxs.filter((t) => t.method === 'Tiền mặt');
        const cardTxs = confirmedTxs.filter((t) => isCardMethod(t.method));
        const otherTxs = confirmedTxs.filter(
            (t) => t.method !== 'VietQR' && t.method !== 'Tiền mặt' && !isCardMethod(t.method)
        );
        const cardPendingCount = pendingTxs.filter((t) => isCardMethod(t.method)).length;
        const totalDepositHolding = bookings
            .filter(
                (b) =>
                    b.status === 'Chờ check-in' ||
                    b.status === 'Chờ xác nhận thanh toán' ||
                    b.status === 'Đã check-in'
            )
            .reduce(
                (sum, b) =>
                    sum +
                    (b.paidAmount !== undefined && b.paidAmount !== null ? Number(b.paidAmount) : 0),
                0
            );

        return {
            totalCollected: confirmedTxs.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0),
            approvedTxCount: confirmedTxs.length,
            vietQrTotal: vietQrTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
            vietQrApprovedCount: vietQrTxs.length,
            pendingVietQrCount: pendingTxs.filter((t) => t.method === 'VietQR').length,
            cashTotal: cashTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
            cashApprovedCount: cashTxs.length,
            cardTotal: cardTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
            cardApprovedCount: cardTxs.length,
            cardPendingCount,
            otherChannelTotal: otherTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
            totalDepositHolding,
            pendingTxCount: pendingTxs.length,
            pendingDepositConfirmationCount: bookings.filter(
                (b) => b.status === 'Chờ xác nhận thanh toán'
            ).length,
        };
    }, [financialSummary, transactions, bookings]);

    // Fallback lọc client-side khi server pagination chưa sẵn sàng
    const clientFiltered = useMemo(() => {
        const q = searchVal.trim().toLowerCase();
        return transactions.filter((t) => {
            const matchSearch =
                !q ||
                (t.id || '').toLowerCase().includes(q) ||
                (t.bookingId || '').toLowerCase().includes(q) ||
                (t.customerName || '').toLowerCase().includes(q) ||
                (t.type || '').toLowerCase().includes(q);
            const matchMethod =
                methodFilter === 'ALL' ||
                (methodFilter === 'Thẻ tín dụng'
                    ? isCardMethod(t.method)
                    : t.method === methodFilter);
            const txStatus = t.status || 'Đã hoàn tất';
            const matchStatus =
                statusFilter === 'ALL' ||
                (statusFilter === 'Đã hoàn tất'
                    ? isConfirmedTransaction(t)
                    : txStatus === statusFilter);
            return matchSearch && matchMethod && matchStatus;
        });
    }, [transactions, searchVal, methodFilter, statusFilter]);

    const useServerData = Boolean(
        hasFetchPaged &&
            serverPagingReady &&
            transactionsPage &&
            Array.isArray(transactionsPage.items)
    );

    const isSummaryFallback = Boolean(!financialSummary && financialSummaryError);
    const isPagingFallback = Boolean(!useServerData && serverPagingError);
    const showFallbackWarning = isSummaryFallback || isPagingFallback;

    const handleRetryServer = async () => {
        if (isRetryingServer) return;
        setIsRetryingServer(true);
        try {
            if (typeof fetchSummaryRef.current === 'function') {
                await fetchSummaryRef.current();
            }
            setRefreshTick((t) => t + 1);
        } finally {
            setIsRetryingServer(false);
        }
    };

    const totalItems = useServerData
        ? Number(transactionsPage.totalElements) || 0
        : clientFiltered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const visibleTransactions = useServerData
        ? transactionsPage.items
        : clientFiltered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    const hasActiveFilter = Boolean(
        searchVal.trim() || methodFilter !== 'ALL' || statusFilter !== 'ALL'
    );
    const showSkeletons = Boolean(isLoadingTransactionsPage && visibleTransactions.length === 0);

    const handleMethodChange = (nextMethod) => {
        setMethodFilter(nextMethod);
        setCurrentPage(1);
    };

    const handleStatusChange = (nextStatus) => {
        setStatusFilter(nextStatus);
        setCurrentPage(1);
    };

    const handleResetFilters = () => {
        setSearchVal('');
        setDebouncedSearch('');
        setMethodFilter('ALL');
        setStatusFilter('ALL');
        setCurrentPage(1);
    };

    const handlePageChange = (page) => {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    };

    const handleConfirmClick = async (txId) => {
        if (!onConfirmTransaction) return;
        await onConfirmTransaction(txId);
        setRefreshTick((t) => t + 1);
    };

    const pendingVietQrDisplayCount =
        kpi.pendingVietQrCount > 0 ? kpi.pendingVietQrCount : kpi.pendingTxCount;

    const stickyThClass =
        'xl:sticky xl:right-0 xl:z-20 bg-surface-recessed xl:border-l xl:border-hairline xl:shadow-[-8px_0_12px_-8px_rgba(24,24,27,0.14)] min-w-[128px]';
    const stickyTdClass =
        'xl:sticky xl:right-0 xl:z-10 bg-surface group-hover:bg-canvas xl:border-l xl:border-hairline xl:shadow-[-8px_0_12px_-8px_rgba(24,24,27,0.14)] min-w-[128px] transition-colors duration-150';

    return (
        <div id="financial-ledger" className="flex flex-col gap-5">
            {showFallbackWarning && (
                <div
                    role="alert"
                    className="bg-status-pending-bg/70 border border-status-pending-dot/40 rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <WarningCircle
                            size={20}
                            weight="fill"
                            className="text-status-pending-text shrink-0 mt-0.5"
                            aria-hidden="true"
                        />
                        <div className="font-body text-body-sm text-on-surface">
                            <strong>Cảnh báo giới hạn dữ liệu:</strong>{' '}
                            {isSummaryFallback && isPagingFallback
                                ? 'Không tải được dữ liệu tổng hợp và phân trang từ máy chủ.'
                                : isSummaryFallback
                                  ? 'Không tải được tổng hợp sổ quỹ (/api/public/transactions/summary) từ máy chủ.'
                                  : 'Không tải được dữ liệu phân trang (/api/public/transactions/paged) từ máy chủ.'}{' '}
                            Số liệu hiển thị đang tạm dùng tối đa{' '}
                            <strong className="font-mono tabular-nums">500</strong> giao dịch gần nhất phía trình duyệt nên có thể bị giới hạn hoặc sai lệch.
                        </div>
                    </div>
                    <Button
                        variant="secondary"
                        size="sm"
                        loading={isRetryingServer}
                        leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                        onClick={handleRetryServer}
                        className="w-full sm:w-auto shrink-0"
                    >
                        Thử tải lại
                    </Button>
                </div>
            )}

            {/* 5-Column Architectural KPI Strip */}
            <section
                aria-label="Chỉ số sổ quỹ thu chi"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-px bg-hairline border border-hairline rounded-card overflow-hidden"
            >
                <div className="sm:col-span-2 xl:col-span-1 bg-surface p-4 border-t-2 border-t-primary flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tổng thực thu
                        </p>
                        <Vault size={15} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-primary tabular-nums whitespace-nowrap">
                        {formatVND(kpi.totalCollected)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        Bao gồm cọc &amp; quyết toán ({kpi.approvedTxCount.toLocaleString('vi-VN')} GD)
                        {kpi.otherChannelTotal > 0 ? ` · Khác: ${formatVND(kpi.otherChannelTotal)}` : ''}
                    </p>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-status-info-dot flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            VietQR NAPAS 24/7
                        </p>
                        <QrCode
                            size={15}
                            weight="regular"
                            className="text-status-info-text shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-status-info-text tabular-nums whitespace-nowrap">
                        {formatVND(kpi.vietQrTotal)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                            {kpi.vietQrApprovedCount.toLocaleString('vi-VN')} đã duyệt
                        </span>
                        {pendingVietQrDisplayCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {pendingVietQrDisplayCount} chờ duyệt
                            </span>
                        )}
                    </div>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-on-surface-muted flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tiền mặt tại quầy
                        </p>
                        <Money
                            size={15}
                            weight="regular"
                            className="text-on-surface-muted shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                        {formatVND(kpi.cashTotal)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        {kpi.cashApprovedCount.toLocaleString('vi-VN')} lần thu tiền mặt
                    </p>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-on-surface flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Thẻ POS / Tín dụng
                        </p>
                        <CreditCard
                            size={15}
                            weight="regular"
                            className="text-on-surface shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                        {formatVND(kpi.cardTotal)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                            {kpi.cardApprovedCount.toLocaleString('vi-VN')} lần quẹt thẻ POS
                        </span>
                        {kpi.cardPendingCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {kpi.cardPendingCount} chờ duyệt
                            </span>
                        )}
                    </div>
                </div>

                <div className="bg-surface p-4 border-t-2 border-t-status-pending-dot flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tiền cọc đang giữ
                        </p>
                        <Wallet
                            size={15}
                            weight="regular"
                            className="text-status-pending-text shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[15px] xl:text-[16px] leading-[24px] font-semibold text-status-pending-text tabular-nums whitespace-nowrap">
                        {formatVND(kpi.totalDepositHolding)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-mono-xs text-on-surface-subtle">
                            Sẽ trừ khi khách trả phòng
                        </span>
                        {kpi.pendingDepositConfirmationCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {kpi.pendingDepositConfirmationCount} đơn chờ xác nhận cọc
                            </span>
                        )}
                    </div>
                </div>
            </section>

            {/* Pending VietQR Callout */}
            {kpi.pendingTxCount > 0 && statusFilter !== 'Chờ xác nhận' && (
                <div className="bg-status-pending-bg/60 border border-hairline rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <ClockCountdown
                            size={20}
                            weight="regular"
                            className="text-status-pending-text shrink-0"
                            aria-hidden="true"
                        />
                        <span className="font-body text-body-sm text-on-surface">
                            Có <strong className="font-mono tabular-nums">{kpi.pendingTxCount}</strong>{' '}
                            giao dịch đang chờ kế toán / lễ tân xác nhận đã nhận tiền
                            {kpi.pendingDepositConfirmationCount > 0
                                ? ` (${kpi.pendingDepositConfirmationCount} đơn chờ xác nhận cọc).`
                                : '.'}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => handleStatusChange('Chờ xác nhận')}
                        className="min-h-[44px] px-4 py-2 rounded-control border border-primary/30 bg-surface hover:bg-primary-soft inline-flex items-center justify-center font-label text-label-md font-medium text-primary cursor-pointer whitespace-nowrap transition-colors duration-150 w-full sm:w-auto"
                    >
                        Lọc giao dịch chờ duyệt
                    </button>
                </div>
            )}

            {/* Filter & Action Bar */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 flex-1 min-w-0">
                    <div className="relative w-full sm:w-80">
                        <MagnifyingGlass
                            size={17}
                            weight="regular"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-subtle"
                        />
                        <input
                            type="text"
                            aria-label="Tìm kiếm giao dịch"
                            placeholder="Tìm mã GD, mã đơn, tên khách..."
                            value={searchVal}
                            onChange={(e) => setSearchVal(e.target.value)}
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <select
                        aria-label="Lọc theo phương thức thanh toán"
                        value={methodFilter}
                        onChange={(e) => handleMethodChange(e.target.value)}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[195px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả phương thức</option>
                        <option value="VietQR">VietQR</option>
                        <option value="Tiền mặt">Tiền mặt</option>
                        <option value="Thẻ tín dụng">Thẻ POS / Tín dụng</option>
                    </select>

                    <select
                        aria-label="Lọc theo trạng thái giao dịch"
                        value={statusFilter}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[185px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả trạng thái</option>
                        <option value="Chờ xác nhận">Chờ xác nhận ({kpi.pendingTxCount})</option>
                        <option value="Đã hoàn tất">Đã hoàn tất</option>
                        <option value="Đã hủy">Đã hủy</option>
                    </select>
                </div>

                <Button
                    variant="primary"
                    size="md"
                    leftIcon={<Plus size={18} weight="bold" aria-hidden="true" />}
                    onClick={onOpenManualTxModal}
                    className="w-full lg:w-auto"
                >
                    Thu tiền trực tiếp
                </Button>
            </div>

            {/* Responsive Ledger Table (Desktop) + Card List (Mobile) + Pagination */}
            <div className="flex flex-col gap-3 md:gap-0 md:bg-surface md:border md:border-hairline md:rounded-card md:overflow-hidden">
                {/* Desktop Table */}
                <div
                    tabIndex={0}
                    role="region"
                    aria-label="Bảng sổ quỹ thu chi"
                    className="hidden md:block overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                    <table className="w-full min-w-[980px] text-left border-separate border-spacing-0">
                        <thead>
                            <tr className="bg-surface-recessed">
                                <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Mã GD
                                </th>
                                <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Khách hàng / Mã đơn
                                </th>
                                <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Nội dung thu
                                </th>
                                <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Phương thức
                                </th>
                                <th className="px-3 py-3 border-b border-hairline min-w-[128px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                    Số tiền
                                </th>
                                <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Thời gian / NV thu
                                </th>
                                <th
                                    className={`px-3 py-3 border-b border-hairline min-w-[132px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap ${
                                        !canConfirmPayment ? stickyThClass : ''
                                    }`}
                                >
                                    Trạng thái
                                </th>
                                {canConfirmPayment && (
                                    <th
                                        className={`px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap ${stickyThClass}`}
                                    >
                                        Thao tác
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="[&_tr:not(:last-child)_td]:border-b [&_tr:not(:last-child)_td]:border-hairline">
                            {showSkeletons ? (
                                <TableSkeletonRows rows={6} columns={canConfirmPayment ? 8 : 7} />
                            ) : visibleTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan={canConfirmPayment ? 8 : 7} className="p-2">
                                        <EmptyState
                                            compact
                                            icon={Receipt}
                                            title="Không tìm thấy giao dịch nào"
                                            description="Không có giao dịch thu chi phù hợp với từ khóa hoặc bộ lọc đang chọn."
                                            actionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
                                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                                        />
                                    </td>
                                </tr>
                            ) : (
                                visibleTransactions.map((t) => {
                                    const isPendingTx = t.status === 'Chờ xác nhận';
                                    const isCancelledTx = t.status === 'Đã hủy';
                                    const resolvedStatus = isPendingTx
                                        ? 'Chờ xác nhận'
                                        : isCancelledTx
                                          ? 'Đã hủy'
                                          : 'Đã hoàn tất';

                                    const amountCls = isPendingTx
                                        ? 'text-status-pending-text'
                                        : isCancelledTx
                                          ? 'text-on-surface-subtle line-through'
                                          : 'text-primary';

                                    const formattedDate = formatTransactionDateTime(t);

                                    return (
                                        <tr
                                            key={t.id}
                                            className="group hover:bg-canvas transition-colors duration-150"
                                        >
                                            <td
                                                title={t.id || ''}
                                                className="px-3 py-3 max-w-[110px] truncate font-mono text-mono-xs font-semibold text-on-surface tabular-nums whitespace-nowrap"
                                            >
                                                {t.id}
                                            </td>
                                            <td className="px-3 py-3 max-w-[175px]">
                                                <div
                                                    title={t.customerName || ''}
                                                    className="font-body text-body-sm font-medium text-on-surface truncate"
                                                >
                                                    {t.customerName || '---'}
                                                </div>
                                                <div
                                                    title={t.bookingId || ''}
                                                    className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5 truncate"
                                                >
                                                    {t.bookingId || '---'}
                                                </div>
                                            </td>
                                            <td
                                                title={t.type || ''}
                                                className="px-3 py-3 max-w-[190px] font-body text-body-sm text-on-surface-muted truncate"
                                            >
                                                {t.type || '---'}
                                            </td>
                                            <td className="px-3 py-3 whitespace-nowrap">
                                                {renderMethodBadge(t.method)}
                                            </td>
                                            <td
                                                className={`px-3 py-3 min-w-[128px] font-mono text-mono-md font-semibold tabular-nums text-right whitespace-nowrap ${amountCls}`}
                                            >
                                                {isCancelledTx ? '' : '+ '}
                                                {formatVND(t.amount)}
                                            </td>
                                            <td className="px-3 py-3 whitespace-nowrap">
                                                <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums whitespace-nowrap">
                                                    {formattedDate}
                                                </div>
                                                <div
                                                    title={t.staff || ''}
                                                    className="max-w-[145px] truncate font-body text-[12px] font-medium text-on-surface-muted mt-0.5"
                                                >
                                                    {t.staff || '---'}
                                                </div>
                                            </td>
                                            <td
                                                className={`px-3 py-3 min-w-[132px] whitespace-nowrap ${
                                                    !canConfirmPayment ? stickyTdClass : ''
                                                }`}
                                            >
                                                <StatusPill status={resolvedStatus} size="sm" />
                                            </td>
                                            {canConfirmPayment && (
                                                <td
                                                    className={`px-3 py-3 text-right whitespace-nowrap ${stickyTdClass}`}
                                                >
                                                    {isPendingTx ? (
                                                        <Button
                                                            variant="primary"
                                                            size="sm"
                                                            title="Xác nhận đã thu"
                                                            leftIcon={
                                                                <Checks
                                                                    size={14}
                                                                    weight="bold"
                                                                    aria-hidden="true"
                                                                />
                                                            }
                                                            onClick={() => handleConfirmClick(t.id)}
                                                        >
                                                            Xác nhận
                                                        </Button>
                                                    ) : (
                                                        <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                            {isCancelledTx ? 'Đã hủy' : 'Đã đối soát'}
                                                        </span>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile Card List */}
                <div className="md:hidden flex flex-col gap-3">
                    {showSkeletons ? (
                        Array.from({ length: 4 }).map((_, idx) => (
                            <article
                                key={`ledger-skeleton-${idx}`}
                                aria-hidden="true"
                                className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <SkeletonBlock className="h-4 w-24" />
                                    <SkeletonBlock className="h-5 w-20" rounded="full" />
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1 flex flex-col gap-1.5">
                                        <SkeletonBlock className="h-4 w-36" />
                                        <SkeletonBlock className="h-3 w-24" />
                                    </div>
                                    <SkeletonBlock className="h-5 w-24" />
                                </div>
                                <SkeletonBlock className="h-3 w-full" />
                            </article>
                        ))
                    ) : visibleTransactions.length === 0 ? (
                        <EmptyState
                            icon={Receipt}
                            title="Không tìm thấy giao dịch nào"
                            description="Không có giao dịch thu chi phù hợp với từ khóa hoặc bộ lọc đang chọn."
                            actionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                        />
                    ) : (
                        visibleTransactions.map((t) => {
                            const isPendingTx = t.status === 'Chờ xác nhận';
                            const isCancelledTx = t.status === 'Đã hủy';
                            const resolvedStatus = isPendingTx
                                ? 'Chờ xác nhận'
                                : isCancelledTx
                                  ? 'Đã hủy'
                                  : 'Đã hoàn tất';

                            const amountCls = isPendingTx
                                ? 'text-status-pending-text'
                                : isCancelledTx
                                  ? 'text-on-surface-subtle line-through'
                                  : 'text-primary';

                            return (
                                <article
                                    key={t.id}
                                    className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                                >
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                {t.id}
                                            </span>
                                            {renderMethodBadge(t.method)}
                                        </div>
                                        <StatusPill status={resolvedStatus} size="sm" />
                                    </div>

                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="font-body text-body-sm font-medium text-on-surface">
                                                {t.customerName || '---'}
                                            </div>
                                            <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5">
                                                Đơn: {t.bookingId || '---'}
                                            </div>
                                            <div className="font-body text-[13px] text-on-surface-muted mt-1">
                                                {t.type || '---'}
                                            </div>
                                        </div>
                                        <div
                                            className={`font-mono text-[16px] leading-[24px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${amountCls}`}
                                        >
                                            {isCancelledTx ? '' : '+ '}
                                            {formatVND(t.amount)}
                                        </div>
                                    </div>

                                    <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2 font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                        <span className="whitespace-nowrap">
                                            {formatTransactionDateTime(t)}
                                        </span>
                                        <span className="truncate">NV: {t.staff || '---'}</span>
                                    </div>

                                    {canConfirmPayment && isPendingTx && (
                                        <Button
                                            variant="primary"
                                            size="md"
                                            fullWidth
                                            leftIcon={
                                                <Checks size={16} weight="bold" aria-hidden="true" />
                                            }
                                            onClick={() => handleConfirmClick(t.id)}
                                        >
                                            Xác nhận đã thu
                                        </Button>
                                    )}
                                </article>
                            );
                        })
                    )}
                </div>

                {/* Pagination Footer */}
                <div className="bg-surface border border-hairline rounded-card overflow-hidden md:border-0 md:rounded-none">
                    <PaginationView
                        currentPage={currentPage}
                        pageSize={PAGE_SIZE}
                        totalItems={totalItems}
                        onPageChange={handlePageChange}
                        viewMode="paginate"
                        itemLabel="giao dịch"
                    />
                </div>
            </div>
        </div>
    );
}
