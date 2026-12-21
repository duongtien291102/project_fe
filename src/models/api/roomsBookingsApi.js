/**
 * API quản lý phòng nghỉ, lịch trống, đơn đặt phòng và danh sách chờ.
 */

import {
    API_BASE_URL,
    apiFetch,
    mapHttpErrorMessage,
    mapNetworkErrorMessage
} from './httpClient.js';

export const roomsBookingsApi = {
    async getRooms() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/rooms`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || [];
        } catch {
            return null;
        }
    },

    async saveRoom(room) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/rooms`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(room)
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data;
        } catch {
            return null;
        }
    },

    async deleteRoom(roomId) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/rooms/${encodeURIComponent(roomId)}`, {
                method: 'DELETE'
            });
            return res.ok;
        } catch {
            return false;
        }
    },

    async getRoomsAvailability({ checkIn, checkOut, type = 'ALL', guests } = {}, { signal } = {}) {
        try {
            const params = new URLSearchParams();
            if (checkIn) params.set('checkIn', checkIn);
            if (checkOut) params.set('checkOut', checkOut);
            params.set('type', type || 'ALL');
            if (guests !== undefined && guests !== null && String(guests).trim() !== '') {
                params.set('guests', String(guests));
            }
            const res = await apiFetch(`${API_BASE_URL}/public/rooms/availability?${params.toString()}`, {
                signal
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return Array.isArray(json.data) ? json.data : [];
        } catch (err) {
            if (err?.name === 'AbortError' || signal?.aborted) {
                return { __aborted: true };
            }
            return null;
        }
    },

    async getRoomCalendar(roomId, from, to) {
        if (!roomId) return null;
        try {
            const params = new URLSearchParams();
            if (from) params.set('from', from);
            if (to) params.set('to', to);
            const qs = params.toString();
            const res = await apiFetch(
                `${API_BASE_URL}/public/rooms/${encodeURIComponent(roomId)}/calendar${qs ? `?${qs}` : ''}`,
                {},
                { skipUnauthorized: true }
            );
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || null;
        } catch {
            return null;
        }
    },

    async getBookings() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/bookings`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || [];
        } catch {
            return null;
        }
    },

    async createBooking(booking, options = {}) {
        try {
            const { idempotencyKey, simulatePaymentFailure, captchaToken } = options || {};
            const query = simulatePaymentFailure ? '?simulatePaymentFailure=true' : '';
            const headers = {
                'Content-Type': 'application/json',
                ...(idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {}),
                ...(captchaToken ? { 'X-Captcha-Token': captchaToken } : {})
            };
            const res = await apiFetch(`${API_BASE_URL}/public/bookings${query}`, {
                method: 'POST',
                headers,
                body: JSON.stringify(booking)
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                conflict: res.status === 409 ? (json.data || null) : null,
                message: res.ok ? (json.message || 'Thành công') : mapHttpErrorMessage(res.status, json.message)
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
    },

    async confirmBookingPayment(bookingId, txPayload) {
        try {
            const res = await apiFetch(
                `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/confirm-payment`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(txPayload || {})
                }
            );
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: res.ok ? (json.message || 'Thành công') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return {
                ok: false,
                status: 0,
                data: null,
                message: mapNetworkErrorMessage()
            };
        }
    },

    async changeBookingRoom(bookingId, targetRoomId) {
        try {
            const params = new URLSearchParams({ targetRoomId });
            const res = await apiFetch(
                `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/change-room?${params.toString()}`,
                { method: 'PUT' }
            );
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: res.ok ? (json.message || 'Đổi phòng thành công') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return {
                ok: false,
                status: 0,
                data: null,
                message: mapNetworkErrorMessage()
            };
        }
    },

    async updateBookingStatus(bookingId, status, optionsOrPaidAmount, legacyRemainingAmount) {
        try {
            const params = new URLSearchParams({ status });
            let paidAmount;
            let remainingAmount;
            let minibar;

            if (optionsOrPaidAmount !== null && typeof optionsOrPaidAmount === 'object') {
                ({ minibar, paidAmount, remainingAmount } = optionsOrPaidAmount);
            } else {
                paidAmount = optionsOrPaidAmount;
                remainingAmount = legacyRemainingAmount;
            }

            if (paidAmount !== undefined && paidAmount !== null && Number.isFinite(Number(paidAmount))) {
                params.append('paidAmount', String(Number(paidAmount)));
            }
            if (remainingAmount !== undefined && remainingAmount !== null && Number.isFinite(Number(remainingAmount))) {
                params.append('remainingAmount', String(Number(remainingAmount)));
            }
            if (minibar !== undefined && minibar !== null && Number.isFinite(Number(minibar)) && Number(minibar) >= 0) {
                params.append('minibar', String(Number(minibar)));
            }

            const res = await apiFetch(
                `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/status?${params.toString()}`,
                { method: 'PUT' }
            );
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: res.ok ? (json.message || 'Thành công') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return {
                ok: false,
                status: 0,
                data: null,
                message: mapNetworkErrorMessage()
            };
        }
    },

    async registerWaitlist({ roomId, checkIn, checkOut }) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/waitlist`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomId, checkIn, checkOut })
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: res.ok ? (json.message || 'Đã đăng ký danh sách chờ') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return { ok: false, status: 0, data: null, message: mapNetworkErrorMessage() };
        }
    }
};
