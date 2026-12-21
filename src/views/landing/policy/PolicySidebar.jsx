import React from 'react';
import {
    ArrowRight,
    EnvelopeSimple,
    IdentificationCard,
    Phone,
    QrCode,
    ShieldCheck,
} from '@phosphor-icons/react';
import { getLegalPolicyList } from '../../../models/PolicyModel.js';
import { Button } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

const POLICY_ICONS = {
    cccd: IdentificationCard,
    vietqr: QrCode,
    privacy: ShieldCheck,
};

export function getPolicyIcon(iconKey) {
    return POLICY_ICONS[iconKey] || ShieldCheck;
}

export function PolicySidebar({
    policy,
    currentUser,
    onSelectPolicy,
    onScrollToSection,
    onBack,
    onOpenCustomerProfile,
    onOpenAuthModal,
}) {
    const { locale, tx } = useI18n();
    const policyList = getLegalPolicyList(locale);
    return (
        <aside className="lg:col-span-4 lg:sticky lg:top-[88px] flex flex-col gap-5">
            {/* Policy Navigation Card */}
            <div className="bg-surface border border-hairline rounded-card p-5 shadow-card flex flex-col gap-3">
                <h2 className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle">
                    {tx('Quy định & Pháp lý', 'Policies & Legal')}
                </h2>
                <nav aria-label={tx('Danh mục quy định & pháp lý', 'Policies navigation')} className="flex flex-col gap-1.5">
                    {policyList.map((item) => {
                        const ItemIcon = getPolicyIcon(item.iconKey);
                        const isActive = item.slug === policy.slug;
                        return (
                            <a
                                key={item.slug}
                                href={`#policy/${item.slug}`}
                                aria-current={isActive ? 'page' : undefined}
                                onClick={(e) => {
                                    e.preventDefault();
                                    onSelectPolicy?.(item.slug);
                                }}
                                className={[
                                    'min-h-[44px] px-3 py-2.5 rounded-control border inline-flex items-center gap-2.5 font-label text-body-sm transition-colors duration-150',
                                    isActive
                                        ? 'bg-primary-soft border-primary-border text-primary font-semibold'
                                        : 'bg-surface border-transparent text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface',
                                ].join(' ')}
                            >
                                <ItemIcon
                                    size={18}
                                    weight="regular"
                                    aria-hidden="true"
                                    className={isActive ? 'text-primary shrink-0' : 'text-on-surface-subtle shrink-0'}
                                />
                                <span className="truncate">{item.title}</span>
                            </a>
                        );
                    })}
                </nav>
            </div>

            {/* Page Table of Contents Card (Uses buttons to avoid breaking hash routing) */}
            <div className="bg-surface border border-hairline rounded-card p-5 shadow-card flex flex-col gap-3">
                <h2 className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle">
                    {tx('Mục lục', 'Contents')}
                </h2>
                <ol className="flex flex-col gap-1 list-none p-0 m-0">
                    {policy.sections.map((section) => (
                        <li key={section.id}>
                            <button
                                type="button"
                                onClick={() => onScrollToSection(section.id)}
                                className="w-full min-h-[40px] px-2.5 py-2 rounded-control text-left inline-flex items-start gap-2.5 font-body text-body-sm text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface transition-colors duration-150 cursor-pointer"
                            >
                                <span className="font-mono text-mono-xs text-primary shrink-0 mt-0.5 tabular-nums">
                                    {section.number}
                                </span>
                                <span className="text-pretty">{section.title}</span>
                            </button>
                        </li>
                    ))}
                </ol>
            </div>

            {/* Support & Quick Actions Card */}
            <div className="bg-surface border border-hairline rounded-card p-5 shadow-card flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <h2 className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle">
                        {tx('Hỗ trợ & Thao tác nhanh', 'Support & Quick Actions')}
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        {tx(
                            'Đội ngũ lễ tân và tài chính trực hỗ trợ 24/7.',
                            'Our front desk and finance team are available 24/7.'
                        )}
                    </p>
                </div>

                <div className="flex flex-col gap-1.5 border-t border-b border-hairline py-3">
                    <a
                        href="tel:+841900888899"
                        className="min-h-[40px] inline-flex items-center gap-2 font-mono text-mono-md text-on-surface tabular-nums hover:text-primary transition-colors w-fit"
                    >
                        <Phone size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                        <span>(+84) 1900 8888 99</span>
                    </a>
                    <a
                        href="mailto:concierge@grandhotel.vn"
                        className="min-h-[40px] inline-flex items-center gap-2 font-mono text-mono-md text-on-surface-muted hover:text-primary transition-colors w-fit"
                    >
                        <EnvelopeSimple size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                        <span>concierge@grandhotel.vn</span>
                    </a>
                </div>

                <div className="flex flex-col gap-2.5">
                    {policy.slug === 'vietqr-napas' ? (
                        <Button
                            variant="primary"
                            size="md"
                            fullWidth
                            rightIcon={<ArrowRight size={16} weight="bold" aria-hidden="true" />}
                            onClick={() => onBack?.('#rooms')}
                        >
                            {tx('Xem phòng & Đặt ngay', 'Browse rooms & book')}
                        </Button>
                    ) : (
                        <>
                            {currentUser ? (
                                <Button
                                    variant="primary"
                                    size="md"
                                    fullWidth
                                    leftIcon={<IdentificationCard size={18} weight="regular" aria-hidden="true" />}
                                    onClick={() => onOpenCustomerProfile?.()}
                                >
                                    {tx('Mở hồ sơ CCCD', 'Open ID profile')}
                                </Button>
                            ) : (
                                <Button
                                    variant="primary"
                                    size="md"
                                    fullWidth
                                    leftIcon={<IdentificationCard size={18} weight="regular" aria-hidden="true" />}
                                    onClick={() => onOpenAuthModal?.()}
                                >
                                    {tx('Đăng nhập / Định danh', 'Sign in / Verify ID')}
                                </Button>
                            )}
                            <Button
                                variant="secondary"
                                size="md"
                                fullWidth
                                onClick={() => onBack?.('#rooms')}
                            >
                                {tx('Xem bộ sưu tập phòng', 'View rooms & suites')}
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </aside>
    );
}
