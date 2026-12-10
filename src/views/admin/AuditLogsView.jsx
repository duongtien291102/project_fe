import React, { useMemo, useState } from 'react';
import {
    ArrowsClockwise,
    ClockCounterClockwise,
    MagnifyingGlass,
} from '@phosphor-icons/react';
import {
    Button,
    EmptyState,
    SkeletonBlock,
    StatusPill,
} from '../../components/ui/index.js';

const ENTITY_OPTIONS = [
    { value: 'ALL', label: 'Tất cả phân hệ' },
    { value: 'ROOM', label: 'Phòng' },
    { value: 'BOOKING', label: 'Đặt phòng' },
    { value: 'TRANSACTION', label: 'Sổ quỹ / Giao dịch' },
    { value: 'STAFF', label: 'Nhân sự' },
    { value: 'ROLE', label: 'Phân quyền RBAC' },
];

const ENTITY_LABELS = {
    ROOM: { label: 'Phòng', tone: 'info' },
    BOOKING: { label: 'Đặt phòng', tone: 'available' },
    TRANSACTION: { label: 'Sổ quỹ', tone: 'pending' },
    STAFF: { label: 'Nhân sự', tone: 'neutral' },
    ROLE: { label: 'Phân quyền', tone: 'occupied' },
};

function formatLogTime(value) {
    if (!value) return '---';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

export default function AuditLogsView({
    auditLogs = [],
    isLoading = false,
    onRefresh,
}) {
    const [searchText, setSearchText] = useState('');
    const [entityFilter, setEntityFilter] = useState('ALL');

    const filteredLogs = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return (auditLogs || []).filter(item => {
            if (entityFilter !== 'ALL' && (item.entityType || '').toUpperCase() !== entityFilter) {
                return false;
            }
            if (!q) return true;
            return (
                (item.actorUsername || '').toLowerCase().includes(q) ||
                (item.actorName || '').toLowerCase().includes(q) ||
                (item.action || '').toLowerCase().includes(q) ||
                (item.entityId || '').toLowerCase().includes(q) ||
                (item.summary || '').toLowerCase().includes(q)
            );
        });
    }, [auditLogs, entityFilter, searchText]);

    return (
        <div className="flex flex-col gap-6">
            {/* Filter & Toolbar */}
            <div className="bg-surface border border-hairline rounded-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-card">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                    <div className="relative flex-1 max-w-md">
                        <MagnifyingGlass
                            size={16}
                            weight="regular"
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-subtle pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            type="text"
                            value={searchText}
                            onChange={e => setSearchText(e.target.value)}
                            placeholder="Tìm theo người thực hiện, mã đối tượng, nội dung..."
                            className="w-full min-h-[40px] pl-9 pr-3 rounded-control border border-hairline bg-canvas text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                        />
                    </div>

                    <select
                        value={entityFilter}
                        onChange={e => setEntityFilter(e.target.value)}
                        aria-label="Lọc theo phân hệ"
                        className="min-h-[40px] px-3 rounded-control border border-hairline bg-canvas text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                    >
                        {ENTITY_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        {filteredLogs.length} bản ghi
                    </span>
                    <Button
                        variant="secondary"
                        size="sm"
                        loading={isLoading}
                        leftIcon={<ArrowsClockwise size={16} weight="regular" aria-hidden="true" />}
                        onClick={() => onRefresh?.()}
                    >
                        Làm mới
                    </Button>
                </div>
            </div>

            {/* Table */}
            <div className="bg-surface border border-hairline rounded-card overflow-hidden shadow-card">
                {isLoading && auditLogs.length === 0 ? (
                    <div className="p-6 flex flex-col gap-3">
                        <SkeletonBlock className="h-10 w-full" />
                        <SkeletonBlock className="h-10 w-full" />
                        <SkeletonBlock className="h-10 w-full" />
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <div className="p-8">
                        <EmptyState
                            icon={<ClockCounterClockwise size={32} weight="regular" />}
                            title="Chưa có nhật ký hoạt động phù hợp"
                            description="Mọi thao tác quản lý phòng, đặt phòng, duyệt giao dịch, nhân sự và phân quyền sẽ được ghi lại tại đây."
                        />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-hairline bg-canvas/70">
                                    <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                                        Thời gian
                                    </th>
                                    <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                                        Người thao tác
                                    </th>
                                    <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                                        Phân hệ
                                    </th>
                                    <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                                        Hành động
                                    </th>
                                    <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                                        Chi tiết thay đổi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-hairline">
                                {filteredLogs.map(log => {
                                    const badge = ENTITY_LABELS[(log.entityType || '').toUpperCase()] || {
                                        label: log.entityType || 'Khác',
                                        tone: 'neutral',
                                    };
                                    return (
                                        <tr key={log.id} className="hover:bg-canvas/50 transition-colors">
                                            <td className="py-3 px-4 font-mono text-mono-xs text-on-surface-muted whitespace-nowrap tabular-nums">
                                                {formatLogTime(log.createdAt)}
                                            </td>
                                            <td className="py-3 px-4">
                                                <div className="flex flex-col">
                                                    <span className="font-body text-[14px] font-medium text-on-surface">
                                                        {log.actorName || log.actorUsername || 'Hệ thống'}
                                                    </span>
                                                    <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                        @{log.actorUsername || 'system'}
                                                        {log.actorRole ? ` · ${log.actorRole}` : ''}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <StatusPill tone={badge.tone} label={badge.label} />
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <span className="font-mono text-mono-xs px-2 py-1 rounded bg-surface-recessed text-on-surface">
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4">
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="font-body text-[14px] text-on-surface">
                                                        {log.summary || '---'}
                                                    </span>
                                                    {log.entityId && (
                                                        <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                            Mã: {log.entityId}
                                                            {log.ipAddress ? ` · IP: ${log.ipAddress}` : ''}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
