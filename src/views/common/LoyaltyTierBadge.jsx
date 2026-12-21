import React from 'react';
import { Crown, Medal, Sparkle, Star, WarningCircle } from '@phosphor-icons/react';
import { getCustomerFlagMeta, getLoyaltyTierMeta } from '../../utils/loyaltyUtils.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export function LoyaltyTierBadge({
    tier = 'NEW',
    showDiscount = false,
    short = false,
    staysCount = null,
    className = '',
}) {
    const { locale, tx } = useI18n();
    const meta = getLoyaltyTierMeta(tier, locale);
    const Icon =
        meta.id === 'VIP'
            ? Crown
            : meta.id === 'GOLD'
              ? Star
              : meta.id === 'SILVER'
                ? Medal
                : meta.id === 'MEMBER'
                  ? Sparkle
                  : null;

    const labelParts = [short ? meta.shortLabel : meta.label];
    if (showDiscount && meta.discountPercent > 0) {
        labelParts.push(`-${meta.discountPercent}%`);
    }
    if (staysCount != null && Number(staysCount) > 0) {
        labelParts.push(
            tx('{count} lần', Number(staysCount) === 1 ? '{count} stay' : '{count} stays', {
                count: staysCount,
            })
        );
    }

    return (
        <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[11px] leading-[15px] font-semibold whitespace-nowrap ${meta.badgeClass} ${className}`}
        >
            {Icon && (
                <Icon
                    size={12}
                    weight={meta.id === 'VIP' || meta.id === 'GOLD' ? 'fill' : 'regular'}
                    aria-hidden="true"
                    className="shrink-0"
                />
            )}
            <span>{labelParts.join(' · ')}</span>
        </span>
    );
}

export function CustomerFlagBadge({ flagStatus = 'NORMAL', className = '' }) {
    const { locale } = useI18n();
    if (!flagStatus || flagStatus === 'NORMAL') return null;
    const meta = getCustomerFlagMeta(flagStatus, locale);
    return (
        <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[11px] leading-[15px] font-semibold whitespace-nowrap ${meta.badgeClass} ${className}`}
        >
            {flagStatus === 'WATCHLIST' ? (
                <WarningCircle size={12} weight="fill" aria-hidden="true" className="shrink-0" />
            ) : (
                <Crown size={12} weight="fill" aria-hidden="true" className="shrink-0" />
            )}
            <span>{meta.label}</span>
        </span>
    );
}
