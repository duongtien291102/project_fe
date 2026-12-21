import React from 'react';
import {
    CarProfile,
    FlowerLotus,
    ForkKnife,
    ShieldCheck,
} from '@phosphor-icons/react';
import { ADDON_PRICES } from '../../../models/BookingModel.js';
import { formatVND } from '../../../models/TransactionModel.js';
import { FormField, FormSelect } from '../../../components/ui/index.js';

export function BookingPriceSummary({
    breakfast,
    onBreakfastChange,
    pickup,
    onPickupChange,
    spa,
    onSpaChange,
    nights,
    depositPercent,
    onDepositPercentChange,
    isNoDeposit,
    isWalkIn,
    paymentMethod,
    onPaymentMethodChange,
    roomPriceTotal,
    addonTotal,
    grandTotal,
    depPct,
    depositNeeded,
    effectivePaymentMethod,
}) {
    const addonItems = [
        {
            key: 'breakfast',
            name: 'Buffet Sáng Michelin',
            checked: breakfast,
            onToggle: onBreakfastChange,
            icon: ForkKnife,
            subtitle: `Phục vụ theo số đêm lưu trú (${nights > 0 ? `${nights} đêm` : '0 đêm'})`,
            priceLabel: `+${formatVND(ADDON_PRICES['Buffet Sáng Michelin'])} / đêm`,
            lineTotal: breakfast ? ADDON_PRICES['Buffet Sáng Michelin'] * nights : null,
        },
        {
            key: 'pickup',
            name: 'Đưa Đón Sân Bay',
            checked: pickup,
            onToggle: onPickupChange,
            icon: CarProfile,
            subtitle: 'Xe riêng đón tiễn sân bay',
            priceLabel: `+${formatVND(ADDON_PRICES['Đưa Đón Sân Bay'])}`,
            lineTotal: null,
        },
        {
            key: 'spa',
            name: 'Lotus Spa',
            checked: spa,
            onToggle: onSpaChange,
            icon: FlowerLotus,
            subtitle: 'Liệu trình thư giãn toàn thân',
            priceLabel: `+${formatVND(ADDON_PRICES['Lotus Spa'])}`,
            lineTotal: null,
        },
    ];

    return (
        <>
            {/* Add-on Services */}
            <div className="flex flex-col gap-2.5">
                <span className="font-label text-label-md text-on-surface">
                    Dịch vụ gia tăng 5 sao
                </span>
                <div className="flex flex-col gap-2">
                    {addonItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <label
                                key={item.key}
                                className={[
                                    'flex items-center justify-between gap-3 p-3.5 rounded-control border cursor-pointer transition-colors duration-150',
                                    item.checked
                                        ? 'border-primary bg-primary-soft/45'
                                        : 'border-hairline bg-surface hover:bg-canvas',
                                ].join(' ')}
                            >
                                <span className="flex items-start gap-3 min-w-0">
                                    <input
                                        type="checkbox"
                                        checked={item.checked}
                                        onChange={(e) => item.onToggle(e.target.checked)}
                                        className="mt-0.5 w-4 h-4 rounded border-hairline text-primary focus:ring-primary accent-[#0F5132] cursor-pointer shrink-0"
                                    />
                                    <span className="min-w-0 flex flex-col">
                                        <span className="font-body text-body-sm font-medium text-on-surface flex items-center gap-1.5">
                                            <Icon
                                                size={16}
                                                weight="regular"
                                                className={
                                                    item.checked
                                                        ? 'text-primary shrink-0'
                                                        : 'text-on-surface-muted shrink-0'
                                                }
                                                aria-hidden="true"
                                            />
                                            <span>{item.name}</span>
                                        </span>
                                        <span className="font-body text-[12px] leading-[16px] text-on-surface-subtle mt-0.5">
                                            {item.subtitle}
                                        </span>
                                    </span>
                                </span>
                                <span className="text-right shrink-0 flex flex-col items-end">
                                    <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                        {item.priceLabel}
                                    </span>
                                    {item.lineTotal != null && nights > 1 && (
                                        <span className="font-mono text-mono-xs text-primary tabular-nums">
                                            {formatVND(item.lineTotal)}
                                        </span>
                                    )}
                                </span>
                            </label>
                        );
                    })}
                </div>
            </div>

            {/* Deposit & Payment Method */}
            <div className="flex flex-col gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Mức đặt cọc">
                        <FormSelect
                            value={depositPercent}
                            onChange={(e) => onDepositPercentChange(e.target.value)}
                        >
                            <option value="50">Đặt cọc 50% (Đảm bảo giữ phòng 5 sao)</option>
                            <option value="100">Thanh toán toàn bộ 100% (Thanh toán trước)</option>
                            <option value="0">Không đặt cọc – Thanh toán khi trả phòng (0%)</option>
                        </FormSelect>
                    </FormField>

                    {isNoDeposit ? (
                        <FormField label="Phương thức thanh toán">
                            <div className="bg-surface-recessed border border-hairline rounded-control px-3.5 py-2.5 text-body-sm text-on-surface-muted">
                                {isWalkIn
                                    ? 'Chưa thu cọc (Thanh toán khi trả phòng)'
                                    : 'Thanh toán tại khách sạn khi trả phòng'}
                            </div>
                        </FormField>
                    ) : !isWalkIn ? (
                        <FormField
                            label="Phương thức thanh toán cọc"
                            helperText="Hỗ trợ chuyển khoản tức thì 24/7, tự động xác nhận giữ phòng"
                        >
                            <FormSelect
                                value="VietQR"
                                onChange={(e) => {
                                    if (e.target.value === 'VietQR') {
                                        onPaymentMethodChange('VietQR');
                                    }
                                }}
                            >
                                <option value="VietQR">Chuyển khoản VietQR NAPAS 24/7</option>
                            </FormSelect>
                        </FormField>
                    ) : (
                        <FormField label="Phương thức thanh toán cọc">
                            <FormSelect
                                value={paymentMethod}
                                onChange={(e) => onPaymentMethodChange(e.target.value)}
                            >
                                <option value="VietQR">Chuyển khoản VietQR NAPAS 24/7</option>
                                <option value="Thẻ tín dụng">Thẻ quốc tế (Visa / Mastercard)</option>
                                <option value="Tiền mặt">Tiền mặt tại quầy lễ tân</option>
                            </FormSelect>
                        </FormField>
                    )}
                </div>

                {!isWalkIn && isNoDeposit && (
                    <div
                        role="note"
                        className="bg-status-info-bg/70 border border-status-info-dot/25 rounded-control p-3.5 flex items-start gap-2.5 text-[13px] leading-[19px] text-on-surface"
                    >
                        <ShieldCheck size={18} weight="fill" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                            Thanh toán 0 ₫ hôm nay. Quý khách thanh toán toàn bộ bằng Tiền mặt, Thẻ POS hoặc VietQR khi trả phòng. Lưu ý: Đơn không cọc được giữ phòng đến 18:00 ngày nhận phòng.
                        </span>
                    </div>
                )}
            </div>

            {/* Real-time Price Breakdown & Deposit Highlight */}
            <div className="flex flex-col gap-3">
                <div className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">Thời gian lưu trú</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                            {nights > 0 ? `${nights} đêm` : '0 đêm'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">Tiền phòng gốc</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                            {formatVND(roomPriceTotal)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">Phí dịch vụ gia tăng</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                            {formatVND(addonTotal)}
                        </span>
                    </div>
                    <div className="border-t border-hairline pt-2.5 mt-1 flex items-center justify-between">
                        <span className="font-label text-label-md text-on-surface">
                            Tổng giá trị đơn phòng
                        </span>
                        <span className="font-mono text-[16px] leading-[22px] font-semibold text-on-surface tabular-nums">
                            {formatVND(grandTotal)}
                        </span>
                    </div>
                </div>

                <div className="bg-primary-soft border border-primary-border rounded-control p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        <p className="font-label text-label-md text-on-primary-soft">
                            {isNoDeposit || depPct === 100
                                ? 'Số tiền cần thanh toán ngay'
                                : 'Số tiền cần đặt cọc ngay'}
                        </p>
                        <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-0.5">
                            {isNoDeposit
                                ? `Không đặt cọc · Thanh toán ${formatVND(grandTotal)} khi trả phòng`
                                : depPct === 100
                                    ? `Thanh toán trước 100% · ${effectivePaymentMethod}`
                                    : `Mức cọc ${depPct}% · ${effectivePaymentMethod}`}
                        </p>
                    </div>
                    <span className="font-mono text-title-md text-primary font-semibold tabular-nums shrink-0">
                        {formatVND(isNoDeposit ? 0 : depositNeeded)}
                    </span>
                </div>
            </div>
        </>
    );
}
