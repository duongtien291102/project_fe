/**
 * Bảng sổ quỹ thu chi cho màn hình desktop (md+) và badge phương thức thanh toán dùng chung.
 */

import React from 'react';
import {
    Checks,
    CreditCard,
    Money,
    QrCode,
    Receipt,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { formatTransactionDateTime } from '../../../models/RevenueModel.js';
import {
    Button,
    EmptyState,
    StatusPill,
    TableSkeletonRows,
} from '../../../components/ui/index.js';
import { isCardMethod } from './LedgerKpiStrip.jsx';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { getLocale, tr } from '../../../i18n/localeStore.js';
import { translateTransactionType } from '../../../i18n/domainTranslations.js';

export function renderMethodBadge(method, locale = getLocale()) {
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
                <span>{tr('Tiền mặt', 'Cash', null, locale)}</span>
            </span>
        );
    }

    if (isCardMethod(method)) {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-recessed text-on-surface-muted font-label text-[11px] leading-[14px] font-medium whitespace-nowrap">
                <CreditCard size={13} weight="regular" aria-hidden="true" />
                <span>{tr('Thẻ POS', 'POS Card', null, locale)}</span>
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-recessed text-on-surface-muted font-label text-[11px] leading-[14px] font-medium whitespace-nowrap">
            <span>{method || tr('Khác', 'Other', null, locale)}</span>
        </span>
    );
}

export default function LedgerDesktopTable({
    visibleTransactions = [],
    showSkeletons = false,
    canConfirmPayment = false,
    hasActiveFilter = false,
    onResetFilters,
    onConfirmClick,
}) {
    const { locale, tx } = useI18n();
    const stickyThClass =
        'xl:sticky xl:right-0 xl:z-20 bg-surface-recessed xl:border-l xl:border-hairline xl:shadow-[-8px_0_12px_-8px_rgba(24,24,27,0.14)] min-w-[128px]';
    const stickyTdClass =
        'xl:sticky xl:right-0 xl:z-10 bg-surface group-hover:bg-canvas xl:border-l xl:border-hairline xl:shadow-[-8px_0_12px_-8px_rgba(24,24,27,0.14)] min-w-[128px] transition-colors duration-150';

    return (
        <div
            tabIndex={0}
            role="region"
            aria-label={tx('Bảng sổ quỹ thu chi', 'Financial ledger table')}
            className="hidden md:block overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
            <table className="w-full min-w-[980px] text-left border-separate border-spacing-0">
                <thead>
                    <tr className="bg-surface-recessed">
                        <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            {tx('Mã GD', 'Tx ID')}
                        </th>
                        <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            {tx('Khách hàng / Mã đơn', 'Guest / Booking')}
                        </th>
                        <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            {tx('Nội dung thu', 'Description')}
                        </th>
                        <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            {tx('Phương thức', 'Method')}
                        </th>
                        <th className="px-3 py-3 border-b border-hairline min-w-[128px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap">
                            {tx('Số tiền', 'Amount')}
                        </th>
                        <th className="px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap">
                            {tx('Thời gian / NV thu', 'Timestamp / Staff')}
                        </th>
                        <th
                            className={`px-3 py-3 border-b border-hairline min-w-[132px] font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted whitespace-nowrap ${
                                !canConfirmPayment ? stickyThClass : ''
                            }`}
                        >
                            {tx('Trạng thái', 'Status')}
                        </th>
                        {canConfirmPayment && (
                            <th
                                className={`px-3 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right whitespace-nowrap ${stickyThClass}`}
                            >
                                {tx('Thao tác', 'Action')}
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
                                    title={tx('Không tìm thấy giao dịch nào', 'No transactions found')}
                                    description={tx('Không có giao dịch thu chi phù hợp với từ khóa hoặc bộ lọc đang chọn.', 'No ledger transactions match your search or filters.')}
                                    actionLabel={hasActiveFilter ? tx('Đặt lại bộ lọc', 'Reset filters') : undefined}
                                    onAction={hasActiveFilter ? onResetFilters : undefined}
                                />
                            </td>
                        </tr>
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
                                        title={t.type ? translateTransactionType(t.type, locale) : ''}
                                        className="px-3 py-3 max-w-[190px] font-body text-body-sm text-on-surface-muted truncate"
                                    >
                                        <div>{t.type ? translateTransactionType(t.type, locale) : '---'}</div>
                                        {t.referenceCode && (
                                            <div className="font-mono text-[11px] text-on-surface-subtle truncate">
                                                UNC: {t.referenceCode}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-3 py-3 whitespace-nowrap">
                                        {renderMethodBadge(t.method, locale)}
                                    </td>
                                    <td
                                        className={`px-3 py-3 min-w-[128px] font-mono text-mono-md font-semibold tabular-nums text-right whitespace-nowrap ${amountCls}`}
                                    >
                                        {isCancelledTx ? '' : isOutflowTx ? '- ' : '+ '}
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
                                                    title={tx('Xác nhận đã thu', 'Confirm payment received')}
                                                    leftIcon={
                                                        <Checks
                                                            size={14}
                                                            weight="bold"
                                                            aria-hidden="true"
                                                        />
                                                    }
                                                    onClick={() => onConfirmClick(t.id)}
                                                >
                                                    {tx('Xác nhận', 'Confirm')}
                                                </Button>
                                            ) : (
                                                <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                    {isCancelledTx ? tx('Đã hủy', 'Cancelled') : tx('Đã đối soát', 'Verified')}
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
    );
}
