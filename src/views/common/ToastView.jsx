/**
 * ============================================================================
 * VIEW: ToastView
 * ============================================================================
 * Hiển thị danh sách thông báo nổi (Toast alerts) góc trên phải
 */

import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle, Info, WarningCircle, XCircle } from '@phosphor-icons/react';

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

export default function ToastView({ toasts = [] }) {
    const shouldReduceMotion = useReducedMotion();

    return (
        <div
            id="toastContainer"
            aria-live="polite"
            className="fixed top-20 right-4 sm:right-6 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] sm:w-full sm:max-w-[380px] pointer-events-none"
        >
            <AnimatePresence initial={false}>
                {toasts.map((toast) => {
                    const normalizedType = toast.type === 'error' ? 'danger' : toast.type || 'success';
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
                        </motion.div>
                    );
                })}
            </AnimatePresence>
        </div>
    );
}
