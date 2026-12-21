/**
 * Chân trang 3 cột hiển thị thương hiệu, liên kết nhanh và quy định CCCD / VietQR
 */

import React from 'react';
import { ArrowsClockwise, EnvelopeSimple, IdentificationCard, MapPin, Phone, QrCode, ShieldCheck } from '@phosphor-icons/react';
import { getLegalPolicyList } from '../../models/PolicyModel.js';
import { BrandMark } from '../../components/ui/index.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

const POLICY_ICONS = {
    cccd: IdentificationCard,
    vietqr: QrCode,
    privacy: ShieldCheck,
    cancellation: ArrowsClockwise,
};

export default function FooterView({ activePolicySlug = null, onOpenPolicy, onNavigateSection }) {
    const { locale, tx } = useI18n();
    const policyList = getLegalPolicyList(locale);
    const handleSectionClick = (event, href) => {
        if (onNavigateSection) {
            event.preventDefault();
            onNavigateSection(href);
        }
    };

    const handlePolicyClick = (event, slug) => {
        if (onOpenPolicy) {
            event.preventDefault();
            onOpenPolicy(slug);
        }
    };

    return (
        <footer className="bg-surface border-t border-hairline py-12 lg:py-16 mt-auto">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    {/* Column 1: Brand & Contact */}
                    <div className="flex flex-col gap-3">
                        <a
                            href="#home"
                            onClick={(e) => handleSectionClick(e, '#home')}
                            className="inline-flex items-center gap-3 leading-none w-fit rounded-control py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <BrandMark size="md" decorative />
                            <span className="flex flex-col leading-none">
                                <span className="font-headline text-[15px] font-semibold tracking-[0.08em] text-on-surface">
                                    GRAND HOTEL
                                </span>
                                <span className="font-mono text-mono-xs text-on-surface-subtle tracking-[0.14em] mt-1">
                                    RESORT &amp; SUITES
                                </span>
                            </span>
                        </a>

                        <div className="flex flex-col gap-2 pt-1">
                            <p className="font-body text-body-sm text-on-surface-muted inline-flex items-start gap-2">
                                <MapPin size={16} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                                <span>{tx('01 Đại lộ Hoàng Gia, TP. Biển', '01 Royal Boulevard, Coastal City')}</span>
                            </p>
                            <a
                                href="tel:+841900888899"
                                className="min-h-[44px] font-mono text-mono-md text-on-surface tabular-nums inline-flex items-center gap-2 hover:text-primary transition-colors duration-150 w-fit"
                            >
                                <Phone size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                <span>(+84) 1900 8888 99</span>
                            </a>
                            <a
                                href="mailto:concierge@grandhotel.vn"
                                className="min-h-[44px] font-mono text-mono-md text-on-surface-muted inline-flex items-center gap-2 hover:text-primary transition-colors duration-150 w-fit"
                            >
                                <EnvelopeSimple size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                <span>concierge@grandhotel.vn</span>
                            </a>
                        </div>
                    </div>

                    {/* Column 2: Quick Links */}
                    <div className="flex flex-col gap-2">
                        <h3 className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle mb-1">
                            {tx('Liên kết nhanh', 'Quick links')}
                        </h3>
                        <a
                            href="#home"
                            onClick={(e) => handleSectionClick(e, '#home')}
                            className="min-h-[44px] inline-flex items-center font-body text-body-sm text-on-surface-muted hover:text-primary transition-colors duration-150 w-fit"
                        >
                            {tx('Trang chủ', 'Home')}
                        </a>
                        <a
                            href="#rooms"
                            onClick={(e) => handleSectionClick(e, '#rooms')}
                            className="min-h-[44px] inline-flex items-center font-body text-body-sm text-on-surface-muted hover:text-primary transition-colors duration-150 w-fit"
                        >
                            {tx('Bộ sưu tập phòng', 'Rooms & Suites')}
                        </a>
                        <a
                            href="#amenities"
                            onClick={(e) => handleSectionClick(e, '#amenities')}
                            className="min-h-[44px] inline-flex items-center font-body text-body-sm text-on-surface-muted hover:text-primary transition-colors duration-150 w-fit"
                        >
                            {tx('Tiện ích & Chuẩn mực', 'Amenities & Standards')}
                        </a>
                    </div>

                    {/* Column 3: Legal & Compliance */}
                    <div className="flex flex-col gap-2">
                        <h3 className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle mb-1">
                            {tx('Quy định & Pháp lý', 'Policies & Legal')}
                        </h3>
                        {policyList.map((policy) => {
                            const Icon = POLICY_ICONS[policy.iconKey] || ShieldCheck;
                            const isActive = activePolicySlug === policy.slug;
                            return (
                                <a
                                    key={policy.slug}
                                    href={`#policy/${policy.slug}`}
                                    aria-current={isActive ? 'page' : undefined}
                                    onClick={(e) => handlePolicyClick(e, policy.slug)}
                                    className={[
                                        'min-h-[44px] inline-flex items-center gap-2 text-left font-body text-body-sm transition-colors duration-150 w-fit rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                                        isActive
                                            ? 'text-primary font-medium'
                                            : 'text-on-surface-muted hover:text-primary',
                                    ].join(' ')}
                                >
                                    <Icon size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                    <span>{policy.title}</span>
                                </a>
                            );
                        })}
                    </div>
                </div>

                <div className="mt-10 pt-6 border-t border-hairline flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-on-surface-subtle">
                    <p className="font-body text-[13px] leading-[18px]">
                        &copy; 2026 Grand Hotel &amp; Resorts. {tx('Bảo lưu mọi quyền.', 'All rights reserved.')}
                    </p>
                    <p className="font-mono text-mono-xs uppercase tracking-[0.08em]">
                        {tx('Định danh CCCD · VietQR NAPAS 24/7', 'Digital ID · VietQR NAPAS 24/7')}
                    </p>
                </div>
            </div>
        </footer>
    );
}
