/**
 * Danh bạ Khách hàng & CSKH (Guest CRM): KPI tổng quan, bộ lọc đa tiêu chí,
 * xếp hạng Loyalty Tier (tự động + chỉnh tay bởi Admin/Giám đốc) và mở Thông tin khách hàng.
 */

import React, { useMemo, useState } from 'react';
import {
    AddressBook,
    ArrowsClockwise,
    Cake,
    Crown,
    IdentificationCard,
    MagnifyingGlass,
    UsersThree,
    WarningCircle,
} from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { formatDateVi } from '../../utils/dateUtils.js';
import { getLoyaltyTierMeta, translatePreferencePreset } from '../../utils/loyaltyUtils.js';
import { Button, EmptyState, SkeletonBlock } from '../../components/ui/index.js';
import PaginationView from '../common/PaginationView.jsx';
import { CustomerFlagBadge, LoyaltyTierBadge } from '../common/LoyaltyTierBadge.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function CustomersView({
    customers = [],
    kpi = null,
    error = false,
    isLoading = false,
    onRetry,
    onOpenCustomerDetail,
}) {
    const { locale, tx } = useI18n();
    const PAGE_SIZE = 10;
    const [searchVal, setSearchVal] = useState('');
    const [tierFilter, setTierFilter] = useState('ALL');
    const [segmentFilter, setSegmentFilter] = useState('ALL');
    const [flagFilter, setFlagFilter] = useState('ALL');
    const [sortBy, setSortBy] = useState('spent');
    const [currentPage, setCurrentPage] = useState(1);

    const effectiveKpi = useMemo(() => {
        if (kpi) return kpi;
        const total = customers.length;
        const returning = customers.filter((c) => c.returningGuest).length;
        const vipAndGold = customers.filter(
            (c) => c.effectiveTier === 'VIP' || c.effectiveTier === 'GOLD'
        ).length;
        const birthdays = customers.filter((c) => c.upcomingBirthday).length;
        const watchlist = customers.filter((c) => c.flagStatus === 'WATCHLIST').length;
        return {
            totalCustomers: total,
            returningCustomers: returning,
            retentionRate: total > 0 ? Math.round((returning * 1000) / total) / 10 : 0,
            vipAndGoldCount: vipAndGold,
            upcomingBirthdaysCount: birthdays,
            watchlistCount: watchlist,
        };
    }, [kpi, customers]);

    const filteredCustomers = useMemo(() => {
        const q = searchVal.trim().toLowerCase();
        const qDigits = q.replace(/\D/g, '');
        const list = customers.filter((c) => {
            if (q) {
                const match =
                    (c.id && c.id.toLowerCase().includes(q)) ||
                    (c.fullName && c.fullName.toLowerCase().includes(q)) ||
                    (c.phone && c.phone.toLowerCase().includes(q)) ||
                    (qDigits && c.normalizedPhone && c.normalizedPhone.includes(qDigits)) ||
                    (c.cccd && c.cccd.toLowerCase().includes(q)) ||
                    (c.email && c.email.toLowerCase().includes(q)) ||
                    (c.companyName && c.companyName.toLowerCase().includes(q)) ||
                    (Array.isArray(c.preferences) &&
                        c.preferences.some((t) => t.toLowerCase().includes(q)));
                if (!match) return false;
            }
            if (tierFilter !== 'ALL' && c.effectiveTier !== tierFilter) return false;
            if (flagFilter !== 'ALL' && c.flagStatus !== flagFilter) return false;
            if (segmentFilter === 'RETURNING' && !c.returningGuest) return false;
            if (segmentFilter === 'NEW_GUEST' && c.returningGuest) return false;
            if (segmentFilter === 'ACTIVE' && !(c.activeBookings > 0)) return false;
            if (segmentFilter === 'BIRTHDAY' && !c.upcomingBirthday) return false;
            if (segmentFilter === 'HAS_ACCOUNT' && !c.hasAccount) return false;
            if (segmentFilter === 'WALK_IN' && c.hasAccount) return false;
            return true;
        });

        const tierRank = { NEW: 0, MEMBER: 1, SILVER: 2, GOLD: 3, VIP: 4 };
        return [...list].sort((a, b) => {
            switch (sortBy) {
                case 'stays':
                    return (b.completedStays || 0) - (a.completedStays || 0) || (b.totalSpent || 0) - (a.totalSpent || 0);
                case 'tier':
                    return (tierRank[b.effectiveTier] || 0) - (tierRank[a.effectiveTier] || 0) || (b.totalSpent || 0) - (a.totalSpent || 0);
                case 'recent':
                    return String(b.lastStayDate || '').localeCompare(String(a.lastStayDate || ''));
                case 'birthday':
                    return (a.daysUntilBirthday ?? 999) - (b.daysUntilBirthday ?? 999);
                case 'name':
                    return String(a.fullName || '').localeCompare(String(b.fullName || ''), 'vi');
                default:
                    return (b.totalSpent || 0) - (a.totalSpent || 0) || (b.completedStays || 0) - (a.completedStays || 0);
            }
        });
    }, [customers, searchVal, tierFilter, segmentFilter, flagFilter, sortBy]);

    const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const visibleCustomers = filteredCustomers.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE
    );
    const hasActiveFilter = Boolean(
        searchVal.trim() || tierFilter !== 'ALL' || segmentFilter !== 'ALL' || flagFilter !== 'ALL'
    );

    const handleResetFilters = () => {
        setSearchVal('');
        setTierFilter('ALL');
        setSegmentFilter('ALL');
        setFlagFilter('ALL');
        setCurrentPage(1);
    };

    const kpiCards = [
        {
            label: tx('Tổng khách hàng', 'Total guests'),
            value: effectiveKpi.totalCustomers,
            sub: tx('Online + Walk-in', 'Online + Walk-in'),
            Icon: UsersThree,
            tone: 'text-on-surface',
            onClick: () => handleResetFilters(),
        },
        {
            label: tx('Khách quay lại', 'Returning guests'),
            value: effectiveKpi.returningCustomers,
            sub: tx('Tỷ lệ {rate}%', '{rate}% retention', { rate: effectiveKpi.retentionRate }),
            Icon: AddressBook,
            tone: 'text-primary',
            onClick: () => {
                setSegmentFilter('RETURNING');
                setCurrentPage(1);
            },
        },
        {
            label: tx('Hạng Vàng & Priority', 'Gold & Priority'),
            value: effectiveKpi.vipAndGoldCount,
            sub: tx('Giảm 5% – 10%', '5% – 10% off'),
            Icon: Crown,
            tone: 'text-[#92400E]',
            onClick: () => {
                setTierFilter((prev) => (prev === 'VIP' ? 'GOLD' : 'VIP'));
                setCurrentPage(1);
            },
        },
        {
            label: tx('Sắp sinh nhật', 'Upcoming birthdays'),
            value: effectiveKpi.upcomingBirthdaysCount,
            sub: tx('Trong 7 ngày tới', 'Next 7 days'),
            Icon: Cake,
            tone: 'text-status-info-text',
            onClick: () => {
                setSegmentFilter('BIRTHDAY');
                setCurrentPage(1);
            },
        },
        {
            label: tx('Cần lưu ý (CSKH)', 'Watchlist (CRM)'),
            value: effectiveKpi.watchlistCount,
            sub: tx('Cờ cảnh báo', 'Attention flag'),
            Icon: WarningCircle,
            tone: 'text-status-occupied-text',
            onClick: () => {
                setFlagFilter('WATCHLIST');
                setCurrentPage(1);
            },
        },
    ];

    return (
        <div id="customers-management" className="flex flex-col gap-5">
            {/* KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                {kpiCards.map((card) => {
                    const { Icon } = card;
                    return (
                        <button
                            key={card.label}
                            type="button"
                            onClick={card.onClick}
                            className="bg-surface border border-hairline hover:border-primary/40 rounded-card p-4 text-left flex flex-col gap-1.5 transition-colors cursor-pointer"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-subtle truncate">
                                    {card.label}
                                </span>
                                <Icon size={17} weight="regular" className={`${card.tone} shrink-0`} aria-hidden="true" />
                            </div>
                            <span className={`font-mono text-[24px] leading-[30px] font-semibold tabular-nums ${card.tone}`}>
                                {card.value ?? 0}
                            </span>
                            <span className="font-body text-[12px] text-on-surface-muted truncate">
                                {card.sub}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Error Banner */}
            {error && (
                <div
                    role="alert"
                    className="bg-status-occupied-bg/60 border border-status-occupied-dot/30 rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                    <div className="flex items-center gap-2.5 text-status-occupied-text font-body text-body-sm">
                        <WarningCircle size={18} weight="fill" className="shrink-0" aria-hidden="true" />
                        <span>{tx('Không thể tải danh sách khách hàng từ máy chủ.', 'Unable to load customers from the server.')}</span>
                    </div>
                    {onRetry && (
                        <Button
                            variant="secondary"
                            size="sm"
                            loading={isLoading}
                            leftIcon={<ArrowsClockwise size={15} weight="regular" aria-hidden="true" />}
                            onClick={onRetry}
                        >
                            {tx('Thử lại', 'Retry')}
                        </Button>
                    )}
                </div>
            )}

            {/* Filter Toolbar */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3">
                <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                    <div className="relative flex-1 min-w-[220px]">
                        <MagnifyingGlass
                            size={17}
                            weight="regular"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-subtle"
                        />
                        <input
                            type="text"
                            aria-label={tx('Tìm kiếm khách hàng', 'Search customers')}
                            placeholder={tx('Tìm tên khách, SĐT, CCCD, email, sở thích, công ty...', 'Search name, phone, ID, email, preferences, company...')}
                            value={searchVal}
                            onChange={(e) => {
                                setSearchVal(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:flex lg:flex-wrap gap-2">
                        <select
                            aria-label={tx('Lọc theo hạng khách hàng', 'Filter by loyalty tier')}
                            value={tierFilter}
                            onChange={(e) => {
                                setTierFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="min-h-[44px] rounded-control border border-hairline bg-surface px-3 font-body text-body-sm text-on-surface cursor-pointer"
                        >
                            <option value="ALL">{tx('Tất cả hạng', 'All tiers')}</option>
                            <option value="VIP">{tx('Hạng Priority (-10%)', 'Priority (-10%)')}</option>
                            <option value="GOLD">{tx('Hạng Vàng (-5%)', 'Gold (-5%)')}</option>
                            <option value="SILVER">{tx('Hạng Bạc (-3%)', 'Silver (-3%)')}</option>
                            <option value="MEMBER">{tx('Thân thiết', 'Member')}</option>
                            <option value="NEW">{tx('Khách mới', 'New Guest')}</option>
                        </select>

                        <select
                            aria-label={tx('Lọc theo nhóm khách', 'Filter by segment')}
                            value={segmentFilter}
                            onChange={(e) => {
                                setSegmentFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="min-h-[44px] rounded-control border border-hairline bg-surface px-3 font-body text-body-sm text-on-surface cursor-pointer"
                        >
                            <option value="ALL">{tx('Tất cả nhóm', 'All segments')}</option>
                            <option value="RETURNING">{tx('Khách quay lại', 'Returning guests')}</option>
                            <option value="NEW_GUEST">{tx('Chưa hoàn thành ở', 'No completed stays')}</option>
                            <option value="ACTIVE">{tx('Đang lưu trú / Sắp tới', 'In-house / Upcoming')}</option>
                            <option value="BIRTHDAY">{tx('Sắp sinh nhật (7 ngày)', 'Upcoming birthday (7d)')}</option>
                            <option value="HAS_ACCOUNT">{tx('Có tài khoản Online', 'Online account')}</option>
                            <option value="WALK_IN">{tx('Khách Walk-in', 'Walk-in guest')}</option>
                        </select>

                        <select
                            aria-label={tx('Lọc theo cờ chăm sóc', 'Filter by CRM flag')}
                            value={flagFilter}
                            onChange={(e) => {
                                setFlagFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="min-h-[44px] rounded-control border border-hairline bg-surface px-3 font-body text-body-sm text-on-surface cursor-pointer"
                        >
                            <option value="ALL">{tx('Tất cả cờ CSKH', 'All CRM flags')}</option>
                            <option value="VIP_ATTENTION">{tx('Ưu tiên đặc biệt', 'Priority Attention')}</option>
                            <option value="WATCHLIST">{tx('Cần lưu ý', 'Watchlist')}</option>
                            <option value="NORMAL">{tx('Bình thường', 'Standard')}</option>
                        </select>

                        <select
                            aria-label={tx('Sắp xếp khách hàng', 'Sort customers')}
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="min-h-[44px] rounded-control border border-hairline bg-surface px-3 font-body text-body-sm text-on-surface cursor-pointer"
                        >
                            <option value="spent">{tx('Chi tiêu cao nhất', 'Highest spend')}</option>
                            <option value="stays">{tx('Số lần lưu trú nhiều nhất', 'Most stays')}</option>
                            <option value="tier">{tx('Hạng cao nhất', 'Highest tier')}</option>
                            <option value="recent">{tx('Lưu trú gần nhất', 'Most recent stay')}</option>
                            <option value="birthday">{tx('Sinh nhật gần nhất', 'Nearest birthday')}</option>
                            <option value="name">{tx('Tên A → Z', 'Name A → Z')}</option>
                        </select>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-on-surface-subtle">
                    <span className="font-mono tabular-nums">
                        {tx('Hiển thị {shown} / {total} hồ sơ khách hàng', 'Showing {shown} / {total} customer profiles', {
                            shown: filteredCustomers.length,
                            total: customers.length,
                        })}
                    </span>
                    <div className="flex items-center gap-2">
                        {hasActiveFilter && (
                            <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                                {tx('Đặt lại bộ lọc', 'Reset filters')}
                            </Button>
                        )}
                        {onRetry && (
                            <Button
                                variant="secondary"
                                size="sm"
                                loading={isLoading}
                                leftIcon={<ArrowsClockwise size={14} aria-hidden="true" />}
                                onClick={onRetry}
                            >
                                {tx('Làm mới', 'Refresh')}
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Table & Mobile Cards */}
            <div className="bg-surface border border-hairline rounded-card overflow-hidden">
                {isLoading && customers.length === 0 ? (
                    <div className="p-5 flex flex-col gap-3">
                        {[0, 1, 2, 3].map((idx) => (
                            <SkeletonBlock key={idx} className="h-14 w-full" />
                        ))}
                    </div>
                ) : visibleCustomers.length === 0 ? (
                    <div className="p-6">
                        <EmptyState
                            icon={AddressBook}
                            title={tx('Không tìm thấy khách hàng phù hợp', 'No matching customers')}
                            description={
                                hasActiveFilter
                                    ? tx('Thử thay đổi từ khóa tìm kiếm hoặc xóa bộ lọc để xem toàn bộ danh bạ.', 'Try adjusting your search or clearing filters to view all customers.')
                                    : tx('Hệ thống sẽ tự động gom hồ sơ khi có tài khoản khách hàng hoặc đơn đặt phòng.', 'Customer profiles are created automatically from guest accounts and bookings.')
                            }
                            actionLabel={hasActiveFilter ? tx('Đặt lại bộ lọc', 'Reset filters') : undefined}
                            onAction={hasActiveFilter ? handleResetFilters : undefined}
                        />
                    </div>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full min-w-[940px] text-left border-separate border-spacing-0">
                                <thead>
                                    <tr className="bg-surface-recessed">
                                        <th className="px-4 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                            {tx('Khách hàng', 'Customer')}
                                        </th>
                                        <th className="px-4 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                            {tx('Hạng & Cờ CSKH', 'Tier & Flag')}
                                        </th>
                                        <th className="px-4 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                            {tx('Lịch sử & Chi tiêu', 'History & Spend')}
                                        </th>
                                        <th className="px-4 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted">
                                            {tx('Sở thích & Tiện ích CSKH', 'Preferences & CRM')}
                                        </th>
                                        <th className="px-4 py-3 border-b border-hairline font-mono text-mono-xs uppercase tracking-wider text-on-surface-muted text-right">
                                            {tx('Thao tác', 'Action')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="[&_tr:not(:last-child)_td]:border-b [&_tr:not(:last-child)_td]:border-hairline">
                                    {visibleCustomers.map((c) => {
                                        const tierMeta = getLoyaltyTierMeta(c.effectiveTier, locale);
                                        return (
                                            <tr
                                                key={c.id}
                                                onClick={() => onOpenCustomerDetail?.(c.id)}
                                                className="hover:bg-canvas transition-colors cursor-pointer"
                                            >
                                                <td className="px-4 py-3.5 align-top">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-body text-body-sm font-semibold text-on-surface">
                                                            {c.fullName}
                                                        </span>
                                                        <span className="px-1.5 py-0.5 rounded-[5px] bg-surface-recessed border border-hairline font-mono text-[10px] text-on-surface-muted">
                                                            {c.hasAccount ? 'Online' : 'Walk-in'}
                                                        </span>
                                                    </div>
                                                    <div className="font-mono text-mono-xs text-on-surface-muted tabular-nums mt-0.5">
                                                        {c.phone || '---'}
                                                        {c.cccd ? ` · ${tx('CCCD', 'ID')} ${c.cccd}` : ''}
                                                    </div>
                                                    {c.email && (
                                                        <div className="font-body text-[12px] text-on-surface-subtle truncate max-w-[260px]">
                                                            {c.email}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 align-top">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <LoyaltyTierBadge
                                                            tier={c.effectiveTier}
                                                            showDiscount={tierMeta.discountPercent > 0}
                                                        />
                                                        <CustomerFlagBadge flagStatus={c.flagStatus} />
                                                    </div>
                                                    <div className="font-mono text-[11px] text-on-surface-subtle mt-1">
                                                        {c.tierOverride
                                                            ? tx('Chỉnh tay bởi {by}', 'Manual by {by}', { by: c.tierOverrideBy || 'Admin' })
                                                            : tx('Tự động theo chi tiêu', 'Auto from spend')}
                                                    </div>
                                                    <div className="font-mono text-[11px] text-on-surface-muted mt-0.5 tabular-nums">
                                                        {tx('Tin cậy:', 'Trust:')} <strong>{c.trustScore}</strong>/100
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                                                    <div className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                                        {formatVND(c.totalSpent || 0)}
                                                    </div>
                                                    <div className="font-mono text-mono-xs text-primary tabular-nums mt-0.5">
                                                        {tx('{s} lần xong · {n} đêm', '{s} stays · {n} nights', {
                                                            s: c.completedStays || 0,
                                                            n: c.totalNights || 0,
                                                        })}
                                                    </div>
                                                    <div className="font-mono text-[11px] text-on-surface-subtle tabular-nums mt-0.5">
                                                        {c.lastStayDate
                                                            ? tx('Gần nhất: {date}', 'Latest: {date}', { date: formatDateVi(c.lastStayDate) })
                                                            : tx('Chưa lưu trú', 'No stays yet')}
                                                        {c.cancelledCount > 0 ? ` · ${tx('Hủy', 'Cancelled')} ${c.cancelledCount}` : ''}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 align-top max-w-[260px]">
                                                    <div className="flex flex-wrap gap-1">
                                                        {c.upcomingBirthday && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-info-bg text-status-info-text font-mono text-[11px] font-medium">
                                                                <Cake size={12} weight="fill" aria-hidden="true" />
                                                                {c.daysUntilBirthday === 0
                                                                    ? tx('Sinh nhật hôm nay', 'Birthday today')
                                                                    : tx('SN còn {d} ngày', 'BD in {d}d', { d: c.daysUntilBirthday })}
                                                            </span>
                                                        )}
                                                        {(c.preferences || []).slice(0, 3).map((tag) => (
                                                            <span
                                                                key={tag}
                                                                className="px-2 py-0.5 rounded-full bg-canvas border border-hairline font-body text-[11px] text-on-surface-muted"
                                                            >
                                                                {translatePreferencePreset(tag, locale)}
                                                            </span>
                                                        ))}
                                                        {(c.preferences || []).length > 3 && (
                                                            <span className="font-mono text-[11px] text-on-surface-subtle">
                                                                +{c.preferences.length - 3}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {(c.favoriteRoomType || c.notesCount > 0) && (
                                                        <div className="font-body text-[12px] text-on-surface-subtle mt-1">
                                                            {c.favoriteRoomType ? tx('Thích hạng {type}', 'Prefers {type}', { type: c.favoriteRoomType }) : ''}
                                                            {c.favoriteRoomType && c.notesCount > 0 ? ' · ' : ''}
                                                            {c.notesCount > 0 ? tx('{n} ghi chú CSKH', '{n} CRM notes', { n: c.notesCount }) : ''}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                                                    <Button
                                                        variant="secondary"
                                                        size="sm"
                                                        leftIcon={<IdentificationCard size={15} aria-hidden="true" />}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onOpenCustomerDetail?.(c.id);
                                                        }}
                                                    >
                                                        {tx('Thông tin khách hàng', 'Customer details')}
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Cards */}
                        <div className="md:hidden divide-y divide-hairline">
                            {visibleCustomers.map((c) => {
                                const tierMeta = getLoyaltyTierMeta(c.effectiveTier, locale);
                                return (
                                    <article key={c.id} className="p-4 flex flex-col gap-2.5">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <h3 className="font-body text-body-sm font-semibold text-on-surface truncate">
                                                    {c.fullName}
                                                </h3>
                                                <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                                    {c.phone || '---'} · {c.hasAccount ? 'Online' : 'Walk-in'}
                                                </p>
                                            </div>
                                            <LoyaltyTierBadge
                                                tier={c.effectiveTier}
                                                showDiscount={tierMeta.discountPercent > 0}
                                                short
                                            />
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <CustomerFlagBadge flagStatus={c.flagStatus} />
                                            {c.upcomingBirthday && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-info-bg text-status-info-text font-mono text-[11px]">
                                                    <Cake size={12} weight="fill" aria-hidden="true" />
                                                    {tx('SN còn {d} ngày', 'BD in {d}d', { d: c.daysUntilBirthday })}
                                                </span>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-3 gap-2 bg-canvas border border-hairline rounded-control p-2.5 font-mono text-mono-xs tabular-nums">
                                            <div>
                                                <span className="block text-[10px] uppercase text-on-surface-subtle">{tx('Chi tiêu', 'Spend')}</span>
                                                <strong className="text-on-surface">{formatVND(c.totalSpent || 0)}</strong>
                                            </div>
                                            <div>
                                                <span className="block text-[10px] uppercase text-on-surface-subtle">{tx('Lần ở', 'Stays')}</span>
                                                <strong className="text-primary">{tx('{n} lần', '{n}', { n: c.completedStays || 0 })}</strong>
                                            </div>
                                            <div>
                                                <span className="block text-[10px] uppercase text-on-surface-subtle">{tx('Tin cậy', 'Trust')}</span>
                                                <strong className="text-on-surface">{c.trustScore}/100</strong>
                                            </div>
                                        </div>
                                        <Button
                                            variant="secondary"
                                            size="md"
                                            fullWidth
                                            leftIcon={<IdentificationCard size={16} aria-hidden="true" />}
                                            onClick={() => onOpenCustomerDetail?.(c.id)}
                                        >
                                            {tx('Xem Thông tin khách hàng & CSKH', 'View Customer Profile & CRM')}
                                        </Button>
                                    </article>
                                );
                            })}
                        </div>
                    </>
                )}

                {filteredCustomers.length > PAGE_SIZE && (
                    <PaginationView
                        currentPage={safePage}
                        pageSize={PAGE_SIZE}
                        totalItems={filteredCustomers.length}
                        loadedCount={visibleCustomers.length}
                        onPageChange={setCurrentPage}
                        itemLabel={tx('khách hàng', 'customers')}
                    />
                )}
            </div>
        </div>
    );
}
