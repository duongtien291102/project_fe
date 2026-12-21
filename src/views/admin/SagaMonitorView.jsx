/**
 * Màn hình Giám sát Saga & Giao dịch phân tán cho SysAdmin / Quản lý.
 * Hiển thị tổng quan trạng thái Saga, lịch sử từng bước thực thi (FORWARD /
 * COMPENSATE) theo dạng accordion và nút mô phỏng lỗi thanh toán để demo
 * cơ chế Saga Rollback trực tiếp.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ArrowCounterClockwise,
    ArrowsClockwise,
    CaretRight,
    CheckCircle,
    ClockCountdown,
    GitBranch,
    MagnifyingGlass,
    WarningCircle,
    XCircle,
} from '@phosphor-icons/react';
import {
    Button,
    ConfirmDialog,
    EmptyState,
    SkeletonBlock,
    StatusPill,
} from '../../components/ui/index.js';
import { formatDateVi } from '../../utils/dateUtils.js';
import {
    SAGA_STATUS_LABELS_VI,
    SAGA_STEP_ACTION_LABELS_VI,
    SAGA_TYPE_LABELS_VI,
    sanitizeEntityIdForDisplay,
} from '../../utils/displayLabels.js';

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

function getSagaKey(saga, fallbackIdx = 0) {
    return saga?.id || saga?.sagaId || `${saga?.bookingId || 'saga'}-${fallbackIdx}`;
}

function parseInstantMs(value) {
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

function getSagaStatusToneProps(status) {
    if (status === 'COMPENSATING') {
        return { tone: 'pending', label: SAGA_STATUS_LABELS_VI.COMPENSATING };
    }
    if (status === 'COMPENSATED') {
        return { tone: 'pending', label: SAGA_STATUS_LABELS_VI.COMPENSATED };
    }
    if (status === 'STARTED') {
        return { tone: 'info', label: SAGA_STATUS_LABELS_VI.STARTED };
    }
    if (SAGA_STATUS_LABELS_VI[status]) {
        return { status, label: SAGA_STATUS_LABELS_VI[status] };
    }
    return { status, label: 'Đang xử lý' };
}

function getStepStatusTone(stepStatus) {
    if (stepStatus === 'COMPLETED') return 'available';
    if (stepStatus === 'FAILED') return 'occupied';
    if (stepStatus === 'COMPENSATED') return 'pending';
    if (stepStatus === 'STARTED') return 'info';
    return 'neutral';
}

export default function SagaMonitorView({
    sagas = [],
    rooms = [],
    isLoading = false,
    isSysAdminUser = false,
    onRefresh,
    onSimulateRollback,
}) {
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedRoomId, setSelectedRoomId] = useState('');
    const [isConfirmRollbackOpen, setIsConfirmRollbackOpen] = useState(false);
    const [isSimulating, setIsSimulating] = useState(false);
    const [expandedIds, setExpandedIds] = useState(() => new Set());
    const pendingExpandLatestRef = useRef(false);

    // Chỉ xóa lựa chọn nếu phòng đã chọn không còn trong danh sách (KHÔNG tự động chọn Phòng 101)
    useEffect(() => {
        if (!selectedRoomId) return;
        const exists = rooms.some((r) => String(r.id) === String(selectedRoomId));
        if (!exists) {
            setSelectedRoomId('');
            setIsConfirmRollbackOpen(false);
        }
    }, [rooms, selectedRoomId]);

    const sortedSagas = useMemo(() => {
        return sagas.slice().sort((a, b) => {
            const timeB = parseInstantMs(b?.createdAt || b?.updatedAt);
            const timeA = parseInstantMs(a?.createdAt || a?.updatedAt);
            return timeB - timeA;
        });
    }, [sagas]);

    // Tự động mở rộng Saga mới nhất ngay sau khi chạy mô phỏng Rollback
    useEffect(() => {
        if (!pendingExpandLatestRef.current || sortedSagas.length === 0) return;
        const newestKey = getSagaKey(sortedSagas[0], 0);
        setExpandedIds((prev) => {
            const next = new Set(prev);
            next.add(newestKey);
            return next;
        });
        pendingExpandLatestRef.current = false;
    }, [sortedSagas]);

    const counts = useMemo(() => {
        return sagas.reduce(
            (acc, s) => {
                acc.total += 1;
                if (s?.status === 'COMPLETED') acc.completed += 1;
                else if (s?.status === 'AWAITING_PAYMENT') acc.awaitingPayment += 1;
                else if (
                    s?.status === 'COMPENSATED' ||
                    s?.status === 'COMPENSATING' ||
                    s?.status === 'FAILED'
                ) {
                    acc.compensatedOrFailed += 1;
                }
                return acc;
            },
            { total: 0, completed: 0, awaitingPayment: 0, compensatedOrFailed: 0 }
        );
    }, [sagas]);

    const filteredSagas = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return sortedSagas.filter((s) => {
            const matchStatus =
                statusFilter === 'ALL'
                    ? true
                    : statusFilter === 'COMPENSATED'
                      ? s?.status === 'COMPENSATED' ||
                        s?.status === 'COMPENSATING' ||
                        s?.status === 'FAILED'
                      : s?.status === statusFilter;
            if (!matchStatus) return false;
            if (!q) return true;
            return (
                String(s?.id || '').toLowerCase().includes(q) ||
                String(s?.sagaId || '').toLowerCase().includes(q) ||
                String(s?.bookingId || '').toLowerCase().includes(q) ||
                String(s?.roomId || '').toLowerCase().includes(q) ||
                String(s?.sagaType || '').toLowerCase().includes(q) ||
                String(s?.failureReason || '').toLowerCase().includes(q)
            );
        });
    }, [sortedSagas, statusFilter, searchQuery]);

    const selectedRoomForDemo = useMemo(
        () => rooms.find((r) => String(r.id) === String(selectedRoomId)) || null,
        [rooms, selectedRoomId]
    );

    const hasActiveFilter = Boolean(statusFilter !== 'ALL' || searchQuery.trim());

    const handleResetFilters = () => {
        setStatusFilter('ALL');
        setSearchQuery('');
    };

    const toggleExpand = (sagaKey) => {
        setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(sagaKey)) next.delete(sagaKey);
            else next.add(sagaKey);
            return next;
        });
    };

    const handleRequestRollbackDemo = () => {
        if (!onSimulateRollback || isSimulating || !selectedRoomForDemo) return;
        setIsConfirmRollbackOpen(true);
    };

    const handleRunRollbackDemo = async () => {
        if (!onSimulateRollback || isSimulating || !selectedRoomForDemo) return;
        setIsConfirmRollbackOpen(false);
        setIsSimulating(true);
        pendingExpandLatestRef.current = true;
        try {
            await onSimulateRollback(selectedRoomForDemo);
        } finally {
            setIsSimulating(false);
        }
    };

    const showDemoControls = Boolean(isSysAdminUser && onSimulateRollback);

    return (
        <div id="saga-monitor" className="flex flex-col gap-5">
            {/* 4-Card KPI Summary Strip */}
            <section
                aria-label="Thống kê trạng thái Saga"
                className="bg-surface border border-hairline rounded-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-hairline overflow-hidden"
            >
                <div className="p-4 sm:p-5 border-t-2 border-t-on-surface/20 flex flex-col justify-between gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Tổng lượt Saga
                        </span>
                        <GitBranch
                            size={16}
                            weight="regular"
                            className="text-on-surface-muted shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[24px] leading-[30px] font-semibold text-on-surface tabular-nums">
                        {counts.total}
                    </p>
                    <p className="font-body text-[12px] text-on-surface-muted">
                        Toàn bộ giao dịch điều phối
                    </p>
                </div>

                <div className="p-4 sm:p-5 border-t-2 border-t-primary flex flex-col justify-between gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Thành công
                        </span>
                        <CheckCircle
                            size={16}
                            weight="regular"
                            className="text-status-available-dot shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[24px] leading-[30px] font-semibold text-primary tabular-nums">
                        {counts.completed}
                    </p>
                    <p className="font-body text-[12px] text-status-available-text">
                        Giao dịch đã hoàn tất
                    </p>
                </div>

                <div className="p-4 sm:p-5 border-t-2 border-t-status-info-dot flex flex-col justify-between gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Chờ thanh toán
                        </span>
                        <ClockCountdown
                            size={16}
                            weight="regular"
                            className="text-status-info-dot shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[24px] leading-[30px] font-semibold text-status-info-text tabular-nums">
                        {counts.awaitingPayment}
                    </p>
                    <p className="font-body text-[12px] text-status-info-text">
                        Đang chờ xác nhận thanh toán
                    </p>
                </div>

                <div className="p-4 sm:p-5 border-t-2 border-t-status-pending-dot flex flex-col justify-between gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                            Đã hoàn tác / Thất bại
                        </span>
                        <ArrowCounterClockwise
                            size={16}
                            weight="regular"
                            className="text-status-pending-dot shrink-0"
                            aria-hidden="true"
                        />
                    </div>
                    <p className="font-mono text-[24px] leading-[30px] font-semibold text-status-pending-text tabular-nums">
                        {counts.compensatedOrFailed}
                    </p>
                    <p className="font-body text-[12px] text-status-occupied-text">
                        Đã hoàn tác hoặc thất bại
                    </p>
                </div>
            </section>

            {/* Toolbar: Search, Filter, Refresh & Demo Saga Rollback */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
                    <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
                        <MagnifyingGlass
                            size={17}
                            weight="regular"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-subtle"
                        />
                        <input
                            type="text"
                            aria-label="Tìm kiếm Saga"
                            placeholder="Tìm mã SAGA-*, BK-*, số phòng..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <select
                        aria-label="Lọc theo trạng thái Saga"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="min-h-[44px] w-full sm:w-auto sm:min-w-[240px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả trạng thái ({counts.total})</option>
                        <option value="COMPLETED">
                            Hoàn tất ({counts.completed})
                        </option>
                        <option value="AWAITING_PAYMENT">
                            Chờ thanh toán ({counts.awaitingPayment})
                        </option>
                        <option value="COMPENSATED">
                            Đã hoàn tác / Thất bại ({counts.compensatedOrFailed})
                        </option>
                    </select>

                    <Button
                        variant="secondary"
                        size="md"
                        loading={isLoading}
                        leftIcon={<ArrowsClockwise size={17} weight="regular" aria-hidden="true" />}
                        onClick={() => onRefresh?.()}
                        className="w-full sm:w-auto"
                    >
                        Làm mới
                    </Button>
                </div>

                {showDemoControls && (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-hairline">
                        <select
                            aria-label="Chọn phòng để mô phỏng hoàn tác giao dịch"
                            value={selectedRoomId}
                            onChange={(e) => setSelectedRoomId(e.target.value)}
                            className="min-h-[44px] w-full sm:w-auto sm:min-w-[240px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                        >
                            <option value="">-- Chọn phòng để mô phỏng --</option>
                            {rooms.map((r) => (
                                <option key={r.id} value={r.id}>
                                    Phòng {r.id} · {r.name}
                                </option>
                            ))}
                        </select>

                        <Button
                            variant="danger"
                            size="md"
                            loading={isSimulating}
                            disabled={!selectedRoomForDemo || isSimulating}
                            leftIcon={
                                <ArrowCounterClockwise
                                    size={17}
                                    weight="bold"
                                    aria-hidden="true"
                                />
                            }
                            onClick={handleRequestRollbackDemo}
                            title={
                                selectedRoomForDemo
                                    ? `Mô phỏng lỗi thanh toán cho Phòng ${selectedRoomForDemo.id} để kiểm tra cơ chế hoàn tác`
                                    : 'Vui lòng chọn một phòng trước khi chạy mô phỏng'
                            }
                            className="w-full sm:w-auto"
                        >
                            Mô phỏng hoàn tác giao dịch
                        </Button>
                    </div>
                )}
            </div>

            {/* Accordion List of Saga Executions */}
            <section aria-label="Lịch sử thực thi Saga" className="flex flex-col gap-3">
                {isLoading && sagas.length === 0 ? (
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
                            title="Chưa có bản ghi Saga phù hợp"
                            description={
                                hasActiveFilter
                                    ? 'Không có lượt Saga nào khớp từ khóa tìm kiếm hoặc trạng thái đang lọc.'
                                    : 'Hệ thống chưa ghi nhận phiên điều phối giao dịch nào. Bạn có thể chọn phòng và bấm "Mô phỏng hoàn tác giao dịch" để kiểm tra.'
                            }
                            actionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                        />
                    </div>
                ) : (
                    filteredSagas.map((saga, idx) => {
                        const sagaKey = getSagaKey(saga, idx);
                        const isOpen = expandedIds.has(sagaKey);
                        const steps = Array.isArray(saga.steps) ? saga.steps : [];
                        const statusProps = getSagaStatusToneProps(saga.status);
                        const durationText = formatDuration(saga.createdAt, saga.updatedAt);
                        const safeSagaId = sanitizeEntityIdForDisplay(saga.id || saga.sagaId) || '---';
                        const safeBookingId = sanitizeEntityIdForDisplay(saga.bookingId) || '---';
                        const sagaTypeLabel = SAGA_TYPE_LABELS_VI[saga.sagaType] || saga.sagaType || '';
                        const sagaStatusLabel = SAGA_STATUS_LABELS_VI[saga.status] || 'Đang xử lý';
                        const currentStepLabel = STEP_LABELS_VI[saga.currentStep] || '---';

                        return (
                            <details
                                key={sagaKey}
                                open={isOpen}
                                className="bg-surface border border-hairline rounded-card overflow-hidden transition-colors duration-150 open:border-primary/30"
                            >
                                <summary
                                    onClick={(e) => {
                                        e.preventDefault();
                                        toggleExpand(sagaKey);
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
                                                        Đơn:{' '}
                                                        <strong className="text-on-surface">
                                                            {safeBookingId}
                                                        </strong>
                                                    </span>
                                                    <span>
                                                        Phòng{' '}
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
                                                {steps.length} bước
                                            </span>
                                            <div className="text-left lg:text-right font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                                                <div>{formatDateTime(saga.createdAt)}</div>
                                                <div className="text-[11px] text-on-surface-muted">
                                                    Thời gian xử lý: {durationText}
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
                                                    Nguyên nhân kích hoạt bù trừ:{' '}
                                                </strong>
                                                <span>{saga.failureReason}</span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Metadata Row */}
                                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-body text-on-surface-muted bg-surface border border-hairline rounded-control px-3.5 py-2.5">
                                        <span>
                                            Trạng thái:{' '}
                                            <strong className="text-on-surface">
                                                {sagaStatusLabel}
                                            </strong>
                                        </span>
                                        <span>
                                            Bước hiện tại:{' '}
                                            <strong className="text-on-surface">
                                                {currentStepLabel}
                                            </strong>
                                        </span>
                                        <span>
                                            Cập nhật:{' '}
                                            <strong className="font-mono text-on-surface tabular-nums">
                                                {formatDateTime(saga.updatedAt)}
                                            </strong>
                                        </span>
                                    </div>

                                    {/* Steps Timeline */}
                                    {steps.length === 0 ? (
                                        <p className="font-body text-body-sm text-on-surface-muted italic">
                                            Chưa có log chi tiết từng bước cho phiên Saga này.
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
                                                                    {SAGA_STEP_ACTION_LABELS_VI[step.action] || 'Thực thi'}
                                                                </span>
                                                                <span className="font-label text-[13px] font-semibold text-on-surface">
                                                                    {STEP_LABELS_VI[step.stepName] || 'Xử lý giao dịch'}
                                                                </span>
                                                                <StatusPill
                                                                    tone={getStepStatusTone(
                                                                        step.status
                                                                    )}
                                                                    label={
                                                                        SAGA_STATUS_LABELS_VI[step.status] || 'Không rõ'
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

            {/* Confirmation Dialog for Saga Rollback Demo */}
            <ConfirmDialog
                isOpen={isConfirmRollbackOpen}
                onClose={() => setIsConfirmRollbackOpen(false)}
                onConfirm={handleRunRollbackDemo}
                tone="danger"
                isLoading={isSimulating}
                title="Xác nhận mô phỏng hoàn tác giao dịch?"
                description={
                    selectedRoomForDemo
                        ? `Hệ thống sẽ tạo một đơn thử nghiệm trên Phòng ${selectedRoomForDemo.id} (${selectedRoomForDemo.name}) sau 30 ngày và giả lập lỗi thanh toán để kiểm tra quy trình tự động hoàn tác. Lịch sử điều phối sẽ ghi nhận phiên mô phỏng này.`
                        : undefined
                }
                confirmLabel="Chạy mô phỏng"
                cancelLabel="Hủy bỏ"
            />
        </div>
    );
}
