/**
 * Màn hình khung chờ (boot skeleton) khi đang khôi phục phiên đăng nhập
 * tại route quản trị (#admin/...), tránh nháy sang Landing Page khi reload.
 */

import React from 'react';
import { BrandMark, SkeletonBlock } from '../../components/ui/index.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function AdminBootSkeletonView({ title }) {
    const { tx } = useI18n();

    return (
        <div
            id="admin-boot-view"
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="min-h-[100dvh] bg-canvas text-on-surface flex"
        >
            <aside
                aria-hidden="true"
                className="hidden xl:flex xl:sticky xl:top-0 xl:h-[100dvh] w-[260px] shrink-0 bg-surface border-r border-hairline flex-col justify-between"
            >
                <div className="flex flex-col min-h-0">
                    <div className="h-16 px-5 border-b border-hairline flex items-center gap-2.5 shrink-0">
                        <BrandMark size="sm" decorative />
                        <div className="flex flex-col leading-none min-w-0">
                            <span className="font-headline text-[15px] font-semibold tracking-[0.08em] text-on-surface truncate">
                                GRAND HOTEL
                            </span>
                            <span className="font-mono text-mono-xs text-on-surface-subtle tracking-[0.12em] mt-1 truncate">
                                OPERATIONS COCKPIT
                            </span>
                        </div>
                    </div>

                    <div className="p-3.5 flex flex-col gap-2">
                        {Array.from({ length: 7 }).map((_, idx) => (
                            <SkeletonBlock key={`nav-skel-${idx}`} className="h-11 w-full" />
                        ))}
                    </div>
                </div>

                <div className="p-3.5 border-t border-hairline flex flex-col gap-2 shrink-0">
                    <SkeletonBlock className="h-10 w-full" />
                    <SkeletonBlock className="h-10 w-full" />
                </div>
            </aside>

            <div className="flex-1 min-w-0 flex flex-col min-h-[100dvh]">
                <header className="sticky top-0 z-30 h-16 bg-surface/95 border-b border-hairline px-3.5 sm:px-4 xl:px-8 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <SkeletonBlock className="xl:hidden w-10 h-10 shrink-0" />
                        <h1 className="font-headline text-[15px] sm:text-[17px] xl:text-[18px] 2xl:text-title-md text-on-surface truncate min-w-0">
                            {title}
                        </h1>
                    </div>

                    <div aria-hidden="true" className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                        <SkeletonBlock className="hidden sm:block h-[34px] w-[76px]" rounded="full" />
                        <SkeletonBlock className="h-9 sm:h-10 w-24 sm:w-28" rounded="full" />
                        <SkeletonBlock className="hidden lg:block h-10 w-40" />
                        <SkeletonBlock className="h-10 w-10 shrink-0" rounded="full" />
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto flex flex-col gap-6">
                    <span className="sr-only">
                        {tx('Đang khôi phục phiên quản trị...', 'Restoring admin session...')}
                    </span>

                    <div aria-hidden="true" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {Array.from({ length: 4 }).map((_, idx) => (
                            <div
                                key={`kpi-skel-${idx}`}
                                className="bg-surface border border-hairline rounded-card p-5 flex flex-col gap-3"
                            >
                                <SkeletonBlock className="h-3.5 w-24" />
                                <SkeletonBlock className="h-8 w-32" />
                                <SkeletonBlock className="h-3 w-20" />
                            </div>
                        ))}
                    </div>

                    <div
                        aria-hidden="true"
                        className="bg-surface border border-hairline rounded-card p-6 flex flex-col gap-4"
                    >
                        <div className="flex items-center justify-between gap-4 pb-2 border-b border-hairline">
                            <SkeletonBlock className="h-6 w-48" />
                            <SkeletonBlock className="h-9 w-28" />
                        </div>
                        <div className="flex flex-col gap-3">
                            {Array.from({ length: 5 }).map((_, idx) => (
                                <SkeletonBlock key={`row-skel-${idx}`} className="h-12 w-full" />
                            ))}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
