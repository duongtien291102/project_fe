/**
 * Trang mô tả riêng cho 3 mục "Quy định & Pháp lý" ở chân trang:
 * - Quy định lưu trú CCCD (#policy/cccd-policy)
 * - Cổng thanh toán VietQR NAPAS (#policy/vietqr-napas)
 * - Chính sách bảo mật (#policy/privacy-policy)
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
    ArrowLeft,
    CaretDown,
    Check,
    CheckCircle,
    Copy,
    ShieldCheck,
} from '@phosphor-icons/react';
import { getPolicyBySlug } from '../../models/PolicyModel.js';
import { Button, EmptyState, StatusPill } from '../../components/ui/index.js';
import { copyTextToClipboard } from '../../utils/clipboardUtils.js';
import { PolicySidebar, getPolicyIcon } from './policy/PolicySidebar.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function PolicyDetailView({
    policySlug,
    currentUser,
    onBack,
    onSelectPolicy,
    onOpenAuthModal,
    onOpenCustomerProfile,
    onNotify,
}) {
    const { locale, tx } = useI18n();
    const shouldReduceMotion = useReducedMotion();
    const headingRef = useRef(null);
    const copyTimerRef = useRef(null);
    const [copiedAccount, setCopiedAccount] = useState(false);

    const policy = getPolicyBySlug(policySlug, locale);

    useEffect(() => {
        setCopiedAccount(false);
        if (copyTimerRef.current) {
            clearTimeout(copyTimerRef.current);
            copyTimerRef.current = null;
        }
        if (policy && headingRef.current) {
            headingRef.current.focus({ preventScroll: true });
        }
    }, [policySlug, policy]);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) {
                clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    const handleCopyAccount = async (accountNo) => {
        if (!accountNo) return;
        const success = await copyTextToClipboard(accountNo);

        if (success) {
            setCopiedAccount(true);
            onNotify?.(tx('Đã sao chép số tài khoản', 'Account number copied'), `MB Bank: ${accountNo}`, 'success');
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
            copyTimerRef.current = setTimeout(() => {
                setCopiedAccount(false);
            }, 2000);
        } else {
            onNotify?.(
                tx('Không thể sao chép tự động', 'Auto-copy unavailable'),
                tx(`Vui lòng sao chép thủ công: ${accountNo}`, `Please copy manually: ${accountNo}`),
                'info'
            );
        }
    };

    const handleScrollToSection = (sectionId) => {
        if (typeof document === 'undefined') return;
        const el = document.getElementById(sectionId);
        if (el) {
            el.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', block: 'start' });
        }
    };

    if (!policy) {
        return (
            <section className="py-12 md:py-16 bg-canvas">
                <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                    <EmptyState
                        icon={ShieldCheck}
                        title={tx('Không tìm thấy trang quy định', 'Policy not found')}
                        description={tx(
                            'Nội dung bạn đang tìm kiếm không tồn tại hoặc đường dẫn đã thay đổi.',
                            'The policy document you requested does not exist or has moved.'
                        )}
                        actionLabel={tx('Quay lại trang chủ', 'Back to home')}
                        onAction={() => onBack?.('#home')}
                    />
                </div>
            </section>
        );
    }

    const HeaderIcon = getPolicyIcon(policy.iconKey);

    return (
        <section aria-label={policy.title} className="py-8 md:py-12 bg-canvas">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8 flex flex-col gap-8">
                {/* Top Back & Semantic Breadcrumb Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-hairline">
                    <Button
                        variant="secondary"
                        size="md"
                        leftIcon={<ArrowLeft size={18} weight="regular" aria-hidden="true" />}
                        onClick={() => onBack?.('#home')}
                    >
                        {tx('Quay lại trang chủ', 'Back to home')}
                    </Button>

                    <nav aria-label="Breadcrumb" className="policy-breadcrumb">
                        <ol className="flex flex-wrap items-center gap-2 font-mono text-mono-xs text-on-surface-subtle list-none p-0 m-0">
                            <li>
                                <a
                                    href="#home"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        onBack?.('#home');
                                    }}
                                    className="hover:text-on-surface underline-offset-4 hover:underline transition-colors"
                                >
                                    {tx('Trang chủ', 'Home')}
                                </a>
                            </li>
                            <li>
                                <a
                                    href={`#policy/${policy.slug}`}
                                    aria-current="page"
                                    onClick={(e) => e.preventDefault()}
                                    className="text-on-surface font-semibold"
                                >
                                    {policy.title}
                                </a>
                            </li>
                        </ol>
                    </nav>
                </div>

                {/* Main 12-Column Policy Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column (8 cols): Full Policy Document */}
                    <motion.article
                        key={policy.slug}
                        initial={shouldReduceMotion ? false : { y: 4 }}
                        animate={{ y: 0 }}
                        transition={{ duration: 0.14, ease: 'easeOut' }}
                        className="lg:col-span-8 flex flex-col gap-6 min-w-0"
                    >
                        {/* 1. Document Header Card */}
                        <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <span className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle tabular-nums">
                                    {tx('PHÁP LÝ & VẬN HÀNH', 'LEGAL & OPERATIONS')} · {policy.docCode}
                                </span>
                                <StatusPill tone="available" label={policy.effectiveLabel} />
                            </div>

                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-control bg-primary-soft border border-primary-border text-primary flex items-center justify-center shrink-0 mt-0.5">
                                    <HeaderIcon size={24} weight="regular" aria-hidden="true" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h1
                                        ref={headingRef}
                                        tabIndex={-1}
                                        className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance focus:outline-none"
                                    >
                                        {policy.title}
                                    </h1>
                                    <p className="font-mono text-mono-xs text-on-surface-subtle mt-1.5 tabular-nums">
                                        {tx('Cập nhật lần cuối:', 'Last updated:')} {policy.updatedAt}
                                    </p>
                                </div>
                            </div>

                            <p className="font-body text-body-md text-on-surface-muted text-pretty">
                                {policy.summary}
                            </p>

                            {/* 3-Column Quick Highlights */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-hairline">
                                {policy.highlights.map((item) => (
                                    <div
                                        key={item.label}
                                        className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1"
                                    >
                                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                            {item.label}
                                        </span>
                                        <span className="font-label text-body-sm font-semibold text-on-surface tabular-nums">
                                            {item.value}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 2. Official Bank Account Callout Card (VietQR NAPAS only) */}
                        {policy.bankTransferInfo && (
                            <div className="bg-primary-soft border border-primary-border rounded-card p-6 md:p-7 flex flex-col gap-4">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div className="flex flex-col gap-1">
                                        <span className="font-mono text-mono-xs uppercase tracking-[0.12em] text-primary">
                                            {tx('Tài khoản thụ hưởng chính thức', 'Official beneficiary account')}
                                        </span>
                                        <h2 className="font-headline text-title-md text-on-primary-soft">
                                            {policy.bankTransferInfo.bankName}
                                        </h2>
                                    </div>
                                    <Button
                                        variant={copiedAccount ? 'primary' : 'secondary'}
                                        size="sm"
                                        leftIcon={
                                            copiedAccount ? (
                                                <Check size={16} weight="bold" aria-hidden="true" />
                                            ) : (
                                                <Copy size={16} weight="regular" aria-hidden="true" />
                                            )
                                        }
                                        onClick={() => handleCopyAccount(policy.bankTransferInfo.accountNo)}
                                    >
                                        {copiedAccount ? tx('Đã sao chép', 'Copied') : tx('Sao chép STK', 'Copy account')}
                                    </Button>
                                </div>

                                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="bg-surface border border-primary-border/80 rounded-control p-3.5">
                                        <dt className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                            {tx('Số tài khoản', 'Account number')}
                                        </dt>
                                        <dd className="font-mono text-title-md font-semibold text-on-surface tabular-nums mt-1">
                                            {policy.bankTransferInfo.accountNo}
                                        </dd>
                                    </div>
                                    <div className="bg-surface border border-primary-border/80 rounded-control p-3.5">
                                        <dt className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                            {tx('Chủ tài khoản', 'Account holder')}
                                        </dt>
                                        <dd className="font-label text-body-sm font-semibold text-on-surface mt-1.5">
                                            {policy.bankTransferInfo.accountName}
                                        </dd>
                                    </div>
                                    <div className="bg-surface border border-primary-border/80 rounded-control p-3.5">
                                        <dt className="font-mono text-mono-xs uppercase text-on-surface-subtle">
                                            {tx('Cú pháp chuyển khoản', 'Transfer reference')}
                                        </dt>
                                        <dd className="font-mono text-mono-md font-semibold text-primary mt-1.5">
                                            {policy.bankTransferInfo.syntaxExample}
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        )}

                        {/* 3. Policy Sections Card */}
                        <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col divide-y divide-hairline">
                            {policy.sections.map((section) => (
                                <section
                                    key={section.id}
                                    id={section.id}
                                    className="scroll-mt-[88px] py-6 first:pt-0 last:pb-0 flex flex-col gap-3.5"
                                >
                                    <div className="flex items-start gap-3.5">
                                        <span className="font-mono text-mono-xs font-semibold text-primary bg-primary-soft border border-primary-border rounded-control px-2.5 py-1 shrink-0 mt-0.5 tabular-nums">
                                            {section.number}
                                        </span>
                                        <h2 className="font-headline text-title-md text-on-surface text-balance">
                                            {section.title}
                                        </h2>
                                    </div>

                                    <p className="font-body text-body-sm md:text-body-md text-on-surface-muted text-pretty">
                                        {section.description}
                                    </p>

                                    <ul className="flex flex-col gap-2.5 pt-1 list-none p-0 m-0">
                                        {section.bullets.map((bullet, idx) => (
                                            <li
                                                key={idx}
                                                className="flex items-start gap-2.5 font-body text-body-sm text-on-surface"
                                            >
                                                <CheckCircle
                                                    size={18}
                                                    weight="regular"
                                                    className="text-primary shrink-0 mt-0.5"
                                                    aria-hidden="true"
                                                />
                                                <span className="text-pretty">{bullet}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>

                        {/* 4. Native FAQ Accordion Card */}
                        {Array.isArray(policy.faqs) && policy.faqs.length > 0 && (
                            <section
                                aria-label={tx('Câu hỏi thường gặp', 'Frequently asked questions')}
                                className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-4"
                            >
                                <div className="flex flex-col gap-1">
                                    <h2 className="font-headline text-title-md text-on-surface">
                                        {tx('Câu hỏi thường gặp', 'Frequently asked questions')}
                                    </h2>
                                    <p className="font-body text-body-sm text-on-surface-muted">
                                        {tx(
                                            `Giải đáp nhanh các thắc mắc phổ biến liên quan đến ${policy.title}.`,
                                            `Quick answers to common questions regarding ${policy.title}.`
                                        )}
                                    </p>
                                </div>

                                <div className="flex flex-col gap-2.5">
                                    {policy.faqs.map((faq) => (
                                        <details
                                            key={faq.question}
                                            name={`faq-${policy.slug}`}
                                            className="group border border-hairline rounded-control bg-canvas open:bg-surface transition-colors duration-150"
                                        >
                                            <summary className="min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-label text-body-sm font-medium text-on-surface rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1">
                                                <span className="text-pretty">{faq.question}</span>
                                                <CaretDown
                                                    size={16}
                                                    weight="bold"
                                                    aria-hidden="true"
                                                    className="text-on-surface-subtle shrink-0 transition-transform duration-200 group-open:rotate-180"
                                                />
                                            </summary>
                                            <div className="px-4 pb-4 pt-1 border-t border-hairline font-body text-body-sm text-on-surface-muted text-pretty">
                                                {faq.answer}
                                            </div>
                                        </details>
                                    ))}
                                </div>
                            </section>
                        )}
                    </motion.article>

                    <PolicySidebar
                        policy={policy}
                        currentUser={currentUser}
                        onSelectPolicy={onSelectPolicy}
                        onScrollToSection={handleScrollToSection}
                        onBack={onBack}
                        onOpenCustomerProfile={onOpenCustomerProfile}
                        onOpenAuthModal={onOpenAuthModal}
                    />
                </div>
            </div>
        </section>
    );
}
