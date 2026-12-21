/**
 * Thanh điều hướng chính của website, nhận diện tài khoản khách/nhân sự
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { IdentificationCard, List, SignOut } from '@phosphor-icons/react';
import { BrandMark, Button, LanguageSwitcher } from '../../components/ui/index.js';
import { getAvatarInitials } from '../../utils/avatarUtils.js';
import { formatCustomerGreeting, getCustomerGreetingPrefix } from '../../utils/displayLabels.js';
import { LoyaltyTierBadge } from '../common/LoyaltyTierBadge.jsx';
import { MobileNavDrawer } from './MobileNavDrawer.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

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
    const { locale, tx } = useI18n();
    const navLinks = [
        { href: '#home', label: tx('Trang chủ', 'Home') },
        { href: '#rooms', label: tx('Phòng nghỉ', 'Rooms') },
        { href: '#amenities', label: tx('Tiện ích', 'Amenities') },
    ];
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [activeHash, setActiveHash] = useState(() => {
        if (typeof window !== 'undefined' && window.location.hash) {
            return window.location.hash;
        }
        return '#home';
    });

    const menuBtnRef = useRef(null);

    // Chỉ tài khoản nhân sự / quản trị viên nội bộ mới được coi là Admin
    // Quyền user / customer TUYỆT ĐỐI KHÔNG phải là admin và không bao giờ thấy nút vào trang quản trị
    const isCustomer = !currentUser || currentUser.role === 'customer' || currentUser.role === 'user';
    const isAdmin = !isCustomer && (
        currentUser.hasAdminAccess === true ||
        currentUser.role === 'staff' ||
        currentUser.role === 'admin'
    );

    const initials = getAvatarInitials(
        currentUser?.avatar || currentUser?.name || currentUser?.fullName || currentUser?.username,
        'U'
    );
    const greetingPrefix = getCustomerGreetingPrefix(currentUser, locale);
    const greetingText = formatCustomerGreeting(currentUser, locale);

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

    const handleCloseDrawer = useCallback(() => {
        setIsDrawerOpen(false);
    }, []);

    const handleNavSelect = (event, href) => {
        setActiveHash(href);
        setIsDrawerOpen(false);
        if (onNavigateSection) {
            event?.preventDefault?.();
            onNavigateSection(href);
        }
    };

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
                    <nav aria-label={tx('Điều hướng chính', 'Primary navigation')} className="hidden md:flex items-center md:gap-5 lg:gap-8">
                        {navLinks.map((link) => {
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

                    {/* Right (Desktop): Quick Language Switcher + Auth-Aware Slot */}
                    <div id="navUserArea" className="hidden md:flex items-center gap-2.5 shrink-0">
                        <LanguageSwitcher size="sm" />
                        {isAdmin ? (
                            <>
                                <Button
                                    variant="primary"
                                    size="md"
                                    onClick={onEnterAdmin}
                                    title={tx('Vào bảng điều khiển quản trị', 'Open admin dashboard')}
                                >
                                    {tx('Vào quản trị', 'Admin')}
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="md"
                                    onClick={onLogout}
                                    title={tx('Đăng xuất khỏi hệ thống', 'Sign out')}
                                >
                                    {tx('Đăng xuất', 'Sign out')}
                                </Button>
                            </>
                        ) : currentUser ? (
                            <>
                                <button
                                    type="button"
                                    onClick={onOpenCustomerProfile}
                                    title={tx(
                                        `${greetingText} — Bấm để xem và cập nhật hồ sơ CCCD`,
                                        `${greetingText} — Click to view and update ID profile`
                                    )}
                                    className="min-h-[44px] px-2.5 rounded-control border border-hairline bg-surface hover:bg-surface-recessed inline-flex items-center gap-2.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                >
                                    <span className="w-7 h-7 rounded-control bg-primary-soft border border-primary-border text-primary font-mono text-mono-xs font-semibold flex items-center justify-center shrink-0">
                                        {initials}
                                    </span>
                                    <span className="font-label text-label-md text-on-surface max-w-[190px] lg:max-w-[260px] xl:max-w-[320px] truncate">
                                        <span className="text-on-surface-muted font-normal">{greetingPrefix} </span>
                                        <span className="font-semibold text-on-surface">{currentUser.name}</span>
                                    </span>
                                    {currentUser.loyaltyTier && currentUser.loyaltyTier !== 'NEW' && (
                                        <LoyaltyTierBadge
                                            tier={currentUser.loyaltyTier}
                                            short
                                        />
                                    )}
                                    <IdentificationCard
                                        size={16}
                                        weight="fill"
                                        className="text-primary shrink-0"
                                        aria-label={tx('Đã định danh CCCD', 'ID verified')}
                                    />
                                </button>
                                <Button
                                    variant="secondary"
                                    size="md"
                                    onClick={onOpenMyBookings}
                                    title={tx('Xem đơn đặt phòng của tôi', 'View my bookings')}
                                >
                                    {tx('Đơn của tôi', 'My Bookings')}
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="icon"
                                    onClick={onLogout}
                                    aria-label={tx('Đăng xuất', 'Sign out')}
                                    title={tx('Đăng xuất', 'Sign out')}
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
                                {tx('Đăng nhập', 'Sign in')}
                            </Button>
                        )}
                    </div>

                    {/* Right (Mobile < 768px): Quick Language Toggle + Primary Action + Drawer Trigger */}
                    <div className="flex md:hidden items-center gap-1.5 shrink-0">
                        <LanguageSwitcher size="sm" showIcon={false} />
                        {isAdmin ? (
                            <Button
                                variant="primary"
                                size="md"
                                className="px-3"
                                onClick={onEnterAdmin}
                            >
                                {tx('Quản trị', 'Admin')}
                            </Button>
                        ) : currentUser ? (
                            <button
                                type="button"
                                onClick={onOpenCustomerProfile}
                                aria-label={tx(
                                    `${greetingText} — Hồ sơ khách hàng`,
                                    `${greetingText} — Guest profile`
                                )}
                                className="min-h-[44px] px-2 rounded-control border border-hairline bg-surface hover:bg-surface-recessed inline-flex items-center gap-1.5 cursor-pointer"
                            >
                                <span className="w-7 h-7 rounded-control bg-primary-soft border border-primary-border text-primary font-mono text-mono-xs font-semibold flex items-center justify-center">
                                    {initials}
                                </span>
                                {currentUser.loyaltyTier && currentUser.loyaltyTier !== 'NEW' && (
                                    <LoyaltyTierBadge tier={currentUser.loyaltyTier} short />
                                )}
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
                                className="px-3"
                                onClick={() => onOpenAuthModal?.()}
                            >
                                {tx('Đăng nhập', 'Sign in')}
                            </Button>
                        )}

                        <button
                            ref={menuBtnRef}
                            type="button"
                            onClick={() => setIsDrawerOpen(true)}
                            aria-label={tx('Mở menu điều hướng', 'Open navigation menu')}
                            aria-expanded={isDrawerOpen}
                            aria-controls="mobile-nav-drawer"
                            className="w-[44px] h-[44px] min-h-[44px] min-w-[44px] rounded-control border border-hairline bg-surface text-on-surface hover:bg-surface-recessed flex items-center justify-center transition-colors duration-150 cursor-pointer"
                        >
                            <List size={20} weight="regular" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </header>

            <MobileNavDrawer
                isOpen={isDrawerOpen}
                onClose={handleCloseDrawer}
                menuBtnRef={menuBtnRef}
                navLinks={navLinks}
                activeHash={activeHash}
                isSubpage={isSubpage}
                onNavSelect={handleNavSelect}
                isAdmin={isAdmin}
                currentUser={currentUser}
                initials={initials}
                onEnterAdmin={onEnterAdmin}
                onOpenCustomerProfile={onOpenCustomerProfile}
                onOpenMyBookings={onOpenMyBookings}
                onOpenAuthModal={onOpenAuthModal}
                onLogout={onLogout}
            />
        </>
    );
}
