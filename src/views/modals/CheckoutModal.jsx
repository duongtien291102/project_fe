import React, { useEffect, useRef, useState } from 'react';
import { Checks, Printer } from '@phosphor-icons/react';
import { formatVND, generateVietQRUrl } from '../../models/TransactionModel.js';
import { MAX_MINIBAR_VND, MAX_TX_AMOUNT_VND, validateVndAmount } from '../../utils/validationUtils.js';
import {
    Button,
    FormField,
    FormInput,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';
import { PrintableInvoice } from './checkout/PrintableInvoice.jsx';
import { CheckoutPaymentSection } from './checkout/CheckoutPaymentSection.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { translatePaymentMethod } from '../../i18n/domainTranslations.js';

export default function CheckoutModal({
    isOpen = true,
    room,
    booking,
    transactions = [],
    onClose,
    onFinalizeCheckout,
}) {
    const { locale, tx } = useI18n();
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
    const trimmedMinibar = String(minibarInput ?? '').trim();
    const minibarError = trimmedMinibar
        ? validateVndAmount(trimmedMinibar, {
              required: false,
              allowZero: true,
              min: 0,
              max: MAX_MINIBAR_VND,
              labelVi: 'phí minibar',
              labelEn: 'minibar charge',
          })
        : '';
    const hasInvalidMinibar = Boolean(minibarError);
    const minibar = !hasInvalidMinibar && trimmedMinibar ? Number(trimmedMinibar) : 0;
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
        ? tx('Đã đặt cọc trước đó (Không đặt cọc)', 'Prior deposit (None)')
        : depositPaid > 0
            ? tx(
                  `Đã đặt cọc trước đó (${booking?.depositMethod || 'Đã thu'})`,
                  `Prior deposit (${translatePaymentMethod(booking?.depositMethod || 'Đã thu', locale)})`
              )
            : tx(
                  `Đã đặt cọc trước đó (${booking?.depositMethod || 'VietQR'} · Chờ xác nhận)`,
                  `Prior deposit (${translatePaymentMethod(booking?.depositMethod || 'VietQR', locale)} · Pending)`
              );
    const remaining = Math.max(0, grandTotal - depositPaid);
    const isFullyPaid = remaining <= 0;

    useEffect(() => {
        setQrLoadError(false);
    }, [booking?.id, room?.id, method, remaining]);

    if (!room) return null;

    const trimmedCash = String(cashGiven ?? '').trim();
    const cashAmountFormatError =
        !isFullyPaid && method === 'Tiền mặt'
            ? validateVndAmount(trimmedCash, {
                  required: true,
                  allowZero: true,
                  min: 0,
                  max: MAX_TX_AMOUNT_VND,
                  labelVi: 'tiền khách đưa',
                  labelEn: 'cash received',
              })
            : '';
    const parsedCashGiven = !cashAmountFormatError && trimmedCash ? Number(trimmedCash) : 0;
    const change = Math.max(0, parsedCashGiven - remaining);
    const hasCashShortfall =
        !isFullyPaid &&
        method === 'Tiền mặt' &&
        (Boolean(cashAmountFormatError) || parsedCashGiven < remaining);
    const cashErrorMessage =
        !isFullyPaid && method === 'Tiền mặt'
            ? cashAmountFormatError ||
              (parsedCashGiven < remaining
                  ? tx(
                        `Còn thiếu ${formatVND(remaining - parsedCashGiven)}`,
                        `Short by ${formatVND(remaining - parsedCashGiven)}`
                    )
                  : '')
            : '';

    const qrContent = `QUYET TOAN ${booking?.id || 'BILL'}`;
    const qrUrl = !isFullyPaid ? generateVietQRUrl(remaining, qrContent) : null;
    const settlementDate = new Date().toLocaleDateString(locale === 'en' ? 'en-US' : 'vi-VN');

    const handleSelectMethod = (nextMethod) => {
        setMethod(nextMethod);
        if (nextMethod === 'Tiền mặt') {
            setCashGiven(String(remaining));
        }
    };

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
                {tx('Đóng', 'Close')}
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
                    {tx('In hóa đơn', 'Print invoice')}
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
                        ? tx('Hoàn tất trả phòng', 'Complete check-out')
                        : tx('Xác nhận đã thu đủ tiền & Hoàn tất trả phòng', 'Confirm payment & Check out')}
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
            title={tx('Phiếu quyết toán trả phòng & thu ngân', 'Check-out Settlement & Billing')}
            subtitle={`${booking ? booking.id : 'HD-BILL'} · ${tx('PHÒNG', 'ROOM')} ${room.id}`}
            headerBadge={<StatusPill status={room.status || 'Đang thuê'} size="sm" />}
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={footer}
        >
            <div className="flex flex-col gap-5">
                {/* Minibar & Surcharge Input (non-printable) */}
                <section
                    aria-label={tx('Phí Minibar và phụ thu phát sinh', 'Minibar and extra charges')}
                    className="no-print bg-canvas border border-hairline rounded-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
                >
                    <div className="flex-1 max-w-md">
                        <FormField
                            label={tx('Phí Minibar / Phụ thu phát sinh (VNĐ)', 'Minibar / Extra Charges (VND)')}
                            mono
                            error={minibarError || undefined}
                            helperText={
                                minibar > 0
                                    ? tx(
                                          `Đang cộng thêm ${formatVND(minibar)} vào hóa đơn quyết toán và mã VietQR.`,
                                          `Adding ${formatVND(minibar)} to the settlement invoice and VietQR code.`
                                      )
                                    : tx(
                                          'Nhập 0 hoặc để trống nếu khách không sử dụng dịch vụ phát sinh.',
                                          'Enter 0 or leave blank if there are no extra charges.'
                                      )
                            }
                        >
                            <FormInput
                                type="number"
                                mono
                                min="0"
                                max={MAX_MINIBAR_VND}
                                step="10000"
                                placeholder="0"
                                value={minibarInput}
                                onChange={(e) => setMinibarInput(e.target.value)}
                            />
                        </FormField>
                    </div>
                    <div className="flex flex-col sm:items-end gap-0.5 shrink-0">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            {tx('Tổng sau phụ thu', 'Total with extras')}
                        </span>
                        <span className="font-mono text-[18px] leading-[24px] font-semibold text-on-surface tabular-nums">
                            {formatVND(grandTotal)}
                        </span>
                    </div>
                </section>

                <PrintableInvoice
                    room={room}
                    booking={booking}
                    nights={nights}
                    roomTotal={roomTotal}
                    minibar={minibar}
                    grandTotal={grandTotal}
                    depositPaid={depositPaid}
                    depositLabel={depositLabel}
                    pendingVietQrAmount={pendingVietQrAmount}
                    remaining={remaining}
                    settlementDate={settlementDate}
                />

                <CheckoutPaymentSection
                    isFullyPaid={isFullyPaid}
                    method={method}
                    onSelectMethod={handleSelectMethod}
                    remaining={remaining}
                    cashGiven={cashGiven}
                    onCashGivenChange={setCashGiven}
                    parsedCashGiven={parsedCashGiven}
                    change={change}
                    hasCashShortfall={hasCashShortfall}
                    cashErrorMessage={cashErrorMessage}
                    qrUrl={qrUrl}
                    qrContent={qrContent}
                    qrLoadError={qrLoadError}
                    onQrError={() => setQrLoadError(true)}
                    bookingId={booking?.id}
                />
            </div>
        </ModalShell>
    );
}
