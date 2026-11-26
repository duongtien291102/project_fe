/**
 * ============================================================================
 * VIEW: RoomsView
 * ============================================================================
 * Danh sách quản lý phòng, tìm kiếm, lọc trạng thái, check-in, check-out.
 * Hỗ trợ phân trang 10 phòng/màn hình & Lazy loading tải tiếp khi người dùng cuộn xem.
 */

import React, { useState, useEffect, useRef } from 'react';
import { formatVND } from '../../models/TransactionModel.js';
import PaginationView from '../common/PaginationView.jsx';

export default function RoomsView({
    rooms,
    checkPermission,
    onOpenNewRoomModal,
    onQuickCheckIn,
    onConfirmCheckIn,
    onOpenCheckoutModal,
    onCompleteCleaning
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
    const canCreateBooking = checkPermission('create_booking');
    const canClean = checkPermission('room_cleaning');
    const canManageRooms = checkPermission('manage_rooms');
    const showActionColumn = canCheckInOut || canCreateBooking || canClean;

    // Lọc danh sách phòng theo từ khóa và trạng thái
    const filteredRooms = rooms.filter(room => {
        const q = searchVal.trim().toLowerCase();
        const matchSearch = !q ||
            (room.id && room.id.toLowerCase().includes(q)) ||
            (room.name && room.name.toLowerCase().includes(q)) ||
            (room.type && room.type.toLowerCase().includes(q));
        const matchStatus = statusFilter === 'ALL' || room.status === statusFilter;
        return matchSearch && matchStatus;
    });

    // Tự động đưa về trang 1 và nạp lại 10 mục khi thay đổi điều kiện lọc
    useEffect(() => {
        setCurrentPage(1);
        setLoadedCount(PAGE_SIZE);
    }, [searchVal, statusFilter]);

    // Đảm bảo currentPage hợp lệ khi số trang giảm
    const totalPages = Math.max(1, Math.ceil(filteredRooms.length / PAGE_SIZE));
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    // Dữ liệu hiển thị: 10 phòng của trang hiện tại (nếu phân trang) hoặc lũy tiến (nếu lazy load)
    const visibleRooms = viewMode === 'paginate'
        ? filteredRooms.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
        : filteredRooms.slice(0, loadedCount);

    const hasMore = loadedCount < filteredRooms.length;

    // Xử lý nạp thêm 10 dữ liệu tiếp theo
    const handleLoadMore = () => {
        if (isLoadingMore || !hasMore) return;
        setIsLoadingMore(true);
        setTimeout(() => {
            setLoadedCount(prev => prev + PAGE_SIZE);
            setIsLoadingMore(false);
        }, 220);
    };

    // IntersectionObserver: Tự động nạp tiếp 10 dữ liệu khi người dùng cuộn đến đáy bảng trong chế độ Lazy Load
    useEffect(() => {
        if (viewMode !== 'lazy' || !sentinelRef.current || !hasMore) return;
        const observer = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && !isLoadingMore && hasMore) {
                handleLoadMore();
            }
        }, { threshold: 0.1 });

        observer.observe(sentinelRef.current);
        return () => observer.disconnect();
    }, [viewMode, hasMore, isLoadingMore, loadedCount, filteredRooms.length]);

    const handlePageChange = (page) => {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    };

    return (
        <div id="rooms-management" className="admin-page-panel active">
            <div className="table-card">
                <div className="table-header-box">
                    <div>
                        <h3 className="table-title">Danh Sách Quản Lý Trạng Thái Phòng</h3>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Thực hiện Check-in / Trả phòng ngay tại danh sách (MVC Architecture)
                        </p>
                    </div>
                    <div className="room-filter-bar">
                        <input
                            type="text"
                            className="search-input"
                            placeholder="Tìm số phòng / loại phòng..."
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
                            <option value="Trống">Trống (Sẵn sàng)</option>
                            <option value="Đang thuê">Đang thuê</option>
                            <option value="Đã đặt">Đã đặt</option>
                            <option value="Đang dọn">Đang dọn</option>
                        </select>
                        {canManageRooms && (
                            <button className="btn btn-sm btn-gold" onClick={onOpenNewRoomModal}>
                                <i className="fa-solid fa-plus"></i> Thêm Phòng Mới
                            </button>
                        )}
                    </div>
                </div>

                <div className="data-table-wrap">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Mã Phòng</th>
                                <th>Hạng Phòng</th>
                                <th>Giá / Đêm</th>
                                <th>Khách Đang Ở</th>
                                <th>Trạng Thái</th>
                                {showActionColumn && <th>Hành Động Trực Tiếp</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {visibleRooms.length === 0 ? (
                                <tr>
                                    <td colSpan={showActionColumn ? 6 : 5} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                                        <i className="fa-solid fa-door-closed" style={{ fontSize: '2.2rem', marginBottom: '10px', opacity: 0.4 }}></i>
                                        <p style={{ margin: 0, fontWeight: 500 }}>Không tìm thấy phòng nào phù hợp với bộ lọc hiện tại.</p>
                                    </td>
                                </tr>
                            ) : (
                                visibleRooms.map(room => {
                                    let badgeClass = 'badge-available';
                                    if (room.status === 'Đang thuê') badgeClass = 'badge-occupied';
                                    if (room.status === 'Đã đặt') badgeClass = 'badge-reserved';
                                    if (room.status === 'Đang dọn') badgeClass = 'badge-cleaning';

                                    let actionNode = null;
                                    if (room.status === 'Trống') {
                                        if (canCheckInOut && canCreateBooking) {
                                            actionNode = (
                                                <button className="btn btn-sm btn-emerald" onClick={() => onQuickCheckIn(room.id)}>
                                                    <i className="fa-solid fa-user-plus"></i> Check-in
                                                </button>
                                            );
                                        }
                                    } else if (room.status === 'Đã đặt') {
                                        if (canCheckInOut) {
                                            actionNode = (
                                                <button className="btn btn-sm btn-blue" onClick={() => onConfirmCheckIn(room.id)}>
                                                    <i className="fa-solid fa-key"></i> Giao Chìa Khóa
                                                </button>
                                            );
                                        }
                                    } else if (room.status === 'Đang thuê') {
                                        if (canCheckInOut) {
                                            actionNode = (
                                                <button className="btn btn-sm btn-gold" onClick={() => onOpenCheckoutModal(room.id)}>
                                                    <i className="fa-solid fa-receipt"></i> Trả Phòng & Bill
                                                </button>
                                            );
                                        }
                                    } else if (room.status === 'Đang dọn') {
                                        if (canClean) {
                                            actionNode = (
                                                <button className="btn btn-sm btn-dark" onClick={() => onCompleteCleaning(room.id)}>
                                                    <i className="fa-solid fa-sparkles"></i> Đã Dọn Xong
                                                </button>
                                            );
                                        }
                                    }

                                    return (
                                        <tr key={room.id}>
                                            <td>
                                                <strong style={{ fontSize: '1.05rem' }}>
                                                    <i className="fa-solid fa-key" style={{ color: 'var(--gold-dark)', marginRight: '5px' }}></i>
                                                    {room.id}
                                                </strong>
                                            </td>
                                            <td>
                                                {room.name} <br /><small style={{ color: 'var(--text-muted)' }}>{room.type}</small>
                                            </td>
                                            <td>{formatVND(room.price)}</td>
                                            <td>
                                                {room.currentGuest ? (
                                                    <strong>{room.currentGuest}</strong>
                                                ) : (
                                                    <span style={{ color: 'var(--text-muted)' }}>---</span>
                                                )}
                                            </td>
                                            <td>
                                                <span className={`status-badge ${badgeClass}`}>
                                                    <span className="status-dot"></span> {room.status}
                                                </span>
                                            </td>
                                            {showActionColumn && <td>{actionNode}</td>}
                                        </tr>
                                    );
                                })
                            )}

                            {/* Dòng hiệu ứng Lazy Loading Shimmer khi đang nạp thêm 10 phòng */}
                            {isLoadingMore && (
                                <>
                                    <tr className="lazy-skeleton-row">
                                        <td><div className="skeleton-shimmer" style={{ width: '60px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '140px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '90px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '120px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '80px' }}></div></td>
                                        {showActionColumn && <td><div className="skeleton-shimmer" style={{ width: '100px' }}></div></td>}
                                    </tr>
                                    <tr className="lazy-skeleton-row">
                                        <td><div className="skeleton-shimmer" style={{ width: '55px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '130px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '85px' }}></div></td>
                                        <td><div className="skeleton-shimmer" style={{ width: '110px' }}></div></td>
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
                    totalItems={filteredRooms.length}
                    loadedCount={loadedCount}
                    onPageChange={handlePageChange}
                    onLoadMore={handleLoadMore}
                    hasMore={hasMore}
                    isLoadingMore={isLoadingMore}
                    viewMode={viewMode}
                    onToggleViewMode={setViewMode}
                    itemLabel="phòng"
                />
            </div>
        </div>
    );
}
