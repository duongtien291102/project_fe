import React from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { translateStatus } from '../../i18n/domainTranslations.js';

const TONE_PALETTES = {
    available: {
        bg: 'bg-status-available-bg',
        text: 'text-status-available-text',
        dot: 'bg-status-available-dot',
    },
    occupied: {
        bg: 'bg-status-occupied-bg',
        text: 'text-status-occupied-text',
        dot: 'bg-status-occupied-dot',
    },
    pending: {
        bg: 'bg-status-pending-bg',
        text: 'text-status-pending-text',
        dot: 'bg-status-pending-dot',
    },
    info: {
        bg: 'bg-status-info-bg',
        text: 'text-status-info-text',
        dot: 'bg-status-info-dot',
    },
    neutral: {
        bg: 'bg-surface-recessed',
        text: 'text-on-surface-muted',
        dot: 'bg-on-surface-subtle',
    },
};

const STATUS_CONFIG = {
    // Room statuses
    'Trống': { tone: 'available', label: 'Trống' },
    'Đang thuê': { tone: 'occupied', label: 'Đang thuê' },
    'Đã đặt': { tone: 'pending', label: 'Đã đặt' },
    'Đang dọn': { tone: 'info', label: 'Đang dọn' },
    'Bảo trì': { tone: 'neutral', label: 'Bảo trì' },
    'Còn trống': { tone: 'available', label: 'Còn trống' },
    'Đã kín lịch': { tone: 'occupied', label: 'Đã kín lịch' },

    // Booking statuses
    'Đang giữ chỗ': { tone: 'info', label: 'Đang giữ chỗ' },
    'Chờ xác nhận thanh toán': { tone: 'pending', label: 'Chờ xác nhận thanh toán' },
    'Hết hạn giữ chỗ': { tone: 'neutral', label: 'Hết hạn giữ chỗ' },
    'Chờ check-in': { tone: 'pending', label: 'Chờ check-in' },
    'Đã check-in': { tone: 'occupied', label: 'Đã check-in' },
    'Đã hoàn thành': { tone: 'available', label: 'Đã hoàn thành' },
    'Đã hủy': { tone: 'occupied', label: 'Đã hủy' },
    'Không đến': { tone: 'occupied', label: 'Không đến' },

    // Refund statuses
    'PROCESSING': { tone: 'pending', label: 'Đang ghi nhận hoàn tiền' },
    'PENDING_APPROVAL': { tone: 'pending', label: 'Chờ duyệt hoàn' },
    'APPROVED': { tone: 'info', label: 'Đã duyệt hoàn' },
    'REJECTED': { tone: 'occupied', label: 'Từ chối hoàn' },
    'CREDIT_HELD': { tone: 'available', label: 'Đã bảo lưu Credit' },
    'CANCELLED': { tone: 'neutral', label: 'Đã hủy hoàn' },

    // Saga statuses
    'COMPLETED': { tone: 'available', label: 'Hoàn tất' },
    'AWAITING_PAYMENT': { tone: 'info', label: 'Chờ thanh toán' },
    'COMPENSATED': { tone: 'pending', label: 'Đã hoàn tác' },
    'COMPENSATING': { tone: 'pending', label: 'Đang hoàn tác' },
    'FAILED': { tone: 'occupied', label: 'Thất bại' },
    'STARTED': { tone: 'info', label: 'Đang khởi chạy' },

    // Transaction statuses
    'Chờ xác nhận': { tone: 'pending', label: 'Chờ xác nhận' },
    'Đã hoàn tất': { tone: 'available', label: 'Đã hoàn tất' },

    // Staff statuses
    'Hoạt động': { tone: 'available', label: 'Hoạt động' },
    active: { tone: 'available', label: 'Hoạt động' },
    'Đã khóa': { tone: 'occupied', label: 'Đã khóa' },
    locked: { tone: 'occupied', label: 'Đã khóa' },

    // Payment methods
    'VietQR': { tone: 'info', label: 'VietQR' },
    'Tiền mặt': { tone: 'available', label: 'Tiền mặt' },
    'Thẻ tín dụng': { tone: 'pending', label: 'Thẻ tín dụng' },
    'Thanh toán tại khách sạn': { tone: 'neutral', label: 'Thanh toán tại khách sạn' },
};

const SIZE_CLASSES = {
    sm: 'px-2 py-0.5 text-[11px] leading-[14px] font-medium',
    md: 'px-2.5 py-1 text-[12px] leading-[16px] font-medium',
};

export function StatusPill({
    status,
    tone,
    label,
    showDot = true,
    size = 'md',
    className = '',
    ...rest
}) {
    const { locale } = useI18n();
    const config = status != null ? STATUS_CONFIG[status] : undefined;
    const resolvedTone = tone || config?.tone || 'neutral';
    const palette = TONE_PALETTES[resolvedTone] || TONE_PALETTES.neutral;
    const resolvedLabel =
        label ??
        (status != null
            ? translateStatus(config?.label ?? String(status), locale)
            : '');
    const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;

    return (
        <span
            className={[
                'inline-flex items-center gap-1.5 rounded-full font-label whitespace-nowrap',
                palette.bg,
                palette.text,
                sizeCls,
                className,
            ]
                .filter(Boolean)
                .join(' ')}
            {...rest}
        >
            {showDot && (
                <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${palette.dot}`}
                />
            )}
            <span>{resolvedLabel}</span>
        </span>
    );
}

export default StatusPill;
