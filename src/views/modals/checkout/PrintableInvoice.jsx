import React from 'react';
import { WarningCircle } from '@phosphor-icons/react';
import { ADDON_PRICES } from '../../../models/BookingModel.js';
import { formatVND } from '../../../models/TransactionModel.js';
import { formatDateVi } from '../../../utils/dateUtils.js';
import { getLoyaltyTierMeta } from '../../../utils/loyaltyUtils.js';
import { BrandMark } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { translateAddonName } from '../../../i18n/domainTranslations.js';

export function PrintableInvoice({
    room,
    booking,
    nights,
    roomTotal,
    minibar,
    grandTotal,
    depositPaid,
    depositLabel,
    pendingVietQrAmount,
    remaining,
    settlementDate,
}) {
    const { locale, tx } = useI18n();
    const loyaltyDiscountAmount = Math.max(0, Number(booking?.loyaltyDiscountAmount) || 0);
    const loyaltyDiscountPercent = Number(booking?.loyaltyDiscountPercent) || 0;
    const loyaltyTierMeta = getLoyaltyTierMeta(booking?.appliedLoyaltyTier, locale);
    return (
        <div
            id="printableInvoice"
            className="bg-surface border border-hairline rounded-card p-5 sm:p-6 flex flex-col gap-5"
        >
            {/* Invoice Header */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-hairline">
                <div className="flex items-center gap-3 min-w-0">
                    <BrandMark size="lg" decorative />
                    <div className="min-w-0">
                        <h3 className="font-headline text-[18px] sm:text-[20px] font-semibold tracking-wider text-on-surface uppercase">
                            GRAND HOTEL &amp; RESORTS
                        </h3>
                        <p className="font-body text-[13px] text-on-surface-muted mt-0.5">
                            {tx(
                                'Phiếu thanh toán kiêm bàn giao chìa khóa & quyết toán tiền cọc',
                                'Payment folio, key return & deposit settlement receipt'
                            )}
                        </p>
                    </div>
                </div>
                <div className="sm:text-right">
                    <div className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                        {tx('HÓA ĐƠN QUYẾT TOÁN', 'SETTLEMENT INVOICE')}
                    </div>
                    <div className="font-mono text-title-md font-semibold text-primary tabular-nums mt-0.5">
                        {booking ? booking.id : 'HD-BILL'}
                    </div>
                    <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5">
                        {tx('Ngày quyết toán:', 'Settlement date:')} {settlementDate}
                    </div>
                </div>
            </div>

            {/* Guest (CCCD) & Room Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-canvas border border-hairline rounded-control p-4">
                <div className="flex flex-col gap-1">
                    <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                        {tx('KHÁCH HÀNG (CCCD)', 'GUEST (ID)')}
                    </span>
                    <span className="font-headline text-[16px] font-semibold text-on-surface">
                        {booking?.customerName || room.currentGuest || tx('Khách Lưu Trú', 'Guest')}
                    </span>
                    <span className="font-mono text-mono-xs text-on-surface-muted tabular-nums">
                        {tx('SĐT:', 'Tel:')} {booking?.phone || '---'} · {tx('CCCD:', 'ID:')} {booking?.cccd || '---'}
                    </span>
                </div>

                <div className="flex flex-col gap-1 sm:text-right">
                    <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                        {tx('PHÒNG LƯU TRÚ', 'ROOM')}
                    </span>
                    <span className="font-mono text-[16px] font-semibold text-on-surface tabular-nums">
                        {tx('Phòng', 'Room')} {room.id}
                    </span>
                    <span className="font-body text-[13px] text-on-surface-muted">
                        {room.name} ({room.type})
                    </span>
                    {(booking?.checkIn || booking?.checkOut) && (
                        <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                            {formatDateVi(booking.checkIn)} – {formatDateVi(booking.checkOut)} ({nights}{' '}
                            {tx('đêm', nights === 1 ? 'night' : 'nights')})
                        </span>
                    )}
                </div>
            </div>

            {/* Itemized Breakdown Table */}
            <div className="border border-hairline rounded-control overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-surface-recessed border-b border-hairline">
                                <th className="px-4 py-2.5 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    {tx('Khoản mục', 'Item')}
                                </th>
                                <th className="px-4 py-2.5 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                    {tx('Chi tiết', 'Details')}
                                </th>
                                <th className="px-4 py-2.5 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                    {tx('Thành tiền', 'Amount')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                            <tr>
                                <td className="px-4 py-3 font-body text-body-sm font-medium text-on-surface">
                                    {tx('Tiền phòng', 'Room charge')} ({room.name})
                                </td>
                                <td className="px-4 py-3 font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                    {nights} {tx('đêm', nights === 1 ? 'night' : 'nights')} × {formatVND(room.price)}
                                </td>
                                <td className="px-4 py-3 font-mono text-mono-md font-semibold text-on-surface tabular-nums text-right whitespace-nowrap">
                                    {formatVND(roomTotal)}
                                </td>
                            </tr>

                            {loyaltyDiscountAmount > 0 && (
                                <tr className="bg-primary-soft/45">
                                    <td className="px-4 py-3 font-body text-body-sm font-medium text-primary">
                                        {tx(`Ưu đãi thành viên ${loyaltyTierMeta.label}`, `${loyaltyTierMeta.label} discount`)}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-mono-xs text-primary tabular-nums">
                                        {loyaltyDiscountPercent > 0
                                            ? tx(`Chiết khấu -${loyaltyDiscountPercent}% tiền phòng`, `-${loyaltyDiscountPercent}% room rate`)
                                            : tx('Chiết khấu hạng thành viên', 'Loyalty tier discount')}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-mono-md font-semibold text-primary tabular-nums text-right whitespace-nowrap">
                                        {`- ${formatVND(loyaltyDiscountAmount)}`}
                                    </td>
                                </tr>
                            )}

                            {booking?.addons?.map((addon, idx) => {
                                const unitPrice = ADDON_PRICES[addon] || 0;
                                const isPerNight = addon === 'Buffet Sáng Michelin';
                                const lineTotal = isPerNight ? unitPrice * nights : unitPrice;
                                return (
                                    <tr key={`${addon}-${idx}`}>
                                        <td className="px-4 py-3 font-body text-body-sm text-on-surface">
                                            {tx('Dịch vụ:', 'Add-on:')} {translateAddonName(addon, locale)}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                            {isPerNight
                                                ? `${nights} ${tx('đêm', nights === 1 ? 'night' : 'nights')} × ${formatVND(unitPrice)}`
                                                : tx('Gói dịch vụ theo đơn', 'Per booking package')}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-mono-md font-medium text-on-surface tabular-nums text-right whitespace-nowrap">
                                            {lineTotal > 0 ? formatVND(lineTotal) : tx('Đã bao gồm', 'Included')}
                                        </td>
                                    </tr>
                                );
                            })}

                            {minibar > 0 && (
                                <tr>
                                    <td className="px-4 py-3 font-body text-body-sm text-on-surface">
                                        {tx('Sử dụng Mini-bar & Dịch vụ phát sinh', 'Minibar & Extra Charges')}
                                    </td>
                                    <td className="px-4 py-3 font-body text-[13px] text-on-surface-muted">
                                        {tx('Phụ thu dịch vụ phòng', 'Room service surcharge')}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-mono-md font-medium text-on-surface tabular-nums text-right whitespace-nowrap">
                                        {formatVND(minibar)}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Financial Summary */}
            <div className="border border-hairline rounded-control divide-y divide-hairline bg-canvas overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                    <span className="font-body text-body-sm text-on-surface-muted">
                        {tx('Tổng chi phí kỳ nghỉ', 'Total stay charges')}
                    </span>
                    <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                        {formatVND(grandTotal)}
                    </span>
                </div>

                <div className="px-4 py-3 flex items-center justify-between gap-3">
                    <span
                        className={`font-body text-body-sm ${
                            depositPaid > 0 ? 'text-primary' : 'text-on-surface-muted'
                        }`}
                    >
                        {depositLabel}
                    </span>
                    <span
                        className={`font-mono text-mono-md font-semibold tabular-nums ${
                            depositPaid > 0 ? 'text-primary' : 'text-on-surface-muted'
                        }`}
                    >
                        - {formatVND(depositPaid)}
                    </span>
                </div>

                {pendingVietQrAmount > 0 && (
                    <div className="bg-status-pending-bg/70 px-4 py-2.5 flex items-start gap-2 text-status-pending-text font-body text-[13px]">
                        <WarningCircle
                            size={17}
                            weight="fill"
                            className="shrink-0 mt-0.5"
                            aria-hidden="true"
                        />
                        <span>
                            {tx('Cảnh báo: Có ', 'Warning: ')}{' '}
                            <strong className="font-mono tabular-nums">
                                {formatVND(pendingVietQrAmount)}
                            </strong>{' '}
                            {tx(
                                'tiền cọc chưa xác nhận thu trong sổ quỹ.',
                                'in VietQR deposit not yet confirmed in the ledger.'
                            )}
                        </span>
                    </div>
                )}

                <div className="bg-surface px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-mono-xs uppercase tracking-wider font-semibold text-on-surface">
                        {tx('SỐ TIỀN CÒN PHẢI THU', 'BALANCE DUE')}
                    </span>
                    <span className="font-mono text-[22px] sm:text-[26px] leading-[30px] font-semibold text-primary tabular-nums">
                        {formatVND(remaining)}
                    </span>
                </div>
            </div>

            {/* Print-only Signatures */}
            <div className="hidden print:grid grid-cols-2 gap-8 pt-6 mt-2 text-center font-body text-body-sm text-on-surface-muted">
                <div>
                    <p className="font-medium text-on-surface">{tx('Khách hàng ký nhận', 'Guest Signature')}</p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle mt-12">
                        {tx('(Ký và ghi rõ họ tên)', '(Signature and full name)')}
                    </p>
                </div>
                <div>
                    <p className="font-medium text-on-surface">{tx('Lễ tân / Thu ngân', 'Front Desk / Cashier')}</p>
                    <p className="font-mono text-mono-xs text-on-surface-subtle mt-12">
                        {tx('(Ký và ghi rõ họ tên)', '(Signature and full name)')}
                    </p>
                </div>
            </div>
        </div>
    );
}
