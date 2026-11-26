/**
 * ============================================================================
 * VIEW: PaginationView
 * ============================================================================
 * Thành phần phân trang (Pagination) & Lazy Loading chuẩn 5 sao dùng chung:
 * - Giới hạn hiển thị 10 mục / màn hình.
 * - Hỗ trợ cả 2 chế độ:
 *   1. Chế độ Phân trang (10 mục / trang): Lật trang [«] [‹] [1] [2] [3]... [›] [»]
 *   2. Chế độ Cuộn Lazy Load (10 mục / lần): Cuộn hoặc bấm tải thêm 10 mục tiếp theo
 */

import React from 'react';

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
    itemLabel = 'dữ liệu'
}) {
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

    // Tính toán dải bản ghi đang hiển thị
    const startRecord = totalItems === 0
        ? 0
        : viewMode === 'paginate'
            ? (currentPage - 1) * pageSize + 1
            : 1;

    const endRecord = viewMode === 'paginate'
        ? Math.min(currentPage * pageSize, totalItems)
        : Math.min(loadedCount, totalItems);

    // Xây dựng danh sách số trang hiển thị thông minh
    const getPageNumbers = () => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        const pages = [];
        pages.push(1);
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
        <div className="pagination-bar">
            {/* Phía bên trái: Thông tin tổng số & Chuyển đổi chế độ xem */}
            <div className="pagination-left">
                <div className="pagination-info">
                    <i className="fa-solid fa-list-check" style={{ color: 'var(--gold-dark)' }}></i>
                    {totalItems === 0 ? (
                        <span>Không có {itemLabel} nào</span>
                    ) : viewMode === 'paginate' ? (
                        <span>
                            Hiển thị <strong>{startRecord} - {endRecord}</strong> trên tổng số <strong>{totalItems}</strong> {itemLabel} (Trang {currentPage}/{totalPages})
                        </span>
                    ) : (
                        <span>
                            Đã nạp <strong>{endRecord}</strong> / <strong>{totalItems}</strong> {itemLabel} (Lazy load 10 mục/lần)
                        </span>
                    )}
                </div>

                {totalItems > pageSize && onToggleViewMode && (
                    <div className="view-mode-toggle" title="Chọn phương thức hiển thị dữ liệu">
                        <button
                            type="button"
                            className={`view-mode-btn ${viewMode === 'paginate' ? 'active' : ''}`}
                            onClick={() => onToggleViewMode('paginate')}
                        >
                            <i className="fa-solid fa-table-cells-large"></i> Phân trang (10/trang)
                        </button>
                        <button
                            type="button"
                            className={`view-mode-btn ${viewMode === 'lazy' ? 'active' : ''}`}
                            onClick={() => onToggleViewMode('lazy')}
                        >
                            <i className="fa-solid fa-angles-down"></i> Cuộn Lazy Load (+10)
                        </button>
                    </div>
                )}
            </div>

            {/* Phía bên phải: Các nút điều hướng */}
            <div className="pagination-right">
                {viewMode === 'paginate' ? (
                    <nav className="pagination-nav" aria-label="Điều hướng phân trang">
                        <button
                            type="button"
                            className="page-btn"
                            onClick={() => onPageChange(1)}
                            disabled={currentPage <= 1}
                            title="Về trang đầu tiên"
                        >
                            <i className="fa-solid fa-angles-left"></i>
                        </button>
                        <button
                            type="button"
                            className="page-btn"
                            onClick={() => onPageChange(currentPage - 1)}
                            disabled={currentPage <= 1}
                            title="Trang trước"
                        >
                            <i className="fa-solid fa-angle-left"></i> Trước
                        </button>

                        {getPageNumbers().map((p, idx) => {
                            if (p === '...') {
                                return (
                                    <span key={`dots-${idx}`} className="page-dots">
                                        ...
                                    </span>
                                );
                            }
                            return (
                                <button
                                    key={`page-${p}`}
                                    type="button"
                                    className={`page-btn ${currentPage === p ? 'active' : ''}`}
                                    onClick={() => onPageChange(p)}
                                >
                                    {p}
                                </button>
                            );
                        })}

                        <button
                            type="button"
                            className="page-btn"
                            onClick={() => onPageChange(currentPage + 1)}
                            disabled={currentPage >= totalPages}
                            title="Trang kế tiếp"
                        >
                            Sau <i className="fa-solid fa-angle-right"></i>
                        </button>
                        <button
                            type="button"
                            className="page-btn"
                            onClick={() => onPageChange(totalPages)}
                            disabled={currentPage >= totalPages}
                            title="Đến trang cuối cùng"
                        >
                            <i className="fa-solid fa-angles-right"></i>
                        </button>
                    </nav>
                ) : (
                    <div className="lazy-load-action">
                        {hasMore ? (
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-gold"
                                onClick={onLoadMore}
                                disabled={isLoadingMore}
                            >
                                {isLoadingMore ? (
                                    <>
                                        <i className="fa-solid fa-spinner fa-spin"></i> Đang tải thêm 10 {itemLabel}...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa-solid fa-arrow-down"></i> Tải thêm 10 {itemLabel} tiếp theo
                                    </>
                                )}
                            </button>
                        ) : (
                            <span style={{ fontSize: '0.85rem', color: 'var(--success)', fontWeight: 600 }}>
                                <i className="fa-solid fa-circle-check"></i> Đã hiển thị toàn bộ {totalItems} {itemLabel}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
