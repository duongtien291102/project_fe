import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from '@phosphor-icons/react';
import { useI18n } from '../../i18n/I18nContext.jsx';
import {
    captureOriginFocus,
    enforceFocusInside,
    focusInitialElement,
    isRecentModalSwap,
    isTopModal,
    lockPageForModal,
    registerModal,
    restoreFocusAfterModal,
    trapTabKey,
    unlockPageForModal,
    unregisterModal,
} from './modalFocusManager.js';

const MODAL_EASE = [0.22, 1, 0.36, 1];

const SIZE_CLASSES = {
    sm: 'md:max-w-md',
    md: 'md:max-w-lg',
    lg: 'md:max-w-2xl',
    xl: 'md:max-w-6xl',
};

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
    style: restStyle,
    children,
    ...rest
}) {
    const modalId = useId();
    const { tx } = useI18n();
    const titleId = useId();
    const subtitleId = useId();
    const shouldReduceMotion = useReducedMotion();
    const panelRef = useRef(null);
    const backdropElRef = useRef(null);
    const previousFocusRef = useRef(null);
    const pressedBackdropRef = useRef(false);
    const openedAtRef = useRef(0);
    const hasFreshEnterDownRef = useRef(false);
    const prevIsOpenRef = useRef(false);
    const isModalSwapRef = useRef(false);
    const onCloseRef = useRef(onClose);
    const closeOnEscRef = useRef(closeOnEsc);
    onCloseRef.current = onClose;
    closeOnEscRef.current = closeOnEsc;

    if (isOpen && !prevIsOpenRef.current) {
        isModalSwapRef.current = isRecentModalSwap();
        openedAtRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
        hasFreshEnterDownRef.current = false;
    }
    prevIsOpenRef.current = isOpen;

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

        previousFocusRef.current = captureOriginFocus();
        lockPageForModal();
        registerModal(modalId);

        const handleDocumentKeyDown = (event) => {
            if (!isTopModal(modalId)) return;

            if (event.key === 'Escape') {
                if (!closeOnEscRef.current) return;
                event.preventDefault();
                event.stopPropagation();
                onCloseRef.current?.();
                return;
            }

            if (event.key === 'Tab') {
                trapTabKey(event, panelRef.current);
            }
        };

        const handleDocumentFocusIn = (event) => {
            if (!isTopModal(modalId)) return;
            enforceFocusInside(event, panelRef.current);
        };

        document.addEventListener('keydown', handleDocumentKeyDown);
        document.addEventListener('focusin', handleDocumentFocusIn);

        const rafId = window.requestAnimationFrame(() => {
            focusInitialElement(panelRef.current);
        });

        return () => {
            window.cancelAnimationFrame(rafId);
            document.removeEventListener('keydown', handleDocumentKeyDown);
            document.removeEventListener('focusin', handleDocumentFocusIn);

            unregisterModal(modalId);
            unlockPageForModal();

            restoreFocusAfterModal(previousFocusRef.current);
            previousFocusRef.current = null;
        };
    }, [isOpen, modalId]);

    useEffect(() => {
        if (!isOpen) return undefined;
        const panel = panelRef.current;
        if (!panel) return undefined;

        const handleKeyPressCapture = (event) => {
            if (event.key === 'Enter' && !hasFreshEnterDownRef.current) {
                event.preventDefault();
                event.stopPropagation();
            }
        };

        panel.addEventListener('keypress', handleKeyPressCapture, true);
        return () => {
            panel.removeEventListener('keypress', handleKeyPressCapture, true);
        };
    }, [isOpen]);

    if (typeof document === 'undefined') {
        return null;
    }

    const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;
    const hasHeader = Boolean(headerContent || title || subtitle || headerBadge || !hideCloseButton);
    const isModalSwap = isModalSwapRef.current;

    const panelMotionProps = shouldReduceMotion
        ? {
              initial: false,
              animate: { opacity: 1 },
              exit: { opacity: 1 },
              transition: { duration: 0.1 },
          }
        : isMobile
          ? {
                initial: isModalSwap ? { y: 0, opacity: 1 } : { y: 20, opacity: 1 },
                animate: { y: 0, opacity: 1 },
                exit: { y: 20, opacity: 1 },
                transition: { duration: 0.16, ease: MODAL_EASE },
            }
          : {
                initial: isModalSwap ? { scale: 1, y: 0, opacity: 1 } : { scale: 0.98, y: 8, opacity: 1 },
                animate: { scale: 1, y: 0, opacity: 1 },
                exit: { scale: 0.98, y: 8, opacity: 1 },
                transition: { duration: 0.16, ease: MODAL_EASE },
            };

    const isBackdropTarget = (event) =>
        event.target === event.currentTarget || event.target === backdropElRef.current;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <div
                    key="modal-wrapper"
                    onPointerDown={(event) => {
                        pressedBackdropRef.current = isBackdropTarget(event);
                    }}
                    onClick={(event) => {
                        const shouldDismiss =
                            closeOnBackdrop && pressedBackdropRef.current && isBackdropTarget(event);
                        pressedBackdropRef.current = false;
                        if (shouldDismiss) {
                            onCloseRef.current?.();
                        }
                    }}
                    className="fixed inset-0 z-[55] h-[100dvh] overflow-hidden isolate flex items-end md:items-center md:justify-center md:p-6 [@media(max-height:500px)]:md:p-2 overscroll-contain"
                >
                    <motion.div
                        ref={backdropElRef}
                        aria-hidden="true"
                        initial={isModalSwap ? { opacity: 1 } : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={shouldReduceMotion ? { duration: 0.1 } : { duration: 0.18 }}
                        className="fixed inset-0 bg-[#18181B]/72 backdrop-blur-[8px]"
                    />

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
                        onKeyDownCapture={(event) => {
                            if (event.key === 'Enter') {
                                const now =
                                    typeof performance !== 'undefined' ? performance.now() : Date.now();
                                if (event.repeat || now - openedAtRef.current < 180) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                } else {
                                    hasFreshEnterDownRef.current = true;
                                }
                            }
                        }}
                        onKeyUpCapture={(event) => {
                            if (event.key === 'Enter') {
                                hasFreshEnterDownRef.current = false;
                            }
                        }}
                        style={{ backgroundColor: '#FFFFFF', ...restStyle }}
                        className={[
                            'relative z-10 isolate w-full bg-[#FFFFFF] border border-hairline shadow-modal flex flex-col overflow-hidden outline-none',
                            'rounded-t-card rounded-b-none max-h-[92dvh]',
                            'md:rounded-card md:max-h-[90dvh]',
                            '[@media(max-height:500px)]:max-h-[96dvh]',
                            sizeCls,
                            className,
                        ]
                            .filter(Boolean)
                            .join(' ')}
                        {...rest}
                    >
                        <div
                            aria-hidden="true"
                            className="md:hidden [@media(max-height:500px)]:hidden w-10 h-1 rounded-full bg-hairline mx-auto mt-2.5 shrink-0"
                        />

                        {hasHeader && (
                            <div className="px-5 sm:px-6 py-4 [@media(max-height:500px)]:px-4 [@media(max-height:500px)]:py-2 bg-[#FFFFFF] border-b border-hairline flex items-start justify-between gap-4 shrink-0">
                                <div className="min-w-0 flex-1">
                                    {headerContent ? (
                                        headerContent
                                    ) : (
                                        <div className="flex flex-col gap-1 [@media(max-height:500px)]:gap-0.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {title && (
                                                    <h2
                                                        id={titleId}
                                                        className="font-headline text-title-md [@media(max-height:500px)]:text-[17px] [@media(max-height:500px)]:leading-[22px] text-on-surface text-balance"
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
                                        aria-label={tx('Đóng', 'Close')}
                                        className="w-[44px] h-[44px] [@media(max-height:500px)]:w-[36px] [@media(max-height:500px)]:h-[36px] rounded-control border border-hairline bg-[#FFFFFF] text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                    >
                                        <X size={18} weight="regular" aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                        )}

                        <div
                            className={[
                                'px-5 sm:px-6 py-5 [@media(max-height:500px)]:px-4 [@media(max-height:500px)]:py-3 bg-[#FFFFFF] overflow-y-auto overscroll-contain flex-1 min-h-0',
                                bodyClassName,
                            ]
                                .filter(Boolean)
                                .join(' ')}
                        >
                            {children}
                        </div>

                        {footer && (
                            <div className="px-5 sm:px-6 py-4 [@media(max-height:500px)]:px-4 [@media(max-height:500px)]:py-2 border-t border-hairline bg-[#F8F9FA] shrink-0">
                                {footer}
                            </div>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
}

export default ModalShell;
