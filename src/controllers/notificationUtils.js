/**
 * Pure notification helpers and SSE event routing constants.
 * Contains zero React hooks and zero imports from sibling controller files.
 */

import { formatVND } from '../models/TransactionModel.js';

export const SSE_AVAILABILITY_EVENTS = new Set([
    'ROOM_UPDATED',
    'BOOKING_CREATED',
    'BOOKING_UPDATED',
    'BOOKING_HELD',
    'BOOKING_EXPIRED',
    'BOOKING_DELETED',
    'ROOM_DELETED',
    'SAGA_COMPENSATED'
]);

export const SSE_FULL_SYNC_EVENTS = new Set([
    'ROLES_UPDATED',
    'STAFF_UPDATED',
    'STAFF_DELETED'
]);

export function buildPendingBookingNotif(b, { initial = false } = {}) {
    return {
        id: `bk-pending-${b.id}`,
        type: 'BOOKING_CREATED',
        title: initial ? 'Đơn đang chờ check-in' : 'Đơn đặt phòng mới',
        message: initial
            ? `${b.customerName} • Phòng ${b.roomId} (${b.id}) • ${formatVND(b.totalAmount)}`
            : `Khách ${b.customerName} đặt Phòng ${b.roomId} (${b.id}) • ${formatVND(b.totalAmount)}`,
        category: 'booking',
        targetTab: 'bookings-management',
        icon: 'fa-calendar-check',
        timestamp: b.createdAtInstant || b.createdAt || new Date().toISOString()
    };
}

export function buildPendingTxNotif(t) {
    return {
        id: `tx-pending-${t.id}`,
        type: 'TRANSACTION_CREATED',
        title: 'Chuyển khoản VietQR chờ duyệt',
        message: `${t.customerName} • ${formatVND(t.amount)} (${t.bookingId || t.id})`,
        category: 'payment',
        targetTab: 'financial-ledger',
        icon: 'fa-qrcode',
        timestamp: t.createdAtInstant || new Date().toISOString()
    };
}

export function mapSseEventToNotification(evt) {
    const type = evt?.type;
    const d = evt?.data || {};
    const ts = evt?.timestamp || new Date().toISOString();

    if (type === 'BOOKING_CREATED' && d.id) {
        return {
            notif: {
                id: `bk-pending-${d.id}`,
                type,
                title: 'Đơn đặt phòng mới',
                message: `Khách ${d.customerName || 'Khách'} đặt Phòng ${d.roomId} (${d.id}) • ${formatVND(d.totalAmount)}`,
                category: 'booking',
                targetTab: 'bookings-management',
                icon: 'fa-calendar-check',
                timestamp: ts
            },
            toast: [
                'Có đơn đặt phòng mới!',
                `Khách ${d.customerName || ''} vừa đặt Phòng ${d.roomId} (${d.id}).`,
                'info'
            ]
        };
    }

    if (type === 'TRANSACTION_CREATED' && d.id) {
        const isPending = d.status === 'Chờ xác nhận';
        return {
            notif: {
                id: isPending ? `tx-pending-${d.id}` : `tx-new-${d.id}`,
                type,
                title: isPending ? 'Chuyển khoản VietQR chờ duyệt' : 'Giao dịch thu tiền mới',
                message: `${d.customerName || 'Khách'} • ${formatVND(d.amount)} (${d.method || 'VietQR'})`,
                category: 'payment',
                targetTab: 'financial-ledger',
                icon: isPending ? 'fa-qrcode' : 'fa-money-bill-wave',
                timestamp: ts
            },
            toast: isPending
                ? [
                    'Có giao dịch VietQR chờ duyệt!',
                    `${d.customerName || 'Khách'} vừa báo chuyển ${formatVND(d.amount)}.`,
                    'info'
                ]
                : null
        };
    }

    if (type === 'BOOKING_UPDATED' && d.id) {
        return {
            notif: {
                id: `bk-upd-${d.id}-${d.status}-${evt.eventId || Date.now()}`,
                type,
                title: 'Cập nhật trạng thái đơn',
                message: `Đơn ${d.id} (Phòng ${d.roomId} - ${d.customerName || ''}) → ${d.status}`,
                category: 'booking',
                targetTab: 'bookings-management',
                icon: 'fa-bell',
                timestamp: ts
            },
            toast: null
        };
    }

    if (type === 'BOOKING_HELD' && d.id) {
        return {
            notif: {
                id: `bk-held-${d.id}`,
                type,
                title: 'Đang giữ chỗ VietQR',
                message: `Khách ${d.customerName || 'Khách'} giữ Phòng ${d.roomId} (${d.id}) chờ thanh toán VietQR`,
                category: 'booking',
                targetTab: 'bookings-management',
                icon: 'fa-hourglass-half',
                timestamp: ts
            },
            toast: null
        };
    }

    if (type === 'BOOKING_EXPIRED') {
        return {
            notif: {
                id: `bk-exp-${d.id || evt.eventId || Date.now()}`,
                type,
                title: 'Hết hạn giữ chỗ VietQR',
                message: `Đơn ${d.id || ''} (Phòng ${d.roomId || ''}) đã hết hạn giữ chỗ và tự động nhả phòng.`,
                category: 'booking',
                targetTab: 'bookings-management',
                icon: 'fa-clock',
                timestamp: ts
            },
            toast: null
        };
    }

    if (type === 'SAGA_COMPENSATED') {
        return {
            notif: {
                id: `saga-comp-${d.id || d.bookingId || evt.eventId || Date.now()}`,
                type,
                title: 'Saga Compensation đã kích hoạt',
                message: `Saga ${d.id || ''} (Phòng ${d.roomId || ''}) đã bù trừ: ${d.failureReason || 'Nhả phòng tự động'}`,
                category: 'booking',
                targetTab: 'saga-monitor',
                icon: 'fa-rotate-left',
                timestamp: ts
            },
            toast: null
        };
    }

    if (type === 'TRANSACTION_CONFIRMED' && d.id) {
        return {
            notif: {
                id: `tx-conf-${d.id}`,
                type,
                title: 'Đã xác nhận nhận tiền cọc',
                message: `Giao dịch ${d.id} (${d.customerName || ''} • ${formatVND(d.amount)}) đã hoàn tất.`,
                category: 'payment',
                targetTab: 'financial-ledger',
                icon: 'fa-circle-check',
                timestamp: ts
            },
            toast: null
        };
    }

    if (type === 'ROLES_UPDATED') {
        return {
            notif: {
                id: `role-upd-${d.id || evt.eventId || Date.now()}`,
                type,
                title: 'Cập nhật ma trận phân quyền',
                message: `Vai trò ${d.name || d.id || ''} vừa được cập nhật quyền hạn.`,
                category: 'system',
                targetTab: 'permissions-config',
                icon: 'fa-shield-halved',
                timestamp: ts
            },
            toast: null
        };
    }

    if (type === 'STAFF_UPDATED' || type === 'STAFF_DELETED') {
        return {
            notif: {
                id: `staff-evt-${d.id || evt.eventId || Date.now()}`,
                type,
                title: type === 'STAFF_DELETED' ? 'Đã xóa nhân sự' : 'Cập nhật danh sách nhân sự',
                message: type === 'STAFF_DELETED'
                    ? `Tài khoản nhân sự ${d.id || ''} đã được xóa.`
                    : `Thông tin nhân sự ${d.name || d.id || ''} vừa được cập nhật.`,
                category: 'system',
                targetTab: 'users-management',
                icon: 'fa-users',
                timestamp: ts
            },
            toast: null
        };
    }

    if (type === 'ROOM_DELETED' || type === 'BOOKING_DELETED') {
        return {
            notif: {
                id: `del-evt-${d.id || evt.eventId || Date.now()}`,
                type,
                title: type === 'ROOM_DELETED' ? 'Đã xóa phòng' : 'Đã xóa đơn đặt phòng',
                message: type === 'ROOM_DELETED'
                    ? `Phòng ${d.id || ''} đã được xóa khỏi hệ thống.`
                    : `Đơn đặt phòng ${d.id || ''} đã được xóa.`,
                category: type === 'ROOM_DELETED' ? 'room' : 'booking',
                targetTab: type === 'ROOM_DELETED' ? 'rooms-management' : 'bookings-management',
                icon: 'fa-trash',
                timestamp: ts
            },
            toast: null
        };
    }

    return null;
}
