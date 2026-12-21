/**
 * Thành phần phân trang (Pagination) & Lazy Loading dùng chung:
 * - Giới hạn hiển thị theo pageSize (mặc định 10 mục / màn hình).
 * - Hỗ trợ cả 2 chế độ:
 *   1. Chế độ Phân trang (10/trang)
 *   2. Chế độ Cuộn Lazy Load (+10)
 */

import React from 'react';
import {
    ArrowDown,
    CaretDoubleDown,
    CaretDoubleLeft,
    CaretDoubleRight,
    CaretLeft,
    CaretRight,
    CheckCircle,
    SquaresFour,
} from '@phosphor-icons/react';
import Button from '../../components/ui/Button.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

const PAGE_NAV_BTN_BASE =
    'min-h-[36px] min-w-[36px] px-2.5 rounded-control border font-mono text-mono-xs tabular-nums inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:opacity-45 disabled:cursor-not-allowed';

const MODE_BTN_BASE =
    'min-h-[36px] px-3 rounded-control border text-[12px] leading-[16px] font-label whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1';

export default function PaginationView({
    currentPage = 1,
    pageSize = 10,
    totalItems = 0,
    loadedCount = 10,
    onPageChange,
    onLoadMore,
    hasMore = false,
    isLoadingMore = false,
    viewMode = 'paginate', // 'paginate' | 'lazy'
    onToggleViewMode,
    itemLabel,
}) {
    const { tx } = useI18n();
    const resolvedItemLabel = itemLabel ?? tx('dữ liệu', 'items');
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

    const startRecord =
        totalItems === 0
            ? 0
            : viewMode === 'paginate'
              ? (currentPage - 1) * pageSize + 1
              : 1;

    const endRecord =
        viewMode === 'paginate'
            ? Math.min(currentPage * pageSize, totalItems)
            : Math.min(loadedCount, totalItems);

    const getPageNumbers = () => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        const pages = [1];
        if (currentPage > 3) {
            pages.push('...');
        }
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);
        for (let i = start; i <= end; i++) {
            pages.push(i);
        }
        if (currentPage < totalPages - 2) {
            pages.push('...');
        }
        pages.push(totalPages);
        return pages;
    };

    return (
        <div className="px-4 py-3.5 border-t border-hairline bg-canvas flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 min-w-0">
                <p className="font-mono text-mono-xs text-on-surface-subtle tabular-nums">
                    {totalItems === 0 ? (
                        <span>
                            {tx('Không có {label} nào', 'No {label} found', { label: resolvedItemLabel })}
                        </span>
                    ) : viewMode === 'paginate' ? (
                        <span>
                            {tx('Hiển thị', 'Showing')}{' '}
                            <strong className="font-semibold text-on-surface">
                                {startRecord}–{endRecord}
                            </strong>{' '}
                            /{' '}
                            <strong className="font-semibold text-on-surface">{totalItems}</strong>{' '}
                            {resolvedItemLabel} ({tx('Trang', 'Page')} {currentPage}/{totalPages})
                        </span>
                    ) : (
                        <span>
                            {tx('Đã nạp', 'Loaded')}{' '}
                            <strong className="font-semibold text-on-surface">{endRecord}</strong> /{' '}
                            <strong className="font-semibold text-on-surface">{totalItems}</strong>{' '}
                            {resolvedItemLabel} ({tx('Lazy load', 'Lazy load')} +{pageSize})
                        </span>
                    )}
                </p>

                {totalItems > pageSize && onToggleViewMode && (
                    <div
                        className="flex flex-wrap items-center gap-1.5"
                        role="group"
                        aria-label={tx('Chọn phương thức hiển thị dữ liệu', 'Select display mode')}
                    >
                        <button
                            type="button"
                            onClick={() => onToggleViewMode('paginate')}
                            aria-pressed={viewMode === 'paginate'}
                            className={`${MODE_BTN_BASE} ${
                                viewMode === 'paginate'
                                    ? 'bg-primary-soft border-primary-border text-primary font-semibold'
                                    : 'bg-surface border-hairline text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface'
                            }`}
                        >
                            <SquaresFour size={15} weight="regular" aria-hidden="true" />
                            <span>
                                {tx('Phân trang ({size}/trang)', 'Paginated ({size}/page)', {
                                    size: pageSize,
                                })}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onToggleViewMode('lazy')}
                            aria-pressed={viewMode === 'lazy'}
                            className={`${MODE_BTN_BASE} ${
                                viewMode === 'lazy'
                                    ? 'bg-primary-soft border-primary-border text-primary font-semibold'
                                    : 'bg-surface border-hairline text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface'
                            }`}
                        >
                            <CaretDoubleDown size={15} weight="regular" aria-hidden="true" />
                            <span>
                                {tx('Cuộn Lazy Load (+{size})', 'Lazy Load (+{size})', {
                                    size: pageSize,
                                })}
                            </span>
                        </button>
                    </div>
                )}
            </div>

            <div className="flex items-center justify-start lg:justify-end">
                {viewMode === 'paginate' ? (
                    <nav aria-label={tx('Điều hướng phân trang', 'Pagination navigation')} className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => onPageChange?.(1)}
                            disabled={currentPage <= 1}
                            aria-label={tx('Về trang đầu tiên', 'First page')}
                            title={tx('Về trang đầu tiên', 'First page')}
                            className={`${PAGE_NAV_BTN_BASE} hidden sm:inline-flex bg-surface border-hairline text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface`}
                        >
                            <CaretDoubleLeft size={14} weight="regular" aria-hidden="true" />
                        </button>

                        <button
                            type="button"
                            onClick={() => onPageChange?.(currentPage - 1)}
                            disabled={currentPage <= 1}
                            aria-label={tx('Trang trước', 'Previous page')}
                            title={tx('Trang trước', 'Previous page')}
                            className={`${PAGE_NAV_BTN_BASE} bg-surface border-hairline text-on-surface hover:bg-surface-recessed`}
                        >
                            <CaretLeft size={14} weight="regular" aria-hidden="true" />
                            <span className="hidden sm:inline font-label">{tx('Trước', 'Prev')}</span>
                        </button>

                        {getPageNumbers().map((p, idx) => {
                            if (p === '...') {
                                return (
                                    <span
                                        key={`dots-${idx}`}
                                        aria-hidden="true"
                                        className="min-h-[36px] px-1.5 inline-flex items-center justify-center font-mono text-mono-xs text-on-surface-subtle select-none"
                                    >
                                        ...
                                    </span>
                                );
                            }

                            const isActive = currentPage === p;
                            return (
                                <button
                                    key={`page-${p}`}
                                    type="button"
                                    onClick={() => onPageChange?.(p)}
                                    aria-current={isActive ? 'page' : undefined}
                                    aria-label={tx('Trang {page}', 'Page {page}', { page: p })}
                                    className={`${PAGE_NAV_BTN_BASE} ${
                                        isActive
                                            ? 'bg-primary text-on-primary border-primary font-semibold'
                                            : 'bg-surface border-hairline text-on-surface hover:bg-surface-recessed'
                                    }`}
                                >
                                    {p}
                                </button>
                            );
                        })}

                        <button
                            type="button"
                            onClick={() => onPageChange?.(currentPage + 1)}
                            disabled={currentPage >= totalPages}
                            aria-label={tx('Trang kế tiếp', 'Next page')}
                            title={tx('Trang kế tiếp', 'Next page')}
                            className={`${PAGE_NAV_BTN_BASE} bg-surface border-hairline text-on-surface hover:bg-surface-recessed`}
                        >
                            <span className="hidden sm:inline font-label">{tx('Sau', 'Next')}</span>
                            <CaretRight size={14} weight="regular" aria-hidden="true" />
                        </button>

                        <button
                            type="button"
                            onClick={() => onPageChange?.(totalPages)}
                            disabled={currentPage >= totalPages}
                            aria-label={tx('Đến trang cuối cùng', 'Last page')}
                            title={tx('Đến trang cuối cùng', 'Last page')}
                            className={`${PAGE_NAV_BTN_BASE} hidden sm:inline-flex bg-surface border-hairline text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface`}
                        >
                            <CaretDoubleRight size={14} weight="regular" aria-hidden="true" />
                        </button>
                    </nav>
                ) : (
                    <div>
                        {hasMore ? (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={onLoadMore}
                                loading={isLoadingMore}
                                leftIcon={
                                    !isLoadingMore ? (
                                        <ArrowDown size={15} weight="regular" aria-hidden="true" />
                                    ) : null
                                }
                            >
                                {isLoadingMore
                                    ? tx('Đang tải thêm {size} {label}...', 'Loading {size} more {label}...', {
                                          size: pageSize,
                                          label: resolvedItemLabel,
                                      })
                                    : tx('Tải thêm {size} {label}', 'Load {size} more {label}', {
                                          size: pageSize,
                                          label: resolvedItemLabel,
                                      })}
                            </Button>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs text-status-available-text tabular-nums">
                                <CheckCircle size={16} weight="fill" aria-hidden="true" />
                                <span>
                                    {tx('Đã hiển thị toàn bộ {total} {label}', 'Showing all {total} {label}', {
                                        total: totalItems,
                                        label: resolvedItemLabel,
                                    })}
                                </span>
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
