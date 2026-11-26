/**
 * ============================================================================
 * VIEW: BookingsView
 * ============================================================================
 * Danh sách toàn bộ đơn đặt phòng, tiền cọc và nút xem chi tiết ảnh CCCD.
 * Hỗ trợ phân trang 10 đơn/màn hình & Lazy loading chỉ nạp dữ liệu người dùng nhìn thấy.
 */

import React, { useState, useEffect, useRef } from 'react';
import { formatVND } from '../../models/TransactionModel.js';
import PaginationView from '../common/PaginationView.jsx';

export default function BookingsView({
    bookings,
    checkPermission,
    onQuickWalkInBooking,
    onOpenCccdView,
    onConfirmCheckIn,
    onOpenCheckoutModal,
    onCancelBooking
}) {
    const PAGE_SIZE = 10;
    const [searchVal, setSearchVal] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [currentPage, setCurrentPage] = useState(1);
    const [loadedCount, setLoadedCount] = useState(PAGE_SIZE);
    const [viewMode, setViewMode] = useState('paginate'); // 'paginate' | 'lazy'
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const sentinelRef = useRef(null);

    const canCheckInOut = checkPermission('room_checkin_checkout');
    const canCancel = checkPermission('cancel_booking');
    const canViewRev = checkPermission('view_revenue');
    const canCreateBooking = checkPermission('create_booking');
    const showActionColumn = canCheckInOut || canCancel;

    // Lọc danh sách đơn đặt phòng theo từ khóa và trạng thái
    const filteredBookings = bookings.filter(b => {
        const q = searchVal.trim().toLowerCase();
        const matchSearch = !q ||
            (b.id && b.id.toLowerCase().includes(q)) ||
            (b.customerName && b.customerName.toLowerCase().includes(q)) ||
            (b.phone && b.phone.includes(q)) ||
            (b.cccd && b.cccd.includes(q)) ||
            (b.roomId && String(b.roomId).toLowerCase().includes(q));
        const matchStatus = statusFilter === 'ALL' || b.status === statusFilter;
        return matchSearch && matchStatus;
    });

    // Reset về trang 1 và nạp lại 10 mục đầu khi điều kiện tìm kiếm/lọc thay đổi
    useEffect(() => {
        setCurrentPage(1);
        setLoadedCount(PAGE_SIZE);
    }, [searchVal, statusFilter]);

    // Đảm bảo số trang hợp lệ khi kết quả lọc thay đổi
    const totalPages = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    // Dữ liệu hiển thị: 10 đơn của trang hiện tại (nếu phân trang) hoặc lũy tiến (nếu lazy load)
    const visibleBookings = viewMode === 'paginate'
        ? filteredBookings.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
        : filteredBookings.slice(0, loadedCount);

    const hasMore = loadedCount < filteredBookings.length;

    // Xử lý nạp thêm 10 đơn tiếp theo
    const handleLoadMore = () => {
        if (isLoadingMore || !hasMore) return;
        setIsLoadingMore(true);
        setTimeout(() => {
            setLoadedCount(prev => prev + PAGE_SIZE);
            setIsLoadingMore(false);
        }, 220);
    };

    // IntersectionObserver: Tự động nạp tiếp 10 đơn khi người dùng cuộn đến đáy bảng trong chế độ Lazy Load
    useEffect(() => {
        if (viewMode !== 'lazy' || !sentinelRef.current || !hasMore) return;
        const observer = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && !isLoadingMore && hasMore) {
                handleLoadMore();
            }
        }, { threshold: 0.1 });

        observer.observe(sentinelRef.current);
        return () => observer.disconnect();
    }, [viewMode, hasMore, isLoadingMore, loadedCount, filteredBookings.length]);

    const handlePageChange = (page) => {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    };

    // Tính tổng số cột để colspan khi rỗng
    let totalCols = 6;
    if (canViewRev) totalCols += 3;
    if (showActionColumn) totalCols += 1;

    return (
        <div id="bookings-management" className="admin-page-panel active">
            <div className="table-card">
                <div className="table-header-box">
                    <div>
                        <h3 className="table-title">Quản Lý Toàn Bộ Đơn Đặt Phòng & Định Danh CCCD</h3>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Theo dõi tiền cọc, xem chi tiết CCCD & ảnh mặt trước/sau để khai báo tạm trú
                        </p>
                    </div>
                    <div className="room-filter-bar">
                        <input
                            type="text"
                            className="search-input"
                            placeholder="Tìm mã đơn / tên khách / CCCD / phòng..."
                            value={searchVal}
                            onChange={e => setSearchVal(e.target.value)}
                        />
                        <select
                            className="search-input"
                            style={{ width: '170px' }}
                            value={statusFilter}
                            onChange={e => setStatusFilter(e.target.value)}
                        >
                            <option value="ALL">Tất cả trạng thái</option>
                            <option value="Chờ check-in">Chờ check-in</option>
                            <option value="Đã check-in">Đã check-in</option>
                            <option value="Đã hoàn thành">Đã hoàn thành</option>
                            <option value="Đã hủy">Đã hủy</option>
                        </select>
                        {canCreateBooking && (
                            <button className="btn btn-gold btn-sm" onClick={onQuickWalkInBooking}>
                                <i className="fa-solid fa-plus"></i> Tạo Đơn Đặt Trực Tiếp (Walk-in)
                            </button>
                        )}
                    </div>
                </div>

                <div className="data-table-wrap">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Mã Đơn</th>
                                <th>Khách Hàng</th>
                                <th>Số CCCD / Hộ Chiếu</th>
                                <th>Hồ Sơ CCCD</th>
                                <th>Phòng</th>
                                {canViewRev && <th>Tổng Tiền</th>}
                                {canViewRev && <th>Đã Cọc</th>}
                                {canViewRev && <th>Còn Lại</th>}
                                <th>Trạng Thái</th>
                                {showActionColumn && <th>Xử Lý</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {visibleBookings.length === 0 ? (
                                <tr>
                                    <td colSpan={totalCols} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                                        <i className="fa-solid fa-receipt" style={{ fontSize: '2.2rem', marginBottom: '10px', opacity: 0.4 }}></i>
                                        <p style={{ margin: 0, fontWeight: 500 }}>Không tìm thấy đơn đặt phòng nào phù hợp với điều kiện tìm kiếm.</p>
                                    </td>
                                </tr>
                            ) : (
                                visibleBookings.map(b => {
                                    const paidAmt = b.paidAmount !== undefined && b.paidAmount !== null ? Number(b.paidAmount) : 0;
                                    const registeredDep = Number(b.depositAmount) || 0;
                                    const isPendingDeposit = registeredDep > paidAmt && b.status !== 'Đã hủy' && b.status !== 'Đã hoàn thành';
                                    const remainingAmt = b.remainingAmount !== undefined && b.remainingAmount !== null
                                        ? Number(b.remainingAmount)
                                        : Math.max(0, (Number(b.totalAmount) || 0) - paidAmt);

                                    let badgeClass = 'badge-reserved';
                                    if (b.status === 'Đã check-in') badgeClass = 'badge-occupied';
                                    if (b.status === 'Đã hoàn thành') badgeClass = 'badge-available';
                                    if (b.status === 'Đã hủy') badgeClass = 'badge-cleaning';

                                    let actionNode = null;
                                    if (b.status === 'Chờ check-in') {
                                        actionNode = (
                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                {canCheckInOut && (
                                                    <button className="btn btn-sm btn-blue" onClick={() => onConfirmCheckIn(b.roomId)}>
                                                        <i className="fa-solid fa-check"></i> Check-in
                                                    </button>
                                                )}
                                                {canCancel && (
                                                    <button className="btn btn-sm btn-dark" onClick={() => onCancelBooking(b.id)} title="Hủy đơn">
                                                        <i className="fa-solid fa-xmark"></i>
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    } else if (b.status === 'Đã check-in') {
                                        if (canCheckInOut) {
                                            actionNode = (
                                                <button className="btn btn-sm btn-gold" onClick={() => onOpenCheckoutModal(b.roomId)}>
                                                    <i className="fa-solid fa-receipt"></i> Trả Phòng & Thu Tiền
                                                </button>
                                            );
                                        }
                                    } else {
                                        actionNode = (
                                            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                                <i className="fa-solid fa-check-double"></i> Đã hoàn tất
                                            </span>
                                        );
                                    }

                                    return (
                                        <tr key={b.id}>
                                            <td><strong>{b.id}</strong></td>
                                            <td>
                                                <strong>{b.customerName}</strong><br />
                                                <small style={{ color: 'var(--text-muted)' }}>{b.phone}</small>
                                            </td>
                                            <td>
                                                <strong style={{ color: 'var(--navy-dark)', letterSpacing: '0.5px' }}>
                                                    {b.cccd || '---'}
                                                </strong>
                                            </td>
                                            <td>
                                                <button
                                                    className="btn btn-sm btn-outline-gold"
                                                    onClick={() => onOpenCccdView(b)}
                                                    title="Xem CCCD và ảnh 2 mặt"
                                                >
                                                    <i className="fa-solid fa-id-card"></i> Xem CCCD
                                                </button>
                                            </td>
                                            <td>Phòng {b.roomId}</td>
                                            {canViewRev && (
                                                <td>
                                                    <strong style={{ color: 'var(--gold-dark)' }}>
                                                        {formatVND(b.totalAmount)}
                                                    </strong>
                                                </td>
                                            )}
                                            {canViewRev && (
                                                <td>
                                                    <span className="status-badge badge-deposit">
                                                        {formatVND(paidAmt)}
                                                    </span>
                                                    {isPendingDeposit && (
                                                        <div style={{ fontSize: '0.72rem', color: '#b45309', marginTop: '4px', fontWeight: 600 }}>
                                                            Chờ duyệt cọc: {formatVND(registeredDep)}
                                                        </div>
                                                    )}
                                                </td>
                                            )}
                                            {canViewRev && (
                                                <td>
                                                    <strong style={{ color: 'var(--danger)' }}>
                                                        {formatVND(remainingAmt)}
                                                    </strong>
                                                </td>
                                            )}
                                            <td>
                                                <span className={`status-badge ${badgeClass}`}>
                                                    <span className="status-dot"></span> {b.status}
                                                </span>
                                            </td>
                                            {showActionColumn && <td>{actionNode}</td>}
                                        </tr>
                                    );
                                })
                            )}

                            {/* Dòng hiệu ứng Lazy Loading Shimmer khi nạp tiếp 10 đơn */}
                            {isLoadingMore && (
                                <>
                                    <tr className="lazy-skeleton-row">
                                        <td><div className="skeleton-shimmer" style={{ width: '70px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '130px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '100px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '90px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '70px' }}></div></td>
                                        {canViewRev && <td><div className="skeleton-shimmer" style={{ width: '90px' }}></div></td>}
                                        {canViewRev && <td><div className="skeleton-shimmer" style={{ width: '90px' }}></div></td>}
                                        {canViewRev && <td><div className="skeleton-shimmer" style={{ width: '90px' }}></div></td>}
                                        <td><div className="skeleton-shimmer" style={{ width: '80px' }}></div></td>
                                        {showActionColumn && <td><div className="skeleton-shimmer" style={{ width: '100px' }}></div></td>}
                                    </tr>
                                    <tr className="lazy-skeleton-row">
                                        <td><div className="skeleton-shimmer" style={{ width: '65px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '120px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '95px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '85px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '65px' }}></div></td>
                                        {canViewRev && <td><div className="skeleton-shimmer" style={{ width: '85px' }}></div></td>}
                                        {canViewRev && <td><div className="skeleton-shimmer" style={{ width: '85px' }}></div></td>}
                                        {canViewRev && <td><div className="skeleton-shimmer" style={{ width: '85px' }}></div></td>}
                                        <td><div className="skeleton-shimmer" style={{ width: '75px' }}></div></td>
                                        {showActionColumn && <td><div className="skeleton-shimmer" style={{ width: '95px' }}></div></td>}
                                    </tr>
                                </>
                            )}
                        </tbody>
                    </table>
                    {/* Phần tử Sentinel để theo dõi cuộn đáy khi dùng Lazy Load */}
                    {viewMode === 'lazy' && hasMore && <div ref={sentinelRef} className="lazy-sentinel"></div>}
                </div>

                {/* Thanh Phân Trang & Lazy Loading Chuẩn 5 Sao */}
                <PaginationView
                    currentPage={currentPage}
                    pageSize={PAGE_SIZE}
                    totalItems={filteredBookings.length}
                    loadedCount={loadedCount}
                    onPageChange={handlePageChange}
                    onLoadMore={handleLoadMore}
                    hasMore={hasMore}
                    isLoadingMore={isLoadingMore}
                    viewMode={viewMode}
                    onToggleViewMode={setViewMode}
                    itemLabel="đơn đặt phòng"
                />
            </div>
        </div>
    );
}
