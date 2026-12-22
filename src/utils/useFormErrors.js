/**
 * ============================================================================
 * HOOK: useFormErrors
 * ============================================================================
 * Quản lý state lỗi theo từng trường của form + tiện ích focus vào ô lỗi đầu tiên.
 * Dùng cùng validators.js.
 */

import { useCallback, useState } from 'react';

export function useFormErrors() {
    const [errors, setErrors] = useState({});

    const clearError = useCallback((field) => {
        setErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    }, []);

    /** Đặt (hoặc xóa nếu message rỗng) lỗi của đúng một trường — dùng cho validate khi blur. */
    const setFieldError = useCallback((field, message) => {
        setErrors((prev) => {
            if (!message) {
                if (!prev[field]) return prev;
                const next = { ...prev };
                delete next[field];
                return next;
            }
            if (prev[field] === message) return prev;
            return { ...prev, [field]: message };
        });
    }, []);

    const resetErrors = useCallback(() => setErrors({}), []);

    return { errors, setErrors, clearError, setFieldError, resetErrors };
}

/**
 * Đưa con trỏ vào ô đầu tiên đang báo lỗi (FormField đặt aria-invalid="true").
 * Gọi ngay sau setErrors; requestAnimationFrame chờ React vẽ xong trạng thái lỗi.
 * @param {HTMLElement | null | undefined} formEl
 */
export function focusFirstInvalid(formEl) {
    if (!formEl || typeof requestAnimationFrame !== 'function') return;
    requestAnimationFrame(() => {
        const target = formEl.querySelector('[aria-invalid="true"], [role="button"][aria-describedby$="-error"]');
        if (target && typeof target.focus === 'function') {
            target.focus({ preventScroll: false });
            target.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
        }
    });
}
