import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { IdentificationCard, SignOut, X } from '@phosphor-icons/react';
import { BrandMark, Button, LanguageSwitcher } from '../../components/ui/index.js';
import { LoyaltyTierBadge } from '../common/LoyaltyTierBadge.jsx';
import { getCustomerGreetingPrefix } from '../../utils/displayLabels.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

const DRAWER_SPRING = { type: 'spring', stiffness: 260, damping: 28 };

export function MobileNavDrawer({
    isOpen,
    onClose,
    menuBtnRef,
    navLinks,
    activeHash,
    isSubpage,
    onNavSelect,
    isAdmin,
    currentUser,
    initials,
    onEnterAdmin,
    onOpenCustomerProfile,
    onOpenMyBookings,
    onOpenAuthModal,
    onLogout,
}) {
    const { locale, tx } = useI18n();
    const shouldReduceMotion = useReducedMotion();
    const closeBtnRef = useRef(null);
    const wasDrawerOpenRef = useRef(false);

    useEffect(() => {
        if (!isOpen) {
            if (wasDrawerOpenRef.current) {
                wasDrawerOpenRef.current = false;
                menuBtnRef?.current?.focus();
            }
            return undefined;
        }

        wasDrawerOpenRef.current = true;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const rafId = window.requestAnimationFrame(() => {
            closeBtnRef.current?.focus();
        });

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose?.();
            }
        };

        const mql = window.matchMedia?.('(min-width: 768px)');
        const handleResize = (event) => {
            if (event.matches) onClose?.();
        };

        document.addEventListener('keydown', handleKeyDown);
        mql?.addEventListener?.('change', handleResize);

        return () => {
            window.cancelAnimationFrame(rafId);
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('keydown', handleKeyDown);
            mql?.removeEventListener?.('change', handleResize);
        };
    }, [isOpen, onClose, menuBtnRef]);

    const runAndCloseDrawer = (callback) => {
        onClose?.();
        callback?.();
    };

    if (typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="mobile-nav-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={shouldReduceMotion ? { duration: 0.12 } : { duration: 0.2 }}
                    onClick={(event) => {
                        if (event.target === event.currentTarget) {
                            onClose?.();
                        }
                    }}
                    className="fixed inset-0 z-50 md:hidden bg-on-surface/45 backdrop-blur-[4px] flex justify-end overscroll-contain"
                >
                    <motion.div
                        id="mobile-nav-drawer"
                        role="dialog"
                        aria-modal="true"
                        aria-label={tx('Menu điều hướng', 'Navigation menu')}
                        initial={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
                        animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
                        transition={shouldReduceMotion ? { duration: 0.14 } : DRAWER_SPRING}
                        className="w-[min(86vw,340px)] h-[100dvh] bg-surface border-l border-hairline shadow-modal flex flex-col justify-between p-5 overflow-y-auto"
                    >
                        <div className="flex flex-col gap-6">
                            <div className="flex items-center justify-between gap-3 pb-4 border-b border-hairline">
                                <a
                                    href="#home"
                                    onClick={(e) => onNavSelect(e, '#home')}
                                    className="flex items-center gap-2.5 leading-none rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                >
                                    <BrandMark size="sm" decorative />
                                    <span className="flex flex-col leading-none">
                                        <span className="font-headline text-[15px] font-semibold tracking-[0.08em] text-on-surface">
                                            GRAND HOTEL
                                        </span>
                                        <span className="font-mono text-mono-xs text-on-surface-subtle tracking-[0.14em] mt-1">
                                            RESORT &amp; SUITES
                                        </span>
                                    </span>
                                </a>

                                <button
                                    ref={closeBtnRef}
                                    type="button"
                                    onClick={onClose}
                                    aria-label={tx('Đóng menu', 'Close menu')}
                                    className="w-[44px] h-[44px] min-h-[44px] min-w-[44px] rounded-control border border-hairline bg-surface text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface flex items-center justify-center transition-colors duration-150 cursor-pointer"
                                >
                                    <X size={18} weight="regular" aria-hidden="true" />
                                </button>
                            </div>

                            <nav aria-label={tx('Điều hướng di động', 'Mobile navigation')} className="flex flex-col gap-1.5">
                                {navLinks.map((link) => {
                                    const isActive = !isSubpage && activeHash === link.href;
                                    return (
                                        <a
                                            key={link.href}
                                            href={link.href}
                                            onClick={(e) => onNavSelect(e, link.href)}
                                            aria-current={isActive ? 'location' : undefined}
                                            className={[
                                                'min-h-[48px] px-3.5 rounded-control flex items-center justify-between font-label text-body-sm transition-colors duration-150',
                                                isActive
                                                    ? 'bg-primary-soft text-primary font-semibold border border-primary-border'
                                                    : 'text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface border border-transparent',
                                            ].join(' ')}
                                        >
                                            <span>{link.label}</span>
                                        </a>
                                    );
                                })}
                            </nav>
                        </div>

                        <div className="pt-4 border-t border-hairline flex flex-col gap-2.5">
                            <div className="flex items-center justify-between gap-2 pb-2 mb-1 border-b border-hairline/70">
                                <span className="font-mono text-mono-xs uppercase tracking-[0.08em] text-on-surface-subtle">
                                    {tx('Ngôn ngữ', 'Language')}
                                </span>
                                <LanguageSwitcher size="sm" />
                            </div>
                            {isAdmin ? (
                                <>
                                    <Button
                                        variant="primary"
                                        size="md"
                                        fullWidth
                                        onClick={() => runAndCloseDrawer(onEnterAdmin)}
                                    >
                                        {tx('Vào quản trị', 'Open Admin')}
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        size="md"
                                        fullWidth
                                        leftIcon={<SignOut size={18} weight="regular" aria-hidden="true" />}
                                        onClick={() => runAndCloseDrawer(onLogout)}
                                    >
                                        {tx('Đăng xuất', 'Sign out')}
                                    </Button>
                                </>
                            ) : currentUser ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => runAndCloseDrawer(onOpenCustomerProfile)}
                                        className="min-h-[48px] w-full px-3 rounded-control border border-hairline bg-canvas hover:bg-surface-recessed flex items-center justify-between gap-3 text-left transition-colors duration-150 cursor-pointer"
                                    >
                                        <span className="flex items-center gap-2.5 min-w-0">
                                            <span className="w-8 h-8 rounded-control bg-primary-soft border border-primary-border text-primary font-mono text-mono-xs font-semibold flex items-center justify-center shrink-0">
                                                {initials}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="block font-label text-label-md text-on-surface truncate">
                                                    <span className="text-on-surface-muted font-normal">
                                                        {getCustomerGreetingPrefix(currentUser, locale)}{' '}
                                                    </span>
                                                    <span className="font-semibold text-on-surface">{currentUser.name}</span>
                                                </span>
                                                <span className="block font-mono text-mono-xs text-on-surface-subtle">
                                                    {tx('Hồ sơ CCCD', 'ID Profile')}
                                                </span>
                                                {currentUser.loyaltyTier && currentUser.loyaltyTier !== 'NEW' && (
                                                    <span className="mt-1 inline-flex">
                                                        <LoyaltyTierBadge
                                                            tier={currentUser.loyaltyTier}
                                                            short
                                                        />
                                                    </span>
                                                )}
                                            </span>
                                        </span>
                                        <IdentificationCard
                                            size={18}
                                            weight="fill"
                                            className="text-primary shrink-0"
                                            aria-hidden="true"
                                        />
                                    </button>
                                    <Button
                                        variant="secondary"
                                        size="md"
                                        fullWidth
                                        onClick={() => runAndCloseDrawer(onOpenMyBookings)}
                                    >
                                        {tx('Đơn của tôi', 'My Bookings')}
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        size="md"
                                        fullWidth
                                        leftIcon={<SignOut size={18} weight="regular" aria-hidden="true" />}
                                        onClick={() => runAndCloseDrawer(onLogout)}
                                    >
                                        {tx('Đăng xuất', 'Sign out')}
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    variant="primary"
                                    size="md"
                                    fullWidth
                                    onClick={() => runAndCloseDrawer(() => onOpenAuthModal?.())}
                                >
                                    {tx('Đăng nhập', 'Sign in')}
                                </Button>
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
