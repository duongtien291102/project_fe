/**
 * API vòng đời đặt phòng nâng cao: xem trước phí hủy, hủy theo chính sách,
 * đổi lịch lưu trú, No-Show / khôi phục, ghi chú đến muộn và hoàn tiền 2 lớp.
 */

import {
    API_BASE_URL,
    apiFetch,
    mapHttpErrorMessage,
    mapNetworkErrorMessage
} from './httpClient.js';

async function requestJson(url, options = {}, defaultSuccessMsg = 'Thành công') {
    try {
        const res = await apiFetch(url, options);
        const json = await res.json().catch(() => ({}));
        return {
            ok: res.ok && json.success !== false,
            status: res.status,
            data: json.data ?? null,
            conflict: res.status === 409 ? (json.data ?? null) : null,
            message: res.ok ? (json.message || defaultSuccessMsg) : mapHttpErrorMessage(res.status, json.message)
        };
    } catch {
        return {
            ok: false,
            status: 0,
            data: null,
            conflict: null,
            message: mapNetworkErrorMessage()
        };
    }
}

export const bookingLifecycleApi = {
    getCancellationPreview(bookingId) {
        return requestJson(
            `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/cancellation-preview`
        );
    },

    cancelBookingWithPolicy(bookingId, payload = {}) {
        return requestJson(
            `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/cancel`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload || {})
            },
            'Đã hủy đơn đặt phòng theo chính sách'
        );
    },

    rescheduleBooking(bookingId, payload = {}) {
        return requestJson(
            `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/reschedule`,
            {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload || {})
            },
            'Đã đổi lịch lưu trú thành công'
        );
    },

    markBookingNoShow(bookingId, payload = {}) {
        return requestJson(
            `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/no-show`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload || {})
            },
            'Đã đánh dấu khách không đến (No-Show)'
        );
    },

    reinstateBookingNoShow(bookingId) {
        return requestJson(
            `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/reinstate`,
            { method: 'POST' },
            'Đã khôi phục đơn đặt phòng về Chờ check-in'
        );
    },

    updateLateArrivalNote(bookingId, lateArrivalNote) {
        return requestJson(
            `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/late-arrival`,
            {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lateArrivalNote: lateArrivalNote || '' })
            },
            'Đã cập nhật ghi chú đến muộn'
        );
    },

    getRefundRequests(status) {
        const qs = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
        return requestJson(`${API_BASE_URL}/public/refunds${qs}`);
    },

    approveRefundRequest(refundId, payload = {}) {
        return requestJson(
            `${API_BASE_URL}/public/refunds/${encodeURIComponent(refundId)}/approve`,
            {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload || {})
            },
            'Đã duyệt yêu cầu hoàn tiền'
        );
    },

    completeRefundRequest(refundId, payload = {}) {
        return requestJson(
            `${API_BASE_URL}/public/refunds/${encodeURIComponent(refundId)}/complete`,
            {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload || {})
            },
            'Đã xác nhận chi hoàn tiền thành công'
        );
    },

    rejectRefundRequest(refundId, payload = {}) {
        return requestJson(
            `${API_BASE_URL}/public/refunds/${encodeURIComponent(refundId)}/reject`,
            {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload || {})
            },
            'Đã từ chối yêu cầu hoàn tiền'
        );
    }
};
