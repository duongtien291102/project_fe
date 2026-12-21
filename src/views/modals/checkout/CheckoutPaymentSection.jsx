import React from 'react';
import {
    Bank,
    CheckCircle,
    CreditCard,
    Money,
    QrCode,
} from '@phosphor-icons/react';
import { HOTEL_BANK_CONFIG, formatVND } from '../../../models/TransactionModel.js';
import { FormField, FormInput } from '../../../components/ui/index.js';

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
    qrUrl,
    qrContent,
    qrLoadError,
    onQrError,
    bookingId,
}) {
    if (isFullyPaid) {
        return (
            <section
                aria-label="Trạng thái thanh toán"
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
                        Đã thanh toán đủ 100% chi phí lưu trú
                    </h4>
                    <p className="font-body text-body-sm text-[#0F5132]/85 mt-1">
                        Không còn số tiền cần thu thêm. Lễ tân có thể in hóa đơn quyết toán và hoàn tất trả phòng ngay.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section
            aria-label="Phương thức thanh toán số tiền còn lại"
            className="no-print bg-surface border border-hairline rounded-card p-5 flex flex-col gap-4"
        >
            <h4 className="font-label text-label-md font-semibold text-on-surface">
                Phương thức thanh toán số tiền còn lại
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PAYMENT_METHODS.map((item) => {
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
                        label="Tiền khách đưa (VNĐ)"
                        mono
                        error={
                            hasCashShortfall
                                ? `Còn thiếu ${formatVND(remaining - parsedCashGiven)}`
                                : undefined
                        }
                    >
                        <FormInput
                            type="number"
                            mono
                            min="0"
                            step="10000"
                            placeholder={String(remaining)}
                            value={cashGiven}
                            onChange={(e) => onCashGivenChange(e.target.value)}
                        />
                    </FormField>

                    <div className="flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-on-surface-muted">
                            Tiền thối lại cho khách
                        </span>
                        <div className="min-h-[44px] rounded-control bg-surface border border-hairline px-3.5 flex items-center justify-between">
                            <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                Tiền thừa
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
                                    Không tải được mã QR
                                </span>
                            </div>
                        ) : (
                            <img
                                src={qrUrl}
                                alt={`VietQR quyết toán ${bookingId || 'BILL'}`}
                                onError={onQrError}
                                className="w-full h-full object-contain"
                            />
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5 text-center sm:text-left min-w-0 flex-1">
                        <p className="font-body text-body-sm text-on-surface-muted">
                            Khách quét mã VietQR để thanh toán đúng số tiền còn lại:
                        </p>
                        <div className="font-mono text-title-md font-semibold text-primary tabular-nums">
                            {formatVND(remaining)}
                        </div>
                        <div className="font-mono text-mono-xs text-on-surface">
                            Nội dung CK: {qrContent}
                        </div>
                        <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 font-mono text-mono-xs text-on-surface-subtle mt-0.5">
                            <Bank size={14} weight="regular" aria-hidden="true" />
                            <span>
                                MB Bank · STK {HOTEL_BANK_CONFIG.accountNo} ·{' '}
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
                        Thực hiện quẹt thẻ POS với số tiền{' '}
                        <strong className="font-mono text-on-surface tabular-nums">
                            {formatVND(remaining)}
                        </strong>{' '}
                        rồi nhấn xác nhận hoàn tất.
                    </span>
                </div>
            )}
        </section>
    );
}
