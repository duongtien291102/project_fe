import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from '@phosphor-icons/react';

const MODAL_EASE = [0.22, 1, 0.36, 1];

const SIZE_CLASSES = {
    sm: 'md:max-w-md',
    md: 'md:max-w-lg',
    lg: 'md:max-w-2xl',
    xl: 'md:max-w-6xl',
};

function focusWithoutScroll(el) {
    if (!el || typeof el.focus !== 'function') return;
    try {
        el.focus({ preventScroll: true });
    } catch {
        el.focus();
    }
}

let activeModalLocks = 0;
let savedBodyOverflow = '';
let savedBodyPaddingRight = '';

function lockBodyScroll() {
    if (typeof document === 'undefined') return;
    if (activeModalLocks === 0) {
        savedBodyOverflow = document.body.style.overflow;
        savedBodyPaddingRight = document.body.style.paddingRight;

        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.overflow = 'hidden';
        if (scrollbarWidth > 0) {
            const currentPadding = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
            document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
        }
    }
    activeModalLocks += 1;
}

function unlockBodyScroll() {
    if (typeof document === 'undefined') return;
    activeModalLocks = Math.max(0, activeModalLocks - 1);
    if (activeModalLocks === 0) {
        document.body.style.overflow = savedBodyOverflow;
        document.body.style.paddingRight = savedBodyPaddingRight;
    }
}

export function ModalShell({
    isOpen,
    onClose,
    title,
    subtitle,
    headerBadge,
    headerContent,
    footer,
    size = 'md',
    closeOnBackdrop = true,
    closeOnEsc = true,
    hideCloseButton = false,
    className = '',
    bodyClassName = '',
    children,
    ...rest
}) {
    const titleId = useId();
    const subtitleId = useId();
    const shouldReduceMotion = useReducedMotion();
    const panelRef = useRef(null);
    const previousFocusRef = useRef(null);
    const pressedBackdropRef = useRef(false);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    const [isMobile, setIsMobile] = useState(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return false;
        return window.matchMedia('(max-width: 767px)').matches;
    });

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;
        const mql = window.matchMedia('(max-width: 767px)');
        const onChange = (event) => setIsMobile(event.matches);
        setIsMobile(mql.matches);
        if (mql.addEventListener) {
            mql.addEventListener('change', onChange);
            return () => mql.removeEventListener('change', onChange);
        }
        mql.addListener(onChange);
        return () => mql.removeListener(onChange);
    }, []);

    useEffect(() => {
        if (!isOpen) return undefined;
        lockBodyScroll();
        return () => {
            unlockBodyScroll();
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || !closeOnEsc) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                onCloseRef.current?.();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, closeOnEsc]);

    useEffect(() => {
        if (!isOpen) return undefined;
        previousFocusRef.current = document.activeElement;

        const rafId = window.requestAnimationFrame(() => {
            const panel = panelRef.current;
            if (!panel) return;
            const autoTarget = panel.querySelector('[data-autofocus], [autofocus]');
            if (autoTarget && typeof autoTarget.focus === 'function') {
                focusWithoutScroll(autoTarget);
            } else {
                focusWithoutScroll(panel);
            }
        });

        return () => {
            window.cancelAnimationFrame(rafId);
            const prev = previousFocusRef.current;
            if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
                focusWithoutScroll(prev);
            }
            previousFocusRef.current = null;
        };
    }, [isOpen]);

    if (typeof document === 'undefined') {
        return null;
    }

    const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;
    const hasHeader = Boolean(headerContent || title || subtitle || headerBadge || !hideCloseButton);

    const panelMotionProps = shouldReduceMotion
        ? {
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              exit: { opacity: 0 },
              transition: { duration: 0.14 },
          }
        : isMobile
          ? {
                initial: { y: 24, opacity: 0 },
                animate: { y: 0, opacity: 1 },
                exit: { y: 24, opacity: 0 },
                transition: { duration: 0.2, ease: MODAL_EASE },
            }
          : {
                initial: { opacity: 0, scale: 0.98, y: 8 },
                animate: { opacity: 1, scale: 1, y: 0 },
                exit: { opacity: 0, scale: 0.98, y: 8 },
                transition: { duration: 0.18, ease: MODAL_EASE },
            };

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="modal-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={shouldReduceMotion ? { duration: 0.12 } : { duration: 0.2 }}
                    onPointerDown={(event) => {
                        pressedBackdropRef.current = event.target === event.currentTarget;
                    }}
                    onClick={(event) => {
                        const shouldDismiss =
                            closeOnBackdrop &&
                            pressedBackdropRef.current &&
                            event.target === event.currentTarget;
                        pressedBackdropRef.current = false;
                        if (shouldDismiss) {
                            onCloseRef.current?.();
                        }
                    }}
                    className="fixed inset-0 z-[55] h-[100dvh] overflow-hidden isolate flex items-end md:items-center md:justify-center md:p-6 bg-on-surface/55 backdrop-blur-[4px] overscroll-contain"
                >
                    <motion.div
                        ref={panelRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={title ? titleId : rest['aria-labelledby']}
                        aria-describedby={subtitle ? subtitleId : rest['aria-describedby']}
                        aria-label={!title && !rest['aria-labelledby'] ? rest['aria-label'] : undefined}
                        tabIndex={-1}
                        {...panelMotionProps}
                        onPointerDown={(event) => event.stopPropagation()}
                        className={[
                            'relative isolate w-full bg-surface border border-hairline shadow-modal flex flex-col overflow-hidden outline-none',
                            'rounded-t-card rounded-b-none max-h-[92dvh]',
                            'md:rounded-card md:max-h-[90dvh]',
                            sizeCls,
                            className,
                        ]
                            .filter(Boolean)
                            .join(' ')}
                        {...rest}
                    >
                        <div
                            aria-hidden="true"
                            className="md:hidden w-10 h-1 rounded-full bg-hairline mx-auto mt-2.5 shrink-0"
                        />

                        {hasHeader && (
                            <div className="px-5 sm:px-6 py-4 bg-surface border-b border-hairline flex items-start justify-between gap-4 shrink-0">
                                <div className="min-w-0 flex-1">
                                    {headerContent ? (
                                        headerContent
                                    ) : (
                                        <div className="flex flex-col gap-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {title && (
                                                    <h2
                                                        id={titleId}
                                                        className="font-headline text-title-md text-on-surface text-balance"
                                                    >
                                                        {title}
                                                    </h2>
                                                )}
                                                {headerBadge}
                                            </div>
                                            {subtitle && (
                                                <p
                                                    id={subtitleId}
                                                    className="font-mono text-mono-xs text-on-surface-subtle uppercase tracking-[0.06em]"
                                                >
                                                    {subtitle}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {!hideCloseButton && (
                                    <button
                                        type="button"
                                        onClick={() => onCloseRef.current?.()}
                                        aria-label="Đóng"
                                        className="w-[44px] h-[44px] rounded-control border border-hairline bg-surface text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                    >
                                        <X size={18} weight="regular" aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                        )}

                        <div
                            className={[
                                'px-5 sm:px-6 py-5 bg-surface overflow-y-auto overscroll-contain flex-1 min-h-0',
                                bodyClassName,
                            ]
                                .filter(Boolean)
                                .join(' ')}
                        >
                            {children}
                        </div>

                        {footer && (
                            <div className="px-5 sm:px-6 py-4 border-t border-hairline bg-canvas shrink-0">
                                {footer}
                            </div>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}

export default ModalShell;
