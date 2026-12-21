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
    MagnifyingGlass,
} from '@phosphor-icons/react';
import { Button, ConfirmDialog } from '../../components/ui/index.js';
import SagaKpiStrip from './saga/SagaKpiStrip.jsx';
import SagaStepAccordion, { getSagaKey, parseInstantMs } from './saga/SagaStepAccordion.jsx';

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
            <SagaKpiStrip counts={counts} />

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

            <SagaStepAccordion
                sagasCount={sagas.length}
                filteredSagas={filteredSagas}
                isLoading={isLoading}
                expandedIds={expandedIds}
                hasActiveFilter={hasActiveFilter}
                onToggleExpand={toggleExpand}
                onResetFilters={handleResetFilters}
            />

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
