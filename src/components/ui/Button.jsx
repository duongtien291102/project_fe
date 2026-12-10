import React from 'react';

const VARIANT_CLASSES = {
    primary: 'bg-primary text-on-primary border border-transparent hover:bg-primary-hover',
    secondary: 'bg-surface text-on-surface border border-hairline hover:bg-surface-recessed',
    ghost: 'bg-transparent text-on-surface-muted border border-transparent hover:bg-surface-recessed hover:text-on-surface',
    danger: 'bg-status-occupied-bg text-status-occupied-text border border-transparent hover:bg-status-occupied-bg/80',
    'danger-solid': 'bg-status-occupied-dot text-on-primary border border-transparent hover:bg-status-occupied-text',
};

const SIZE_CLASSES = {
    md: 'min-h-[44px] px-4 text-label-md',
    sm: 'min-h-[36px] px-3 text-[12px] leading-[16px] font-medium',
    lg: 'min-h-[48px] px-6 text-body-sm font-medium',
    icon: 'min-h-[44px] min-w-[44px] w-[44px] h-[44px] p-0',
    'icon-sm': 'min-h-[36px] min-w-[36px] w-[36px] h-[36px] p-0',
};

const BASE_CLASSES =
    'inline-flex items-center justify-center gap-2 rounded-control font-label whitespace-nowrap select-none cursor-pointer transition-[background-color,border-color,color,transform] duration-150 ease-state-change active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100';

export const Button = React.forwardRef(function Button(
    {
        variant = 'primary',
        size = 'md',
        type = 'button',
        fullWidth = false,
        loading = false,
        leftIcon = null,
        rightIcon = null,
        disabled = false,
        className = '',
        children,
        ...rest
    },
    ref
) {
    const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
    const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;
    const isDisabled = Boolean(disabled || loading);

    return (
        <button
            ref={ref}
            type={type}
            disabled={isDisabled}
            aria-busy={loading ? 'true' : undefined}
            className={[
                BASE_CLASSES,
                variantCls,
                sizeCls,
                fullWidth ? 'w-full' : '',
                className,
            ]
                .filter(Boolean)
                .join(' ')}
            {...rest}
        >
            {loading ? (
                <span
                    aria-hidden="true"
                    className="inline-block w-3.5 h-3.5 rounded-[4px] skeleton-shimmer shrink-0"
                />
            ) : (
                leftIcon && <span className="inline-flex items-center shrink-0">{leftIcon}</span>
            )}
            {children != null && <span>{children}</span>}
            {!loading && rightIcon && (
                <span className="inline-flex items-center shrink-0">{rightIcon}</span>
            )}
        </button>
    );
});

export default Button;
