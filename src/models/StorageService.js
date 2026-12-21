/**
 * Lớp dịch vụ quản lý đọc/ghi dữ liệu vào LocalStorage an toàn
 */

export const STORAGE_KEYS = {
    LEGACY_USER: 'grand_hotel_current_user_db_v1',
    LEGACY_AUTH_TOKEN: 'grand_hotel_auth_token_v1',
    ACTIVE_STAFF_ID: 'grand_hotel_active_staff_id_db_v1',
    READ_NOTIFICATIONS: 'grand_hotel_read_notifications_v1',
    LANGUAGE: 'grand_hotel_language_v1'
};

export const SESSION_STORAGE_KEYS = {
    ROOM_DETAIL_SELECTION: 'grand_hotel_room_detail_selection_v1'
};

export const StorageService = {
    get(key, defaultValue) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : defaultValue;
        } catch (err) {
            if (import.meta.env.DEV) {
                console.error(`[StorageService] Lỗi đọc key '${key}':`, err);
            }
            return defaultValue;
        }
    },

    set(key, value) {
        try {
            if (value === null || value === undefined) {
                localStorage.removeItem(key);
            } else {
                localStorage.setItem(key, JSON.stringify(value));
            }
        } catch (err) {
            if (import.meta.env.DEV) {
                console.error(`[StorageService] Lỗi ghi key '${key}':`, err);
            }
        }
    }
};
