/**
 * Thanh thông báo lỗi, bộ lọc, chuyển chế độ danh sách/lịch 14 ngày và nút thêm phòng mới.
 */

import React from 'react';
import {
    CalendarBlank,
    ListBullets,
    MagnifyingGlass,
    Plus,
    WarningCircle,
    X,
} from '@phosphor-icons/react';
import { Button } from '../../../components/ui/index.js';

export const ROOM_TIER_OPTIONS = [
    { value: 'Standard', label: 'Standard' },
    { value: 'Superior', label: 'Superior' },
    { value: 'Suite', label: 'Suite' },
    { value: 'Villa', label: 'Villa' },
];

export default function RoomFilterBar({
    actionError,
    onClearError,
    searchVal,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    tierFilter,
    onTierFilterChange,
    displayMode,
    onDisplayModeChange,
    totalRoomsCount,
    statusCounts,
    tierCounts,
    canManageRooms,
    onOpenNewRoomModal,
}) {
    return (
        <>
            {actionError && (
                <div
                    role="alert"
                    className="bg-status-occupied-bg border border-status-occupied-dot/35 rounded-card px-4 py-3 flex items-start justify-between gap-3 text-status-occupied-text"
                >
                    <div className="flex items-start gap-2.5 font-body text-body-sm">
                        <WarningCircle
                            size={18}
                            weight="fill"
                            className="shrink-0 mt-0.5 text-status-occupied-dot"
                            aria-hidden="true"
                        />
                        <span>{actionError}</span>
                    </div>
                    <button
                        type="button"
                        onClick={onClearError}
                        aria-label="Đóng thông báo lỗi"
                        className="w-8 h-8 rounded-control flex items-center justify-center hover:bg-surface/60 cursor-pointer shrink-0"
                    >
                        <X size={15} weight="bold" aria-hidden="true" />
                    </button>
                </div>
            )}

            {/* Filter & Action Bar */}
            <div className="bg-surface border border-hairline rounded-card p-4 flex flex-col gap-3">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(220px,1.4fr)_minmax(185px,1fr)_minmax(175px,1fr)] gap-2.5">
                    <div className="relative min-w-[180px] md:col-span-2 lg:col-span-1">
                        <MagnifyingGlass
                            size={17}
                            weight="regular"
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-subtle"
                        />
                        <input
                            type="text"
                            aria-label="Tìm kiếm phòng"
                            placeholder="Tìm số phòng, tên phòng hoặc khách đang ở..."
                            value={searchVal}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="min-h-[44px] w-full rounded-control border border-hairline bg-surface pl-10 pr-3.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <select
                        aria-label="Lọc theo trạng thái phòng"
                        value={statusFilter}
                        onChange={(e) => onStatusFilterChange(e.target.value)}
                        className="min-h-[44px] w-full min-w-[180px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả trạng thái ({totalRoomsCount})</option>
                        <option value="Trống">Trống ({statusCounts.available})</option>
                        <option value="Đang thuê">Đang thuê ({statusCounts.occupied})</option>
                        <option value="Đã đặt">Đã đặt ({statusCounts.reserved})</option>
                        <option value="Đang dọn">Đang dọn ({statusCounts.cleaning})</option>
                        <option value="Bảo trì">Bảo trì ({statusCounts.maintenance})</option>
                    </select>

                    <select
                        aria-label="Lọc theo hạng phòng"
                        value={tierFilter}
                        onChange={(e) => onTierFilterChange(e.target.value)}
                        className="min-h-[44px] w-full min-w-[170px] rounded-control border border-hairline bg-surface px-3.5 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                        <option value="ALL">Tất cả hạng phòng ({totalRoomsCount})</option>
                        {ROOM_TIER_OPTIONS.map((tier) => (
                            <option key={tier.value} value={tier.value}>
                                {tier.label} ({tierCounts[tier.value] || 0})
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-hairline/70">
                    <div
                        role="group"
                        aria-label="Chế độ xem phòng"
                        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-control bg-surface-recessed border border-hairline w-full sm:w-auto"
                    >
                        <button
                            type="button"
                            onClick={() => onDisplayModeChange('list')}
                            aria-pressed={displayMode === 'list'}
                            className={[
                                'min-h-[40px] sm:min-h-[36px] flex-1 sm:flex-initial px-2.5 sm:px-3 rounded-[8px] inline-flex items-center justify-center gap-1.5 font-label text-[13px] transition-colors duration-150 cursor-pointer whitespace-nowrap',
                                displayMode === 'list'
                                    ? 'bg-surface text-on-surface font-semibold shadow-xs'
                                    : 'text-on-surface-muted hover:text-on-surface',
                            ].join(' ')}
                        >
                            <ListBullets size={16} weight="regular" aria-hidden="true" />
                            <span className="sm:hidden">Danh sách</span>
                            <span className="hidden sm:inline">Danh sách phòng</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onDisplayModeChange('timeline')}
                            aria-pressed={displayMode === 'timeline'}
                            className={[
                                'min-h-[40px] sm:min-h-[36px] flex-1 sm:flex-initial px-2.5 sm:px-3 rounded-[8px] inline-flex items-center justify-center gap-1.5 font-label text-[13px] transition-colors duration-150 cursor-pointer whitespace-nowrap',
                                displayMode === 'timeline'
                                    ? 'bg-surface text-primary font-semibold shadow-xs'
                                    : 'text-on-surface-muted hover:text-on-surface',
                            ].join(' ')}
                        >
                            <CalendarBlank size={16} weight="regular" aria-hidden="true" />
                            <span className="sm:hidden">Lịch 14 ngày</span>
                            <span className="hidden sm:inline">Lịch phòng 14 ngày</span>
                        </button>
                    </div>

                    {canManageRooms && (
                        <Button
                            variant="primary"
                            size="md"
                            leftIcon={<Plus size={18} weight="bold" aria-hidden="true" />}
                            onClick={onOpenNewRoomModal}
                            className="w-full sm:w-auto shrink-0"
                        >
                            Thêm phòng mới
                        </Button>
                    )}
                </div>
            </div>
        </>
    );
}
