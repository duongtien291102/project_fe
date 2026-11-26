/**
 * ============================================================================
 * VIEW: LedgerView
 * ============================================================================
 * Sổ quỹ thu chi, dòng tiền VietQR / Tiền mặt / Thẻ POS và ghi nhận giao dịch
 */

import React, { useState } from 'react';
import { formatVND, isConfirmedTransaction } from '../../models/TransactionModel.js';

export default function LedgerView({
    transactions,
    bookings,
    checkPermission,
    onOpenManualTxModal,
    onConfirmTransaction
}) {
    const [searchVal, setSearchVal] = useState('');
    const [methodFilter, setMethodFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');

    const canConfirmPayment = checkPermission
        ? (checkPermission('manage_finances') || checkPermission('room_checkin_checkout'))
        : true;

    const confirmedTxs = transactions.filter(isConfirmedTransaction);
    const pendingTxs = transactions.filter(t => t.status === 'Chờ xác nhận');

    const totalCollected = confirmedTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
    const vietQrTxs = confirmedTxs.filter(t => t.method === 'VietQR');
    const cashTxs = confirmedTxs.filter(t => t.method === 'Tiền mặt');
    const totalDepositHolding = bookings
        .filter(b => b.status === 'Chờ check-in' || b.status === 'Đã check-in')
        .reduce((sum, b) => sum + (b.paidAmount !== undefined && b.paidAmount !== null ? Number(b.paidAmount) : 0), 0);

    const filtered = transactions.filter(t => {
        const q = searchVal.toLowerCase();
        const matchSearch = (t.id || '').toLowerCase().includes(q) ||
                            (t.bookingId || '').toLowerCase().includes(q) ||
                            (t.customerName || '').toLowerCase().includes(q);
        const matchMethod = methodFilter === 'ALL' || t.method === methodFilter;
        const txStatus = t.status || 'Đã hoàn tất';
        const matchStatus = statusFilter === 'ALL' ||
                            (statusFilter === 'Đã hoàn tất' ? isConfirmedTransaction(t) : txStatus === statusFilter);
        return matchSearch && matchMethod && matchStatus;
    });

    return (
        <div id="financial-ledger" className="admin-page-panel active">
            <div className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-info">
                        <h4>Tổng Thực Thu Đã Vào Két</h4>
                        <div className="kpi-val" style={{ color: 'var(--success)' }}>
                            {formatVND(totalCollected)}
                        </div>
                        <div className="kpi-sub">Bao gồm cọc & quyết toán</div>
                    </div>
                    <div className="kpi-icon-box" style={{ background: 'var(--success-light)', color: 'var(--success)' }}>
                        <i className="fa-solid fa-vault"></i>
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-info">
                        <h4>Chuyển Khoản Qua VietQR</h4>
                        <div className="kpi-val" style={{ color: '#0284c7' }}>
                            {formatVND(vietQrTxs.reduce((s, t) => s + t.amount, 0))}
                        </div>
                        <div className="kpi-sub">
                            {vietQrTxs.length} đã duyệt
                            {pendingTxs.length > 0 ? ` • ${pendingTxs.length} chờ xác nhận` : ''}
                        </div>
                    </div>
                    <div className="kpi-icon-box" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                        <i className="fa-solid fa-qrcode"></i>
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-info">
                        <h4>Tiền Mặt Thu Tại Quầy</h4>
                        <div className="kpi-val" style={{ color: 'var(--gold-dark)' }}>
                            {formatVND(cashTxs.reduce((s, t) => s + t.amount, 0))}
                        </div>
                        <div className="kpi-sub">{cashTxs.length} lần thu tiền mặt</div>
                    </div>
                    <div className="kpi-icon-box" style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                        <i className="fa-solid fa-money-bill-wave"></i>
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-info">
                        <h4>Tiền Cọc Đang Giữ Chờ Check-in</h4>
                        <div className="kpi-val" style={{ color: 'var(--purple)' }}>
                            {formatVND(totalDepositHolding)}
                        </div>
                        <div className="kpi-sub">Sẽ trừ khi khách trả phòng</div>
                    </div>
                    <div className="kpi-icon-box" style={{ background: 'var(--purple-light)', color: 'var(--purple)' }}>
                        <i className="fa-solid fa-hand-holding-dollar"></i>
                    </div>
                </div>
            </div>

            <div className="table-card">
                <div className="table-header-box">
                    <div>
                        <h3 className="table-title">Nhật Ký Giao Dịch Tiền Tệ Chi Tiết</h3>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Ghi nhận tự động tất cả các dòng tiền thu cọc, VietQR và tiền mặt
                        </p>
                    </div>
                    <div className="room-filter-bar">
                        <input
                            type="text"
                            className="search-input"
                            placeholder="Tìm mã đơn, tên khách..."
                            value={searchVal}
                            onChange={e => setSearchVal(e.target.value)}
                        />
                        <select
                            className="search-input"
                            style={{ width: '190px' }}
                            value={methodFilter}
                            onChange={e => setMethodFilter(e.target.value)}
                        >
                            <option value="ALL">Tất cả phương thức</option>
                            <option value="VietQR">Chuyển khoản VietQR</option>
                            <option value="Tiền mặt">Tiền mặt tại quầy</option>
                            <option value="Thẻ tín dụng">Thẻ tín dụng / POS</option>
                        </select>
                        <select
                            className="search-input"
                            style={{ width: '175px' }}
                            value={statusFilter}
                            onChange={e => setStatusFilter(e.target.value)}
                        >
                            <option value="ALL">Tất cả trạng thái</option>
                            <option value="Chờ xác nhận">Chờ xác nhận ({pendingTxs.length})</option>
                            <option value="Đã hoàn tất">Đã hoàn tất</option>
                            <option value="Đã hủy">Đã hủy</option>
                        </select>
                        <button className="btn btn-sm btn-gold" onClick={onOpenManualTxModal}>
                            <i className="fa-solid fa-plus"></i> Thu Tiền Trực Tiếp
                        </button>
                    </div>
                </div>

                <div className="data-table-wrap">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Mã Giao Dịch</th>
                                <th>Mã Đơn / Khách Hàng</th>
                                <th>Nội Dung Thu Tiền</th>
                                <th>Phương Thức</th>
                                <th>Số Tiền Thu</th>
                                <th>Thời Gian Ghi Nhận</th>
                                <th>Nhân Viên Thu</th>
                                <th>Trạng Thái</th>
                                {canConfirmPayment && <th>Xử Lý</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(t => {
                                let methodBadge = (
                                    <span className="status-badge" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                                        <i className="fa-solid fa-qrcode"></i> VietQR
                                    </span>
                                );
                                if (t.method === 'Tiền mặt') {
                                    methodBadge = (
                                        <span className="status-badge" style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                                            <i className="fa-solid fa-money-bill-wave"></i> Tiền mặt
                                        </span>
                                    );
                                } else if (t.method === 'Thẻ tín dụng') {
                                    methodBadge = (
                                        <span className="status-badge" style={{ background: 'var(--purple-light)', color: 'var(--purple)' }}>
                                            <i className="fa-regular fa-credit-card"></i> Thẻ POS
                                        </span>
                                    );
                                }

                                const isPendingTx = t.status === 'Chờ xác nhận';
                                const isCancelledTx = t.status === 'Đã hủy';
                                const statusBadge = isPendingTx ? (
                                    <span className="status-badge badge-reserved">
                                        <span className="status-dot"></span> Chờ xác nhận
                                    </span>
                                ) : isCancelledTx ? (
                                    <span className="status-badge badge-occupied">
                                        <span className="status-dot"></span> Đã hủy
                                    </span>
                                ) : (
                                    <span className="status-badge badge-paid">
                                        <span className="status-dot"></span> Đã hoàn tất
                                    </span>
                                );

                                return (
                                    <tr key={t.id}>
                                        <td><strong>{t.id}</strong></td>
                                        <td>
                                            <strong>{t.customerName}</strong><br />
                                            <small style={{ color: 'var(--text-muted)' }}>{t.bookingId}</small>
                                        </td>
                                        <td>{t.type}</td>
                                        <td>{methodBadge}</td>
                                        <td>
                                            <strong style={{ color: isPendingTx ? '#b45309' : isCancelledTx ? 'var(--text-muted)' : 'var(--success)', fontSize: '1rem' }}>
                                                {isCancelledTx ? '' : '+ '}{formatVND(t.amount)}
                                            </strong>
                                        </td>
                                        <td><small style={{ color: 'var(--text-secondary)' }}>{t.date}</small></td>
                                        <td><small style={{ fontWeight: 600, color: 'var(--navy-dark)' }}>{t.staff}</small></td>
                                        <td>{statusBadge}</td>
                                        {canConfirmPayment && (
                                            <td>
                                                {isPendingTx ? (
                                                    <button
                                                        className="btn btn-sm btn-emerald"
                                                        onClick={() => onConfirmTransaction && onConfirmTransaction(t.id)}
                                                    >
                                                        <i className="fa-solid fa-check-double"></i> Xác Nhận Đã Thu
                                                    </button>
                                                ) : (
                                                    <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                                                        {isCancelledTx ? 'Đã hủy' : 'Đã duyệt'}
                                                    </span>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
