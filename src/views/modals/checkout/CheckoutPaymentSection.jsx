import React from 'react';
import {
    Bank,
    CheckCircle,
    CreditCard,
    Money,
    QrCode,
} from '@phosphor-icons/react';
import { HOTEL_BANK_CONFIG, formatVND } from '../../../models/TransactionModel.js';
import { MAX_TX_AMOUNT_VND } from '../../../utils/validationUtils.js';
import { FormField, FormInput } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export const PAYMENT_METHODS = [
    {
        id: 'VietQR',
        label: 'VietQR',
        desc: 'Chuyển khoản NAPAS 24/7',
        icon: QrCode,
    },
    {
        id: 'Tiền mặt',
        label: 'Tiền mặt',
        desc: 'Thu trực tiếp tại quầy',
        icon: Money,
    },
    {
        id: 'Thẻ tín dụng',
        label: 'Thẻ tín dụng',
        desc: 'Quẹt thẻ POS Visa / Master',
        icon: CreditCard,
    },
];

export function CheckoutPaymentSection({
    isFullyPaid,
    method,
    onSelectMethod,
    remaining,
    cashGiven,
    onCashGivenChange,
    parsedCashGiven,
    change,
    hasCashShortfall,
    cashErrorMessage = '',
    qrUrl,
    qrContent,
    qrLoadError,
    onQrError,
    bookingId,
}) {
    const { tx } = useI18n();
    const localizedMethods = [
        { id: 'VietQR', label: 'VietQR', desc: tx('Chuyển khoản NAPAS 24/7', 'NAPAS 24/7 Transfer'), icon: QrCode },
        { id: 'Tiền mặt', label: tx('Tiền mặt', 'Cash'), desc: tx('Thu trực tiếp tại quầy', 'Collect at front desk'), icon: Money },
        { id: 'Thẻ tín dụng', label: tx('Thẻ tín dụng', 'Credit Card'), desc: tx('Quẹt thẻ POS Visa / Master', 'POS swipe Visa / Master'), icon: CreditCard },
    ];

    if (isFullyPaid) {
        return (
            <section
                aria-label={tx('Trạng thái thanh toán', 'Payment status')}
                className="no-print bg-[#ECFDF5] border border-[#0F5132]/25 text-[#0F5132] rounded-card p-5 flex items-start gap-3.5"
            >
                <CheckCircle
                    size={24}
                    weight="fill"
                    className="text-[#0F5132] shrink-0 mt-0.5"
                    aria-hidden="true"
                />
                <div className="min-w-0">
                    <h4 className="font-label text-label-md font-semibold">
                        {tx('Đã thanh toán đủ 100% chi phí lưu trú', '100% Paid in Full')}
                    </h4>
                    <p className="font-body text-body-sm text-[#0F5132]/85 mt-1">
                        {tx(
                            'Không còn số tiền cần thu thêm. Lễ tân có thể in hóa đơn quyết toán và hoàn tất trả phòng ngay.',
                            'No remaining balance is due. You may print the invoice and complete check-out now.'
                        )}
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section
            aria-label={tx('Phương thức thanh toán số tiền còn lại', 'Balance payment method')}
            className="no-print bg-surface border border-hairline rounded-card p-5 flex flex-col gap-4"
        >
            <h4 className="font-label text-label-md font-semibold text-on-surface">
                {tx('Phương thức thanh toán số tiền còn lại', 'Payment method for remaining balance')}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {localizedMethods.map((item) => {
                    const Icon = item.icon;
                    const isSelected = method === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSelectMethod(item.id)}
                            className={[
                                'min-h-[76px] p-3.5 rounded-control border text-left flex items-start gap-3 transition-colors duration-150 cursor-pointer',
                                isSelected
                                    ? 'border-[#0F5132] bg-[#ECFDF5] text-[#0F5132] ring-1 ring-[#0F5132]/20'
                                    : 'border-hairline bg-surface text-on-surface hover:bg-canvas',
                            ].join(' ')}
                        >
                            <Icon
                                size={20}
                                weight={isSelected ? 'fill' : 'regular'}
                                className={
                                    isSelected
                                        ? 'text-[#0F5132] shrink-0 mt-0.5'
                                        : 'text-on-surface-muted shrink-0 mt-0.5'
                                }
                                aria-hidden="true"
                            />
                            <div className="min-w-0">
                                <div className="font-label text-label-md font-semibold">
                                    {item.label}
                                </div>
                                <div
                                    className={`font-body text-[12px] mt-0.5 ${
                                        isSelected
                                            ? 'text-[#0F5132]/80'
                                            : 'text-on-surface-subtle'
                                    }`}
                                >
                                    {item.desc}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>

            {method === 'Tiền mặt' && (
                <div className="bg-canvas border border-hairline rounded-control p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <FormField
                        label={tx('Tiền khách đưa (VNĐ)', 'Cash received (VND)')}
                        mono
                        required
                        error={
                            cashErrorMessage ||
                            (hasCashShortfall
                                ? tx(
                                      `Còn thiếu ${formatVND(remaining - parsedCashGiven)}`,
                                      `Short by ${formatVND(remaining - parsedCashGiven)}`
                                  )
                                : undefined)
                        }
                    >
                        <FormInput
                            type="number"
                            mono
                            min="0"
                            max={MAX_TX_AMOUNT_VND}
                            step="10000"
                            placeholder={String(remaining)}
                            value={cashGiven}
                            onChange={(e) => onCashGivenChange(e.target.value)}
                        />
                    </FormField>

                    <div className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface-muted">
                            {tx('Tiền thối lại cho khách', 'Change due to guest')}
                        </span>
                        <div className="min-h-[44px] rounded-control bg-surface border border-hairline px-3.5 flex items-center justify-between">
                            <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                {tx('Tiền thừa', 'Change')}
                            </span>
                            <span className="font-mono text-title-md font-semibold text-primary tabular-nums">
                                {formatVND(change)}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {method === 'VietQR' && (
                <div className="bg-canvas border border-hairline rounded-control p-4 flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-40 h-40 shrink-0 rounded-control bg-surface border border-hairline p-2 flex items-center justify-center overflow-hidden">
                        {qrLoadError || !qrUrl ? (
                            <div className="flex flex-col items-center justify-center gap-1.5 text-center text-on-surface-muted p-2">
                                <QrCode size={36} weight="regular" aria-hidden="true" />
                                <span className="font-mono text-[11px] leading-tight">
                                    {tx('Không tải được mã QR', 'Could not load QR')}
                                </span>
                            </div>
                        ) : (
                            <img
                                src={qrUrl}
                                alt={`VietQR ${bookingId || 'BILL'}`}
                                onError={onQrError}
                                className="w-full h-full object-contain"
                            />
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5 text-center sm:text-left min-w-0 flex-1">
                        <p className="font-body text-body-sm text-on-surface-muted">
                            {tx(
                                'Khách quét mã VietQR để thanh toán đúng số tiền còn lại:',
                                'Ask the guest to scan VietQR for the exact remaining balance:'
                            )}
                        </p>
                        <div className="font-mono text-title-md font-semibold text-primary tabular-nums">
                            {formatVND(remaining)}
                        </div>
                        <div className="font-mono text-mono-xs text-on-surface">
                            {tx('Nội dung CK:', 'Reference:')} {qrContent}
                        </div>
                        <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 font-mono text-mono-xs text-on-surface-subtle mt-0.5">
                            <Bank size={14} weight="regular" aria-hidden="true" />
                            <span>
                                MB Bank · {tx('STK', 'Acct')} {HOTEL_BANK_CONFIG.accountNo} ·{' '}
                                {HOTEL_BANK_CONFIG.accountName}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {method === 'Thẻ tín dụng' && (
                <div className="bg-canvas border border-hairline rounded-control p-3.5 flex items-center gap-2.5 font-body text-body-sm text-on-surface-muted">
                    <CreditCard
                        size={18}
                        weight="regular"
                        className="text-primary shrink-0"
                        aria-hidden="true"
                    />
                    <span>
                        {tx('Thực hiện quẹt thẻ POS với số tiền ', 'Process POS card charge for ')}
                        <strong className="font-mono text-on-surface tabular-nums">
                            {formatVND(remaining)}
                        </strong>{' '}
                        {tx('rồi nhấn xác nhận hoàn tất.', 'then click confirm to finish check-out.')}
                    </span>
                </div>
            )}
        </section>
    );
}
