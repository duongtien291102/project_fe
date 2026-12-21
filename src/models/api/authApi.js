/**
 * API xác thực và hồ sơ cá nhân người dùng.
 */

import {
    API_BASE_URL,
    apiFetch,
    mapHttpErrorMessage,
    mapNetworkErrorMessage
} from './httpClient.js';

export const authApi = {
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
        } catch {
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
        } catch {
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
        } catch {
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
            const authHeader = token ? { Authorization: `Bearer ${token}` } : {};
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
        } catch {
            return {
                ok: false,
                status: 0,
                data: null,
                message: mapNetworkErrorMessage()
            };
        }
    }
};
