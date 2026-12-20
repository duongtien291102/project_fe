/**
 * ============================================================================
 * VIEW: ToastView
 * ============================================================================
 * Hiển thị danh sách thông báo nổi (Toast alerts) góc dưới phải
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle, Info, WarningCircle, X, XCircle } from '@phosphor-icons/react';

const SPRING = { type: 'spring', stiffness: 100, damping: 20 };

const TOAST_VARIANTS = {
    success: {
        Icon: CheckCircle,
        stripe: 'border-l-primary',
        iconColor: 'text-primary',
    },
    info: {
        Icon: Info,
        stripe: 'border-l-status-info-dot',
        iconColor: 'text-status-info-dot',
    },
    warning: {
        Icon: WarningCircle,
        stripe: 'border-l-status-pending-dot',
        iconColor: 'text-status-pending-dot',
    },
    danger: {
        Icon: XCircle,
        stripe: 'border-l-status-occupied-dot',
        iconColor: 'text-status-occupied-dot',
    },
};

export default function ToastView({ toasts = [], onDismiss }) {
    const shouldReduceMotion = useReducedMotion();
    const [dismissedIds, setDismissedIds] = useState(() => new Set());

    useEffect(() => {
        setDismissedIds((prev) => {
            if (prev.size === 0) return prev;
            const activeIds = new Set(toasts.map((t) => t.id));
            let changed = false;
            const next = new Set();
            prev.forEach((id) => {
                if (activeIds.has(id)) {
                    next.add(id);
                } else {
                    changed = true;
                }
            });
            return changed ? next : prev;
        });
    }, [toasts]);

    const visibleToasts = useMemo(() => {
        const deduped = [];
        const byKey = new Map();

        toasts.forEach((toast) => {
            if (!toast || dismissedIds.has(toast.id)) return;
            const normalizedType = toast.type === 'error' ? 'danger' : toast.type || 'success';
            const dedupeKey = `${normalizedType}::${String(toast.title || '').trim()}::${String(toast.message || '').trim()}`;
            const existing = byKey.get(dedupeKey);
            if (existing) {
                existing.groupIds.push(toast.id);
                return;
            }
            const entry = {
                ...toast,
                normalizedType,
                groupIds: [toast.id],
            };
            byKey.set(dedupeKey, entry);
            deduped.push(entry);
        });

        return deduped;
    }, [toasts, dismissedIds]);

    const handleDismiss = (groupIds) => {
        if (!Array.isArray(groupIds) || groupIds.length === 0) return;
        setDismissedIds((prev) => {
            const next = new Set(prev);
            groupIds.forEach((id) => next.add(id));
            return next;
        });
        if (onDismiss) {
            groupIds.forEach((id) => onDismiss(id));
        }
    };

    return (
        <div
            id="toastContainer"
            role="region"
            aria-label="Thông báo hệ thống"
            aria-live="polite"
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] sm:w-full sm:max-w-[380px] pointer-events-none"
        >
            <AnimatePresence initial={false}>
                {visibleToasts.map((toast) => {
                    const normalizedType = toast.normalizedType;
                    const cfg = TOAST_VARIANTS[normalizedType] || TOAST_VARIANTS.success;
                    const { Icon } = cfg;

                    return (
                        <motion.div
                            key={toast.id}
                            layout={!shouldReduceMotion}
                            initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 28 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: shouldReduceMotion ? 0 : 28 }}
                            transition={shouldReduceMotion ? { duration: 0.14 } : SPRING}
                            role={normalizedType === 'danger' ? 'alert' : 'status'}
                            className={`pointer-events-auto bg-surface border border-hairline border-l-4 ${cfg.stripe} rounded-control px-4 py-3 shadow-card flex items-start gap-3`}
                        >
                            <Icon
                                size={20}
                                weight="fill"
                                aria-hidden="true"
                                className={`shrink-0 mt-0.5 ${cfg.iconColor}`}
                            />
                            <div className="min-w-0 flex-1">
                                {toast.title && (
                                    <h5 className="font-label text-label-md font-semibold text-on-surface leading-[18px]">
                                        {toast.title}
                                    </h5>
                                )}
                                {toast.message && (
                                    <p className="font-body text-[13px] leading-[18px] text-on-surface-muted mt-0.5 break-words">
                                        {toast.message}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => handleDismiss(toast.groupIds)}
                                aria-label="Đóng thông báo"
                                className="shrink-0 -mr-1.5 -mt-1 w-7 h-7 rounded-[6px] flex items-center justify-center text-on-surface-subtle hover:text-on-surface hover:bg-surface-recessed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                <X size={15} weight="regular" aria-hidden="true" />
                            </button>
                        </motion.div>
                    );
                })}
            </AnimatePresence>
        </div>
    );
}
