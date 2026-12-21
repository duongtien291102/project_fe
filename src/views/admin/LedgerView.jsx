/**
 * Sổ quỹ thu chi, dòng tiền VietQR / Tiền mặt / Thẻ POS và ghi nhận giao dịch
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { isConfirmedTransaction } from '../../models/TransactionModel.js';
import { Button } from '../../components/ui/index.js';
import PaginationView from '../common/PaginationView.jsx';
import LedgerKpiStrip, { computeLedgerKpi, isCardMethod } from './ledger/LedgerKpiStrip.jsx';
import LedgerDesktopTable from './ledger/LedgerDesktopTable.jsx';
import LedgerMobileCards from './ledger/LedgerMobileCards.jsx';
import RefundRequestsPanel from './ledger/RefundRequestsPanel.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

const PAGE_SIZE = 15;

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
    refundRequests = [],
    isLoadingRefunds = false,
    refundsError = false,
    onRefreshRefunds,
    onApproveRefund,
    onCompleteRefund,
    onRejectRefund,
}) {
    const { tx } = useI18n();
    const [activeSection, setActiveSection] = useState('transactions'); // 'transactions' | 'refunds'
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
    const canApproveRefund = Boolean(checkPermission?.('approve_refund'));
    const canProcessRefund = Boolean(checkPermission?.('process_refund') || checkPermission?.('manage_finances'));
    const openRefundCount = financialSummary?.pendingRefundCount
        ?? refundRequests.filter((r) => r.status === 'PENDING_APPROVAL' || r.status === 'APPROVED').length;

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

    const kpi = useMemo(
        () => computeLedgerKpi(financialSummary, transactions, bookings),
        [financialSummary, transactions, bookings]
    );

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

    return (
        <div id="financial-ledger" className="flex flex-col gap-5">
            <LedgerKpiStrip
                kpi={kpi}
                statusFilter={statusFilter}
                showFallbackWarning={showFallbackWarning}
                isRetryingServer={isRetryingServer}
                onRetryServer={handleRetryServer}
                onFilterPending={() => handleStatusChange('Chờ xác nhận')}
            />

            {/* Segmented Section Switcher */}
            <div className="inline-flex w-fit items-center gap-1 p-1 rounded-control bg-surface-recessed border border-hairline">
                <button
                    type="button"
                    onClick={() => setActiveSection('transactions')}
                    className={`min-h-[38px] px-4 rounded-[6px] font-label text-label-md transition-colors cursor-pointer ${
                        activeSection === 'transactions'
                            ? 'bg-surface text-on-surface shadow-sm'
                            : 'text-on-surface-muted hover:text-on-surface'
                    }`}
                >
                    {tx('Sổ quỹ thu chi', 'Transactions Ledger')}
                </button>
                <button
                    type="button"
                    onClick={() => { setActiveSection('refunds'); onRefreshRefunds?.(); }}
                    className={`min-h-[38px] px-4 rounded-[6px] font-label text-label-md inline-flex items-center gap-2 transition-colors cursor-pointer ${
                        activeSection === 'refunds'
                            ? 'bg-surface text-on-surface shadow-sm'
                            : 'text-on-surface-muted hover:text-on-surface'
                    }`}
                >
                    <span>{tx('Yêu cầu hoàn tiền', 'Refund Requests')}</span>
                    {openRefundCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-status-occupied-bg text-status-occupied-text font-mono text-[11px] font-semibold tabular-nums">
                            {openRefundCount}
                        </span>
                    )}
                </button>
            </div>

            {activeSection === 'refunds' ? (
                <RefundRequestsPanel
                    refundRequests={refundRequests}
                    isLoading={isLoadingRefunds}
                    error={refundsError}
                    canApproveRefund={canApproveRefund}
                    canProcessRefund={canProcessRefund}
                    onRefresh={onRefreshRefunds}
                    onApproveRefund={onApproveRefund}
                    onCompleteRefund={onCompleteRefund}
                    onRejectRefund={onRejectRefund}
                />
            ) : (
            <>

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
                            aria-label={tx('Tìm kiếm giao dịch', 'Search transactions')}
                            placeholder={tx('Tìm mã GD, mã đơn, tên khách...', 'Search tx ID, booking ID, guest...')}
                            value={searchVal}
                            onChange={(e) => setSearchVal(e.target.value)}
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <select
                        aria-label={tx('Lọc theo phương thức thanh toán', 'Filter by payment method')}
                        value={methodFilter}
                        onChange={(e) => handleMethodChange(e.target.value)}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[195px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">{tx('Tất cả phương thức', 'All methods')}</option>
                        <option value="VietQR">VietQR</option>
                        <option value="Tiền mặt">{tx('Tiền mặt', 'Cash')}</option>
                        <option value="Thẻ tín dụng">{tx('Thẻ POS / Tín dụng', 'POS / Credit Card')}</option>
                    </select>

                    <select
                        aria-label={tx('Lọc theo trạng thái giao dịch', 'Filter by transaction status')}
                        value={statusFilter}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[185px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">{tx('Tất cả trạng thái', 'All statuses')}</option>
                        <option value="Chờ xác nhận">{tx('Chờ xác nhận ({n})', 'Pending ({n})', { n: kpi.pendingTxCount })}</option>
                        <option value="Đã hoàn tất">{tx('Đã hoàn tất', 'Completed')}</option>
                        <option value="Đã hủy">{tx('Đã hủy', 'Cancelled')}</option>
                    </select>
                </div>

                <Button
                    variant="primary"
                    size="md"
                    leftIcon={<Plus size={18} weight="bold" aria-hidden="true" />}
                    onClick={onOpenManualTxModal}
                    className="w-full lg:w-auto"
                >
                    {tx('Thu tiền trực tiếp', 'Record payment')}
                </Button>
            </div>

            {/* Responsive Ledger Table (Desktop) + Card List (Mobile) + Pagination */}
            <div className="flex flex-col gap-3 md:gap-0 md:bg-surface md:border md:border-hairline md:rounded-card md:overflow-hidden">
                <LedgerDesktopTable
                    visibleTransactions={visibleTransactions}
                    showSkeletons={showSkeletons}
                    canConfirmPayment={canConfirmPayment}
                    hasActiveFilter={hasActiveFilter}
                    onResetFilters={handleResetFilters}
                    onConfirmClick={handleConfirmClick}
                />

                <LedgerMobileCards
                    visibleTransactions={visibleTransactions}
                    showSkeletons={showSkeletons}
                    canConfirmPayment={canConfirmPayment}
                    hasActiveFilter={hasActiveFilter}
                    onResetFilters={handleResetFilters}
                    onConfirmClick={handleConfirmClick}
                />

                {/* Pagination Footer */}
                <div className="bg-surface border border-hairline rounded-card overflow-hidden md:border-0 md:rounded-none">
                    <PaginationView
                        currentPage={currentPage}
                        pageSize={PAGE_SIZE}
                        totalItems={totalItems}
                        onPageChange={handlePageChange}
                        viewMode="paginate"
                        itemLabel={tx('giao dịch', 'transactions')}
                    />
                </div>
            </div>
            </>
            )}
        </div>
    );
}
