/**
 * Định nghĩa hạng khách hàng (Loyalty Tier), công thức chiết khấu,
 * cờ CSKH, tag sở thích và tiến độ nâng hạng.
 */

import { getLocale, isEnglish } from '../i18n/localeStore.js';
import {
    CUSTOMER_FLAG_EN,
    CUSTOMER_NOTE_CATEGORY_EN,
    LOYALTY_TIER_EN,
    translatePreferenceTag,
    translatePreferredChannel,
} from '../i18n/domainTranslations.js';

export const LOYALTY_TIERS = {
    NEW: {
        id: 'NEW',
        label: 'Khách mới',
        shortLabel: 'Mới',
        discountPercent: 0,
        minStays: 0,
        minSpent: 0,
        badgeClass: 'bg-surface-recessed text-on-surface-muted border border-hairline',
        bannerClass: 'bg-canvas border border-hairline text-on-surface',
        perks: [
            'Hỗ trợ hướng dẫn tiện ích khách sạn & thủ tục nhận phòng nhanh',
            'Tích lũy chi tiêu thanh toán tự động để lên hạng thành viên',
        ],
    },
    MEMBER: {
        id: 'MEMBER',
        label: 'Thân thiết',
        shortLabel: 'Thân thiết',
        discountPercent: 0,
        minStays: 1,
        minSpent: 3_000_000,
        badgeClass: 'bg-status-info-bg text-status-info-text border border-status-info-dot/30',
        bannerClass: 'bg-status-info-bg/65 border border-status-info-dot/30 text-status-info-text',
        perks: [
            'Chào mừng khách hàng quay lại & ghi nhớ sở thích phòng',
            'Ưu tiên xác nhận nhận phòng qua hồ sơ CCCD đã lưu',
        ],
    },
    SILVER: {
        id: 'SILVER',
        label: 'Hạng Bạc',
        shortLabel: 'Bạc',
        discountPercent: 3,
        minStays: 4,
        minSpent: 15_000_000,
        badgeClass: 'bg-[#F1F5F9] text-[#334155] border border-[#94A3B8]/50',
        bannerClass: 'bg-[#F8FAFC] border border-[#94A3B8]/60 text-[#1E293B]',
        perks: [
            'Tự động giảm 3% tiền phòng trên mọi đơn đặt mới',
            'Ưu tiên nhận phòng sớm / trả phòng trễ 1 giờ (khi còn phòng)',
            'Ghi nhớ toàn bộ sở thích lưu trú & yêu cầu cá nhân',
        ],
    },
    GOLD: {
        id: 'GOLD',
        label: 'Hạng Vàng',
        shortLabel: 'Vàng',
        discountPercent: 5,
        minStays: 8,
        minSpent: 40_000_000,
        badgeClass: 'bg-[#FEF3C7] text-[#92400E] border border-[#D97706]/40',
        bannerClass: 'bg-[#FFFBEB] border border-[#D97706]/45 text-[#78350F]',
        perks: [
            'Tự động giảm 5% tiền phòng trên mọi đơn đặt mới',
            'Welcome drink & trái cây tươi chào mừng tại phòng',
            'Ưu tiên sắp xếp tầng cao, hướng view đẹp theo sở thích',
        ],
    },
    VIP: {
        id: 'VIP',
        label: 'Hạng Priority',
        shortLabel: 'Priority',
        discountPercent: 10,
        minStays: 15,
        minSpent: 80_000_000,
        badgeClass: 'bg-[#451A03] text-[#FDE68A] border border-[#B45309]',
        bannerClass: 'bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A]/50 border border-[#B45309]/55 text-[#451A03]',
        perks: [
            'Tự động giảm 10% tiền phòng trên mọi đơn đặt mới (Online & Walk-in)',
            'Đón tiếp ưu tiên riêng tại sảnh & quản lý trực tiếp chào đón',
            'Ưu tiên nâng hạng phòng khi còn trống & quà tặng sinh nhật',
            'Hỗ trợ nhận phòng sớm / trả phòng trễ linh hoạt',
        ],
    },
};

export const LOYALTY_TIER_ORDER = ['NEW', 'MEMBER', 'SILVER', 'GOLD', 'VIP'];

export function getLoyaltyTierMeta(tier, locale = getLocale()) {
    const key = String(tier || 'NEW').trim().toUpperCase();
    const base = LOYALTY_TIERS[key] || LOYALTY_TIERS.NEW;
    if (!isEnglish(locale)) return base;
    const enMeta = LOYALTY_TIER_EN[base.id];
    return enMeta ? { ...base, ...enMeta } : base;
}

export function getNextTierProgress(completedStays = 0, totalSpent = 0, effectiveTier = 'NEW', locale = getLocale()) {
    const key = String(effectiveTier || 'NEW').trim().toUpperCase();
    const idx = LOYALTY_TIER_ORDER.indexOf(key);
    if (idx === LOYALTY_TIER_ORDER.length - 1) {
        return {
            isMax: true,
            nextTier: null,
            staysRemaining: 0,
            spentRemaining: 0,
            staysProgress: 100,
            spentProgress: 100,
            overallProgress: 100,
        };
    }
    const nextKey = LOYALTY_TIER_ORDER[Math.max(1, idx + 1)];
    const next = getLoyaltyTierMeta(nextKey, locale);
    const safeStays = Math.max(0, Number(completedStays) || 0);
    const safeSpent = Math.max(0, Number(totalSpent) || 0);
    const staysRemaining = Math.max(0, next.minStays - safeStays);
    const spentRemaining = Math.max(0, next.minSpent - safeSpent);
    const staysProgress = next.minStays > 0 ? Math.min(100, Math.round((safeStays / next.minStays) * 100)) : 100;
    const spentProgress = next.minSpent > 0 ? Math.min(100, Math.round((safeSpent / next.minSpent) * 100)) : 100;

    return {
        isMax: false,
        nextTier: next,
        staysRemaining,
        spentRemaining,
        staysProgress,
        spentProgress,
        overallProgress: Math.max(staysProgress, spentProgress),
    };
}

export const CUSTOMER_PREFERENCE_PRESETS = [
    'Tầng cao',
    'Tầng thấp',
    'Không hút thuốc',
    'Phòng yên tĩnh',
    'View biển',
    'Gối mềm',
    'Đi cùng trẻ nhỏ',
    'Khách công tác',
    'Cần hóa đơn VAT',
    'Dị ứng thực phẩm',
    'Đưa đón sân bay',
    'Check-in sớm',
];

export const CUSTOMER_FLAG_META = {
    NORMAL: {
        id: 'NORMAL',
        label: 'Bình thường',
        badgeClass: 'bg-surface-recessed text-on-surface-muted border border-hairline',
    },
    VIP_ATTENTION: {
        id: 'VIP_ATTENTION',
        label: 'Ưu tiên đặc biệt',
        badgeClass: 'bg-[#FEF3C7] text-[#92400E] border border-[#D97706]/45',
    },
    WATCHLIST: {
        id: 'WATCHLIST',
        label: 'Cần lưu ý',
        badgeClass: 'bg-status-occupied-bg text-status-occupied-text border border-status-occupied-dot/40',
    },
};

export function translatePreferencePreset(tag, locale = getLocale()) {
    return translatePreferenceTag(tag, locale);
}

export function getCustomerFlagMeta(flagStatus, locale = getLocale()) {
    const key = String(flagStatus || 'NORMAL').trim().toUpperCase();
    const base = CUSTOMER_FLAG_META[key] || CUSTOMER_FLAG_META.NORMAL;
    if (!isEnglish(locale)) return base;
    return { ...base, label: CUSTOMER_FLAG_EN[base.id] || base.label };
}

export const CUSTOMER_NOTE_CATEGORY_META = {
    PREFERENCE: {
        id: 'PREFERENCE',
        label: 'Sở thích',
        badgeClass: 'bg-status-info-bg text-status-info-text',
    },
    CARE: {
        id: 'CARE',
        label: 'Chăm sóc',
        badgeClass: 'bg-status-available-bg text-status-available-text',
    },
    COMPLAINT: {
        id: 'COMPLAINT',
        label: 'Phản hồi',
        badgeClass: 'bg-status-pending-bg text-status-pending-text',
    },
    ALERT: {
        id: 'ALERT',
        label: 'Lưu ý',
        badgeClass: 'bg-status-occupied-bg text-status-occupied-text',
    },
};

export function getCustomerNoteCategoryMeta(category, locale = getLocale()) {
    const key = String(category || 'CARE').trim().toUpperCase();
    const base = CUSTOMER_NOTE_CATEGORY_META[key] || CUSTOMER_NOTE_CATEGORY_META.CARE;
    if (!isEnglish(locale)) return base;
    return { ...base, label: CUSTOMER_NOTE_CATEGORY_EN[base.id] || base.label };
}

export const PREFERRED_CHANNEL_LABELS = {
    ZALO: 'Zalo',
    PHONE: 'Điện thoại',
    EMAIL: 'Email',
};

export function getPreferredChannelLabel(channel, locale = getLocale()) {
    return translatePreferredChannel(channel, locale);
}
