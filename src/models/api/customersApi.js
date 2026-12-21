/**
 * API Quản lý Khách hàng & CSKH (Guest CRM) và tra cứu khách quen Walk-in.
 */

import {
    API_BASE_URL,
    apiFetch,
    mapHttpErrorMessage,
    mapNetworkErrorMessage
} from './httpClient.js';

export const customersApi = {
    async getCustomers(params = {}) {
        try {
            const qs = new URLSearchParams();
            if (params.search && String(params.search).trim()) qs.set('search', String(params.search).trim());
            if (params.tier && params.tier !== 'ALL') qs.set('tier', String(params.tier));
            if (params.flagStatus && params.flagStatus !== 'ALL') qs.set('flagStatus', String(params.flagStatus));
            if (params.segment && params.segment !== 'ALL') qs.set('segment', String(params.segment));
            if (params.upcomingBirthday) qs.set('upcomingBirthday', 'true');
            if (params.sortBy) qs.set('sortBy', String(params.sortBy));
            const query = qs.toString();
            const res = await apiFetch(`${API_BASE_URL}/public/customers${query ? `?${query}` : ''}`);
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                return { ok: false, status: res.status, data: null, message: mapHttpErrorMessage(res.status, json.message) };
            }
            return { ok: true, status: res.status, data: json.data || { items: [], kpi: null } };
        } catch {
            return { ok: false, status: 0, data: null, message: mapNetworkErrorMessage() };
        }
    },

    async lookupCustomer({ phone = '', cccd = '' } = {}, { signal } = {}) {
        try {
            const qs = new URLSearchParams();
            if (phone && String(phone).trim()) qs.set('phone', String(phone).trim());
            if (cccd && String(cccd).trim()) qs.set('cccd', String(cccd).trim());
            const query = qs.toString();
            if (!query) return { ok: true, data: null };
            const res = await apiFetch(`${API_BASE_URL}/public/customers/lookup?${query}`, { signal });
            if (!res.ok) return { ok: false, status: res.status, data: null };
            const json = await res.json().catch(() => ({}));
            return { ok: true, status: res.status, data: json.data || null };
        } catch (err) {
            if (err?.name === 'AbortError' || signal?.aborted) {
                return { ok: false, aborted: true, data: null };
            }
            return { ok: false, status: 0, data: null };
        }
    },

    async getCustomerDetail(customerId) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/customers/${encodeURIComponent(customerId)}`);
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                return { ok: false, status: res.status, data: null, message: mapHttpErrorMessage(res.status, json.message) };
            }
            return { ok: true, status: res.status, data: json.data || null };
        } catch {
            return { ok: false, status: 0, data: null, message: mapNetworkErrorMessage() };
        }
    },

    async updateCustomerCrm(customerId, payload) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/customers/${encodeURIComponent(customerId)}/crm`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: res.ok ? (json.message || 'Đã cập nhật thông tin CSKH') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return { ok: false, status: 0, data: null, message: mapNetworkErrorMessage() };
        }
    },

    async addCustomerNote(customerId, payload) {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/customers/${encodeURIComponent(customerId)}/notes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: res.ok ? (json.message || 'Đã thêm ghi chú CSKH') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return { ok: false, status: 0, data: null, message: mapNetworkErrorMessage() };
        }
    },

    async deleteCustomerNote(customerId, noteId) {
        try {
            const res = await apiFetch(
                `${API_BASE_URL}/public/customers/${encodeURIComponent(customerId)}/notes/${encodeURIComponent(noteId)}`,
                { method: 'DELETE' }
            );
            const json = await res.json().catch(() => ({}));
            return {
                ok: res.ok && json.success !== false,
                status: res.status,
                data: json.data || null,
                message: res.ok ? (json.message || 'Đã xóa ghi chú CSKH') : mapHttpErrorMessage(res.status, json.message)
            };
        } catch {
            return { ok: false, status: 0, data: null, message: mapNetworkErrorMessage() };
        }
    }
};
