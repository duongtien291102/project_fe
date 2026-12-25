/**
 * Cấu hình HTTP client dùng chung, xử lý 401 và chuẩn hóa thông báo lỗi tiếng Việt.
 */

import { tr } from '../../i18n/localeStore.js';

export function mapNetworkErrorMessage() {
    return tr(
        'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.',
        'Unable to connect to the server. Please check your network connection and try again.'
    );
}

export function mapHttpErrorMessage(status, rawMessage = '') {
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
    if (status === 400) return tr('Thông tin gửi lên chưa hợp lệ. Vui lòng kiểm tra lại.', 'Submitted data is invalid. Please review and try again.');
    if (status === 401) return tr('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'Your session has expired. Please sign in again.');
    if (status === 403) return tr('Bạn không có quyền thực hiện thao tác này.', 'You do not have permission to perform this action.');
    if (status === 404) return tr('Không tìm thấy dữ liệu yêu cầu.', 'Requested resource was not found.');
    if (status === 408) return tr('Kết nối quá thời gian chờ. Vui lòng thử lại.', 'Request timed out. Please try again.');
    if (status === 409) return tr('Dữ liệu vừa thay đổi hoặc bị trùng lặp. Vui lòng tải lại và kiểm tra.', 'Data was modified or already exists. Please reload and check.');
    if (status === 422) return tr('Dữ liệu chưa đáp ứng điều kiện xử lý. Vui lòng kiểm tra lại.', 'Data does not meet processing requirements. Please review.');
    if (status === 429) return tr('Bạn thao tác quá nhanh. Vui lòng chờ giây lát rồi thử lại.', 'Too many requests. Please wait a moment and try again.');
    if (status >= 500) return tr('Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau ít phút.', 'The system is temporarily unavailable. Please try again shortly.');
    return tr('Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng thử lại.', 'An error occurred while processing your request. Please try again.');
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

export function onUnauthorized(listener) {
    if (typeof listener !== 'function') return () => {};
    unauthorizedListeners.add(listener);
    return () => {
        unauthorizedListeners.delete(listener);
    };
}

export async function apiFetch(url, options = {}, config = {}) {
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
