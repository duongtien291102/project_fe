/**
 * Danh sách thẻ giao dịch sổ quỹ thu chi cho màn hình di động (< md).
 */

import React from 'react';
import { Checks, Receipt } from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { formatTransactionDateTime } from '../../../models/RevenueModel.js';
import {
    Button,
    EmptyState,
    SkeletonBlock,
    StatusPill,
} from '../../../components/ui/index.js';
import { renderMethodBadge } from './LedgerDesktopTable.jsx';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { translateTransactionType } from '../../../i18n/domainTranslations.js';

export default function LedgerMobileCards({
    visibleTransactions = [],
    showSkeletons = false,
    canConfirmPayment = false,
    hasActiveFilter = false,
    onResetFilters,
    onConfirmClick,
}) {
    const { locale, tx } = useI18n();
    return (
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
                    title={tx('Không tìm thấy giao dịch nào', 'No transactions found')}
                    description={tx('Không có giao dịch thu chi phù hợp với từ khóa hoặc bộ lọc đang chọn.', 'No ledger transactions match your search or filters.')}
                    actionLabel={hasActiveFilter ? tx('Đặt lại bộ lọc', 'Reset filters') : undefined}
                    onAction={hasActiveFilter ? onResetFilters : undefined}
                />
            ) : (
                visibleTransactions.map((t) => {
                    const isPendingTx = t.status === 'Chờ xác nhận';
                    const isCancelledTx = t.status === 'Đã hủy';
                    const isOutflowTx =
                        String(t.direction || '').toUpperCase() === 'OUT' ||
                        String(t.category || '').toUpperCase() === 'REFUND';
                    const resolvedStatus = isPendingTx
                        ? 'Chờ xác nhận'
                        : isCancelledTx
                          ? 'Đã hủy'
                          : 'Đã hoàn tất';

                    const amountCls = isPendingTx
                        ? 'text-status-pending-text'
                        : isCancelledTx
                          ? 'text-on-surface-subtle line-through'
                          : isOutflowTx
                            ? 'text-status-occupied-text'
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
                                    {renderMethodBadge(t.method, locale)}
                                </div>
                                <StatusPill status={resolvedStatus} size="sm" />
                            </div>

                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                    <div className="font-body text-body-sm font-medium text-on-surface">
                                        {t.customerName || '---'}
                                    </div>
                                    <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5">
                                        {tx('Đơn', 'Booking')}: {t.bookingId || '---'}
                                    </div>
                                    <div className="font-body text-[13px] text-on-surface-muted mt-1">
                                        {t.type ? translateTransactionType(t.type, locale) : '---'}
                                    </div>
                                </div>
                                <div
                                    className={`font-mono text-[16px] leading-[24px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${amountCls}`}
                                >
                                    {isCancelledTx ? '' : isOutflowTx ? '- ' : '+ '}
                                    {formatVND(t.amount)}
                                </div>
                            </div>

                            <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2 font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                <span className="whitespace-nowrap">
                                    {formatTransactionDateTime(t)}
                                </span>
                                <span className="truncate">{tx('NV', 'Staff')}: {t.staff || '---'}</span>
                            </div>

                            {canConfirmPayment && isPendingTx && (
                                <Button
                                    variant="primary"
                                    size="md"
                                    fullWidth
                                    leftIcon={
                                        <Checks size={16} weight="bold" aria-hidden="true" />
                                    }
                                    onClick={() => onConfirmClick(t.id)}
                                >
                                    {tx('Xác nhận đã thu', 'Confirm received')}
                                </Button>
                            )}
                        </article>
                    );
                })
            )}
        </div>
    );
}
