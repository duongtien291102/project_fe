import React, { useRef, useState } from 'react';
import { UserMinus, WarningCircle } from '@phosphor-icons/react';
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
} from '../../components/ui/index.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function NoShowModal({
    isOpen = true,
    booking,
    canOverrideFee = false,
    onClose,
    onConfirmNoShow,
}) {
    const { tx } = useI18n();
    const formRef = useRef(null);
    const [note, setNote] = useState('');
    const [waiveFee, setWaiveFee] = useState(false);
    const [overrideFeeInput, setOverrideFeeInput] = useState('');
    const [overrideReason, setOverrideReason] = useState('');
    const [bankName, setBankName] = useState('');
    const [bankAccountNo, setBankAccountNo] = useState('');
    const [bankAccountName, setBankAccountName] = useState('');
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

    if (!booking) return null;

    const paidAmount = Math.max(0, Number(booking.paidAmount) || 0);
    const nights = Math.max(1, Number(booking.nights) || 1);
    const total = Math.max(0, Number(booking.totalAmount) || 0);
    const estFirstNight = nights > 0 ? Math.round(total / nights) : total;
    const basePenalty = paidAmount <= 0 ? 0 : Math.min(paidAmount, estFirstNight);
    const effectivePenalty = canOverrideFee
        ? waiveFee
            ? 0
            : overrideFeeInput !== '' && Number.isFinite(Number(overrideFeeInput))
                ? Math.min(paidAmount, Math.max(0, Number(overrideFeeInput)))
                : basePenalty
        : basePenalty;
    const estRefund = Math.max(0, paidAmount - effectivePenalty);
    const isGuaranteed = booking.guaranteeType === 'GUARANTEED' || paidAmount > 0;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        setErrorMsg('');
        const nextErrors = {};
        const hasOverride = canOverrideFee && (waiveFee || overrideFeeInput !== '');
        if (canOverrideFee && !waiveFee && overrideFeeInput !== '') {
            const feeErr = validateVndAmount(overrideFeeInput, {
                required: true,
                allowZero: true,
                min: 0,
                max: Math.max(0, Math.round(paidAmount)),
                labelVi: 'phí giữ lại tùy chỉnh',
                labelEn: 'custom retained fee',
            });
            if (feeErr) nextErrors.overrideFeeInput = feeErr;
        }
        if (hasOverride) {
            const trimmedOverride = overrideReason.trim();
            if (!trimmedOverride) {
                nextErrors.overrideReason = tx('Vui lòng nhập lý do điều chỉnh phí No-Show.', 'Please enter a fee override reason.');
            } else if (trimmedOverride.length < 3 || trimmedOverride.length > 500) {
                nextErrors.overrideReason = tx('Lý do điều chỉnh phí phải từ 3 đến 500 ký tự.', 'Override reason must be between 3 and 500 characters.');
            }
        }
        if (estRefund > 0) {
            Object.assign(
                nextErrors,
                validateBankDetails(
                    { bankName, bankAccountNo, bankAccountName },
                    { required: false, requireAllIfAny: true }
                )
            );
        }
        if (note.trim().length > 500) {
            nextErrors.note = tx('Ghi chú liên hệ tối đa 500 ký tự.', 'Note must be at most 500 characters.');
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
                note: note.trim() || undefined,
                bankName: estRefund > 0 ? bankName.trim() || undefined : undefined,
                bankAccountNo: estRefund > 0 ? bankAccountNo.trim() || undefined : undefined,
                bankAccountName: estRefund > 0 ? bankAccountName.trim() || undefined : undefined,
                ...(hasOverride
                    ? {
                        waiveFee,
                        overrideFeeAmount: waiveFee ? 0 : Number(overrideFeeInput),
                        overrideReason: overrideReason.trim(),
                    }
                    : {}),
            };
            const res = await onConfirmNoShow?.(booking.id, payload);
            if (!res?.ok) {
                setErrorMsg(res?.message || tx('Không thể đánh dấu No-Show.', 'Failed to mark No-Show.'));
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={() => !isSubmitting && onClose?.()}
            size="md"
            title={tx('Đánh dấu khách không đến (No-Show)', 'Mark Guest as No-Show')}
            subtitle={`${tx('Đơn', 'Booking')} ${booking.id} · ${booking.customerName}`}
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={
                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5">
                    <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
                        {tx('Quay lại', 'Back')}
                    </Button>
                    <Button
                        type="submit"
                        form="markNoShowForm"
                        variant="danger"
                        loading={isSubmitting}
                        leftIcon={<UserMinus size={16} weight="bold" aria-hidden="true" />}
                    >
                        {tx('Xác nhận No-Show', 'Confirm No-Show')}
                    </Button>
                </div>
            }
        >
            <form ref={formRef} id="markNoShowForm" noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="bg-canvas border border-hairline rounded-card p-3.5 text-body-sm flex flex-col gap-1">
                    <p className="font-medium text-on-surface">
                        {tx('Phòng', 'Room')} {booking.roomId} · {formatDateVi(booking.checkIn)} → {formatDateVi(booking.checkOut)} ({nights} {tx('đêm', 'nights')})
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-muted">
                        {tx('Loại bảo đảm:', 'Guarantee:')}{' '}
                        <strong>{isGuaranteed ? tx('Có bảo đảm / Đã cọc (giữ tới 06:00 sáng hôm sau)', 'Guaranteed (held until 06:00 next day)') : tx('Không cọc (giữ tới 18:00 ngày check-in)', 'Non-guaranteed (held until 18:00)')}</strong>
                    </p>
                </div>

                <div className="bg-status-occupied-bg/50 border border-status-occupied-dot/30 rounded-card p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Đã thanh toán / cọc', 'Paid amount')}</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">{formatVND(paidAmount)}</span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Ước tính phí No-Show (1 đêm đầu)', 'Est. No-Show fee (1st night)')}</span>
                        <span className="font-mono text-mono-md font-semibold text-status-occupied-text tabular-nums">{formatVND(effectivePenalty)}</span>
                    </div>
                    <div className="border-t border-status-occupied-dot/20 pt-2 flex items-center justify-between">
                        <span className="font-label text-label-md text-on-surface">{tx('Phần dư chuyển hoàn tiền', 'Excess refundable')}</span>
                        <span className="font-mono text-[15px] font-semibold text-primary tabular-nums">{formatVND(estRefund)}</span>
                    </div>
                </div>

                {canOverrideFee && paidAmount > 0 && (
                    <div className="bg-status-pending-bg/40 border border-status-pending-dot/30 rounded-card p-3.5 flex flex-col gap-2.5">
                        <label className="inline-flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer">
                            <input type="checkbox" checked={waiveFee} onChange={(e) => setWaiveFee(e.target.checked)} className="w-4 h-4 accent-primary" />
                            <span>{tx('Miễn phí No-Show (hoàn 100%)', 'Waive No-Show fee (100% refund)')}</span>
                        </label>
                        {!waiveFee && (
                            <FormField
                                label={tx('Hoặc nhập phí giữ lại tùy chỉnh (VND)', 'Custom retained fee (VND)')}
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
                                label={tx('Lý do điều chỉnh phí', 'Override reason')}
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
                                />
                            </FormField>
                        )}
                    </div>
                )}

                {estRefund > 0 && (
                    <div className="bg-canvas border border-hairline rounded-card p-3 flex flex-col gap-2.5">
                        <span className="font-label text-label-md text-on-surface">
                            {tx('Thông tin hoàn tiền phần dư (có thể bổ sung sau khi duyệt)', 'Bank details for excess refund (optional now)')}
                        </span>
                        <FormField label={tx('Ngân hàng', 'Bank name')} error={fieldErrors.bankName}>
                            <FormInput
                                maxLength={100}
                                placeholder={tx('Ngân hàng', 'Bank name')}
                                value={bankName}
                                onChange={(e) => {
                                    setBankName(e.target.value);
                                    clearFieldError('bankName');
                                }}
                            />
                        </FormField>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <FormField label={tx('Số tài khoản', 'Account number')} error={fieldErrors.bankAccountNo}>
                                <FormInput
                                    maxLength={30}
                                    placeholder={tx('Số tài khoản', 'Account number')}
                                    value={bankAccountNo}
                                    onChange={(e) => {
                                        setBankAccountNo(e.target.value);
                                        clearFieldError('bankAccountNo');
                                    }}
                                />
                            </FormField>
                            <FormField label={tx('Chủ tài khoản', 'Account holder')} error={fieldErrors.bankAccountName}>
                                <FormInput
                                    maxLength={100}
                                    placeholder={tx('Chủ tài khoản', 'Account holder')}
                                    value={bankAccountName}
                                    onChange={(e) => {
                                        setBankAccountName(e.target.value);
                                        clearFieldError('bankAccountName');
                                    }}
                                />
                            </FormField>
                        </div>
                    </div>
                )}

                <FormField label={tx('Ghi chú liên hệ khách', 'Contact attempt note')} error={fieldErrors.note}>
                    <FormInput
                        maxLength={500}
                        value={note}
                        onChange={(e) => {
                            setNote(e.target.value);
                            clearFieldError('note');
                        }}
                        placeholder={tx('VD: Đã gọi 3 lần lúc 18:15, 19:00, 20:00 không nghe máy', 'e.g. Called 3 times with no answer')}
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
