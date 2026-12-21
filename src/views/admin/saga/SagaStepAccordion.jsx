/**
 * Danh sách accordion lịch sử thực thi Saga và timeline chi tiết từng bước FORWARD / COMPENSATE.
 */

import React from 'react';
import {
    CaretRight,
    GitBranch,
    WarningCircle,
    XCircle,
} from '@phosphor-icons/react';
import {
    EmptyState,
    SkeletonBlock,
    StatusPill,
} from '../../../components/ui/index.js';
import { formatDateVi } from '../../../utils/dateUtils.js';
import { sanitizeEntityIdForDisplay } from '../../../utils/displayLabels.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import {
    translateSagaStatus,
    translateSagaStepAction,
    translateSagaType,
} from '../../../i18n/domainTranslations.js';
import { tr } from '../../../i18n/localeStore.js';

const STEP_LABELS_EN = {
    LOCK_INVENTORY: 'Lock room nights',
    CREATE_BOOKING: 'Create booking record',
    INITIALIZE_PAYMENT: 'Initialize VietQR payment',
    SYNC_ROOM_STATUS: 'Sync today room status',
    VALIDATE_HOLD: 'Validate VietQR hold',
    CONFIRM_PAYMENT_TX: 'Create pending VietQR transaction',
    CONFIRM_LOCKS: 'Confirm night locks',
    UPDATE_BOOKING_STATUS: 'Move booking to pending check-in',
    CONFIRM_PAYMENT: 'Confirm deposit payment',
    COMPENSATE_PAYMENT: 'Compensate: cancel pending payment',
    CANCEL_BOOKING_RECORD: 'Compensate: cancel or expire booking',
    RELEASE_LOCKS: 'Compensate: release night locks',
    ACQUIRE_ROOM_NIGHTS: 'Lock room nights',
    INIT_PAYMENT: 'Initialize VietQR payment',
    SYNC_AND_NOTIFY: 'Sync status & send notifications',
    COMPENSATE_BOOKING: 'Compensate: mark booking failed/cancelled',
    COMPENSATE_ROOM_NIGHTS: 'Compensate: release locked nights',
    RELEASE_ROOM_NIGHTS: 'Release room night locks',
};

const STEP_LABELS_VI = {
    LOCK_INVENTORY: 'Khóa lịch đêm phòng',
    CREATE_BOOKING: 'Tạo đơn đặt phòng',
    INITIALIZE_PAYMENT: 'Khởi tạo thanh toán VietQR',
    SYNC_ROOM_STATUS: 'Đồng bộ trạng thái phòng hôm nay',
    VALIDATE_HOLD: 'Kiểm tra hiệu lực giữ chỗ VietQR',
    CONFIRM_PAYMENT_TX: 'Ghi nhận giao dịch VietQR chờ xác nhận',
    CONFIRM_LOCKS: 'Chốt khóa đêm phòng',
    UPDATE_BOOKING_STATUS: 'Cập nhật trạng thái đơn sang Chờ check-in',
    CONFIRM_PAYMENT: 'Xác nhận thanh toán cọc',
    COMPENSATE_PAYMENT: 'Hoàn tác: Hủy giao dịch thanh toán chờ',
    CANCEL_BOOKING_RECORD: 'Hoàn tác: Hủy hoặc đánh dấu hết hạn đơn',
    RELEASE_LOCKS: 'Hoàn tác: Giải phóng khóa đêm phòng',
    ACQUIRE_ROOM_NIGHTS: 'Khóa lịch đêm phòng',
    INIT_PAYMENT: 'Khởi tạo thanh toán VietQR',
    SYNC_AND_NOTIFY: 'Đồng bộ trạng thái & Gửi thông báo',
    COMPENSATE_BOOKING: 'Hoàn tác: Đánh dấu đơn thất bại / hủy',
    COMPENSATE_ROOM_NIGHTS: 'Hoàn tác: Giải phóng đêm phòng đã khóa',
    RELEASE_ROOM_NIGHTS: 'Giải phóng khóa đêm phòng',
};

function pad2(n) {
    return String(n).padStart(2, '0');
}

function pad3(n) {
    return String(n).padStart(3, '0');
}

export function getSagaKey(saga, fallbackIdx = 0) {
    return saga?.id || saga?.sagaId || `${saga?.bookingId || 'saga'}-${fallbackIdx}`;
}

export function parseInstantMs(value) {
    if (!value) return 0;
    const ms = new Date(value).getTime();
    return Number.isNaN(ms) ? 0 : ms;
}

function formatDateTime(value) {
    if (!value) return '---';
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return String(value);
    return `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}:${pad2(dt.getSeconds())} · ${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}/${dt.getFullYear()}`;
}

function formatStepTimestamp(value) {
    if (!value) return '---';
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return String(value);
    return `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}:${pad2(dt.getSeconds())}.${pad3(dt.getMilliseconds())} · ${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}/${dt.getFullYear()}`;
}

function formatDuration(startValue, endValue) {
    const startMs = parseInstantMs(startValue);
    const endMs = parseInstantMs(endValue);
    if (!startMs || !endMs || endMs < startMs) return '---';
    const diffMs = endMs - startMs;
    if (diffMs < 1000) return `${diffMs} ms`;
    return `${(diffMs / 1000).toFixed(2)} s`;
}

function getSagaStatusToneProps(status, locale) {
    const label = translateSagaStatus(status, locale) || tr('Đang xử lý', 'Processing', null, locale);
    if (status === 'COMPENSATING' || status === 'COMPENSATED') {
        return { tone: 'pending', label };
    }
    if (status === 'STARTED') {
        return { tone: 'info', label };
    }
    return { status, label };
}

function getStepStatusTone(stepStatus) {
    if (stepStatus === 'COMPLETED') return 'available';
    if (stepStatus === 'FAILED') return 'occupied';
    if (stepStatus === 'COMPENSATED') return 'pending';
    if (stepStatus === 'STARTED') return 'info';
    return 'neutral';
}

export default function SagaStepAccordion({
    sagasCount,
    filteredSagas = [],
    isLoading,
    expandedIds,
    hasActiveFilter,
    onToggleExpand,
    onResetFilters,
}) {
    const { locale, isEn, tx } = useI18n();
    const resolveStepLabel = (key, fallback) =>
        (isEn ? STEP_LABELS_EN[key] : STEP_LABELS_VI[key]) || fallback || '---';

    return (
        <section aria-label={tx('Lịch sử thực thi Saga', 'Saga execution history')} className="flex flex-col gap-3">
            {isLoading && sagasCount === 0 ? (
                <div className="flex flex-col gap-3" aria-busy="true">
                    {[0, 1, 2].map((idx) => (
                        <div
                            key={idx}
                            className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <SkeletonBlock className="h-5 w-48" />
                                <SkeletonBlock className="h-6 w-28" rounded="full" />
                            </div>
                            <SkeletonBlock className="h-4 w-72" />
                        </div>
                    ))}
                </div>
            ) : filteredSagas.length === 0 ? (
                <div className="bg-surface border border-hairline rounded-card p-4">
                    <EmptyState
                        icon={GitBranch}
                        title={tx('Chưa có bản ghi Saga phù hợp', 'No matching saga records')}
                        description={
                            hasActiveFilter
                                ? tx('Không có lượt Saga nào khớp từ khóa tìm kiếm hoặc trạng thái đang lọc.', 'No saga executions match your search or status filter.')
                                : tx('Hệ thống chưa ghi nhận phiên điều phối giao dịch nào. Bạn có thể chọn phòng và bấm "Mô phỏng hoàn tác giao dịch" để kiểm tra.', 'No orchestration runs recorded yet. Select a room and click "Simulate rollback" to test.')
                        }
                        actionLabel={hasActiveFilter ? tx('Đặt lại bộ lọc', 'Reset filters') : undefined}
                        onAction={hasActiveFilter ? onResetFilters : undefined}
                    />
                </div>
            ) : (
                filteredSagas.map((saga, idx) => {
                    const sagaKey = getSagaKey(saga, idx);
                    const isOpen = expandedIds.has(sagaKey);
                    const steps = Array.isArray(saga.steps) ? saga.steps : [];
                    const statusProps = getSagaStatusToneProps(saga.status, locale);
                    const durationText = formatDuration(saga.createdAt, saga.updatedAt);
                    const safeSagaId = sanitizeEntityIdForDisplay(saga.id || saga.sagaId) || '---';
                    const safeBookingId = sanitizeEntityIdForDisplay(saga.bookingId) || '---';
                    const sagaTypeLabel = translateSagaType(saga.sagaType, locale) || saga.sagaType || '';
                    const sagaStatusLabel = translateSagaStatus(saga.status, locale) || tx('Đang xử lý', 'Processing');
                    const currentStepLabel = resolveStepLabel(saga.currentStep, '---');

                    return (
                        <details
                            key={sagaKey}
                            open={isOpen}
                            className="bg-surface border border-hairline rounded-card overflow-hidden transition-colors duration-150 open:border-primary/30"
                        >
                            <summary
                                onClick={(e) => {
                                    e.preventDefault();
                                    onToggleExpand(sagaKey);
                                }}
                                aria-expanded={isOpen}
                                className="list-none [&::-webkit-details-marker]:hidden cursor-pointer p-4 hover:bg-canvas/70 transition-colors duration-150 select-none"
                            >
                                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                                    {/* Leading Chevron + Identity */}
                                    <div className="flex items-start gap-2.5 min-w-0">
                                        <CaretRight
                                            size={17}
                                            weight="bold"
                                            aria-hidden="true"
                                            className={[
                                                'mt-0.5 text-on-surface-muted shrink-0 motion-safe:transition-transform duration-150',
                                                isOpen ? 'rotate-90 text-primary' : '',
                                            ].join(' ')}
                                        />
                                        <div className="flex flex-col gap-1 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                    {safeSagaId}
                                                </span>
                                                {sagaTypeLabel && (
                                                    <span className="px-2 py-0.5 rounded-control bg-surface-recessed border border-hairline font-label text-[11px] font-medium text-on-surface-muted">
                                                        {sagaTypeLabel}
                                                    </span>
                                                )}
                                                <StatusPill {...statusProps} size="sm" />
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                                <span>
                                                    {tx('Đơn:', 'Booking:')}{' '}
                                                    <strong className="text-on-surface">
                                                        {safeBookingId}
                                                    </strong>
                                                </span>
                                                <span>
                                                    {tx('Phòng', 'Room')}{' '}
                                                    <strong className="text-on-surface">
                                                        {saga.roomId || '---'}
                                                    </strong>
                                                </span>
                                                <span>
                                                    {formatDateVi(saga.checkIn)} →{' '}
                                                    {formatDateVi(saga.checkOut)}
                                                </span>
                                            </div>

                                            {saga.failureReason && (
                                                <p className="inline-flex items-start gap-1.5 font-body text-[12px] leading-[16px] text-status-occupied-text mt-0.5">
                                                    <WarningCircle
                                                        size={14}
                                                        weight="fill"
                                                        className="shrink-0 mt-0.5"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="line-clamp-1">
                                                        {saga.failureReason}
                                                    </span>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Timing & Step Count */}
                                    <div className="flex flex-wrap items-center gap-2.5 pl-7 lg:pl-0 shrink-0">
                                        <span className="px-2.5 py-1 rounded-full bg-canvas border border-hairline font-mono text-[11px] font-medium text-on-surface-muted tabular-nums">
                                            {tx('{n} bước', '{n} steps', { n: steps.length })}
                                        </span>
                                        <div className="text-left lg:text-right font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                            <div>{formatDateTime(saga.createdAt)}</div>
                                            <div className="text-[11px] text-on-surface-muted">
                                                {tx('Thời gian xử lý:', 'Duration:')} {durationText}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </summary>

                            {/* Expanded Timeline Body */}
                            <div className="border-t border-hairline bg-canvas/50 p-4 sm:p-5 flex flex-col gap-4">
                                {/* Failure Reason Callout */}
                                {saga.failureReason && (
                                    <div
                                        role="alert"
                                        className="rounded-control bg-status-occupied-bg/50 border border-status-occupied-dot/30 px-3.5 py-2.5 flex items-start gap-2.5 text-status-occupied-text"
                                    >
                                        <XCircle
                                            size={18}
                                            weight="fill"
                                            className="shrink-0 mt-0.5"
                                            aria-hidden="true"
                                        />
                                        <div className="font-body text-body-sm">
                                            <strong className="font-semibold">
                                                {tx('Nguyên nhân kích hoạt bù trừ:', 'Compensation trigger:')}{' '}
                                            </strong>
                                            <span>{saga.failureReason}</span>
                                        </div>
                                    </div>
                                )}

                                {/* Metadata Row */}
                                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-body text-on-surface-muted bg-surface border border-hairline rounded-control px-3.5 py-2.5">
                                    <span>
                                        {tx('Trạng thái:', 'Status:')}{' '}
                                        <strong className="text-on-surface">
                                            {sagaStatusLabel}
                                        </strong>
                                    </span>
                                    <span>
                                        {tx('Bước hiện tại:', 'Current step:')}{' '}
                                        <strong className="text-on-surface">
                                            {currentStepLabel}
                                        </strong>
                                    </span>
                                    <span>
                                        {tx('Cập nhật:', 'Updated:')}{' '}
                                        <strong className="font-mono text-on-surface tabular-nums">
                                            {formatDateTime(saga.updatedAt)}
                                        </strong>
                                    </span>
                                </div>

                                {/* Steps Timeline */}
                                {steps.length === 0 ? (
                                    <p className="font-body text-body-sm text-on-surface-muted italic">
                                        {tx('Chưa có log chi tiết từng bước cho phiên Saga này.', 'No step logs recorded for this saga yet.')}
                                    </p>
                                ) : (
                                    <ol className="relative flex flex-col gap-3 pl-5 border-l-2 border-hairline ml-2">
                                        {steps.map((step, stepIdx) => {
                                            const isCompensate = step.action === 'COMPENSATE';
                                            const isFailed = step.status === 'FAILED';
                                            const dotColor = isFailed
                                                ? 'bg-status-occupied-dot border-status-occupied-bg'
                                                : isCompensate
                                                    ? 'bg-status-pending-dot border-status-pending-bg'
                                                    : 'bg-status-available-dot border-status-available-bg';

                                            return (
                                                <li
                                                    key={`${sagaKey}-step-${stepIdx}`}
                                                    className="relative bg-surface border border-hairline rounded-control p-3.5 flex flex-col gap-2"
                                                >
                                                    {/* Timeline Dot */}
                                                    <span
                                                        aria-hidden="true"
                                                        className={`absolute -left-[27px] top-4 w-3 h-3 rounded-full border-2 ${dotColor}`}
                                                    />

                                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="font-mono text-[11px] font-semibold text-on-surface-subtle tabular-nums">
                                                                #{stepIdx + 1}
                                                            </span>
                                                            <span
                                                                className={[
                                                                    'px-2 py-0.5 rounded-[6px] font-label text-[11px] font-semibold',
                                                                    isCompensate
                                                                        ? 'bg-status-pending-bg text-status-pending-text border border-status-pending-dot/30'
                                                                        : 'bg-status-info-bg text-status-info-text',
                                                                ].join(' ')}
                                                            >
                                                                {translateSagaStepAction(step.action, locale) || tx('Thực thi', 'Execute')}
                                                            </span>
                                                            <span className="font-label text-[13px] font-semibold text-on-surface">
                                                                {resolveStepLabel(step.stepName, tx('Xử lý giao dịch', 'Process transaction'))}
                                                            </span>
                                                            <StatusPill
                                                                tone={getStepStatusTone(
                                                                    step.status
                                                                )}
                                                                label={
                                                                    translateSagaStatus(step.status, locale) || tx('Không rõ', 'Unknown')
                                                                }
                                                                size="sm"
                                                            />
                                                        </div>

                                                        <span className="font-mono text-[11px] text-on-surface-subtle tabular-nums">
                                                            {formatStepTimestamp(
                                                                step.timestamp
                                                            )}
                                                        </span>
                                                    </div>

                                                    {step.detail && (
                                                        <p className="font-body text-body-sm text-on-surface bg-canvas rounded-[8px] px-3 py-2 border border-hairline">
                                                            {step.detail}
                                                        </p>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ol>
                                )}
                            </div>
                        </details>
                    );
                })
            )}
        </section>
    );
}
