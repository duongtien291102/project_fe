import React, { useEffect, useRef, useState } from 'react';
import {
    Bank,
    CheckCircle,
    Checks,
    CreditCard,
    Money,
    Printer,
    QrCode,
    WarningCircle,
} from '@phosphor-icons/react';
import { ADDON_PRICES } from '../../models/BookingModel.js';
import {
    HOTEL_BANK_CONFIG,
    formatVND,
    generateVietQRUrl,
} from '../../models/TransactionModel.js';
import { formatDateVi } from '../../utils/dateUtils.js';
import {
    BrandMark,
    Button,
    FormField,
    FormInput,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';

const PAYMENT_METHODS = [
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

export default function CheckoutModal({
    isOpen = true,
    room,
    booking,
    transactions = [],
    onClose,
    onFinalizeCheckout,
}) {
    const [method, setMethod] = useState('VietQR');
    const [cashGiven, setCashGiven] = useState('');
    const [minibarInput, setMinibarInput] = useState(() => {
        const initial = Math.max(0, Number(booking?.minibar) || 0);
        return initial > 0 ? String(Math.round(initial)) : '';
    });
    const [qrLoadError, setQrLoadError] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isSubmittingRef = useRef(false);

    useEffect(() => {
        setMethod('VietQR');
        setCashGiven('');
        const initial = Math.max(0, Number(booking?.minibar) || 0);
        setMinibarInput(initial > 0 ? String(Math.round(initial)) : '');
    }, [booking?.id, room?.id]);

    const nights = booking?.nights || 1;
    const roomTotal = (room?.price || 0) * nights;
    const initialMinibar = Math.max(0, Number(booking?.minibar) || 0);
    const rawMinibar = Number(minibarInput);
    const hasInvalidMinibar =
        minibarInput !== '' && (!Number.isFinite(rawMinibar) || rawMinibar < 0);
    const minibar =
        !hasInvalidMinibar && Number.isFinite(rawMinibar) && rawMinibar > 0
            ? Math.round(rawMinibar)
            : 0;
    const baseTotal =
        booking?.totalAmount !== undefined && booking?.totalAmount !== null
            ? Math.max(0, Number(booking.totalAmount) - initialMinibar)
            : roomTotal;
    const grandTotal = baseTotal + minibar;
    const depositPaid = booking
        ? booking.paidAmount !== undefined && booking.paidAmount !== null
            ? Number(booking.paidAmount)
            : booking.depositAmount || 0
        : 0;
    const pendingVietQrAmount = booking?.id
        ? (Array.isArray(transactions) ? transactions : [])
              .filter(
                  (tx) =>
                      tx &&
                      String(tx.bookingId || '').trim() === String(booking.id).trim() &&
                      tx.status === 'Chờ xác nhận' &&
                      String(tx.method || '').trim().toLowerCase() === 'vietqr'
              )
              .reduce((sum, tx) => sum + Math.max(0, Number(tx.amount) || 0), 0)
        : 0;
    const isNoDeposit = depositPaid === 0 && pendingVietQrAmount === 0;
    const depositLabel = isNoDeposit
        ? 'Đã đặt cọc trước đó (Không đặt cọc)'
        : depositPaid > 0
            ? `Đã đặt cọc trước đó (${booking?.depositMethod || 'Đã thu'})`
            : `Đã đặt cọc trước đó (${booking?.depositMethod || 'VietQR'} · Chờ xác nhận)`;
    const remaining = Math.max(0, grandTotal - depositPaid);
    const isFullyPaid = remaining <= 0;

    useEffect(() => {
        setQrLoadError(false);
    }, [booking?.id, room?.id, method, remaining]);

    if (!room) return null;

    const parsedCashGiven = parseFloat(cashGiven) || 0;
    const change = Math.max(0, parsedCashGiven - remaining);
    const hasCashShortfall =
        !isFullyPaid && method === 'Tiền mặt' && cashGiven !== '' && parsedCashGiven < remaining;

    const qrContent = `QUYET TOAN ${booking?.id || 'BILL'}`;
    const qrUrl = !isFullyPaid ? generateVietQRUrl(remaining, qrContent) : null;
    const settlementDate = new Date().toLocaleDateString('vi-VN');

    const handleConfirm = async () => {
        if (isSubmitting || isSubmittingRef.current || hasCashShortfall || hasInvalidMinibar) return;
        isSubmittingRef.current = true;
        setIsSubmitting(true);
        try {
            await onFinalizeCheckout({
                room,
                booking,
                remaining,
                minibar,
                method: isFullyPaid ? (booking?.depositMethod || 'thanh toán trước') : method,
            });
        } finally {
            isSubmittingRef.current = false;
            setIsSubmitting(false);
        }
    };

    const footer = (
        <div className="no-print flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <Button
                variant="secondary"
                size="md"
                onClick={onClose}
                disabled={isSubmitting}
                className="w-full sm:w-auto"
            >
                Đóng
            </Button>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2.5">
                <Button
                    variant="secondary"
                    size="md"
                    leftIcon={<Printer size={17} weight="regular" aria-hidden="true" />}
                    onClick={() => window.print()}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto"
                >
                    In hóa đơn
                </Button>
                <Button
                    variant="primary"
                    size="md"
                    loading={isSubmitting}
                    leftIcon={<Checks size={17} weight="bold" aria-hidden="true" />}
                    disabled={isSubmitting || hasCashShortfall || hasInvalidMinibar}
                    onClick={handleConfirm}
                    className="w-full sm:w-auto"
                >
                    {isFullyPaid
                        ? 'Hoàn tất trả phòng'
                        : 'Xác nhận đã thu đủ tiền & Hoàn tất trả phòng'}
                </Button>
            </div>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            closeOnBackdrop={!isSubmitting}
            closeOnEsc={!isSubmitting}
            size="xl"
            title="Phiếu quyết toán trả phòng & thu ngân"
            subtitle={`${booking ? booking.id : 'HD-BILL'} · PHÒNG ${room.id}`}
            headerBadge={<StatusPill status={room.status || 'Đang thuê'} size="sm" />}
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={footer}
        >
            <div className="flex flex-col gap-5">
                {/* Minibar & Surcharge Input (non-printable) */}
                <section
                    aria-label="Phí Minibar và phụ thu phát sinh"
                    className="no-print bg-canvas border border-hairline rounded-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
                >
                    <div className="flex-1 max-w-md">
                        <FormField
                            label="Phí Minibar / Phụ thu phát sinh (VNĐ)"
                            mono
                            error={
                                hasInvalidMinibar
                                    ? 'Vui lòng nhập số tiền hợp lệ không âm.'
                                    : undefined
                            }
                            helperText={
                                minibar > 0
                                    ? `Đang cộng thêm ${formatVND(minibar)} vào hóa đơn quyết toán và mã VietQR.`
                                    : 'Nhập 0 hoặc để trống nếu khách không sử dụng dịch vụ phát sinh.'
                            }
                        >
                            <FormInput
                                type="number"
                                mono
                                min="0"
                                step="10000"
                                placeholder="0"
                                value={minibarInput}
                                onChange={(e) => setMinibarInput(e.target.value)}
                            />
                        </FormField>
                    </div>
                    <div className="flex flex-col sm:items-end gap-0.5 shrink-0">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tổng sau phụ thu
                        </span>
                        <span className="font-mono text-[18px] leading-[24px] font-semibold text-on-surface tabular-nums">
                            {formatVND(grandTotal)}
                        </span>
                    </div>
                </section>

                {/* Printable Paper Certificate */}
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
                                    Phiếu thanh toán kiêm bàn giao chìa khóa &amp; quyết toán tiền cọc
                                </p>
                            </div>
                        </div>
                        <div className="sm:text-right">
                            <div className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                HÓA ĐƠN QUYẾT TOÁN
                            </div>
                            <div className="font-mono text-title-md font-semibold text-primary tabular-nums mt-0.5">
                                {booking ? booking.id : 'HD-BILL'}
                            </div>
                            <div className="font-mono text-mono-xs text-on-surface-subtle tabular-nums mt-0.5">
                                Ngày quyết toán: {settlementDate}
                            </div>
                        </div>
                    </div>

                    {/* Guest (CCCD) & Room Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-canvas border border-hairline rounded-control p-4">
                        <div className="flex flex-col gap-1">
                            <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                KHÁCH HÀNG (CCCD)
                            </span>
                            <span className="font-headline text-[16px] font-semibold text-on-surface">
                                {booking?.customerName || room.currentGuest || 'Khách Lưu Trú'}
                            </span>
                            <span className="font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                SĐT: {booking?.phone || '---'} · CCCD: {booking?.cccd || '---'}
                            </span>
                        </div>

                        <div className="flex flex-col gap-1 sm:text-right">
                            <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                PHÒNG LƯU TRÚ
                            </span>
                            <span className="font-mono text-[16px] font-semibold text-on-surface tabular-nums">
                                Phòng {room.id}
                            </span>
                            <span className="font-body text-[13px] text-on-surface-muted">
                                {room.name} ({room.type})
                            </span>
                            {(booking?.checkIn || booking?.checkOut) && (
                                <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                    {formatDateVi(booking.checkIn)} – {formatDateVi(booking.checkOut)} ({nights}{' '}
                                    đêm)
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
                                            Khoản mục
                                        </th>
                                        <th className="px-4 py-2.5 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                            Chi tiết
                                        </th>
                                        <th className="px-4 py-2.5 font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                            Thành tiền
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    <tr>
                                        <td className="px-4 py-3 font-body text-body-sm font-medium text-on-surface">
                                            Tiền phòng ({room.name})
                                        </td>
                                        <td className="px-4 py-3 font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                            {nights} đêm × {formatVND(room.price)}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-mono-md font-semibold text-on-surface tabular-nums text-right whitespace-nowrap">
                                            {formatVND(roomTotal)}
                                        </td>
                                    </tr>

                                    {booking?.addons?.map((addon, idx) => {
                                        const unitPrice = ADDON_PRICES[addon] || 0;
                                        const isPerNight = addon === 'Buffet Sáng Michelin';
                                        const lineTotal = isPerNight ? unitPrice * nights : unitPrice;
                                        return (
                                            <tr key={`${addon}-${idx}`}>
                                                <td className="px-4 py-3 font-body text-body-sm text-on-surface">
                                                    Dịch vụ: {addon}
                                                </td>
                                                <td className="px-4 py-3 font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                                    {isPerNight
                                                        ? `${nights} đêm × ${formatVND(unitPrice)}`
                                                        : 'Gói dịch vụ theo đơn'}
                                                </td>
                                                <td className="px-4 py-3 font-mono text-mono-md font-medium text-on-surface tabular-nums text-right whitespace-nowrap">
                                                    {lineTotal > 0 ? formatVND(lineTotal) : 'Đã bao gồm'}
                                                </td>
                                            </tr>
                                        );
                                    })}

                                    {minibar > 0 && (
                                        <tr>
                                            <td className="px-4 py-3 font-body text-body-sm text-on-surface">
                                                Sử dụng Mini-bar &amp; Dịch vụ phát sinh
                                            </td>
                                            <td className="px-4 py-3 font-body text-[13px] text-on-surface-muted">
                                                Phụ thu dịch vụ phòng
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
                                Tổng chi phí kỳ nghỉ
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
                                    Cảnh báo: Có{' '}
                                    <strong className="font-mono tabular-nums">
                                        {formatVND(pendingVietQrAmount)}
                                    </strong>{' '}
                                    tiền cọc chưa xác nhận thu trong sổ quỹ.
                                </span>
                            </div>
                        )}

                        <div className="bg-surface px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-mono-xs uppercase tracking-wider font-semibold text-on-surface">
                                SỐ TIỀN CÒN PHẢI THU
                            </span>
                            <span className="font-mono text-[22px] sm:text-[26px] leading-[30px] font-semibold text-primary tabular-nums">
                                {formatVND(remaining)}
                            </span>
                        </div>
                    </div>

                    {/* Print-only Signatures */}
                    <div className="hidden print:grid grid-cols-2 gap-8 pt-6 mt-2 text-center font-body text-body-sm text-on-surface-muted">
                        <div>
                            <p className="font-medium text-on-surface">Khách hàng ký nhận</p>
                            <p className="font-mono text-mono-xs text-on-surface-subtle mt-12">
                                (Ký và ghi rõ họ tên)
                            </p>
                        </div>
                        <div>
                            <p className="font-medium text-on-surface">Lễ tân / Thu ngân</p>
                            <p className="font-mono text-mono-xs text-on-surface-subtle mt-12">
                                (Ký và ghi rõ họ tên)
                            </p>
                        </div>
                    </div>
                </div>

                {/* Settlement Payment Method Section */}
                {isFullyPaid ? (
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
                ) : (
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
                                        onClick={() => {
                                            setMethod(item.id);
                                            if (item.id === 'Tiền mặt') {
                                                setCashGiven(String(remaining));
                                            }
                                        }}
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
                                        onChange={(e) => setCashGiven(e.target.value)}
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
                                            alt={`VietQR quyết toán ${booking?.id || 'BILL'}`}
                                            onError={() => setQrLoadError(true)}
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
                )}
            </div>
        </ModalShell>
    );
}
