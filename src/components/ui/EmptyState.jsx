import React from 'react';
import { Tray } from '@phosphor-icons/react';
import Button from './Button.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

export function EmptyState({
    icon: Icon = Tray,
    title,
    description,
    actionLabel,
    onAction,
    actionVariant = 'secondary',
    actionIcon = null,
    action = null,
    compact = false,
    className = '',
}) {
    const { tx } = useI18n();
    const resolvedTitle = title ?? tx('Không có dữ liệu', 'No data available');
    return (
        <div
            className={[
                'flex flex-col items-center justify-center text-center',
                compact
                    ? 'py-8 px-4'
                    : 'bg-surface border border-hairline rounded-card py-12 px-6',
                className,
            ]
                .filter(Boolean)
                .join(' ')}
        >
            <div className="w-14 h-14 rounded-card bg-surface-recessed border border-hairline flex items-center justify-center text-on-surface-muted mb-4">
                <Icon size={26} weight="regular" aria-hidden="true" />
            </div>

            <h3 className="font-headline text-[16px] leading-[22px] font-semibold text-on-surface text-balance">
                {resolvedTitle}
            </h3>

            {description && (
                <p className="font-body text-body-sm text-on-surface-muted max-w-[44ch] mt-1.5 text-pretty">
                    {description}
                </p>
            )}

            {action ? (
                <div className="mt-5">{action}</div>
            ) : (
                actionLabel &&
                onAction && (
                    <div className="mt-5">
                        <Button
                            variant={actionVariant}
                            size="md"
                            leftIcon={actionIcon}
                            onClick={onAction}
                        >
                            {actionLabel}
                        </Button>
                    </div>
                )
            )}
        </div>
    );
}

export default EmptyState;
