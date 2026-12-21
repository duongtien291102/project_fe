/**
 * Cầu nối giao tiếp HTTP giữa giao diện web và máy chủ hệ thống
 */

function mapNetworkErrorMessage() {
    return 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
}

function mapHttpErrorMessage(status, rawMessage = '') {
    const cleaned = typeof rawMessage === 'string'
        ? rawMessage
            .replace(/\bmongodb(?:\s+atlas)?\b/gi, 'hệ thống')
            .replace(/máy\s+chủ\s+backend/gi, 'máy chủ')
            .trim()
        : '';

    const isTechnicalFallback =
        !cleaned ||
        /^HTTP\s+\d+$/i.test(cleaned) ||
        /failed to fetch/i.test(cleaned) ||
        /networkerror/i.test(cleaned) ||
        /load failed/i.test(cleaned) ||
        /sse stream closed/i.test(cleaned);

    if (!isTechnicalFallback) {
        return cleaned;
    }

    if (status === 0) return mapNetworkErrorMessage();
    if (status === 400) return 'Thông tin gửi lên chưa hợp lệ. Vui lòng kiểm tra lại.';
    if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
    if (status === 404) return 'Không tìm thấy dữ liệu yêu cầu.';
    if (status === 408) return 'Kết nối quá thời gian chờ. Vui lòng thử lại.';
    if (status === 409) return 'Dữ liệu vừa thay đổi hoặc bị trùng lặp. Vui lòng tải lại và kiểm tra.';
    if (status === 422) return 'Dữ liệu chưa đáp ứng điều kiện xử lý. Vui lòng kiểm tra lại.';
    if (status === 429) return 'Bạn thao tác quá nhanh. Vui lòng chờ giây lát rồi thử lại.';
    if (status >= 500) return 'Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau ít phút.';
    return 'Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng thử lại.';
}

const getApiBaseUrl = () => {
    const envUrl = import.meta?.env?.VITE_API_BASE_URL;
    if (envUrl && String(envUrl).trim()) {
        return String(envUrl).trim().replace(/\/+$/, '');
    }
    if (typeof window !== 'undefined' && window.location && window.location.hostname) {
        const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
        return `${protocol}//${window.location.hostname}:2402/api`;
    }
    return 'http://localhost:2402/api';
};

export const API_BASE_URL = getApiBaseUrl();

const unauthorizedListeners = new Set();

function notifyUnauthorized(detail) {
    unauthorizedListeners.forEach((listener) => {
        try {
            listener(detail);
        } catch (err) {
            if (import.meta.env.DEV) {
                console.warn('[ApiService] Lỗi trong onUnauthorized listener:', err);
            }
        }
    });
}

async function apiFetch(url, options = {}, config = {}) {
    const { skipUnauthorized = false } = config || {};
    const res = await fetch(url, {
        credentials: 'include',
        ...options
    });
    if (res.status === 401 && !skipUnauthorized) {
        notifyUnauthorized({ status: 401, url });
    }
    return res;
}

function getAuthHeaders(extraHeaders = {}) {
    return { ...extraHeaders };
}

export const ApiService = {
    onUnauthorized(listener) {
        if (typeof listener !== 'function') return () => {};
        unauthorizedListeners.add(listener);
        return () => {
            unauthorizedListeners.delete(listener);
        };
    },

    async login(usernameOrEmail, password) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usernameOrEmail, password })
            }, { skipUnauthorized: true });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                data: json.data || null,
                message: res.ok ? (json.message || 'Thành công') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch (err) {
            return {
                ok: false,
                data: null,
                message: mapNetworkErrorMessage()
            };
        }
    },

    async register(payload) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            }, { skipUnauthorized: true });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                data: json.data || null,
                message: res.ok ? (json.message || 'Thành công') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch (err) {
            return {
                ok: false,
                data: null,
                message: mapNetworkErrorMessage()
            };
        }
    },

    async logout() {
        try {
            await apiFetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' }, { skipUnauthorized: true });
            return true;
        } catch (err) {
            return false;
        }
    },

    async getMe(token, options = {}) {
        try {
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            const res = await apiFetch(
                `${API_BASE_URL}/auth/me`,
                { headers },
                { skipUnauthorized: Boolean(options?.skipUnauthorized) }
            );
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: res.ok ? (json.message || '') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return { ok: false, status: 0, data: null, message: mapNetworkErrorMessage() };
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
                status: res.status,
                data: json.data || null,
                message: res.ok ? (json.message || 'Thành công') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch (err) {
            return {
                ok: false,
                status: 0,
                data: null,
                message: mapNetworkErrorMessage()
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
        } catch {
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
        } catch {
            return null;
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
                headers: getAuthHeaders(),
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
            const res = await fetch(
                `${API_BASE_URL}/public/rooms/${encodeURIComponent(roomId)}/calendar${qs ? `?${qs}` : ''}`,
                {
                    headers: getAuthHeaders()
                }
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
            const res = await apiFetch(`${API_BASE_URL}/public/bookings`, {
                headers: getAuthHeaders()
            });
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
                    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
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

    async getSagas() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/sagas`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return Array.isArray(json.data) ? json.data : [];
        } catch {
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
        } catch {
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

            const res = await apiFetch(`${API_BASE_URL}/public/bookings/${encodeURIComponent(bookingId)}/status?${params.toString()}`, {
                method: 'PUT',
                headers: getAuthHeaders()
            });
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

    async getTransactions() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/transactions`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || [];
        } catch {
            return null;
        }
    },

    async fetchFinancialSummary() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/transactions/summary`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || null;
        } catch {
            return null;
        }
    },

    async fetchTransactionsPaged({ page = 0, size = 50, search, method, status, year, month } = {}, { signal } = {}) {
        try {
            const params = new URLSearchParams();
            params.set('page', String(Math.max(0, Number(page) || 0)));
            params.set('size', String(Math.max(1, Number(size) || 50)));
            if (search !== undefined && search !== null && String(search).trim() !== '') {
                params.set('search', String(search).trim());
            }
            if (method && String(method).trim() !== '' && String(method).trim().toUpperCase() !== 'ALL') {
                params.set('method', String(method).trim());
            }
            if (status && String(status).trim() !== '' && String(status).trim().toUpperCase() !== 'ALL') {
                params.set('status', String(status).trim());
            }
            if (year !== undefined && year !== null && String(year).trim() !== '' && String(year).trim().toUpperCase() !== 'ALL') {
                params.set('year', String(year).trim());
            }
            if (month !== undefined && month !== null && String(month).trim() !== '' && String(month).trim().toUpperCase() !== 'ALL') {
                params.set('month', String(month).trim());
            }
            const res = await apiFetch(`${API_BASE_URL}/public/transactions/paged?${params.toString()}`, {
                headers: getAuthHeaders(),
                signal
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || null;
        } catch (err) {
            if (err?.name === 'AbortError' || signal?.aborted) {
                return { __aborted: true };
            }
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
        } catch {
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
                message: res.ok ? (json.message || 'Thành công') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return {
                ok: false,
                data: null,
                message: mapNetworkErrorMessage()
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
        } catch {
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
        } catch {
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
        } catch {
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
        } catch {
            return null;
        }
    },

    async deleteRole(roleId) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/roles/${encodeURIComponent(roleId)}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                message: res.ok ? (json.message || 'Đã xóa vai trò thành công') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return {
                ok: false,
                status: 0,
                message: mapNetworkErrorMessage()
            };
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
        } catch {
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
        } catch {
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
        } catch {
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
        } catch {
            return false;
        }
    },

    async subscribeNotifications(token, { onEvent, onOpen, onHeartbeat, onError, signal } = {}) {
        let reader = null;
        let onAbort = null;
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
                const err = new Error(`HTTP ${res.status}`);
                err.status = res.status;
                if (!signal?.aborted && onError) onError(err);
                return;
            }
            if (signal?.aborted) return;
            if (onOpen) onOpen();

            reader = res.body.getReader();
            if (signal) {
                onAbort = () => {
                    reader?.cancel().catch(() => {});
                };
                signal.addEventListener('abort', onAbort, { once: true });
            }

            const decoder = new TextDecoder('utf-8');
            let buffer = '';

            while (true) {
                if (signal?.aborted) break;
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
                let sepIdx = buffer.indexOf('\n\n');
                while (sepIdx !== -1) {
                    const rawEvent = buffer.slice(0, sepIdx);
                    buffer = buffer.slice(sepIdx + 2);
                    sepIdx = buffer.indexOf('\n\n');

                    let eventName = 'message';
                    let isCommentHeartbeat = false;
                    const dataLines = [];
                    rawEvent.split('\n').forEach(line => {
                        if (line.startsWith(':')) {
                            isCommentHeartbeat = true;
                        } else if (line.startsWith('event:')) {
                            eventName = line.slice(6).trim();
                        } else if (line.startsWith('data:')) {
                            dataLines.push(line.slice(5).trim());
                        }
                    });

                    if (isCommentHeartbeat || eventName === 'ping' || eventName === 'connected') {
                        onHeartbeat?.(isCommentHeartbeat ? 'comment' : eventName);
                        continue;
                    }

                    if (dataLines.length > 0) {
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
        } finally {
            if (signal && onAbort) {
                signal.removeEventListener('abort', onAbort);
            }
            if (reader) {
                try {
                    await reader.cancel();
                } catch {
                    // Ignore cancel error on closed stream
                }
                try {
                    reader.releaseLock();
                } catch {
                    // Ignore release error
                }
            }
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
                message: res.ok ? (json.message || 'Đã đăng ký danh sách chờ') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch (err) {
            return { ok: false, status: 0, data: null, message: mapNetworkErrorMessage() };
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
