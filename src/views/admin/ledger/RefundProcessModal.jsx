import React, { useState } from 'react';
import { Check, WarningCircle, X } from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
} from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export default function RefundProcessModal({
    mode, // 'approve' | 'complete' | 'reject'
    refund,
    onClose,
    onSubmit,
}) {
    const { tx } = useI18n();
    const [note, setNote] = useState('');
    const [overrideFeeInput, setOverrideFeeInput] = useState('');
    const [overrideReason, setOverrideReason] = useState('');
    const [refundMethod, setRefundMethod] = useState(refund?.refundMethod || 'VietQR');
    const [bankTransferRef, setBankTransferRef] = useState('');
    const [rejectReason, setRejectReason] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!refund || !mode) return null;

    const originalPaid = Number(refund.originalPaidAmount) || 0;
    const basePenalty = Number(refund.penaltyAmount) || 0;
    const effectivePenalty = mode === 'approve' && overrideFeeInput !== '' && Number.isFinite(Number(overrideFeeInput))
        ? Math.min(originalPaid, Math.max(0, Number(overrideFeeInput)))
        : basePenalty;
    const effectiveRefund = Math.max(0, originalPaid - effectivePenalty);

    const titleMap = {
        approve: tx('Duyệt yêu cầu hoàn tiền', 'Approve Refund Request'),
        complete: tx('Xác nhận đã chi hoàn tiền', 'Confirm Refund Payout'),
        reject: tx('Từ chối yêu cầu hoàn tiền', 'Reject Refund Request'),
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        setErrorMsg('');

        if (mode === 'approve' && overrideFeeInput !== '' && !overrideReason.trim()) {
            setErrorMsg(tx('Vui lòng nhập lý do điều chỉnh phí phạt.', 'Please provide an override reason.'));
            return;
        }
        if (mode === 'reject' && !rejectReason.trim()) {
            setErrorMsg(tx('Vui lòng nhập lý do từ chối hoàn tiền.', 'Please provide a rejection reason.'));
            return;
        }
        if (mode === 'complete' && refundMethod !== 'CREDIT_VOUCHER' && !bankTransferRef.trim()) {
            setErrorMsg(tx('Vui lòng nhập mã giao dịch ngân hàng (UNC / Ref) để đối soát.', 'Please enter bank transfer reference (UNC).'));
            return;
        }

        setIsSubmitting(true);
        try {
            const payload = mode === 'approve'
                ? {
                    note: note.trim() || undefined,
                    ...(overrideFeeInput !== ''
                        ? { overrideFeeAmount: Number(overrideFeeInput), overrideReason: overrideReason.trim() }
                        : {}),
                }
                : mode === 'complete'
                    ? {
                        refundMethod,
                        bankTransferRef: refundMethod !== 'CREDIT_VOUCHER' ? bankTransferRef.trim() : undefined,
                        note: note.trim() || undefined,
                    }
                    : { rejectReason: rejectReason.trim() };

            const res = await onSubmit?.(mode, refund.id, payload);
            if (res?.ok) {
                onClose?.();
            } else {
                setErrorMsg(res?.message || tx('Thao tác thất bại.', 'Action failed.'));
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <ModalShell
            isOpen
            onClose={() => !isSubmitting && onClose?.()}
            size="sm"
            title={titleMap[mode]}
            subtitle={`${refund.id} · ${tx('Đơn', 'Booking')} ${refund.bookingId} · ${refund.customerName}`}
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={
                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
                    <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
                        {tx('Hủy', 'Cancel')}
                    </Button>
                    <Button
                        type="submit"
                        form="refundProcessForm"
                        variant={mode === 'reject' ? 'danger' : 'primary'}
                        loading={isSubmitting}
                        leftIcon={mode === 'reject' ? <X size={15} weight="bold" aria-hidden="true" /> : <Check size={15} weight="bold" aria-hidden="true" />}
                    >
                        {mode === 'approve'
                            ? tx('Duyệt hoàn tiền', 'Approve')
                            : mode === 'complete'
                                ? tx('Xác nhận đã chi', 'Confirm payout')
                                : tx('Từ chối', 'Reject')}
                    </Button>
                </div>
            }
        >
            <form id="refundProcessForm" onSubmit={handleSubmit} className="flex flex-col gap-3.5">
                <div className="bg-canvas border border-hairline rounded-card p-3 flex flex-col gap-1.5 text-body-sm">
                    <div className="flex justify-between">
                        <span className="text-on-surface-muted">{tx('Đã thu gốc', 'Original paid')}</span>
                        <span className="font-mono tabular-nums">{formatVND(originalPaid)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-on-surface-muted">{tx('Phí phạt giữ lại', 'Retained penalty')}</span>
                        <span className="font-mono text-status-occupied-text tabular-nums">{formatVND(effectivePenalty)}</span>
                    </div>
                    <div className="border-t border-hairline pt-1.5 flex justify-between font-semibold">
                        <span>{tx('Số tiền hoàn trả', 'Refund amount')}</span>
                        <span className="font-mono text-primary tabular-nums">{formatVND(effectiveRefund)}</span>
                    </div>
                    {refund.bankAccountNo && (
                        <p className="font-mono text-mono-xs text-on-surface-muted pt-1">
                            {refund.bankName} · {refund.bankAccountNo} · {refund.bankAccountName}
                        </p>
                    )}
                </div>

                {mode === 'approve' && (
                    <>
                        <FormField label={tx('Điều chỉnh phí phạt (tùy chọn, VND)', 'Adjust penalty fee (optional, VND)')}>
                            <FormInput
                                type="number"
                                min="0"
                                max={originalPaid}
                                value={overrideFeeInput}
                                onChange={(e) => setOverrideFeeInput(e.target.value)}
                                placeholder={String(basePenalty)}
                            />
                        </FormField>
                        {overrideFeeInput !== '' && (
                            <FormField label={tx('Lý do điều chỉnh phí', 'Override reason')} required>
                                <FormInput value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} />
                            </FormField>
                        )}
                        <FormField label={tx('Ghi chú duyệt', 'Approval note')}>
                            <FormInput value={note} onChange={(e) => setNote(e.target.value)} />
                        </FormField>
                    </>
                )}

                {mode === 'complete' && (
                    <>
                        <FormField label={tx('Kênh hoàn tiền', 'Payout method')}>
                            <FormSelect value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)}>
                                <option value="VietQR">VietQR</option>
                                <option value="Chuyển khoản">{tx('Chuyển khoản ngân hàng', 'Bank Transfer')}</option>
                                <option value="Tiền mặt">{tx('Tiền mặt tại quầy', 'Cash')}</option>
                                <option value="CREDIT_VOUCHER">{tx('Chuyển thành Credit lưu trú', 'Convert to Credit')}</option>
                            </FormSelect>
                        </FormField>
                        {refundMethod !== 'CREDIT_VOUCHER' && (
                            <FormField label={tx('Mã giao dịch ngân hàng / UNC', 'Bank Transfer Ref / UNC')} required>
                                <FormInput
                                    value={bankTransferRef}
                                    onChange={(e) => setBankTransferRef(e.target.value)}
                                    placeholder="VD: UNC-MB-20261221-01"
                                />
                            </FormField>
                        )}
                        <FormField label={tx('Ghi chú chi hoàn', 'Payout note')}>
                            <FormInput value={note} onChange={(e) => setNote(e.target.value)} />
                        </FormField>
                    </>
                )}

                {mode === 'reject' && (
                    <FormField label={tx('Lý do từ chối', 'Rejection reason')} required>
                        <FormInput
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder={tx('VD: Chưa nhận được tiền gốc trên sao kê ngân hàng', 'e.g. Original transfer not found in statement')}
                        />
                    </FormField>
                )}

                {errorMsg && (
                    <div role="alert" className="bg-status-occupied-bg border border-status-occupied-dot/35 rounded-control p-2.5 flex items-start gap-2 text-[13px] text-status-occupied-text">
                        <WarningCircle size={16} weight="fill" className="shrink-0 mt-0.5 text-status-occupied-dot" aria-hidden="true" />
                        <span>{errorMsg}</span>
                    </div>
                )}
            </form>
        </ModalShell>
    );
}
