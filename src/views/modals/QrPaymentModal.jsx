import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Check,
    CheckCircle,
    ClockCountdown,
    Copy,
    QrCode,
    ShieldCheck,
    WarningCircle,
    XCircle,
} from '@phosphor-icons/react';
import {
    HOTEL_BANK_CONFIG,
    formatVND,
    formatVietQRContent,
    generateVietQRUrl,
} from '../../models/TransactionModel.js';
import {
    Button,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';

const DEFAULT_HOLD_TTL_MS = 120 * 1000;
const WARNING_THRESHOLD_MS = 20 * 1000;

async function copyTextToClipboard(text) {
    if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'absolute';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
}

export default function QrPaymentModal({
    isOpen = true,
    paymentData,
    onClose,
    onConfirmQrPaid,
    onCancelHold,
}) {
    const [copied, setCopied] = useState(false);
    const [copiedContent, setCopiedContent] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);
    const [qrLoadError, setQrLoadError] = useState(false);
    const [nowMs, setNowMs] = useState(() => Date.now());
    const copyTimerRef = useRef(null);
    const copyContentTimerRef = useRef(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    const amount = paymentData?.amount;
    const bookingId = paymentData?.bookingId;
    const customerName = paymentData?.customerName;
    const booking = paymentData?.booking;
    const holdExpiresAt = paymentData?.holdExpiresAt || booking?.holdExpiresAt || null;

    const expiresAtMs = useMemo(() => {
        if (!holdExpiresAt) return null;
        const parsed = Date.parse(holdExpiresAt);
        return Number.isFinite(parsed) ? parsed : null;
    }, [holdExpiresAt]);

    const totalDurationMs = useMemo(() => {
        if (!expiresAtMs) return DEFAULT_HOLD_TTL_MS;
        const createdMs = booking?.createdAtInstant ? Date.parse(booking.createdAtInstant) : NaN;
        if (Number.isFinite(createdMs) && expiresAtMs > createdMs) {
            return expiresAtMs - createdMs;
        }
        return Math.max(DEFAULT_HOLD_TTL_MS, Math.max(0, expiresAtMs - Date.now()));
    }, [bookingId, holdExpiresAt, expiresAtMs, booking?.createdAtInstant]);

    useEffect(() => {
        setQrLoadError(false);
    }, [bookingId]);

    useEffect(() => {
        if (!isOpen || !expiresAtMs) return undefined;
        setNowMs(Date.now());
        const intervalId = setInterval(() => {
            setNowMs(Date.now());
        }, 1000);
        return () => clearInterval(intervalId);
    }, [isOpen, expiresAtMs]);

    useEffect(() => {
        if (!isOpen || typeof window === 'undefined') return undefined;
        let closed = false;
        const handleNavigation = () => {
            if (closed) return;
            closed = true;
            onCloseRef.current?.();
        };
        window.addEventListener('popstate', handleNavigation);
        window.addEventListener('hashchange', handleNavigation);
        return () => {
            window.removeEventListener('popstate', handleNavigation);
            window.removeEventListener('hashchange', handleNavigation);
        };
    }, [isOpen]);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) {
                clearTimeout(copyTimerRef.current);
            }
            if (copyContentTimerRef.current) {
                clearTimeout(copyContentTimerRef.current);
            }
        };
    }, []);

    if (!paymentData) return null;

    const hasHoldTimer = Boolean(expiresAtMs);
    const remainingMs = hasHoldTimer ? Math.max(0, expiresAtMs - nowMs) : null;
    const remainingSec = hasHoldTimer ? Math.ceil(remainingMs / 1000) : null;
    const isExpired = hasHoldTimer && remainingMs <= 0;
    const isWarning = hasHoldTimer && !isExpired && remainingMs <= WARNING_THRESHOLD_MS;

    const formattedCountdown = hasHoldTimer
        ? (() => {
              const totalSec = Math.max(0, remainingSec ?? 0);
              const mins = Math.floor(totalSec / 60);
              const secs = totalSec % 60;
              return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
          })()
        : '';

    const progressPercent =
        hasHoldTimer && totalDurationMs > 0
            ? Math.min(100, Math.max(0, (remainingMs / totalDurationMs) * 100))
            : 100;

    const transferContent = formatVietQRContent(`DAT COC ${bookingId || ''}`);
    const qrUrl = generateVietQRUrl(amount, transferContent);

    const handleCopyAccount = async () => {
        try {
            await copyTextToClipboard(HOTEL_BANK_CONFIG.accountNo);
            setCopied(true);
            if (copyTimerRef.current) {
                clearTimeout(copyTimerRef.current);
            }
            copyTimerRef.current = setTimeout(() => {
                setCopied(false);
            }, 2000);
        } catch {
            // Clipboard access may be denied in restricted contexts
        }
    };

    const handleCopyContent = async () => {
        if (!transferContent) return;
        try {
            await copyTextToClipboard(transferContent);
            setCopiedContent(true);
            if (copyContentTimerRef.current) {
                clearTimeout(copyContentTimerRef.current);
            }
            copyContentTimerRef.current = setTimeout(() => {
                setCopiedContent(false);
            }, 2000);
        } catch {
            // Clipboard access may be denied in restricted contexts
        }
    };

    const handleConfirm = async () => {
        if (isConfirming || isCancelling || isExpired) return;
        setIsConfirming(true);
        try {
            await onConfirmQrPaid?.();
        } finally {
            setIsConfirming(false);
        }
    };

    const handleCancelHold = async () => {
        if (isCancelling || isConfirming) return;
        setIsCancelling(true);
        try {
            await onCancelHold?.(bookingId);
        } finally {
            setIsCancelling(false);
        }
    };

    const headerBadge = isExpired ? (
        <StatusPill tone="occupied" label="Hết hạn giữ chỗ" size="sm" />
    ) : hasHoldTimer ? (
        <StatusPill
            tone={isWarning ? 'occupied' : 'info'}
            label={`Giữ chỗ · ${formattedCountdown}`}
            size="sm"
        />
    ) : (
        <StatusPill tone="info" label="Chờ quét mã" size="sm" />
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title="Thanh toán VietQR"
            subtitle="MB BANK · NAPAS 24/7"
            headerBadge={headerBadge}
            footer={
                isExpired ? (
                    <Button variant="primary" fullWidth onClick={onClose}>
                        Đóng & chọn lại
                    </Button>
                ) : (
                    <div>
                        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
                            <Button
                                variant="secondary"
                                disabled={isCancelling}
                                onClick={handleCopyAccount}
                                leftIcon={
                                    copied ? (
                                        <Check
                                            size={17}
                                            weight="bold"
                                            className="text-primary"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Copy size={17} weight="regular" aria-hidden="true" />
                                    )
                                }
                                className="sm:flex-1"
                            >
                                {copied ? 'Đã sao chép' : 'Sao chép số TK'}
                            </Button>
                            <Button
                                variant="primary"
                                loading={isConfirming}
                                disabled={isExpired || isCancelling}
                                onClick={handleConfirm}
                                leftIcon={<CheckCircle size={18} weight="fill" aria-hidden="true" />}
                                className="sm:flex-[1.35]"
                            >
                                Tôi đã chuyển khoản xong
                            </Button>
                        </div>
                        <div className="mt-2.5 [@media(max-height:500px)]:mt-1.5">
                            <Button
                                variant="danger"
                                size="sm"
                                fullWidth
                                loading={isCancelling}
                                disabled={isConfirming}
                                onClick={handleCancelHold}
                                leftIcon={<XCircle size={16} weight="regular" aria-hidden="true" />}
                            >
                                Hủy giữ chỗ
                            </Button>
                        </div>
                    </div>
                )
            }
        >
            <div className="flex flex-col items-center gap-4 text-center">
                {hasHoldTimer &&
                    (isExpired ? (
                        <div
                            role="alert"
                            className="w-full bg-status-occupied-bg border border-status-occupied-dot/30 text-status-occupied-text rounded-control px-4 py-3 flex items-start gap-2.5 text-left"
                        >
                            <WarningCircle
                                size={18}
                                weight="fill"
                                className="shrink-0 mt-0.5"
                                aria-hidden="true"
                            />
                            <span className="font-body text-body-sm font-medium">
                                Đã hết thời gian giữ chỗ — phòng đã tự động mở lại cho khách khác
                            </span>
                        </div>
                    ) : (
                        <div
                            className={[
                                'w-full rounded-control border p-3.5 flex flex-col gap-2 text-left transition-colors duration-150',
                                isWarning
                                    ? 'bg-status-occupied-bg/60 border-status-occupied-dot/35'
                                    : 'bg-primary-soft border-primary-border',
                            ].join(' ')}
                        >
                            <div className="flex items-center justify-between gap-3">
                                <span
                                    className={[
                                        'inline-flex items-center gap-1.5 font-label text-label-md',
                                        isWarning ? 'text-status-occupied-text' : 'text-primary',
                                    ].join(' ')}
                                >
                                    <ClockCountdown size={17} weight="fill" className="shrink-0" aria-hidden="true" />
                                    <span>Thời gian giữ chỗ VietQR còn lại</span>
                                </span>
                                <span
                                    className={[
                                        'font-mono text-[18px] leading-[22px] font-semibold tabular-nums shrink-0',
                                        isWarning ? 'text-status-occupied-text' : 'text-primary',
                                    ].join(' ')}
                                >
                                    {formattedCountdown}
                                </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-surface-recessed overflow-hidden">
                                <div
                                    className={[
                                        'h-full rounded-full transition-[width] duration-300 ease-out',
                                        isWarning ? 'bg-status-occupied-dot' : 'bg-primary',
                                    ].join(' ')}
                                    style={{ width: `${progressPercent}%` }}
                                />
                            </div>
                        </div>
                    ))}

                <p className="font-body text-body-sm text-on-surface-muted">
                    Vui lòng mở ứng dụng ngân hàng bất kỳ để quét mã thanh toán tức thì.
                </p>

                {/* Khung QR Studio Trắng */}
                <div
                    className={[
                        'w-full bg-surface border border-hairline rounded-card p-5 [@media(max-height:500px)]:p-3 shadow-card flex flex-col items-center gap-3 transition-opacity duration-200',
                        isExpired ? 'opacity-40 grayscale pointer-events-none' : '',
                    ]
                        .filter(Boolean)
                        .join(' ')}
                >
                    <div className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase tracking-[0.06em] text-on-surface-muted">
                        <ShieldCheck
                            size={16}
                            weight="fill"
                            className="text-primary shrink-0"
                            aria-hidden="true"
                        />
                        <span>Cổng thanh toán chuẩn NAPAS 24/7</span>
                    </div>

                    <div className="w-56 h-56 sm:w-60 sm:h-60 [@media(max-height:500px)]:w-40 [@media(max-height:500px)]:h-40 rounded-control bg-surface border border-hairline p-2.5 flex items-center justify-center overflow-hidden">
                        {qrLoadError ? (
                            <div className="flex flex-col items-center justify-center gap-2 text-on-surface-muted p-3">
                                <QrCode size={48} weight="regular" aria-hidden="true" />
                                <span className="font-mono text-mono-xs">
                                    Không tải được ảnh QR. Vui lòng chuyển khoản thủ công theo số tài khoản bên dưới.
                                </span>
                            </div>
                        ) : (
                            <img
                                src={qrUrl}
                                alt={`Mã VietQR đặt cọc đơn ${bookingId}`}
                                onError={() => setQrLoadError(true)}
                                className="w-full h-full object-contain"
                            />
                        )}
                    </div>

                    <div className="flex flex-col items-center gap-1">
                        <div className="font-mono text-[24px] leading-[30px] font-semibold text-primary tabular-nums">
                            {formatVND(amount)}
                        </div>
                        <p className="font-mono text-mono-xs text-on-surface-muted">
                            {`Nội dung: ${transferContent}${customerName ? ` (${customerName})` : ''}`}
                        </p>
                    </div>
                </div>

                {/* Grid thông tin thụ hưởng 2 cột */}
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 bg-canvas border border-hairline rounded-control p-4 text-left">
                    <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Ngân hàng thụ hưởng
                        </span>
                        <span className="font-label text-label-md text-on-surface font-semibold">
                            MB Bank (Quân Đội)
                        </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Số tài khoản
                        </span>
                        <span className="font-mono text-mono-md font-semibold text-primary tabular-nums">
                            {HOTEL_BANK_CONFIG.accountNo}
                        </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Chủ tài khoản
                        </span>
                        <span className="font-mono text-mono-xs font-medium text-on-surface">
                            {HOTEL_BANK_CONFIG.accountName}
                        </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Cú pháp chuyển khoản
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-mono-xs font-semibold text-on-surface break-all">
                                {transferContent}
                            </span>
                            <button
                                type="button"
                                onClick={handleCopyContent}
                                aria-label="Sao chép nội dung chuyển khoản"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] border border-hairline bg-surface hover:bg-surface-recessed text-on-surface-muted hover:text-on-surface font-label text-[11px] leading-[14px] whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                {copiedContent ? (
                                    <Check size={12} weight="bold" className="text-primary" aria-hidden="true" />
                                ) : (
                                    <Copy size={12} weight="regular" aria-hidden="true" />
                                )}
                                <span>{copiedContent ? 'Đã sao chép' : 'Sao chép'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </ModalShell>
    );
}
