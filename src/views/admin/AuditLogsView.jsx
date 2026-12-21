import React, { useEffect, useMemo, useState } from 'react';
import {
    ArrowsClockwise,
    ClockCounterClockwise,
    MagnifyingGlass,
    WarningCircle,
} from '@phosphor-icons/react';
import {
    getAuditActionLabel,
    getRoleDisplayName,
    sanitizeEntityIdForDisplay,
    sanitizeTechnicalCopy,
} from '../../utils/displayLabels.js';
import {
    Button,
    EmptyState,
    SkeletonBlock,
    StatusPill,
} from '../../components/ui/index.js';
import PaginationView from '../common/PaginationView.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

const PAGE_SIZE = 20;

const ENTITY_OPTIONS = [
    { value: 'ALL', labelVi: 'Tất cả phân hệ', labelEn: 'All modules' },
    { value: 'ROOM', labelVi: 'Phòng', labelEn: 'Rooms' },
    { value: 'BOOKING', labelVi: 'Đặt phòng', labelEn: 'Bookings' },
    { value: 'TRANSACTION', labelVi: 'Sổ quỹ / Giao dịch', labelEn: 'Ledger / Transactions' },
    { value: 'STAFF', labelVi: 'Nhân sự', labelEn: 'Staff' },
    { value: 'ROLE', labelVi: 'Phân quyền', labelEn: 'Roles' },
];

const ENTITY_LABELS = {
    ROOM: { labelVi: 'Phòng', labelEn: 'Room', tone: 'info' },
    BOOKING: { labelVi: 'Đặt phòng', labelEn: 'Booking', tone: 'available' },
    TRANSACTION: { labelVi: 'Sổ quỹ', labelEn: 'Ledger', tone: 'pending' },
    STAFF: { labelVi: 'Nhân sự', labelEn: 'Staff', tone: 'neutral' },
    ROLE: { labelVi: 'Phân quyền', labelEn: 'Role', tone: 'occupied' },
};

function formatLogTime(value, dateLocaleTag) {
    if (!value) return '---';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString(dateLocaleTag, {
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
    rolesConfig = [],
    error = false,
    isLoading = false,
    onRefresh,
}) {
    const { locale, dateLocaleTag, tx } = useI18n();
    const [searchText, setSearchText] = useState('');
    const [entityFilter, setEntityFilter] = useState('ALL');
    const [currentPage, setCurrentPage] = useState(1);

    const filteredLogs = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return (auditLogs || []).filter(item => {
            if (entityFilter !== 'ALL' && (item.entityType || '').toUpperCase() !== entityFilter) {
                return false;
            }
            if (!q) return true;
            const actionLabel = getAuditActionLabel(item.action, locale);
            const cleanedSummary = sanitizeTechnicalCopy(item.summary, rolesConfig, locale);
            const safeEntityId = sanitizeEntityIdForDisplay(item.entityId);
            return (
                (item.actorUsername || '').toLowerCase().includes(q) ||
                (item.actorName || '').toLowerCase().includes(q) ||
                actionLabel.toLowerCase().includes(q) ||
                (item.action || '').toLowerCase().includes(q) ||
                safeEntityId.toLowerCase().includes(q) ||
                cleanedSummary.toLowerCase().includes(q)
            );
        });
    }, [auditLogs, entityFilter, searchText, rolesConfig, locale]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchText, entityFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const visibleLogs = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE;
        return filteredLogs.slice(start, start + PAGE_SIZE);
    }, [filteredLogs, currentPage]);

    const hasActiveFilter = Boolean(searchText.trim() || entityFilter !== 'ALL');

    const handleResetFilters = () => {
        setSearchText('');
        setEntityFilter('ALL');
    };

    const handlePageChange = (page) => {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    };

    return (
        <div className="flex flex-col gap-5">
            {/* Error Banner when cached logs exist */}
            {error && auditLogs.length > 0 && (
                <div
                    role="alert"
                    className="bg-status-occupied-bg/60 border border-status-occupied-dot/30 rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                    <div className="flex items-center gap-2.5 text-status-occupied-text font-body text-body-sm">
                        <WarningCircle size={18} weight="fill" className="shrink-0" aria-hidden="true" />
                        <span>{tx('Không thể tải nhật ký hoạt động mới nhất từ máy chủ.', 'Unable to refresh audit logs from the server.')}</span>
                    </div>
                    {onRefresh && (
                        <Button
                            variant="secondary"
                            size="sm"
                            loading={isLoading}
                            leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                            onClick={() => onRefresh()}
                        >
                            {tx('Thử lại', 'Retry')}
                        </Button>
                    )}
                </div>
            )}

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
                            aria-label={tx('Tìm kiếm nhật ký hoạt động', 'Search audit logs')}
                            value={searchText}
                            onChange={e => setSearchText(e.target.value)}
                            placeholder={tx('Tìm theo người thực hiện, mã đối tượng, nội dung...', 'Search actor, entity ID, summary...')}
                            className="w-full min-h-[44px] pl-9 pr-3 rounded-control border border-hairline bg-canvas text-[14px] text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                        />
                    </div>

                    <select
                        value={entityFilter}
                        onChange={e => setEntityFilter(e.target.value)}
                        aria-label={tx('Lọc theo phân hệ', 'Filter by module')}
                        className="min-h-[44px] px-3 rounded-control border border-hairline bg-canvas text-[14px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary cursor-pointer"
                    >
                        {ENTITY_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>
                                {tx(opt.labelVi, opt.labelEn)}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                        {tx('{n} bản ghi', '{n} entries', { n: filteredLogs.length })}
                    </span>
                    <Button
                        variant="secondary"
                        size="sm"
                        loading={isLoading}
                        leftIcon={<ArrowsClockwise size={16} weight="regular" aria-hidden="true" />}
                        onClick={() => onRefresh?.()}
                        className="min-h-[40px] sm:min-h-[36px]"
                    >
                        {tx('Làm mới', 'Refresh')}
                    </Button>
                </div>
            </div>

            {/* Responsive Audit Logs List + Pagination */}
            <div className="flex flex-col gap-3 md:gap-0 md:bg-surface md:border md:border-hairline md:rounded-card md:overflow-hidden md:shadow-card">
                {error && auditLogs.length === 0 ? (
                    <div className="bg-surface border border-hairline rounded-card md:border-0 md:rounded-none p-8">
                        <EmptyState
                            icon={WarningCircle}
                            title={tx('Không thể tải nhật ký hoạt động', 'Unable to load audit logs')}
                            description={tx('Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng thử lại.', 'A server connection error occurred. Please try again.')}
                            action={
                                onRefresh ? (
                                    <Button
                                        variant="primary"
                                        size="md"
                                        loading={isLoading}
                                        leftIcon={<ArrowsClockwise size={16} weight="regular" aria-hidden="true" />}
                                        onClick={() => onRefresh()}
                                    >
                                        {tx('Thử lại', 'Retry')}
                                    </Button>
                                ) : undefined
                            }
                        />
                    </div>
                ) : isLoading && auditLogs.length === 0 ? (
                    <div className="bg-surface border border-hairline rounded-card md:border-0 md:rounded-none p-6 flex flex-col gap-3">
                        <SkeletonBlock className="h-10 w-full" />
                        <SkeletonBlock className="h-10 w-full" />
                        <SkeletonBlock className="h-10 w-full" />
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <div className="bg-surface border border-hairline rounded-card md:border-0 md:rounded-none p-8">
                        <EmptyState
                            icon={ClockCounterClockwise}
                            title={tx('Chưa có nhật ký hoạt động phù hợp', 'No matching audit entries')}
                            description={tx('Mọi thao tác quản lý phòng, đặt phòng, duyệt giao dịch, nhân sự và phân quyền sẽ được ghi lại tại đây.', 'Changes to rooms, bookings, transactions, staff, and roles are recorded here.')}
                            actionLabel={hasActiveFilter ? tx('Đặt lại bộ lọc', 'Reset filters') : undefined}
                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                        />
                    </div>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div
                            tabIndex={0}
                            role="region"
                            aria-label={tx('Nhật ký hoạt động hệ thống', 'System audit logs')}
                            className="hidden md:block overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-hairline bg-canvas/70">
                                        <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle whitespace-nowrap">
                                            {tx('Thời gian', 'Time')}
                                        </th>
                                        <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle whitespace-nowrap">
                                            {tx('Người thao tác', 'Actor')}
                                        </th>
                                        <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle whitespace-nowrap">
                                            {tx('Phân hệ', 'Module')}
                                        </th>
                                        <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle whitespace-nowrap">
                                            {tx('Hành động', 'Action')}
                                        </th>
                                        <th className="py-3 px-4 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                                            {tx('Chi tiết thay đổi', 'Summary')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {visibleLogs.map(log => {
                                        const badge = ENTITY_LABELS[(log.entityType || '').toUpperCase()] || {
                                            labelVi: 'Khác',
                                            labelEn: 'Other',
                                            tone: 'neutral',
                                        };
                                        const actionLabel = getAuditActionLabel(log.action, locale);
                                        const roleLabel = log.actorRole
                                            ? getRoleDisplayName(log.actorRole, rolesConfig, locale)
                                            : '';
                                        const safeEntityId = sanitizeEntityIdForDisplay(log.entityId);
                                        const cleanedSummary = sanitizeTechnicalCopy(log.summary, rolesConfig, locale);
                                        return (
                                            <tr key={log.id} className="hover:bg-canvas/50 transition-colors">
                                                <td className="py-3 px-4 font-mono text-mono-xs text-on-surface-muted whitespace-nowrap tabular-nums">
                                                    {formatLogTime(log.createdAt, dateLocaleTag)}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="flex flex-col">
                                                        <span className="font-body text-[14px] font-medium text-on-surface">
                                                            {log.actorName || log.actorUsername || tx('Hệ thống', 'System')}
                                                        </span>
                                                        <span className="font-body text-[12px] text-on-surface-subtle">
                                                            {log.actorUsername ? `@${log.actorUsername}` : tx('Hệ thống', 'System')}
                                                            {roleLabel ? ` · ${roleLabel}` : ''}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <StatusPill tone={badge.tone} label={tx(badge.labelVi, badge.labelEn)} />
                                                </td>
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <span className="font-label text-[12px] font-medium px-2.5 py-1 rounded-full bg-surface-recessed text-on-surface">
                                                        {actionLabel}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="font-body text-[14px] text-on-surface">
                                                            {cleanedSummary || '---'}
                                                        </span>
                                                        {(safeEntityId || log.ipAddress) && (
                                                            <span className="font-mono text-mono-xs text-on-surface-subtle">
                                                                {safeEntityId ? `${tx('Mã', 'ID')}: ${safeEntityId}` : ''}
                                                                {safeEntityId && log.ipAddress ? ' · ' : ''}
                                                                {log.ipAddress ? `IP: ${log.ipAddress}` : ''}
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

                        {/* Mobile Card List */}
                        <div className="md:hidden flex flex-col gap-3">
                            {visibleLogs.map(log => {
                                const badge = ENTITY_LABELS[(log.entityType || '').toUpperCase()] || {
                                    labelVi: 'Khác',
                                    labelEn: 'Other',
                                    tone: 'neutral',
                                };
                                const actionLabel = getAuditActionLabel(log.action, locale);
                                const roleLabel = log.actorRole
                                    ? getRoleDisplayName(log.actorRole, rolesConfig, locale)
                                    : '';
                                const safeEntityId = sanitizeEntityIdForDisplay(log.entityId);
                                const cleanedSummary = sanitizeTechnicalCopy(log.summary, rolesConfig, locale);
                                return (
                                    <article
                                        key={log.id}
                                        className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-2.5"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <StatusPill tone={badge.tone} label={tx(badge.labelVi, badge.labelEn)} size="sm" />
                                            <span className="font-mono text-[11px] text-on-surface-subtle tabular-nums">
                                                {formatLogTime(log.createdAt, dateLocaleTag)}
                                            </span>
                                        </div>

                                        <div>
                                            <span className="inline-block font-label text-[12px] px-2.5 py-0.5 rounded-full bg-surface-recessed text-on-surface font-medium">
                                                {actionLabel}
                                            </span>
                                        </div>

                                        <p className="font-body text-body-sm text-on-surface break-words">
                                            {cleanedSummary || '---'}
                                        </p>

                                        <div className="pt-2 border-t border-hairline flex flex-col gap-1">
                                            <div className="font-body text-[13px] font-medium text-on-surface">
                                                {log.actorName || log.actorUsername || tx('Hệ thống', 'System')}{' '}
                                                <span className="font-body text-[12px] font-normal text-on-surface-subtle">
                                                    {log.actorUsername ? `@${log.actorUsername}` : ''}
                                                    {roleLabel ? ` · ${roleLabel}` : ''}
                                                </span>
                                            </div>
                                            {(safeEntityId || log.ipAddress) && (
                                                <div className="font-mono text-[11px] text-on-surface-subtle break-all">
                                                    {safeEntityId ? `${tx('Mã', 'ID')}: ${safeEntityId}` : ''}
                                                    {safeEntityId && log.ipAddress ? ' · ' : ''}
                                                    {log.ipAddress ? `IP: ${log.ipAddress}` : ''}
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>

                        {/* Pagination Footer */}
                        <div className="bg-surface border border-hairline rounded-card overflow-hidden md:border-0 md:rounded-none [&_nav_button]:min-h-[44px] [&_nav_button]:min-w-[44px] sm:[&_nav_button]:min-h-[36px] sm:[&_nav_button]:min-w-[36px]">
                            <PaginationView
                                currentPage={currentPage}
                                pageSize={PAGE_SIZE}
                                totalItems={filteredLogs.length}
                                onPageChange={handlePageChange}
                                viewMode="paginate"
                                itemLabel={tx('bản ghi', 'entries')}
                            />
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
