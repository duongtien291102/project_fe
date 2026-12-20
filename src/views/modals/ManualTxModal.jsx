import React, { useId, useState } from 'react';
import { Receipt } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
} from '../../components/ui/index.js';

export default function ManualTxModal({ isOpen = true, onClose, onCreateManualTx }) {
    const formId = useId();
    const [customer, setCustomer] = useState('');
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState('VietQR');
    const [reason, setReason] = useState('');
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const trimmedAmount = String(amount || '').trim();
    const parsedAmount = trimmedAmount ? Number(trimmedAmount) : Number.NaN;
    const isValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 && Number.isInteger(parsedAmount);

    const clearError = (field) => {
        if (!errors[field]) return;
        setErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        const nextErrors = {};

        if (!customer.trim()) {
            nextErrors.customer = 'Vui lòng nhập tên khách hàng.';
        }
        if (!isValidAmount) {
            nextErrors.amount = 'Vui lòng nhập số tiền thu nguyên dương hợp lệ lớn hơn 0.';
        }
        if (!reason.trim()) {
            nextErrors.reason = 'Vui lòng nhập lý do hoặc nội dung thu tiền.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        setIsSubmitting(true);
        try {
            await onCreateManualTx?.({
                customerName: customer.trim().toUpperCase(),
                amount: parsedAmount,
                method,
                reason: reason.trim(),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const footer = (
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <Button
                variant="secondary"
                size="md"
                onClick={onClose}
                disabled={isSubmitting}
                className="w-full sm:w-auto"
            >
                Hủy
            </Button>
            <Button
                type="submit"
                form={formId}
                variant="primary"
                size="md"
                loading={isSubmitting}
                leftIcon={<Receipt size={17} weight="regular" aria-hidden="true" />}
                className="w-full sm:w-auto"
            >
                Lưu giao dịch vào sổ quỹ
            </Button>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title="Ghi nhận thu tiền / đặt cọc trực tiếp"
            subtitle="SỔ QUỸ THU CHI · PHIẾU THU TẠI QUẦY"
            footer={footer}
        >
            <form
                id={formId}
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
            >
                <FormField
                    label="Tên khách hàng"
                    required
                    error={errors.customer}
                >
                    <FormInput
                        type="text"
                        data-autofocus="true"
                        placeholder="VD: Khách VIP Trịnh Thăng Bình"
                        value={customer}
                        onChange={(e) => {
                            setCustomer(e.target.value);
                            clearError('customer');
                        }}
                    />
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label="Số tiền thu (VNĐ)"
                        required
                        mono
                        error={errors.amount}
                        helperText={
                            isValidAmount ? (
                                <span>
                                    Hiển thị:{' '}
                                    <span className="whitespace-nowrap font-mono tabular-nums">
                                        {formatVND(parsedAmount)}
                                    </span>
                                </span>
                            ) : undefined
                        }
                    >
                        <FormInput
                            type="number"
                            mono
                            min="1"
                            step="50000"
                            placeholder="VD: 1500000"
                            value={amount}
                            onChange={(e) => {
                                setAmount(e.target.value);
                                clearError('amount');
                            }}
                        />
                    </FormField>

                    <FormField label="Hình thức thanh toán" required>
                        <FormSelect
                            value={method}
                            onChange={(e) => setMethod(e.target.value)}
                        >
                            <option value="VietQR">Chuyển khoản VietQR</option>
                            <option value="Tiền mặt">Tiền mặt tại quầy</option>
                            <option value="Thẻ tín dụng">Thẻ POS / Tín dụng</option>
                        </FormSelect>
                    </FormField>
                </div>

                <FormField
                    label="Lý do / Nội dung thu"
                    required
                    error={errors.reason}
                >
                    <FormInput
                        type="text"
                        placeholder="VD: Đặt cọc phòng 301 / Phụ thu buffet"
                        value={reason}
                        onChange={(e) => {
                            setReason(e.target.value);
                            clearError('reason');
                        }}
                    />
                </FormField>
            </form>
        </ModalShell>
    );
}
