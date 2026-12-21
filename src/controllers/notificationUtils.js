/**
 * Pure notification helpers and SSE event routing constants.
 * Contains zero React hooks and zero imports from sibling controller files.
 */

import { formatVND } from '../models/TransactionModel.js';
import { tr } from '../i18n/localeStore.js';
import { translateStatus } from '../i18n/domainTranslations.js';

export const SSE_AVAILABILITY_EVENTS = new Set([
    'ROOM_UPDATED',
    'BOOKING_CREATED',
    'BOOKING_UPDATED',
    'BOOKING_HELD',
    'BOOKING_EXPIRED',
    'BOOKING_DELETED',
    'ROOM_DELETED',
    'SAGA_COMPENSATED',
    'REFUND_UPDATED'
]);

export const SSE_FULL_SYNC_EVENTS = new Set([
    'ROLES_UPDATED',
    'STAFF_UPDATED',
    'STAFF_DELETED',
    'CUSTOMER_UPDATED'
]);

export function buildPendingBookingNotif(b, { initial = false } = {}) {
    return {
        id: `bk-pending-${b.id}`,
        type: 'BOOKING_CREATED',
        title: initial
            ? tr('Đơn đang chờ check-in', 'Booking pending check-in')
            : tr('Đơn đặt phòng mới', 'New booking'),
        message: initial
            ? tr(
                  `${b.customerName} • Phòng ${b.roomId} (${b.id}) • ${formatVND(b.totalAmount)}`,
                  `${b.customerName} • Room ${b.roomId} (${b.id}) • ${formatVND(b.totalAmount)}`
              )
            : tr(
                  `Khách ${b.customerName} đặt Phòng ${b.roomId} (${b.id}) • ${formatVND(b.totalAmount)}`,
                  `${b.customerName} booked Room ${b.roomId} (${b.id}) • ${formatVND(b.totalAmount)}`
              ),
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
        title: tr('Chuyển khoản VietQR chờ duyệt', 'VietQR transfer pending approval'),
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
                title: tr('Đơn đặt phòng mới', 'New booking'),
                message: tr(
                    `Khách ${d.customerName || 'Khách'} đặt Phòng ${d.roomId} (${d.id}) • ${formatVND(d.totalAmount)}`,
                    `${d.customerName || 'Guest'} booked Room ${d.roomId} (${d.id}) • ${formatVND(d.totalAmount)}`
                ),
                category: 'booking',
                targetTab: 'bookings-management',
                icon: 'fa-calendar-check',
                timestamp: ts
            },
            toast: [
                tr('Có đơn đặt phòng mới!', 'New booking received!'),
                tr(
                    `Khách ${d.customerName || ''} vừa đặt Phòng ${d.roomId} (${d.id}).`,
                    `${d.customerName || 'Guest'} just booked Room ${d.roomId} (${d.id}).`
                ),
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
                title: isPending
                    ? tr('Chuyển khoản VietQR chờ duyệt', 'VietQR transfer pending approval')
                    : tr('Giao dịch thu tiền mới', 'New payment transaction'),
                message: `${d.customerName || tr('Khách', 'Guest')} • ${formatVND(d.amount)} (${translateStatus(d.method || 'VietQR')})`,
                category: 'payment',
                targetTab: 'financial-ledger',
                icon: isPending ? 'fa-qrcode' : 'fa-money-bill-wave',
                timestamp: ts
            },
            toast: isPending
                ? [
                    tr('Có giao dịch VietQR chờ duyệt!', 'VietQR payment awaiting approval!'),
                    tr(
                        `${d.customerName || 'Khách'} vừa báo chuyển ${formatVND(d.amount)}.`,
                        `${d.customerName || 'Guest'} reported transferring ${formatVND(d.amount)}.`
                    ),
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
                title: tr('Cập nhật trạng thái đơn', 'Booking status updated'),
                message: tr(
                    `Đơn ${d.id} (Phòng ${d.roomId} - ${d.customerName || ''}) → ${d.status}`,
                    `Booking ${d.id} (Room ${d.roomId} - ${d.customerName || ''}) → ${translateStatus(d.status)}`
                ),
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
                title: tr('Đang giữ chỗ VietQR', 'VietQR hold active'),
                message: tr(
                    `Khách ${d.customerName || 'Khách'} giữ Phòng ${d.roomId} (${d.id}) chờ thanh toán VietQR`,
                    `${d.customerName || 'Guest'} is holding Room ${d.roomId} (${d.id}) awaiting VietQR payment`
                ),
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
                title: tr('Hết hạn giữ chỗ VietQR', 'VietQR hold expired'),
                message: tr(
                    `Đơn ${d.id || ''} (Phòng ${d.roomId || ''}) đã hết hạn giữ chỗ và tự động nhả phòng.`,
                    `Booking ${d.id || ''} (Room ${d.roomId || ''}) hold expired and room was released.`
                ),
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
                title: tr('Đã tự động hoàn tác giữ chỗ', 'Hold auto-compensated'),
                message: tr(
                    `Đơn ${d.bookingId || d.id || ''} (Phòng ${d.roomId || ''}) đã được tự động hủy và nhả phòng: ${d.failureReason || 'Nhả phòng tự động'}`,
                    `Booking ${d.bookingId || d.id || ''} (Room ${d.roomId || ''}) was auto-cancelled and released: ${d.failureReason || 'Automatic release'}`
                ),
                category: 'booking',
                targetTab: 'bookings-management',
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
                title: tr('Đã xác nhận nhận tiền cọc', 'Deposit payment confirmed'),
                message: tr(
                    `Giao dịch ${d.id} (${d.customerName || ''} • ${formatVND(d.amount)}) đã hoàn tất.`,
                    `Transaction ${d.id} (${d.customerName || ''} • ${formatVND(d.amount)}) completed.`
                ),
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
                title: tr('Cập nhật ma trận phân quyền', 'Permission matrix updated'),
                message: tr(
                    `Vai trò ${d.name || d.id || ''} vừa được cập nhật quyền hạn.`,
                    `Role ${d.name || d.id || ''} permissions have been updated.`
                ),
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
                title: type === 'STAFF_DELETED'
                    ? tr('Đã xóa nhân sự', 'Staff account deleted')
                    : tr('Cập nhật danh sách nhân sự', 'Staff directory updated'),
                message: type === 'STAFF_DELETED'
                    ? tr(
                          `Tài khoản nhân sự ${d.id || ''} đã được xóa.`,
                          `Staff account ${d.id || ''} has been deleted.`
                      )
                    : tr(
                          `Thông tin nhân sự ${d.name || d.id || ''} vừa được cập nhật.`,
                          `Staff profile ${d.name || d.id || ''} has been updated.`
                      ),
                category: 'system',
                targetTab: 'users-management',
                icon: 'fa-users',
                timestamp: ts
            },
            toast: null
        };
    }

    if (type === 'CUSTOMER_UPDATED' && d.id) {
        return {
            notif: null,
            toast: null
        };
    }

    if (type === 'REFUND_UPDATED' && d.id) {
        return {
            notif: {
                id: `rf-upd-${d.id}-${d.status}-${evt.eventId || Date.now()}`,
                type,
                title: tr('Cập nhật yêu cầu hoàn tiền', 'Refund request updated'),
                message: tr(
                    `Yêu cầu ${d.id} (Đơn ${d.bookingId || ''}) · ${formatVND(d.refundableAmount)} → ${d.status}`,
                    `Refund ${d.id} (Booking ${d.bookingId || ''}) · ${formatVND(d.refundableAmount)} → ${translateStatus(d.status)}`
                ),
                category: 'payment',
                targetTab: 'financial-ledger',
                icon: 'fa-rotate-left',
                timestamp: ts
            },
            toast: d.status === 'PENDING_APPROVAL'
                ? [
                    tr('Có yêu cầu hoàn tiền mới!', 'New refund request!'),
                    tr(
                        `Đơn ${d.bookingId || ''} chờ duyệt hoàn ${formatVND(d.refundableAmount)}.`,
                        `Booking ${d.bookingId || ''} awaiting approval for ${formatVND(d.refundableAmount)}.`
                    ),
                    'info'
                ]
                : null
        };
    }

    if (type === 'NO_SHOW_CANDIDATE_REMINDER' && d.bookingId) {
        return {
            notif: {
                id: `noshow-rem-${d.bookingId}`,
                type,
                title: tr('Cảnh báo khách chưa check-in', 'Overdue arrival reminder'),
                message: d.message || tr(
                    `Đơn ${d.bookingId} (Phòng ${d.roomId || ''}) đã quá mốc nhận phòng.`,
                    `Booking ${d.bookingId} (Room ${d.roomId || ''}) is past arrival cutoff.`
                ),
                category: 'booking',
                targetTab: 'bookings-management',
                icon: 'fa-clock',
                timestamp: ts
            },
            toast: [
                tr('Khách quá giờ check-in', 'Overdue check-in'),
                tr(
                    `Đơn ${d.bookingId} (Phòng ${d.roomId || ''}) cần kiểm tra / đánh dấu No-Show.`,
                    `Booking ${d.bookingId} (Room ${d.roomId || ''}) needs check or No-Show review.`
                ),
                'warning'
            ]
        };
    }

    if (type === 'ROOM_DELETED' || type === 'BOOKING_DELETED') {
        return {
            notif: {
                id: `del-evt-${d.id || evt.eventId || Date.now()}`,
                type,
                title: type === 'ROOM_DELETED'
                    ? tr('Đã xóa phòng', 'Room deleted')
                    : tr('Đã xóa đơn đặt phòng', 'Booking deleted'),
                message: type === 'ROOM_DELETED'
                    ? tr(`Phòng ${d.id || ''} đã được xóa khỏi hệ thống.`, `Room ${d.id || ''} was removed.`)
                    : tr(`Đơn đặt phòng ${d.id || ''} đã được xóa.`, `Booking ${d.id || ''} was removed.`),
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
