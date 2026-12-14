/**
 * ============================================================================
 * MODEL: ApiService
 * ============================================================================
 * Cầu nối giao tiếp HTTP giữa Frontend React và Backend Spring Boot + MongoDB Atlas
 */

const getApiBaseUrl = () => {
    const envUrl = import.meta?.env?.VITE_API_BASE_URL;
    if (envUrl && String(envUrl).trim()) {
        return String(envUrl).trim().replace(/\/+$/, '');
    }
    if (typeof window !== 'undefined' && window.location && window.location.hostname) {
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const protocol = isLocal ? window.location.protocol : 'https:';
        return `${protocol}//${window.location.hostname}:2402/api`;
    }
    return 'http://localhost:2402/api';
};

export const API_BASE_URL = getApiBaseUrl();

function apiFetch(url, options = {}) {
    return fetch(url, {
        credentials: 'include',
        ...options
    });
}

function getAuthHeaders(extraHeaders = {}) {
    return { ...extraHeaders };
}

export const ApiService = {
    async login(usernameOrEmail, password) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usernameOrEmail, password })
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                data: json.data || null,
                message: json.message || (res.ok ? 'Thành công' : `HTTP ${res.status}`)
            };
        } catch (err) {
            return {
                ok: false,
                data: null,
                message: 'Không thể kết nối tới máy chủ Backend.'
            };
        }
    },

    async register(payload) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                data: json.data || null,
                message: json.message || (res.ok ? 'Thành công' : `HTTP ${res.status}`)
            };
        } catch (err) {
            return {
                ok: false,
                data: null,
                message: 'Không thể kết nối tới máy chủ Backend.'
            };
        }
    },

    async logout() {
        try {
            await apiFetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
            return true;
        } catch (err) {
            return false;
        }
    },

    async getMe(token) {
        try {
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            const res = await apiFetch(`${API_BASE_URL}/auth/me`, { headers });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: json.message || ''
            };
        } catch (err) {
            return { ok: false, status: 0, data: null, message: err.message };
        }
    },

    async updateProfile(tokenOrPayload, maybePayload) {
        try {
            const payload = maybePayload !== undefined ? maybePayload : tokenOrPayload;
            const token = maybePayload !== undefined ? tokenOrPayload : null;
            const authHeader = token ? { Authorization: `Bearer ${token}` } : getAuthHeaders();
            const res = await apiFetch(`${API_BASE_URL}/auth/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...authHeader
                },
                body: JSON.stringify(payload)
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                data: json.data || null,
                message: json.message || (res.ok ? 'Thành công' : `HTTP ${res.status}`)
            };
        } catch (err) {
            return {
                ok: false,
                data: null,
                message: 'Không thể kết nối tới máy chủ Backend.'
            };
        }
    },

    async getRooms() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/rooms`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || [];
        } catch (err) {
            console.warn('[ApiService] Không thể lấy rooms từ BE:', err);
            return null;
        }
    },

    async saveRoom(room) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/rooms`, {
                method: 'POST',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify(room)
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data;
        } catch (err) {
            console.warn('[ApiService] Lỗi lưu room lên BE:', err);
            return null;
        }
    },

    async getRoomsAvailability({ checkIn, checkOut, type = 'ALL', guests } = {}) {
        try {
            const params = new URLSearchParams();
            if (checkIn) params.set('checkIn', checkIn);
            if (checkOut) params.set('checkOut', checkOut);
            params.set('type', type || 'ALL');
            if (guests !== undefined && guests !== null && String(guests).trim() !== '') {
                params.set('guests', String(guests));
            }
            const res = await apiFetch(`${API_BASE_URL}/public/rooms/availability?${params.toString()}`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return Array.isArray(json.data) ? json.data : [];
        } catch (err) {
            console.warn('[ApiService] Không thể lấy rooms availability từ BE:', err);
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
            const res = await fetch(
                `${API_BASE_URL}/public/rooms/${encodeURIComponent(roomId)}/calendar${qs ? `?${qs}` : ''}`,
                {
                    headers: getAuthHeaders()
                }
            );
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || null;
        } catch (err) {
            console.warn('[ApiService] Không thể lấy lịch phòng từ BE:', err);
            return null;
        }
    },

    async getBookings() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/bookings`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || [];
        } catch (err) {
            console.warn('[ApiService] Không thể lấy bookings từ BE:', err);
            return null;
        }
    },

    async createBooking(booking, options = {}) {
        try {
            const { idempotencyKey, simulatePaymentFailure, captchaToken } = options || {};
            const query = simulatePaymentFailure ? '?simulatePaymentFailure=true' : '';
            const extraHeaders = {
                'Content-Type': 'application/json',
                ...(idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {}),
                ...(captchaToken ? { 'X-Captcha-Token': captchaToken } : {})
            };
            const res = await apiFetch(`${API_BASE_URL}/public/bookings${query}`, {
                method: 'POST',
                headers: getAuthHeaders(extraHeaders),
                body: JSON.stringify(booking)
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                conflict: res.status === 409 ? (json.data || null) : null,
                message: json.message || (res.ok ? 'Thành công' : `HTTP ${res.status}`)
            };
        } catch (err) {
            console.warn('[ApiService] Lỗi tạo booking lên BE:', err);
            return {
                ok: false,
                status: 0,
                data: null,
                conflict: null,
                message: 'Không thể kết nối tới máy chủ Backend.'
            };
        }
    },

    async confirmBookingPayment(bookingId, txPayload) {
        try {
            const res = await fetch(
                `${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/confirm-payment`,
                {
                    method: 'POST',
                    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify(txPayload || {})
                }
            );
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: json.message || (res.ok ? 'Thành công' : `HTTP ${res.status}`)
            };
        } catch (err) {
            console.warn('[ApiService] Lỗi xác nhận thanh toán booking:', err);
            return {
                ok: false,
                status: 0,
                data: null,
                message: 'Không thể kết nối tới máy chủ Backend.'
            };
        }
    },

    async getSagas() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/sagas`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return Array.isArray(json.data) ? json.data : [];
        } catch (err) {
            console.warn('[ApiService] Không thể lấy danh sách sagas từ BE:', err);
            return null;
        }
    },

    async getAuditLogs(params = {}) {
        try {
            const qs = new URLSearchParams();
            if (params.entityType) qs.set('entityType', params.entityType);
            if (params.action) qs.set('action', params.action);
            if (params.search) qs.set('search', params.search);
            if (params.limit) qs.set('limit', String(params.limit));
            const query = qs.toString();
            const res = await apiFetch(`${API_BASE_URL}/public/audit-logs${query ? `?${query}` : ''}`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return Array.isArray(json.data) ? json.data : [];
        } catch (err) {
            console.warn('[ApiService] Không thể lấy nhật ký hoạt động từ BE:', err);
            return null;
        }
    },

    async changeBookingRoom(bookingId, targetRoomId) {
        try {
            const params = new URLSearchParams({ targetRoomId });
            const res = await apiFetch(`${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/change-room?${params.toString()}`, {
                method: 'PUT',
                headers: getAuthHeaders()
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: json.message || (res.ok ? 'Đổi phòng thành công' : `HTTP ${res.status}`)
            };
        } catch (err) {
            console.warn('[ApiService] Lỗi đổi phòng lên BE:', err);
            return {
                ok: false,
                status: 0,
                data: null,
                message: 'Không thể kết nối tới máy chủ Backend.'
            };
        }
    },

    async updateBookingStatus(bookingId, status, paidAmount, remainingAmount) {
        try {
            const params = new URLSearchParams({ status });
            if (paidAmount !== undefined && paidAmount !== null) {
                params.append('paidAmount', String(paidAmount));
            }
            if (remainingAmount !== undefined && remainingAmount !== null) {
                params.append('remainingAmount', String(remainingAmount));
            }
            const res = await apiFetch(`${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/status?${params.toString()}`, {
                method: 'PUT',
                headers: getAuthHeaders()
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: json.message || (res.ok ? 'Thành công' : `HTTP ${res.status}`)
            };
        } catch (err) {
            console.warn('[ApiService] Lỗi cập nhật status booking lên BE:', err);
            return {
                ok: false,
                status: 0,
                data: null,
                message: 'Không thể kết nối tới máy chủ Backend.'
            };
        }
    },

    async getTransactions() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/transactions`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || [];
        } catch (err) {
            console.warn('[ApiService] Không thể lấy transactions từ BE:', err);
            return null;
        }
    },

    async createTransaction(tx) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/transactions`, {
                method: 'POST',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify(tx)
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data;
        } catch (err) {
            console.warn('[ApiService] Lỗi ghi transaction lên BE:', err);
            return null;
        }
    },

    async confirmTransaction(txId) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/transactions/${encodeURIComponent(txId)}/confirm`, {
                method: 'PUT',
                headers: getAuthHeaders()
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                data: json.data || null,
                message: json.message || (res.ok ? 'Thành công' : `HTTP ${res.status}`)
            };
        } catch (err) {
            console.warn('[ApiService] Lỗi xác nhận transaction:', err);
            return {
                ok: false,
                data: null,
                message: 'Không thể kết nối tới máy chủ Backend.'
            };
        }
    },

    async deleteRoom(roomId) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/rooms/${encodeURIComponent(roomId)}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            return res.ok;
        } catch (err) {
            console.warn('[ApiService] Lỗi xóa room:', err);
            return false;
        }
    },

    async deleteBooking(bookingId) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            return res.ok;
        } catch (err) {
            console.warn('[ApiService] Lỗi xóa booking:', err);
            return false;
        }
    },

    async getRoles() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/roles`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || [];
        } catch (err) {
            console.warn('[ApiService] Không thể lấy roles từ BE:', err);
            return null;
        }
    },

    async updateRole(roleId, role) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/roles/${encodeURIComponent(roleId)}`, {
                method: 'PUT',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify(role)
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data;
        } catch (err) {
            console.warn('[ApiService] Lỗi cập nhật role lên BE:', err);
            return null;
        }
    },

    async getStaff() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/staff`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || [];
        } catch (err) {
            console.warn('[ApiService] Không thể lấy danh sách nhân viên từ BE:', err);
            return null;
        }
    },

    async saveStaff(staff) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/staff`, {
                method: 'POST',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify(staff)
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data;
        } catch (err) {
            console.warn('[ApiService] Lỗi lưu nhân sự lên BE:', err);
            return null;
        }
    },

    async toggleStaffStatus(staffId) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/staff/${encodeURIComponent(staffId)}/toggle-status`, {
                method: 'PATCH',
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data;
        } catch (err) {
            console.warn('[ApiService] Lỗi toggle status nhân sự:', err);
            return null;
        }
    },

    async deleteStaff(staffId) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/staff/${encodeURIComponent(staffId)}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            return res.ok;
        } catch (err) {
            console.warn('[ApiService] Lỗi xóa nhân sự lên BE:', err);
            return false;
        }
    },

    async subscribeNotifications(token, { onEvent, onOpen, onError, signal } = {}) {
        try {
            const headers = {
                Accept: 'text/event-stream',
                ...(token ? { Authorization: `Bearer ${token}` } : getAuthHeaders())
            };
            const res = await apiFetch(`${API_BASE_URL}/public/notifications/stream`, {
                method: 'GET',
                headers,
                signal
            });
            if (!res.ok || !res.body) {
                if (onError) onError(new Error(`HTTP ${res.status}`));
                return;
            }
            if (onOpen) onOpen();

            const reader = res.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
                let sepIdx = buffer.indexOf('\n\n');
                while (sepIdx !== -1) {
                    const rawEvent = buffer.slice(0, sepIdx);
                    buffer = buffer.slice(sepIdx + 2);
                    sepIdx = buffer.indexOf('\n\n');

                    let eventName = 'message';
                    const dataLines = [];
                    rawEvent.split('\n').forEach(line => {
                        if (line.startsWith('event:')) {
                            eventName = line.slice(6).trim();
                        } else if (line.startsWith('data:')) {
                            dataLines.push(line.slice(5).trim());
                        }
                    });

                    if (dataLines.length > 0 && eventName !== 'ping' && eventName !== 'connected') {
                        const rawData = dataLines.join('\n');
                        try {
                            const parsed = JSON.parse(rawData);
                            if (parsed && onEvent) {
                                onEvent(parsed);
                            }
                        } catch {
                            // Ignore non-JSON SSE chunks
                        }
                    }
                }
            }

            if (!signal?.aborted && onError) {
                onError(new Error('SSE stream closed'));
            }
        } catch (err) {
            if (err?.name === 'AbortError' || signal?.aborted) {
                return;
            }
            if (onError) onError(err);
        }
    },

    async registerWaitlist({ roomId, checkIn, checkOut }) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/waitlist`, {
                method: 'POST',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({ roomId, checkIn, checkOut })
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: json.message || (res.ok ? 'Đã đăng ký danh sách chờ' : `HTTP ${res.status}`)
            };
        } catch (err) {
            return { ok: false, status: 0, data: null, message: 'Không thể kết nối tới máy chủ Backend.' };
        }
    },

    async getMyWaitlist() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/waitlist/me`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) return [];
            const json = await res.json().catch(() => ({}));
            return Array.isArray(json.data) ? json.data : [];
        } catch {
            return [];
        }
    },

    async cancelWaitlist(waitlistId) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/waitlist/${encodeURIComponent(waitlistId)}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            return res.ok;
        } catch {
            return false;
        }
    }
};
