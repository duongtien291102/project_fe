import React from 'react';
import {
    CarProfile,
    FlowerLotus,
    ForkKnife,
    ShieldCheck,
} from '@phosphor-icons/react';
import { ADDON_PRICES } from '../../../models/BookingModel.js';
import { formatVND } from '../../../models/TransactionModel.js';
import { getLoyaltyTierMeta } from '../../../utils/loyaltyUtils.js';
import { FormField, FormSelect } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { translateAddonName, translatePaymentMethod } from '../../../i18n/domainTranslations.js';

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
    loyaltyTier = 'NEW',
    loyaltyDiscountPercent = 0,
    loyaltyDiscountAmount = 0,
    addonTotal,
    grandTotal,
    depPct,
    depositNeeded,
    effectivePaymentMethod,
}) {
    const { locale, tx } = useI18n();
    const tierMeta = getLoyaltyTierMeta(loyaltyTier, locale);
    const addonItems = [
        {
            key: 'breakfast',
            name: translateAddonName('Buffet Sáng Michelin', locale),
            checked: breakfast,
            onToggle: onBreakfastChange,
            icon: ForkKnife,
            subtitle: tx(
                `Phục vụ theo số đêm lưu trú (${nights > 0 ? `${nights} đêm` : '0 đêm'})`,
                `Served per stay night (${nights > 0 ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : '0 nights'})`
            ),
            priceLabel: `+${formatVND(ADDON_PRICES['Buffet Sáng Michelin'])} / ${tx('đêm', 'night')}`,
            lineTotal: breakfast ? ADDON_PRICES['Buffet Sáng Michelin'] * nights : null,
        },
        {
            key: 'pickup',
            name: translateAddonName('Đưa Đón Sân Bay', locale),
            checked: pickup,
            onToggle: onPickupChange,
            icon: CarProfile,
            subtitle: tx('Xe riêng đón tiễn sân bay', 'Private airport pickup & drop-off'),
            priceLabel: `+${formatVND(ADDON_PRICES['Đưa Đón Sân Bay'])}`,
            lineTotal: null,
        },
        {
            key: 'spa',
            name: translateAddonName('Lotus Spa', locale),
            checked: spa,
            onToggle: onSpaChange,
            icon: FlowerLotus,
            subtitle: tx('Liệu trình thư giãn toàn thân', 'Full-body relaxation therapy'),
            priceLabel: `+${formatVND(ADDON_PRICES['Lotus Spa'])}`,
            lineTotal: null,
        },
    ];

    return (
        <>
            {/* Add-on Services */}
            <div className="flex flex-col gap-2.5">
                <span className="font-label text-label-md text-on-surface">
                    {tx('Dịch vụ gia tăng 5 sao', 'Optional 5-star add-ons')}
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
                    <FormField label={tx('Mức đặt cọc', 'Deposit plan')}>
                        <FormSelect
                            value={depositPercent}
                            onChange={(e) => onDepositPercentChange(e.target.value)}
                        >
                            <option value="50">{tx('Đặt cọc 50% (Đảm bảo giữ phòng 5 sao)', '50% Deposit (Guaranteed reservation)')}</option>
                            <option value="100">{tx('Thanh toán toàn bộ 100% (Thanh toán trước)', '100% Full Payment (Prepaid)')}</option>
                            <option value="0">{tx('Không đặt cọc – Thanh toán khi trả phòng (0%)', 'No Deposit – Pay at check-out (0%)')}</option>
                        </FormSelect>
                    </FormField>

                    {isNoDeposit ? (
                        <FormField label={tx('Phương thức thanh toán', 'Payment method')}>
                            <div className="bg-surface-recessed border border-hairline rounded-control px-3.5 py-2.5 text-body-sm text-on-surface-muted">
                                {isWalkIn
                                    ? tx('Chưa thu cọc (Thanh toán khi trả phòng)', 'No deposit collected (Pay at check-out)')
                                    : tx('Thanh toán tại khách sạn khi trả phòng', 'Pay at hotel upon check-out')}
                            </div>
                        </FormField>
                    ) : !isWalkIn ? (
                        <FormField
                            label={tx('Phương thức thanh toán cọc', 'Deposit payment method')}
                            helperText={tx(
                                'Hỗ trợ chuyển khoản tức thì 24/7, tự động xác nhận giữ phòng',
                                'Instant 24/7 transfer with automatic room hold'
                            )}
                        >
                            <FormSelect
                                value="VietQR"
                                onChange={(e) => {
                                    if (e.target.value === 'VietQR') {
                                        onPaymentMethodChange('VietQR');
                                    }
                                }}
                            >
                                <option value="VietQR">{tx('Chuyển khoản VietQR NAPAS 24/7', 'VietQR NAPAS 24/7 Transfer')}</option>
                            </FormSelect>
                        </FormField>
                    ) : (
                        <FormField label={tx('Phương thức thanh toán cọc', 'Deposit payment method')}>
                            <FormSelect
                                value={paymentMethod}
                                onChange={(e) => onPaymentMethodChange(e.target.value)}
                            >
                                <option value="VietQR">{tx('Chuyển khoản VietQR NAPAS 24/7', 'VietQR NAPAS 24/7 Transfer')}</option>
                                <option value="Thẻ tín dụng">{tx('Thẻ quốc tế (Visa / Mastercard)', 'Credit Card (Visa / Mastercard)')}</option>
                                <option value="Tiền mặt">{tx('Tiền mặt tại quầy lễ tân', 'Cash at front desk')}</option>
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
                            {tx(
                                'Thanh toán 0 ₫ hôm nay. Quý khách thanh toán toàn bộ bằng Tiền mặt, Thẻ POS hoặc VietQR khi trả phòng. Lưu ý: Đơn không cọc được giữ phòng đến 18:00 ngày nhận phòng.',
                                'Pay 0 ₫ today. Settle the full balance by Cash, POS Card, or VietQR at check-out. Note: Unpaid reservations are held until 18:00 on check-in day.'
                            )}
                        </span>
                    </div>
                )}
            </div>

            {/* Real-time Price Breakdown & Deposit Highlight */}
            <div className="flex flex-col gap-3">
                <div className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Thời gian lưu trú', 'Length of stay')}</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                            {nights > 0 ? `${nights} ${tx('đêm', nights === 1 ? 'night' : 'nights')}` : tx('0 đêm', '0 nights')}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Tiền phòng gốc', 'Room subtotal')}</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                            {formatVND(roomPriceTotal)}
                        </span>
                    </div>
                    {loyaltyDiscountAmount > 0 && (
                        <div className="flex items-center justify-between text-body-sm rounded-control bg-primary-soft/60 border border-primary-border/60 px-2.5 py-1.5">
                            <span className="text-primary font-medium">
                                {tx(`Ưu đãi thành viên ${tierMeta.label} (-${loyaltyDiscountPercent}%)`, `${tierMeta.label} discount (-${loyaltyDiscountPercent}%)`)}
                            </span>
                            <span className="font-mono text-mono-md font-semibold text-primary tabular-nums whitespace-nowrap">
                                {`- ${formatVND(loyaltyDiscountAmount)}`}
                            </span>
                        </div>
                    )}
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Phí dịch vụ gia tăng', 'Add-on services')}</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                            {formatVND(addonTotal)}
                        </span>
                    </div>
                    <div className="border-t border-hairline pt-2.5 mt-1 flex items-center justify-between">
                        <span className="font-label text-label-md text-on-surface">
                            {tx('Tổng giá trị đơn phòng', 'Total booking value')}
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
                                ? tx('Số tiền cần thanh toán ngay', 'Amount due today')
                                : tx('Số tiền cần đặt cọc ngay', 'Deposit due today')}
                        </p>
                        <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-0.5">
                            {isNoDeposit
                                ? tx(
                                      `Không đặt cọc · Thanh toán ${formatVND(grandTotal)} khi trả phòng`,
                                      `No deposit · Pay ${formatVND(grandTotal)} at check-out`
                                  )
                                : depPct === 100
                                    ? tx(
                                          `Thanh toán trước 100% · ${translatePaymentMethod(effectivePaymentMethod, locale)}`,
                                          `100% Prepaid · ${translatePaymentMethod(effectivePaymentMethod, locale)}`
                                      )
                                    : tx(
                                          `Mức cọc ${depPct}% · ${translatePaymentMethod(effectivePaymentMethod, locale)}`,
                                          `${depPct}% Deposit · ${translatePaymentMethod(effectivePaymentMethod, locale)}`
                                      )}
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
