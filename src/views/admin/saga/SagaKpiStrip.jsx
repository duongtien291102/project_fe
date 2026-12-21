/**
 * Dải 4 thẻ KPI tổng quan trạng thái thực thi Saga.
 */

import React from 'react';
import {
    ArrowCounterClockwise,
    CheckCircle,
    ClockCountdown,
    GitBranch,
} from '@phosphor-icons/react';

export default function SagaKpiStrip({ counts }) {
    return (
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
    );
}
