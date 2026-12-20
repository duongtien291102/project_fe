/**
 * ============================================================================
 * VIEW: NavbarView
 * ============================================================================
 * Thanh điều hướng chính của website, nhận diện tài khoản khách/nhân sự
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { IdentificationCard, List, SignOut, X } from '@phosphor-icons/react';
import { BrandMark, Button } from '../../components/ui/index.js';

const NAV_LINKS = [
    { href: '#home', label: 'Trang chủ' },
    { href: '#rooms', label: 'Phòng nghỉ' },
    { href: '#amenities', label: 'Tiện ích' },
];

const DRAWER_SPRING = { type: 'spring', stiffness: 260, damping: 28 };

function sanitizeAvatarSource(text) {
    if (!text) return '';
    return String(text)
        .trim()
        .replace(/^(?:(?:\[[^\]]*\]|\([^)]*\)|\{[^}]*\})\s*)+/u, '')
        .replace(/^[^\p{L}\p{N}]+/u, '')
        .trim();
}

function extractFirstChar(token) {
    const match = /[\p{L}\p{N}]/u.exec(token || '');
    return match ? match[0] : '';
}

function getInitials(user) {
    const cleanAvatar = sanitizeAvatarSource(user?.avatar);
    const cleanName = sanitizeAvatarSource(user?.name || user?.fullName || user?.username);
    const source = cleanAvatar || cleanName;
    if (!source) return 'U';

    const parts = source
        .split(/\s+/)
        .map((token) => token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
        .filter((token) => Boolean(extractFirstChar(token)));

    if (parts.length >= 2) {
        return `${extractFirstChar(parts[0])}${extractFirstChar(parts[parts.length - 1])}`.toUpperCase();
    }

    const chars = Array.from(source.matchAll(/[\p{L}\p{N}]/gu), (m) => m[0]);
    if (chars.length > 0) {
        return chars.slice(0, 2).join('').toUpperCase();
    }
    return 'U';
}

export default function NavbarView({
    currentUser,
    onOpenAuthModal,
    onOpenCustomerProfile,
    onOpenMyBookings,
    onEnterAdmin,
    onLogout,
    onNavigateSection,
    isSubpage = false,
}) {
    const shouldReduceMotion = useReducedMotion();
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [activeHash, setActiveHash] = useState(() => {
        if (typeof window !== 'undefined' && window.location.hash) {
            return window.location.hash;
        }
        return '#home';
    });

    const closeBtnRef = useRef(null);
    const menuBtnRef = useRef(null);
    const wasDrawerOpenRef = useRef(false);

    // Chỉ tài khoản nhân sự / quản trị viên nội bộ mới được coi là Admin
    // Quyền user / customer TUYỆT ĐỐI KHÔNG phải là admin và không bao giờ thấy nút vào trang quản trị
    const isCustomer = !currentUser || currentUser.role === 'customer' || currentUser.role === 'user';
    const isAdmin = !isCustomer && (
        currentUser.hasAdminAccess === true ||
        currentUser.role === 'staff' ||
        currentUser.role === 'admin'
    );

    const initials = getInitials(currentUser);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const onHashChange = () => {
            if (window.location.hash) {
                setActiveHash(window.location.hash);
            }
        };
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, []);

    useEffect(() => {
        if (!isDrawerOpen) {
            if (wasDrawerOpenRef.current) {
                wasDrawerOpenRef.current = false;
                menuBtnRef.current?.focus();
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
                setIsDrawerOpen(false);
            }
        };

        const mql = window.matchMedia?.('(min-width: 768px)');
        const handleResize = (event) => {
            if (event.matches) setIsDrawerOpen(false);
        };

        document.addEventListener('keydown', handleKeyDown);
        mql?.addEventListener?.('change', handleResize);

        return () => {
            window.cancelAnimationFrame(rafId);
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('keydown', handleKeyDown);
            mql?.removeEventListener?.('change', handleResize);
        };
    }, [isDrawerOpen]);

    const handleNavSelect = (event, href) => {
        setActiveHash(href);
        setIsDrawerOpen(false);
        if (onNavigateSection) {
            event?.preventDefault?.();
            onNavigateSection(href);
        }
    };

    const runAndCloseDrawer = (callback) => {
        setIsDrawerOpen(false);
        callback?.();
    };

    const drawerNode = typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
            {isDrawerOpen && (
                <motion.div
                    key="mobile-nav-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={shouldReduceMotion ? { duration: 0.12 } : { duration: 0.2 }}
                    onClick={(event) => {
                        if (event.target === event.currentTarget) {
                            setIsDrawerOpen(false);
                        }
                    }}
                    className="fixed inset-0 z-50 md:hidden bg-on-surface/45 backdrop-blur-[4px] flex justify-end overscroll-contain"
                >
                    <motion.div
                        id="mobile-nav-drawer"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Menu điều hướng"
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
                                    onClick={(e) => handleNavSelect(e, '#home')}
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
                                    onClick={() => setIsDrawerOpen(false)}
                                    aria-label="Đóng menu"
                                    className="w-[44px] h-[44px] min-h-[44px] min-w-[44px] rounded-control border border-hairline bg-surface text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface flex items-center justify-center transition-colors duration-150 cursor-pointer"
                                >
                                    <X size={18} weight="regular" aria-hidden="true" />
                                </button>
                            </div>

                            <nav aria-label="Điều hướng di động" className="flex flex-col gap-1.5">
                                {NAV_LINKS.map((link) => {
                                    const isActive = !isSubpage && activeHash === link.href;
                                    return (
                                        <a
                                            key={link.href}
                                            href={link.href}
                                            onClick={(e) => handleNavSelect(e, link.href)}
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
                            {isAdmin ? (
                                <>
                                    <Button
                                        variant="primary"
                                        size="md"
                                        fullWidth
                                        onClick={() => runAndCloseDrawer(onEnterAdmin)}
                                    >
                                        Vào quản trị
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        size="md"
                                        fullWidth
                                        leftIcon={<SignOut size={18} weight="regular" aria-hidden="true" />}
                                        onClick={() => runAndCloseDrawer(onLogout)}
                                    >
                                        Đăng xuất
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
                                                    {currentUser.name}
                                                </span>
                                                <span className="block font-mono text-mono-xs text-on-surface-subtle">
                                                    Hồ sơ CCCD
                                                </span>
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
                                        Đơn của tôi
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        size="md"
                                        fullWidth
                                        leftIcon={<SignOut size={18} weight="regular" aria-hidden="true" />}
                                        onClick={() => runAndCloseDrawer(onLogout)}
                                    >
                                        Đăng xuất
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    variant="primary"
                                    size="md"
                                    fullWidth
                                    onClick={() => runAndCloseDrawer(() => onOpenAuthModal?.())}
                                >
                                    Đăng nhập
                                </Button>
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );

    return (
        <>
            <header
                id="mainNavbar"
                className="sticky top-0 z-40 h-[68px] bg-surface/88 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-surface border-b border-hairline"
            >
                <div className="max-w-[1400px] mx-auto h-full px-4 md:px-8 flex items-center justify-between gap-4">
                    {/* Left: Architectural Wordmark */}
                    <a
                        href="#home"
                        onClick={(e) => handleNavSelect(e, '#home')}
                        className="flex items-center gap-2.5 leading-none rounded-control py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 shrink-0"
                    >
                        <BrandMark size="md" decorative />
                        <span className="flex flex-col leading-none">
                            <span className="font-headline text-[16px] font-semibold tracking-[0.08em] text-on-surface">
                                GRAND HOTEL
                            </span>
                            <span className="font-mono text-mono-xs text-on-surface-subtle tracking-[0.14em] mt-1">
                                RESORT &amp; SUITES
                            </span>
                        </span>
                    </a>

                    {/* Center: 3 Clean Anchor Links */}
                    <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-8">
                        {NAV_LINKS.map((link) => {
                            const isActive = !isSubpage && activeHash === link.href;
                            return (
                                <a
                                    key={link.href}
                                    href={link.href}
                                    onClick={(e) => handleNavSelect(e, link.href)}
                                    aria-current={isActive ? 'location' : undefined}
                                    className={[
                                        'min-h-[44px] inline-flex items-center font-label text-label-md whitespace-nowrap transition-colors duration-150',
                                        isActive
                                            ? 'text-on-surface font-semibold'
                                            : 'text-on-surface-muted hover:text-primary',
                                    ].join(' ')}
                                >
                                    {link.label}
                                </a>
                            );
                        })}
                    </nav>

                    {/* Right (Desktop): Auth-Aware Slot */}
                    <div id="navUserArea" className="hidden md:flex items-center gap-2.5 shrink-0">
                        {isAdmin ? (
                            <>
                                <Button
                                    variant="primary"
                                    size="md"
                                    onClick={onEnterAdmin}
                                    title="Vào bảng điều khiển quản trị"
                                >
                                    Vào quản trị
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="md"
                                    onClick={onLogout}
                                    title="Đăng xuất khỏi hệ thống"
                                >
                                    Đăng xuất
                                </Button>
                            </>
                        ) : currentUser ? (
                            <>
                                <button
                                    type="button"
                                    onClick={onOpenCustomerProfile}
                                    title="Bấm để xem và cập nhật hồ sơ CCCD"
                                    className="min-h-[44px] px-2.5 rounded-control border border-hairline bg-surface hover:bg-surface-recessed inline-flex items-center gap-2.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                >
                                    <span className="w-7 h-7 rounded-control bg-primary-soft border border-primary-border text-primary font-mono text-mono-xs font-semibold flex items-center justify-center shrink-0">
                                        {initials}
                                    </span>
                                    <span className="font-label text-label-md text-on-surface max-w-[140px] truncate">
                                        {currentUser.name}
                                    </span>
                                    <IdentificationCard
                                        size={16}
                                        weight="fill"
                                        className="text-primary shrink-0"
                                        aria-label="Đã định danh CCCD"
                                    />
                                </button>
                                <Button
                                    variant="secondary"
                                    size="md"
                                    onClick={onOpenMyBookings}
                                    title="Xem đơn đặt phòng của tôi"
                                >
                                    Đơn của tôi
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="icon"
                                    onClick={onLogout}
                                    aria-label="Đăng xuất"
                                    title="Đăng xuất"
                                >
                                    <SignOut size={18} weight="regular" aria-hidden="true" />
                                </Button>
                            </>
                        ) : (
                            <Button
                                variant="primary"
                                size="md"
                                onClick={() => onOpenAuthModal?.()}
                            >
                                Đăng nhập
                            </Button>
                        )}
                    </div>

                    {/* Right (Mobile < 768px): Compact Primary Action + Drawer Trigger (>= 44px touch targets) */}
                    <div className="flex md:hidden items-center gap-2 shrink-0">
                        {isAdmin ? (
                            <Button
                                variant="primary"
                                size="md"
                                className="px-3.5"
                                onClick={onEnterAdmin}
                            >
                                Quản trị
                            </Button>
                        ) : currentUser ? (
                            <button
                                type="button"
                                onClick={onOpenCustomerProfile}
                                aria-label={`Hồ sơ khách hàng ${currentUser.name}`}
                                className="min-h-[44px] px-2 rounded-control border border-hairline bg-surface hover:bg-surface-recessed inline-flex items-center gap-1.5 cursor-pointer"
                            >
                                <span className="w-7 h-7 rounded-control bg-primary-soft border border-primary-border text-primary font-mono text-mono-xs font-semibold flex items-center justify-center">
                                    {initials}
                                </span>
                                <IdentificationCard
                                    size={16}
                                    weight="fill"
                                    className="text-primary"
                                    aria-hidden="true"
                                />
                            </button>
                        ) : (
                            <Button
                                variant="primary"
                                size="md"
                                className="px-3.5"
                                onClick={() => onOpenAuthModal?.()}
                            >
                                Đăng nhập
                            </Button>
                        )}

                        <button
                            ref={menuBtnRef}
                            type="button"
                            onClick={() => setIsDrawerOpen(true)}
                            aria-label="Mở menu điều hướng"
                            aria-expanded={isDrawerOpen}
                            aria-controls="mobile-nav-drawer"
                            className="w-[44px] h-[44px] min-h-[44px] min-w-[44px] rounded-control border border-hairline bg-surface text-on-surface hover:bg-surface-recessed flex items-center justify-center transition-colors duration-150 cursor-pointer"
                        >
                            <List size={20} weight="regular" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </header>

            {drawerNode}
        </>
    );
}
