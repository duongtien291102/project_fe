import React, { useMemo, useState } from 'react';
import { ArrowsClockwise, Check, PaperPlaneTilt, Receipt, X } from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { Button, EmptyState, StatusPill } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import RefundProcessModal from './RefundProcessModal.jsx';

const REASON_LABELS = {
    CANCELLATION: { vi: 'Hủy đơn', en: 'Cancellation' },
    NO_SHOW: { vi: 'No-Show', en: 'No-Show' },
    RESCHEDULE_OVERPAYMENT: { vi: 'Đổi lịch trả thừa', en: 'Reschedule diff' },
};

export default function RefundRequestsPanel({
    refundRequests = [],
    isLoading = false,
    error = false,
    canApproveRefund = false,
    canProcessRefund = false,
    onRefresh,
    onApproveRefund,
    onCompleteRefund,
    onRejectRefund,
}) {
    const { tx } = useI18n();
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [dialogState, setDialogState] = useState(null); // { mode, refund }

    const filtered = useMemo(() => {
        if (statusFilter === 'ALL') return refundRequests;
        return refundRequests.filter((r) => r.status === statusFilter);
    }, [refundRequests, statusFilter]);

    const handleModalSubmit = async (mode, refundId, payload) => {
        if (mode === 'approve') return onApproveRefund?.(refundId, payload);
        if (mode === 'complete') return onCompleteRefund?.(refundId, payload);
        return onRejectRefund?.(refundId, payload);
    };

    const getReasonLabel = (type) => {
        const entry = REASON_LABELS[type];
        return entry ? tx(entry.vi, entry.en) : (type || '—');
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="bg-surface border border-hairline rounded-card p-3.5 flex flex-wrap items-center justify-between gap-2.5">
                <select
                    aria-label={tx('Lọc trạng thái hoàn tiền', 'Filter refund status')}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="min-h-[44px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface"
                >
                    <option value="ALL">{tx('Tất cả yêu cầu ({n})', 'All requests ({n})', { n: refundRequests.length })}</option>
                    <option value="PENDING_APPROVAL">{tx('Chờ duyệt hoàn', 'Pending approval')}</option>
                    <option value="APPROVED">{tx('Đã duyệt hoàn (chờ chi)', 'Approved (awaiting payout)')}</option>
                    <option value="PROCESSING">{tx('Đang ghi nhận hoàn tiền', 'Recording payout')}</option>
                    <option value="COMPLETED">{tx('Đã chi hoàn tiền', 'Completed')}</option>
                    <option value="REJECTED">{tx('Đã từ chối', 'Rejected')}</option>
                    <option value="CANCELLED">{tx('Đã hủy (khôi phục đơn)', 'Cancelled')}</option>
                </select>

                <Button
                    variant="secondary"
                    size="sm"
                    loading={isLoading}
                    leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => onRefresh?.()}
                >
                    {tx('Làm mới', 'Refresh')}
                </Button>
            </div>

            {error && refundRequests.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-6">
                    <EmptyState
                        icon={Receipt}
                        title={tx('Không thể tải danh sách hoàn tiền', 'Unable to load refunds')}
                        description={tx('Vui lòng kiểm tra kết nối và thử tải lại.', 'Please check connection and retry.')}
                        actionLabel={tx('Thử lại', 'Retry')}
                        onAction={() => onRefresh?.()}
                    />
                </div>
            ) : filtered.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-6">
                    <EmptyState
                        icon={Receipt}
                        title={tx('Chưa có yêu cầu hoàn tiền nào', 'No refund requests')}
                        description={tx('Các yêu cầu hoàn cọc từ hủy đơn, No-Show hoặc đổi lịch sẽ xuất hiện tại đây.', 'Refund requests from cancellations, no-shows, or reschedules appear here.')}
                    />
                </div>
            ) : (
                <div className="bg-surface border border-hairline rounded-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[920px] text-left border-separate border-spacing-0">
                            <thead>
                                <tr className="bg-surface-recessed">
                                    <th className="px-3.5 py-3 border-b border-hairline font-mono text-mono-xs uppercase text-on-surface-muted">{tx('Mã YC / Đơn', 'Refund / Booking')}</th>
                                    <th className="px-3.5 py-3 border-b border-hairline font-mono text-mono-xs uppercase text-on-surface-muted">{tx('Khách & Tài khoản nhận', 'Guest & Bank Account')}</th>
                                    <th className="px-3.5 py-3 border-b border-hairline font-mono text-mono-xs uppercase text-on-surface-muted">{tx('Lý do', 'Reason')}</th>
                                    <th className="px-3.5 py-3 border-b border-hairline font-mono text-mono-xs uppercase text-on-surface-muted text-right">{tx('Phí phạt / Hoàn', 'Penalty / Refund')}</th>
                                    <th className="px-3.5 py-3 border-b border-hairline font-mono text-mono-xs uppercase text-on-surface-muted">{tx('Trạng thái', 'Status')}</th>
                                    <th className="px-3.5 py-3 border-b border-hairline font-mono text-mono-xs uppercase text-on-surface-muted text-right">{tx('Thao tác', 'Actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="[&_tr:not(:last-child)_td]:border-b [&_tr:not(:last-child)_td]:border-hairline">
                                {filtered.map((rf) => {
                                    const isPending = rf.status === 'PENDING_APPROVAL';
                                    const isApproved = rf.status === 'APPROVED';
                                    const isProcessing = rf.status === 'PROCESSING';
                                    return (
                                        <tr key={rf.id} className="hover:bg-canvas transition-colors">
                                            <td className="px-3.5 py-3 align-top whitespace-nowrap">
                                                <div className="font-mono text-mono-sm font-semibold text-on-surface">{rf.id}</div>
                                                <div className="font-mono text-mono-xs text-on-surface-subtle">{rf.bookingId} · {tx('Phòng', 'Room')} {rf.roomId}</div>
                                            </td>
                                            <td className="px-3.5 py-3 align-top">
                                                <div className="font-body text-body-sm font-medium text-on-surface">{rf.customerName}</div>
                                                {rf.bankAccountNo ? (
                                                    <div className="font-mono text-mono-xs text-on-surface-muted mt-0.5">
                                                        {rf.bankName} · {rf.bankAccountNo} · {rf.bankAccountName}
                                                    </div>
                                                ) : (
                                                    <div className="font-mono text-mono-xs text-on-surface-subtle mt-0.5">{tx('Chưa cung cấp STK', 'Bank details pending')}</div>
                                                )}
                                            </td>
                                            <td className="px-3.5 py-3 align-top">
                                                <div className="font-body text-body-sm text-on-surface">{getReasonLabel(rf.reasonType)}</div>
                                                {rf.bankTransferRef && (
                                                    <div className="font-mono text-mono-xs text-primary mt-0.5">UNC: {rf.bankTransferRef}</div>
                                                )}
                                            </td>
                                            <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                                                <div className="font-mono text-mono-md font-semibold text-status-occupied-text tabular-nums">
                                                    - {formatVND(rf.refundableAmount)}
                                                </div>
                                                <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                    {tx('Phạt:', 'Fee:')} {formatVND(rf.penaltyAmount)}
                                                </div>
                                            </td>
                                            <td className="px-3.5 py-3 align-top whitespace-nowrap">
                                                <StatusPill status={rf.status} size="sm" />
                                            </td>
                                            <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                                                <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                                                    {isPending && canApproveRefund && (
                                                        <Button
                                                            variant="primary"
                                                            size="sm"
                                                            leftIcon={<Check size={14} weight="bold" aria-hidden="true" />}
                                                            onClick={() => setDialogState({ mode: 'approve', refund: rf })}
                                                        >
                                                            {tx('Duyệt', 'Approve')}
                                                        </Button>
                                                    )}
                                                    {(isApproved || (isPending && canApproveRefund)) && canProcessRefund && (
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            leftIcon={<PaperPlaneTilt size={14} weight="regular" aria-hidden="true" />}
                                                            onClick={() => setDialogState({ mode: 'complete', refund: rf })}
                                                        >
                                                            {tx('Chi hoàn', 'Payout')}
                                                        </Button>
                                                    )}
                                                    {(isPending || isApproved) && canApproveRefund && (
                                                        <Button
                                                            variant="danger"
                                                            size="sm"
                                                            leftIcon={<X size={14} weight="bold" aria-hidden="true" />}
                                                            onClick={() => setDialogState({ mode: 'reject', refund: rf })}
                                                        >
                                                            {tx('Từ chối', 'Reject')}
                                                        </Button>
                                                    )}
                                                    {isProcessing && canProcessRefund && (
                                                        <Button variant="secondary" size="sm"
                                                            onClick={() => onCompleteRefund?.(rf.id, {})}>
                                                            {tx('Tiếp tục ghi nhận', 'Resume recording')}
                                                        </Button>
                                                    )}
                                                    {!isPending && !isApproved && !isProcessing && (
                                                        <span className="font-mono text-mono-xs text-on-surface-subtle">—</span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {dialogState && (
                <RefundProcessModal
                    mode={dialogState.mode}
                    refund={dialogState.refund}
                    onClose={() => setDialogState(null)}
                    onSubmit={handleModalSubmit}
                />
            )}
        </div>
    );
}
