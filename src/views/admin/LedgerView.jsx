/**
 * ============================================================================
 * VIEW: LedgerView
 * ============================================================================
 * Sổ quỹ thu chi, dòng tiền VietQR / Tiền mặt / Thẻ POS và ghi nhận giao dịch
 */

import React, { useState } from 'react';
import {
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
} from '@phosphor-icons/react';
import { formatVND, isConfirmedTransaction } from '../../models/TransactionModel.js';
import { Button, EmptyState, StatusPill } from '../../components/ui/index.js';

function renderMethodBadge(method) {
    if (method === 'VietQR') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-status-info-bg text-status-info-text font-label text-[12px] leading-[16px] font-medium whitespace-nowrap">
                <QrCode size={14} weight="regular" aria-hidden="true" />
                <span>VietQR</span>
            </span>
        );
    }

    if (method === 'Tiền mặt') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-soft text-primary font-label text-[12px] leading-[16px] font-medium whitespace-nowrap">
                <Money size={14} weight="regular" aria-hidden="true" />
                <span>Tiền mặt</span>
            </span>
        );
    }

    if (method === 'Thẻ tín dụng') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-recessed text-on-surface-muted font-label text-[12px] leading-[16px] font-medium whitespace-nowrap">
                <CreditCard size={14} weight="regular" aria-hidden="true" />
                <span>Thẻ POS</span>
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-recessed text-on-surface-muted font-label text-[12px] leading-[16px] font-medium whitespace-nowrap">
            <span>{method || 'Khác'}</span>
        </span>
    );
}

export default function LedgerView({
    transactions = [],
    bookings = [],
    checkPermission,
    onOpenManualTxModal,
    onConfirmTransaction,
}) {
    const [searchVal, setSearchVal] = useState('');
    const [methodFilter, setMethodFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');

    const canConfirmPayment = checkPermission
        ? checkPermission('manage_finances') || checkPermission('room_checkin_checkout')
        : true;

    const confirmedTxs = transactions.filter(isConfirmedTransaction);
    const pendingTxs = transactions.filter((t) => t.status === 'Chờ xác nhận');
    const pendingVietQrCount = pendingTxs.filter((t) => t.method === 'VietQR').length;

    const totalCollected = confirmedTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
    const vietQrTxs = confirmedTxs.filter((t) => t.method === 'VietQR');
    const vietQrTotal = vietQrTxs.reduce((sum, t) => sum + (t.amount || 0), 0);
    const cashTxs = confirmedTxs.filter((t) => t.method === 'Tiền mặt');
    const cashTotal = cashTxs.reduce((sum, t) => sum + (t.amount || 0), 0);
    const totalDepositHolding = bookings
        .filter((b) => b.status === 'Chờ check-in' || b.status === 'Đã check-in')
        .reduce(
            (sum, b) =>
                sum + (b.paidAmount !== undefined && b.paidAmount !== null ? Number(b.paidAmount) : 0),
            0
        );

    const filtered = transactions.filter((t) => {
        const q = searchVal.trim().toLowerCase();
        const matchSearch =
            !q ||
            (t.id || '').toLowerCase().includes(q) ||
            (t.bookingId || '').toLowerCase().includes(q) ||
            (t.customerName || '').toLowerCase().includes(q) ||
            (t.type || '').toLowerCase().includes(q);
        const matchMethod = methodFilter === 'ALL' || t.method === methodFilter;
        const txStatus = t.status || 'Đã hoàn tất';
        const matchStatus =
            statusFilter === 'ALL' ||
            (statusFilter === 'Đã hoàn tất' ? isConfirmedTransaction(t) : txStatus === statusFilter);
        return matchSearch && matchMethod && matchStatus;
    });

    const hasActiveFilter = Boolean(
        searchVal.trim() || methodFilter !== 'ALL' || statusFilter !== 'ALL'
    );

    const handleResetFilters = () => {
        setSearchVal('');
        setMethodFilter('ALL');
        setStatusFilter('ALL');
    };

    const pendingVietQrDisplayCount = pendingVietQrCount > 0 ? pendingVietQrCount : pendingTxs.length;

    return (
        <div id="financial-ledger" className="flex flex-col gap-5">
            {/* 4-Column Architectural KPI Strip */}
            <section
                aria-label="Chỉ số sổ quỹ thu chi"
                className="bg-surface border border-hairline rounded-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-hairline overflow-hidden sm:[&>*:nth-child(2n)]:border-l sm:[&>*:nth-child(2n)]:border-hairline sm:[&>*:nth-child(n+3)]:border-t sm:[&>*:nth-child(n+3)]:border-hairline lg:[&>*:nth-child(n+3)]:border-t-2"
            >
                <div className="p-5 border-t-2 border-t-primary flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tổng thực thu
                        </p>
                        <Vault size={15} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                    </div>
                    <p className="font-mono text-[18px] sm:text-title-md font-semibold text-primary tabular-nums break-words">
                        {formatVND(totalCollected)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        Bao gồm cọc &amp; quyết toán ({confirmedTxs.length} GD)
                    </p>
                </div>

                <div className="p-5 border-t-2 border-t-status-info-dot flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            VietQR NAPAS 24/7
                        </p>
                        <QrCode size={15} weight="regular" className="text-status-info-text shrink-0" aria-hidden="true" />
                    </div>
                    <p className="font-mono text-[18px] sm:text-title-md font-semibold text-status-info-text tabular-nums break-words">
                        {formatVND(vietQrTotal)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                            {vietQrTxs.length} đã duyệt
                        </span>
                        {pendingVietQrDisplayCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-status-pending-bg text-status-pending-text font-mono text-[11px] font-medium tabular-nums">
                                {pendingVietQrDisplayCount} VietQR chờ duyệt
                            </span>
                        )}
                    </div>
                </div>

                <div className="p-5 border-t-2 border-t-on-surface-muted flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tiền mặt tại quầy
                        </p>
                        <Money size={15} weight="regular" className="text-on-surface-muted shrink-0" aria-hidden="true" />
                    </div>
                    <p className="font-mono text-[18px] sm:text-title-md font-semibold text-on-surface tabular-nums break-words">
                        {formatVND(cashTotal)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        {cashTxs.length} lần thu tiền mặt
                    </p>
                </div>

                <div className="p-5 border-t-2 border-t-status-pending-dot flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tiền cọc đang giữ
                        </p>
                        <Wallet size={15} weight="regular" className="text-status-pending-text shrink-0" aria-hidden="true" />
                    </div>
                    <p className="font-mono text-[18px] sm:text-title-md font-semibold text-status-pending-text tabular-nums break-words">
                        {formatVND(totalDepositHolding)}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle">
                        Sẽ trừ khi khách trả phòng
                    </p>
                </div>
            </section>

            {/* Pending VietQR Callout */}
            {pendingTxs.length > 0 && statusFilter !== 'Chờ xác nhận' && (
                <div className="bg-status-pending-bg/60 border border-hairline rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <ClockCountdown
                            size={20}
                            weight="regular"
                            className="text-status-pending-text shrink-0"
                            aria-hidden="true"
                        />
                        <span className="font-body text-body-sm text-on-surface">
                            Có <strong className="font-mono tabular-nums">{pendingTxs.length}</strong>{' '}
                            giao dịch VietQR đang chờ kế toán / lễ tân xác nhận đã nhận tiền.
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setStatusFilter('Chờ xác nhận')}
                        className="font-label text-label-md text-primary hover:underline cursor-pointer whitespace-nowrap"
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
                        onChange={(e) => setMethodFilter(e.target.value)}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[195px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả phương thức</option>
                        <option value="VietQR">VietQR</option>
                        <option value="Tiền mặt">Tiền mặt</option>
                        <option value="Thẻ tín dụng">Thẻ tín dụng</option>
                    </select>

                    <select
                        aria-label="Lọc theo trạng thái giao dịch"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[185px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả trạng thái</option>
                        <option value="Chờ xác nhận">Chờ xác nhận ({pendingTxs.length})</option>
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

            {/* Responsive Ledger Table (Desktop) + Card List (Mobile) */}
            <div className="flex flex-col gap-3 md:gap-0 md:bg-surface md:border md:border-hairline md:rounded-card md:overflow-hidden">
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-surface-recessed border-b border-hairline">
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Mã GD
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Mã đơn / Khách hàng
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Nội dung thu
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Phương thức
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                    Số tiền
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Thời gian / NV thu
                                </th>
                                <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                                    Trạng thái
                                </th>
                                {canConfirmPayment && (
                                    <th className="px-4 py-3 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                                        Thao tác
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                            {filtered.length === 0 ? (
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
                                filtered.map((t) => {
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
                                        <tr
                                            key={t.id}
                                            className="hover:bg-canvas transition-colors duration-150"
                                        >
                                            <td className="px-4 py-3.5 font-mono text-mono-md font-semibold text-on-surface tabular-nums whitespace-nowrap">
                                                {t.id}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="font-body text-body-sm font-medium text-on-surface">
                                                    {t.customerName || '---'}
                                                </div>
                                                <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5">
                                                    {t.bookingId || '---'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 font-body text-body-sm text-on-surface-muted">
                                                {t.type || '---'}
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                {renderMethodBadge(t.method)}
                                            </td>
                                            <td
                                                className={`px-4 py-3.5 font-mono text-mono-md font-semibold tabular-nums text-right whitespace-nowrap ${amountCls}`}
                                            >
                                                {isCancelledTx ? '' : '+ '}
                                                {formatVND(t.amount)}
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                    {t.date || '---'}
                                                </div>
                                                <div className="font-body text-[12px] font-medium text-on-surface-muted mt-0.5">
                                                    {t.staff || '---'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <StatusPill status={resolvedStatus} size="md" />
                                            </td>
                                            {canConfirmPayment && (
                                                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                    {isPendingTx ? (
                                                        <Button
                                                            variant="primary"
                                                            size="sm"
                                                            leftIcon={
                                                                <Checks
                                                                    size={15}
                                                                    weight="bold"
                                                                    aria-hidden="true"
                                                                />
                                                            }
                                                            onClick={() =>
                                                                onConfirmTransaction &&
                                                                onConfirmTransaction(t.id)
                                                            }
                                                        >
                                                            Xác nhận đã thu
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
                    {filtered.length === 0 ? (
                        <EmptyState
                            icon={Receipt}
                            title="Không tìm thấy giao dịch nào"
                            description="Không có giao dịch thu chi phù hợp với từ khóa hoặc bộ lọc đang chọn."
                            actionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                        />
                    ) : (
                        filtered.map((t) => {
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
                                            className={`font-mono text-title-md font-semibold tabular-nums shrink-0 ${amountCls}`}
                                        >
                                            {isCancelledTx ? '' : '+ '}
                                            {formatVND(t.amount)}
                                        </div>
                                    </div>

                                    <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2 font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                        <span>{t.date || '---'}</span>
                                        <span>NV: {t.staff || '---'}</span>
                                    </div>

                                    {canConfirmPayment && isPendingTx && (
                                        <Button
                                            variant="primary"
                                            size="md"
                                            fullWidth
                                            leftIcon={
                                                <Checks size={16} weight="bold" aria-hidden="true" />
                                            }
                                            onClick={() =>
                                                onConfirmTransaction && onConfirmTransaction(t.id)
                                            }
                                        >
                                            Xác nhận đã thu
                                        </Button>
                                    )}
                                </article>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
