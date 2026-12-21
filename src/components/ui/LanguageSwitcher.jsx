import React from 'react';
import { Globe } from '@phosphor-icons/react';
import { useI18n } from '../../i18n/I18nContext.jsx';

export function LanguageSwitcher({
    size = 'sm',
    fullWidth = false,
    className = '',
    showIcon = true,
}) {
    const { locale, setLocale, tx } = useI18n();
    const isSm = size === 'sm';

    const containerCls = [
        'inline-flex items-center rounded-full border border-hairline bg-surface-recessed p-0.5 shrink-0 select-none',
        isSm ? 'h-[34px]' : 'h-[40px]',
        fullWidth ? 'w-full justify-between' : '',
        className,
    ]
        .filter(Boolean)
        .join(' ');

    const btnBase = [
        'inline-flex items-center justify-center rounded-full font-mono font-semibold tracking-[0.04em] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 whitespace-nowrap',
        isSm ? 'h-[28px] px-2 text-[11px] leading-none' : 'h-[34px] px-3 text-[12px] leading-none',
        fullWidth ? 'flex-1' : '',
    ]
        .filter(Boolean)
        .join(' ');

    const activeCls = 'bg-surface text-primary shadow-sm border border-primary-border/70';
    const inactiveCls = 'text-on-surface-muted hover:text-on-surface border border-transparent';

    return (
        <div
            role="group"
            aria-label={tx('Chọn ngôn ngữ', 'Select language')}
            className={containerCls}
        >
            {showIcon && (
                <Globe
                    size={isSm ? 14 : 16}
                    weight="regular"
                    aria-hidden="true"
                    className={`text-on-surface-subtle shrink-0 ${isSm ? 'ml-1.5 mr-0.5' : 'ml-2 mr-1'}`}
                />
            )}
            <button
                type="button"
                data-lang-option="vi"
                onClick={() => setLocale('vi')}
                aria-pressed={locale === 'vi'}
                title="Tiếng Việt"
                className={`${btnBase} ${locale === 'vi' ? activeCls : inactiveCls}`}
            >
                VI
            </button>
            <button
                type="button"
                data-lang-option="en"
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
                title="English"
                className={`${btnBase} ${locale === 'en' ? activeCls : inactiveCls}`}
            >
                EN
            </button>
        </div>
    );
}

export default LanguageSwitcher;
