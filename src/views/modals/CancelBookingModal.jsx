import React, { useEffect, useRef, useState } from 'react';
import { Bank, Info, WarningCircle, XCircle } from '@phosphor-icons/react';
import { ApiService } from '../../models/ApiService.js';
import { formatVND } from '../../models/TransactionModel.js';
import { formatDateVi } from '../../utils/dateUtils.js';
import {
    validateVndAmount,
    validateBankDetails,
    focusFirstInvalidField,
} from '../../utils/validationUtils.js';
import {
    Button,
    FormField,
    FormInput,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function CancelBookingModal({
    isOpen = true,
    booking,
    isStaff = false,
    canOverrideFee = false,
    returnTo = null,
    onClose,
    onConfirmCancel,
}) {
    const { tx } = useI18n();
    const formRef = useRef(null);
    const [preview, setPreview] = useState(null);
    const [isLoadingPreview, setIsLoadingPreview] = useState(true);
    const [reason, setReason] = useState('');
    const [resolution, setResolution] = useState('REFUND');
    const [bankName, setBankName] = useState('');
    const [bankAccountNo, setBankAccountNo] = useState('');
    const [bankAccountName, setBankAccountName] = useState('');
    const [waiveFee, setWaiveFee] = useState(false);
    const [overrideFeeInput, setOverrideFeeInput] = useState('');
    const [overrideReason, setOverrideReason] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const clearFieldError = (field) => {
        if (!fieldErrors[field]) return;
        setFieldErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    useEffect(() => {
        if (!booking?.id) return undefined;
        let cancelled = false;
        setIsLoadingPreview(true);
        setPreview(null);
        setErrorMsg('');
        ApiService.getCancellationPreview(booking.id)
            .then((res) => {
                if (cancelled) return;
                if (res.ok && res.data) setPreview(res.data);
                else setErrorMsg(res.message || tx('Không thể tải bảng tính phí hủy.', 'Could not load cancellation preview.'));
            })
            .finally(() => {
                if (!cancelled) setIsLoadingPreview(false);
            });
        return () => { cancelled = true; };
    }, [booking?.id]);

    if (!booking) return null;

    const paidAmount = preview?.paidAmount ?? Number(booking.paidAmount || 0);
    const basePenalty = preview?.penaltyAmount ?? 0;
    const effectivePenalty = canOverrideFee && isStaff
        ? waiveFee
            ? 0
            : overrideFeeInput !== '' && Number.isFinite(Number(overrideFeeInput))
                ? Math.min(paidAmount, Math.max(0, Number(overrideFeeInput)))
                : basePenalty
        : basePenalty;
    const effectiveRefund = Math.max(0, paidAmount - effectivePenalty);
    const needsBankDetails = effectiveRefund > 0 && resolution === 'REFUND';

    const handleClose = () => {
        if (isSubmitting) return;
        onClose?.(returnTo);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting || isLoadingPreview || !preview) return;
        setErrorMsg('');
        const nextErrors = {};

        const hasOverride = canOverrideFee && isStaff && (waiveFee || overrideFeeInput !== '');
        if (canOverrideFee && isStaff && !waiveFee && overrideFeeInput !== '') {
            const feeErr = validateVndAmount(overrideFeeInput, {
                required: true,
                allowZero: true,
                min: 0,
                max: Math.max(0, Math.round(paidAmount)),
                labelVi: 'phí hủy tùy chỉnh',
                labelEn: 'custom cancellation fee',
            });
            if (feeErr) nextErrors.overrideFeeInput = feeErr;
        }
        if (hasOverride) {
            const trimmedOverride = overrideReason.trim();
            if (!trimmedOverride) {
                nextErrors.overrideReason = tx('Vui lòng nhập lý do miễn/điều chỉnh phí hủy.', 'Please provide a reason for the fee override.');
            } else if (trimmedOverride.length < 3 || trimmedOverride.length > 500) {
                nextErrors.overrideReason = tx('Lý do điều chỉnh phí phải từ 3 đến 500 ký tự.', 'Override reason must be between 3 and 500 characters.');
            }
        }
        if (needsBankDetails) {
            Object.assign(
                nextErrors,
                validateBankDetails({ bankName, bankAccountNo, bankAccountName }, { required: true })
            );
        }
        if (reason.trim().length > 500) {
            nextErrors.reason = tx('Lý do hủy đơn tối đa 500 ký tự.', 'Cancellation reason must be at most 500 characters.');
        }

        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            focusFirstInvalidField(formRef.current);
            return;
        }
        setFieldErrors({});

        setIsSubmitting(true);
        try {
            const payload = {
                reason: reason.trim() || undefined,
                resolution: effectiveRefund > 0 ? resolution : 'REFUND',
                bankName: needsBankDetails ? bankName.trim() : undefined,
                bankAccountNo: needsBankDetails ? bankAccountNo.trim() : undefined,
                bankAccountName: needsBankDetails ? bankAccountName.trim() : undefined,
                ...(hasOverride
                    ? {
                        waiveFee,
                        overrideFeeAmount: waiveFee ? 0 : Number(overrideFeeInput),
                        overrideReason: overrideReason.trim(),
                    }
                    : {}),
            };
            const res = await onConfirmCancel?.(booking.id, payload, returnTo);
            if (!res?.ok) {
                setErrorMsg(res?.message || tx('Không thể hủy đơn đặt phòng.', 'Failed to cancel booking.'));
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={handleClose}
            size="md"
            title={tx('Hủy đơn theo chính sách', 'Policy-Based Cancellation')}
            subtitle={`${tx('Đơn', 'Booking')} ${booking.id} · ${tx('Phòng', 'Room')} ${booking.roomId}`}
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={
                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5">
                    <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
                        {tx('Giữ lại đơn', 'Keep booking')}
                    </Button>
                    <Button
                        type="submit"
                        form="cancelBookingPolicyForm"
                        variant="danger"
                        loading={isSubmitting}
                        disabled={isLoadingPreview || !preview}
                        leftIcon={<XCircle size={16} weight="bold" aria-hidden="true" />}
                    >
                        {tx('Xác nhận hủy đơn', 'Confirm cancellation')}
                    </Button>
                </div>
            }
        >
            <form ref={formRef} id="cancelBookingPolicyForm" noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="bg-canvas border border-hairline rounded-card p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <p className="font-body text-body-sm font-medium text-on-surface">
                            {booking.customerName} · {booking.roomName || `${tx('Phòng', 'Room')} ${booking.roomId}`}
                        </p>
                        <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5">
                            {formatDateVi(booking.checkIn)} → {formatDateVi(booking.checkOut)}
                        </p>
                    </div>
                    <StatusPill status={booking.status} size="sm" />
                </div>

                {/* Fee breakdown */}
                <div className="bg-primary-soft/60 border border-primary-border rounded-card p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Chính sách áp dụng', 'Applied policy')}</span>
                        <span className="font-mono text-mono-xs font-semibold text-on-surface">
                            {preview?.policyLabel || 'FLEXIBLE_72H'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Đã thanh toán / cọc', 'Paid amount')}</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                            {formatVND(paidAmount)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Phí hủy áp dụng', 'Cancellation fee')}</span>
                        <span className="font-mono text-mono-md text-status-occupied-text tabular-nums">
                            - {formatVND(effectivePenalty)}
                        </span>
                    </div>
                    <div className="border-t border-primary-border pt-2 flex items-center justify-between">
                        <span className="font-label text-label-md text-on-surface">
                            {tx('Số tiền hoàn / bảo lưu', 'Refundable / Credit')}
                        </span>
                        <span className="font-mono text-[16px] font-semibold text-primary tabular-nums">
                            {formatVND(effectiveRefund)}
                        </span>
                    </div>
                    {preview?.explanation && (
                        <p className="flex items-start gap-1.5 text-[12px] leading-[17px] text-on-surface-muted pt-1">
                            <Info size={14} weight="regular" className="shrink-0 mt-0.5 text-primary" aria-hidden="true" />
                            <span>{preview.explanation}</span>
                        </p>
                    )}
                </div>

                {/* Staff fee override */}
                {canOverrideFee && isStaff && paidAmount > 0 && (
                    <div className="bg-status-pending-bg/40 border border-status-pending-dot/30 rounded-card p-3.5 flex flex-col gap-3">
                        <label className="inline-flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer">
                            <input
                                type="checkbox"
                                checked={waiveFee}
                                onChange={(e) => setWaiveFee(e.target.checked)}
                                className="w-4 h-4 accent-primary"
                            />
                            <span>{tx('Miễn 100% phí hủy (Ngoại lệ / Force Majeure)', 'Waive 100% fee (Force Majeure / VIP)')}</span>
                        </label>
                        {!waiveFee && (
                            <FormField
                                label={tx('Hoặc nhập phí phạt tùy chỉnh (VND)', 'Or custom penalty fee (VND)')}
                                error={fieldErrors.overrideFeeInput}
                            >
                                <FormInput
                                    type="number"
                                    min="0"
                                    max={paidAmount}
                                    value={overrideFeeInput}
                                    onChange={(e) => {
                                        setOverrideFeeInput(e.target.value);
                                        clearFieldError('overrideFeeInput');
                                    }}
                                    placeholder={String(basePenalty)}
                                />
                            </FormField>
                        )}
                        {(waiveFee || overrideFeeInput !== '') && (
                            <FormField
                                label={tx('Lý do điều chỉnh phí (bắt buộc lưu Audit)', 'Override reason (required)')}
                                required
                                error={fieldErrors.overrideReason}
                            >
                                <FormInput
                                    maxLength={500}
                                    value={overrideReason}
                                    onChange={(e) => {
                                        setOverrideReason(e.target.value);
                                        clearFieldError('overrideReason');
                                    }}
                                    placeholder={tx('VD: Khách nhập viện có giấy xác nhận...', 'e.g. Medical emergency verified...')}
                                />
                            </FormField>
                        )}
                    </div>
                )}

                {/* Resolution choice */}
                {effectiveRefund > 0 && (
                    <div className="flex flex-col gap-2">
                        <span className="font-label text-label-md text-on-surface">
                            {tx('Phương thức nhận tiền hoàn', 'Refund resolution')}
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setResolution('REFUND')}
                                className={`p-3 rounded-control border text-left transition-colors cursor-pointer ${
                                    resolution === 'REFUND'
                                        ? 'border-primary bg-primary-soft text-primary'
                                        : 'border-hairline bg-surface text-on-surface-muted hover:bg-canvas'
                                }`}
                            >
                                <div className="font-label text-label-md">{tx('Hoàn tiền ngân hàng', 'Bank refund')}</div>
                                <div className="text-[12px] opacity-85">{tx('1–3 ngày làm việc sau duyệt', '1–3 business days')}</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => setResolution('KEEP_CREDIT')}
                                className={`p-3 rounded-control border text-left transition-colors cursor-pointer ${
                                    resolution === 'KEEP_CREDIT'
                                        ? 'border-primary bg-primary-soft text-primary'
                                        : 'border-hairline bg-surface text-on-surface-muted hover:bg-canvas'
                                }`}
                            >
                                <div className="font-label text-label-md">{tx('Bảo lưu 100% Credit', 'Keep as Credit')}</div>
                                <div className="text-[12px] opacity-85">{tx('Giữ số dư cho lần đặt sau', 'Retain balance on booking')}</div>
                            </button>
                        </div>
                    </div>
                )}

                {needsBankDetails && (
                    <div className="bg-canvas border border-hairline rounded-card p-3.5 flex flex-col gap-3">
                        <div className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface">
                            <Bank size={16} weight="regular" className="text-primary" aria-hidden="true" />
                            <span>{tx('Tài khoản ngân hàng nhận hoàn tiền', 'Destination bank account')}</span>
                        </div>
                        <FormField label={tx('Ngân hàng', 'Bank name')} required error={fieldErrors.bankName}>
                            <FormInput
                                maxLength={100}
                                value={bankName}
                                onChange={(e) => {
                                    setBankName(e.target.value);
                                    clearFieldError('bankName');
                                }}
                                placeholder="VD: MB Bank, Vietcombank, Techcombank..."
                            />
                        </FormField>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <FormField label={tx('Số tài khoản', 'Account number')} required error={fieldErrors.bankAccountNo}>
                                <FormInput
                                    maxLength={30}
                                    value={bankAccountNo}
                                    onChange={(e) => {
                                        setBankAccountNo(e.target.value);
                                        clearFieldError('bankAccountNo');
                                    }}
                                    placeholder="0123456789"
                                />
                            </FormField>
                            <FormField label={tx('Tên chủ tài khoản', 'Account holder')} required error={fieldErrors.bankAccountName}>
                                <FormInput
                                    maxLength={100}
                                    value={bankAccountName}
                                    onChange={(e) => {
                                        setBankAccountName(e.target.value);
                                        clearFieldError('bankAccountName');
                                    }}
                                    placeholder="NGUYEN VAN A"
                                />
                            </FormField>
                        </div>
                    </div>
                )}

                <FormField label={tx('Lý do hủy đơn', 'Cancellation reason')} error={fieldErrors.reason}>
                    <FormInput
                        maxLength={500}
                        value={reason}
                        onChange={(e) => {
                            setReason(e.target.value);
                            clearFieldError('reason');
                        }}
                        placeholder={tx('VD: Thay đổi lịch trình công tác...', 'e.g. Travel plans changed...')}
                    />
                </FormField>

                {errorMsg && (
                    <div role="alert" className="bg-status-occupied-bg border border-status-occupied-dot/35 rounded-control p-3 flex items-start gap-2 text-[13px] text-status-occupied-text">
                        <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-status-occupied-dot" aria-hidden="true" />
                        <span>{errorMsg}</span>
                    </div>
                )}
            </form>
        </ModalShell>
    );
}
