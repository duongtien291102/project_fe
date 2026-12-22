import React, { useId, useMemo, useRef, useState } from 'react';
import { Receipt } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import {
    MAX_TX_AMOUNT_VND,
    validateHumanName,
    validateVndAmount,
    focusFirstInvalidField,
} from '../../utils/validationUtils.js';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
} from '../../components/ui/index.js';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { translateStatus } from '../../i18n/domainTranslations.js';

const BOOKING_STATUS_ORDER = {
    'Đã check-in': 0,
    'Chờ check-in': 1,
    'Chờ xác nhận thanh toán': 2,
    'Đang giữ chỗ': 3,
    'Đã hoàn thành': 4,
};

export default function ManualTxModal({
    isOpen = true,
    bookings = [],
    onClose,
    onCreateManualTx,
}) {
    const { locale, tx } = useI18n();
    const formId = useId();
    const formRef = useRef(null);
    const [customer, setCustomer] = useState('');
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState('VietQR');
    const [category, setCategory] = useState('SERVICE');
    const [bookingId, setBookingId] = useState('THU-LE');
    const [reason, setReason] = useState('');
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const selectableBookings = useMemo(() => {
        return (Array.isArray(bookings) ? bookings : [])
            .filter(
                (b) =>
                    b &&
                    b.id &&
                    b.status !== 'Đã hủy' &&
                    b.status !== 'Hết hạn giữ chỗ'
            )
            .slice()
            .sort((a, b) => {
                const orderA = BOOKING_STATUS_ORDER[a.status] ?? 9;
                const orderB = BOOKING_STATUS_ORDER[b.status] ?? 9;
                if (orderA !== orderB) return orderA - orderB;
                return String(b.id).localeCompare(String(a.id));
            });
    }, [bookings]);

    const trimmedAmount = String(amount || '').trim();
    const parsedAmount = /^\d+$/.test(trimmedAmount) ? Number(trimmedAmount) : Number.NaN;
    const isValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 && parsedAmount <= MAX_TX_AMOUNT_VND && Number.isInteger(parsedAmount);

    const clearError = (field) => {
        if (!errors[field]) return;
        setErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const handleBookingChange = (nextBookingId) => {
        const previousBooking = selectableBookings.find((b) => String(b.id) === String(bookingId));
        setBookingId(nextBookingId);
        if (nextBookingId && nextBookingId !== 'THU-LE') {
            const matched = selectableBookings.find((b) => String(b.id) === String(nextBookingId));
            if (matched?.customerName) {
                const currentTrimmed = customer.trim().toUpperCase();
                const prevName = previousBooking?.customerName ? String(previousBooking.customerName).trim().toUpperCase() : '';
                if (!currentTrimmed || (prevName && currentTrimmed === prevName)) {
                    setCustomer(matched.customerName);
                    clearError('customer');
                }
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        const nextErrors = {};
        const customerErr = validateHumanName(customer, {
            required: true,
            min: 2,
            max: 120,
            labelVi: 'tên khách hàng',
            labelEn: 'guest name',
        });
        if (customerErr) nextErrors.customer = customerErr;
        const amountErr = validateVndAmount(trimmedAmount, {
            required: true,
            min: 1,
            max: MAX_TX_AMOUNT_VND,
            labelVi: 'số tiền thu',
            labelEn: 'amount',
        });
        if (amountErr) nextErrors.amount = amountErr;
        const trimmedReason = reason.trim();
        if (!trimmedReason) {
            nextErrors.reason = tx('Vui lòng nhập lý do hoặc nội dung thu tiền.', 'Please enter a reason or description.');
        } else if (trimmedReason.length < 3 || trimmedReason.length > 300) {
            nextErrors.reason = tx('Nội dung thu tiền phải từ 3 đến 300 ký tự.', 'Description must be between 3 and 300 characters.');
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            focusFirstInvalidField(formRef.current);
            return;
        }

        setIsSubmitting(true);
        try {
            await onCreateManualTx?.({
                customerName: customer.trim().toUpperCase(),
                amount: parsedAmount,
                method,
                category,
                bookingId: bookingId || 'THU-LE',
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
                {tx('Hủy', 'Cancel')}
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
                {tx('Lưu giao dịch vào sổ quỹ', 'Save transaction to ledger')}
            </Button>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={tx('Ghi nhận thu tiền / đặt cọc trực tiếp', 'Record Direct Payment / Deposit')}
            subtitle={tx('SỔ QUỸ THU CHI · PHIẾU THU TẠI QUẦY', 'FINANCIAL LEDGER · FRONT DESK RECEIPT')}
            footer={footer}
        >
            <form
                ref={formRef}
                id={formId}
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label={tx('Phân loại doanh thu', 'Revenue category')} required>
                        <FormSelect
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                        >
                            <option value="SERVICE">{tx('Dịch vụ / Minibar', 'Service / Minibar')}</option>
                            <option value="ROOM">{tx('Tiền phòng / Phụ thu', 'Room charge / Surcharge')}</option>
                        </FormSelect>
                    </FormField>

                    <FormField
                        label={tx('Liên kết đơn đặt phòng (tùy chọn)', 'Link booking (optional)')}
                        helperText={
                            bookingId === 'THU-LE'
                                ? tx('Mặc định ghi nhận là giao dịch thu lẻ (THU-LE).', 'Defaults to a standalone walk-in receipt (THU-LE).')
                                : category === 'SERVICE'
                                    ? tx('Ghi nhận doanh thu dịch vụ gắn với đơn (không trừ tiền phòng còn lại).', 'Records service revenue linked to the booking (does not deduct remaining room balance).')
                                    : tx('Ghi nhận tiền phòng/phụ thu liên kết với đơn.', 'Records room payment or surcharge linked to the booking.')
                        }
                    >
                        <FormSelect
                            value={bookingId}
                            onChange={(e) => handleBookingChange(e.target.value)}
                        >
                            <option value="THU-LE">{tx('Thu lẻ — Không liên kết đơn (THU-LE)', 'Standalone — No linked booking (THU-LE)')}</option>
                            {selectableBookings.map((b) => (
                                <option key={b.id} value={b.id}>
                                    {`${b.id} · ${tx('Phòng {room}', 'Room {room}', { room: b.roomId })} — ${b.customerName} (${translateStatus(b.status, locale)})`}
                                </option>
                            ))}
                        </FormSelect>
                    </FormField>
                </div>

                <FormField
                    label={tx('Tên khách hàng', 'Guest name')}
                    required
                    error={errors.customer}
                >
                    <FormInput
                        type="text"
                        maxLength={120}
                        data-autofocus="true"
                        placeholder={tx('VD: Khách VIP Trịnh Thăng Bình', 'e.g. Alex Nguyen')}
                        value={customer}
                        onChange={(e) => {
                            setCustomer(e.target.value);
                            clearError('customer');
                        }}
                    />
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label={tx('Số tiền thu (VNĐ)', 'Amount (VND)')}
                        required
                        mono
                        error={errors.amount}
                        helperText={
                            isValidAmount ? (
                                <span>
                                    {tx('Hiển thị:', 'Display:')}{' '}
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
                            max={MAX_TX_AMOUNT_VND}
                            step="50000"
                            placeholder={tx('VD: 1500000', 'e.g. 1500000')}
                            value={amount}
                            onChange={(e) => {
                                setAmount(e.target.value);
                                clearError('amount');
                            }}
                        />
                    </FormField>

                    <FormField label={tx('Hình thức thanh toán', 'Payment method')} required>
                        <FormSelect
                            value={method}
                            onChange={(e) => setMethod(e.target.value)}
                        >
                            <option value="VietQR">{tx('Chuyển khoản VietQR', 'VietQR Bank Transfer')}</option>
                            <option value="Tiền mặt">{tx('Tiền mặt tại quầy', 'Cash at Front Desk')}</option>
                            <option value="Thẻ tín dụng">{tx('Thẻ POS / Tín dụng', 'POS / Credit Card')}</option>
                        </FormSelect>
                    </FormField>
                </div>

                <FormField
                    label={tx('Lý do / Nội dung thu', 'Reason / Description')}
                    required
                    error={errors.reason}
                >
                    <FormInput
                        type="text"
                        maxLength={300}
                        placeholder={
                            category === 'SERVICE'
                                ? tx('VD: Minibar nước uống, giặt ủi, Spa...', 'e.g. Minibar drinks, laundry, Spa...')
                                : tx('VD: Đặt cọc phòng 301 / Phụ thu nhận phòng sớm', 'e.g. Room 301 deposit / Early check-in fee')
                        }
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
