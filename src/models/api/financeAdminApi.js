/**
 * API tài chính, sổ quỹ, giám sát Saga, nhật ký hoạt động, phân quyền và nhân sự.
 */

import {
    API_BASE_URL,
    apiFetch,
    mapHttpErrorMessage,
    mapNetworkErrorMessage
} from './httpClient.js';

export const financeAdminApi = {
    async getTransactions() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/transactions`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return json.data || [];
        } catch {
            return null;
        }
    },

    async fetchFinancialSummary() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/transactions/summary`);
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
                headers: { 'Content-Type': 'application/json' },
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
                method: 'PUT'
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

    async getSagas() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/sagas`);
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
            const res = await apiFetch(`${API_BASE_URL}/public/audit-logs${query ? `?${query}` : ''}`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            return Array.isArray(json.data) ? json.data : [];
        } catch {
            return null;
        }
    },

    async getRoles() {
        try {
            const res = await apiFetch(`${API_BASE_URL}/public/roles`);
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
                headers: { 'Content-Type': 'application/json' },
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
                method: 'DELETE'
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
            const res = await apiFetch(`${API_BASE_URL}/public/staff`);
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
                headers: { 'Content-Type': 'application/json' },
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
                method: 'PATCH'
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
                method: 'DELETE'
            });
            return res.ok;
        } catch {
            return false;
        }
    }
};
