/**
 * Cấu hình HTTP client dùng chung, xử lý 401 và chuẩn hóa thông báo lỗi tiếng Việt.
 */

export function mapNetworkErrorMessage() {
    return 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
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
