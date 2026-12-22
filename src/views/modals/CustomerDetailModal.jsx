/**
 * Modal Thông tin khách hàng cho bộ phận Lễ tân, CSKH, Quản lý và Giám đốc/Admin.
 * Gồm 3 tab: Tổng quan & CSKH (kèm CCCD, sở thích, cờ cảnh báo & chỉnh hạng thủ công),
 * Lịch sử đặt phòng, và Ghi chú CSKH theo ca.
 */

import React, { useEffect, useState } from 'react';
import {
    Cake,
    CalendarBlank,
    ChatText,
    Check,
    Crown,
    IdentificationCard,
    LockSimple,
    Plus,
    ShieldCheck,
    Trash,
    WarningCircle,
} from '@phosphor-icons/react';
import { ApiService } from '../../models/ApiService.js';
import { formatVND } from '../../models/TransactionModel.js';
import { formatDateVi } from '../../utils/dateUtils.js';
import {
    CUSTOMER_FLAG_META,
    CUSTOMER_NOTE_CATEGORY_META,
    CUSTOMER_PREFERENCE_PRESETS,
    LOYALTY_TIER_ORDER,
    PREFERRED_CHANNEL_LABELS,
    getCustomerFlagMeta,
    getCustomerNoteCategoryMeta,
    getLoyaltyTierMeta,
    getNextTierProgress,
    getPreferredChannelLabel,
    translatePreferencePreset,
} from '../../utils/loyaltyUtils.js';
import { Button, ModalShell, SkeletonBlock, StatusPill } from '../../components/ui/index.js';
import { CustomerFlagBadge, LoyaltyTierBadge } from '../common/LoyaltyTierBadge.jsx';
import {
    validateTaxCode,
    MAX_TX_AMOUNT_VND,
} from '../../utils/validationUtils.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function CustomerDetailModal({
    isOpen = true,
    customerId = null,
    checkPermission,
    isSysAdminUser = false,
    currentUser = null,
    onClose,
    onCustomerUpdated,
    addToast,
}) {
    const { locale, dateLocaleTag, tx } = useI18n();
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'bookings' | 'notes'
    const [detail, setDetail] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    // Editable CRM fields
    const [preferences, setPreferences] = useState([]);
    const [customTag, setCustomTag] = useState('');
    const [preferredChannel, setPreferredChannel] = useState('ZALO');
    const [companyName, setCompanyName] = useState('');
    const [taxCode, setTaxCode] = useState('');
    const [flagStatus, setFlagStatus] = useState('NORMAL');
    const [flagReason, setFlagReason] = useState('');
    const [tierOverrideSelect, setTierOverrideSelect] = useState('AUTO');
    const [tierOverrideReason, setTierOverrideReason] = useState('');
    const [crmErrors, setCrmErrors] = useState({});
    const [tagError, setTagError] = useState('');
    const [noteError, setNoteError] = useState('');
    const [isSavingCrm, setIsSavingCrm] = useState(false);

    const clearCrmError = (field) => {
        if (!crmErrors[field]) return;
        setCrmErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    // Note creation
    const [noteCategory, setNoteCategory] = useState('CARE');
    const [noteContent, setNoteContent] = useState('');
    const [isAddingNote, setIsAddingNote] = useState(false);
    const [deletingNoteId, setDeletingNoteId] = useState('');

    const hasAdminRole =
        Boolean(isSysAdminUser) ||
        currentUser?.roleId === 'ROLE_ADMIN' ||
        (Array.isArray(currentUser?.roles) && currentUser.roles.includes('ROLE_ADMIN'));
    const canManageTier = hasAdminRole || Boolean(checkPermission?.('manage_customer_tier'));
    const canManageCustomers = canManageTier || Boolean(checkPermission?.('manage_customers'));
    const canManageNotes = canManageCustomers || Boolean(checkPermission?.('manage_customer_notes'));

    const applyDetailState = (data) => {
        setDetail(data);
        const p = data?.profile;
        if (!p) return;
        setPreferences(Array.isArray(p.preferences) ? p.preferences : []);
        setPreferredChannel(p.preferredChannel || 'ZALO');
        setCompanyName(p.companyName || '');
        setTaxCode(p.taxCode || '');
        setFlagStatus(p.flagStatus || 'NORMAL');
        setFlagReason(p.flagReason || '');
        setTierOverrideSelect(p.tierOverride ? String(p.tierOverride).toUpperCase() : 'AUTO');
        setTierOverrideReason(p.tierOverrideReason || '');
    };

    useEffect(() => {
        if (!isOpen) return undefined;
        let cancelled = false;
        setIsLoading(true);
        setLoadError('');
        setActiveTab('overview');

        (async () => {
            try {
                const targetId = typeof customerId === 'string' ? customerId.trim() : '';
                if (!targetId) {
                    if (!cancelled) {
                        setLoadError(tx('Không tìm thấy mã hồ sơ khách hàng hợp lệ.', 'No valid customer profile ID found.'));
                    }
                    return;
                }
                const res = await ApiService.getCustomerDetail(targetId);
                if (cancelled) return;
                if (res?.ok && res.data) {
                    applyDetailState(res.data);
                } else if (res?.status === 404) {
                    setLoadError(
                        tx(
                            'Không tìm thấy hồ sơ khách hàng hoặc Backend đang chạy bản cũ chưa có API /api/public/customers. Vui lòng khởi động lại Backend JAR mới rồi thử lại.',
                            'Customer profile not found or the backend is running an older build missing /api/public/customers. Please restart the updated backend and try again.'
                        )
                    );
                } else {
                    setLoadError(res?.message || tx('Không thể tải hồ sơ khách hàng.', 'Unable to load customer profile.'));
                }
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [isOpen, customerId]);

    const profile = detail?.profile || null;
    const tierMeta = getLoyaltyTierMeta(profile?.effectiveTier || 'NEW', locale);
    const progress = getNextTierProgress(
        profile?.completedStays || 0,
        profile?.totalSpent || 0,
        profile?.effectiveTier || 'NEW',
        locale
    );

    const togglePreference = (tag) => {
        if (!canManageNotes) return;
        setPreferences((prev) =>
            prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
        );
    };

    const handleAddCustomTag = () => {
        const clean = customTag.trim();
        if (!canManageNotes) return;
        if (!clean) {
            setTagError(tx('Vui lòng nhập nội dung thẻ sở thích.', 'Please enter a preference tag.'));
            return;
        }
        if (clean.length > 60) {
            setTagError(tx('Mỗi thẻ sở thích tối đa 60 ký tự.', 'Each tag must be at most 60 characters.'));
            return;
        }
        if (preferences.length >= 30) {
            setTagError(tx('Tối đa 30 thẻ sở thích cho mỗi khách hàng.', 'Maximum 30 tags per guest.'));
            return;
        }
        if (preferences.some((t) => t.toLowerCase() === clean.toLowerCase())) {
            setTagError(tx('Thẻ sở thích này đã tồn tại.', 'This tag already exists.'));
            return;
        }
        setPreferences((prev) => [...prev, clean]);
        setCustomTag('');
        setTagError('');
    };

    const handleSaveCrm = async () => {
        if (!profile?.id || isSavingCrm) return;
        const nextErrors = {};
        const cleanCompany = companyName.trim();
        const cleanTax = taxCode.trim();
        const cleanFlagReason = flagReason.trim();
        const cleanTierReason = tierOverrideReason.trim();

        if (canManageNotes) {
            if (cleanCompany.length > 150) {
                nextErrors.companyName = tx('Tên công ty tối đa 150 ký tự.', 'Company name must be at most 150 characters.');
            }
            const taxErr = validateTaxCode(cleanTax, { required: false });
            if (taxErr) nextErrors.taxCode = taxErr;
        }
        if (canManageCustomers && flagStatus !== 'NORMAL') {
            if (!cleanFlagReason) {
                nextErrors.flagReason = tx('Vui lòng nhập lý do khi gắn cờ chăm sóc/cảnh báo.', 'Please provide a reason for the attention flag.');
            } else if (cleanFlagReason.length < 3 || cleanFlagReason.length > 500) {
                nextErrors.flagReason = tx('Lý do gắn cờ phải từ 3 đến 500 ký tự.', 'Flag reason must be between 3 and 500 characters.');
            }
        }
        if (canManageTier && tierOverrideSelect !== 'AUTO') {
            if (!cleanTierReason) {
                nextErrors.tierOverrideReason = tx('Vui lòng nhập lý do điều chỉnh hạng thành viên.', 'Please provide a reason for the tier override.');
            } else if (cleanTierReason.length < 3 || cleanTierReason.length > 500) {
                nextErrors.tierOverrideReason = tx('Lý do điều chỉnh hạng phải từ 3 đến 500 ký tự.', 'Override reason must be between 3 and 500 characters.');
            }
        }
        if (Object.keys(nextErrors).length > 0) {
            setCrmErrors(nextErrors);
            return;
        }
        setCrmErrors({});

        const payload = {};
        if (canManageNotes) {
            payload.preferredChannel = preferredChannel;
            payload.companyName = cleanCompany;
            payload.taxCode = cleanTax;
            payload.preferences = preferences;
        }
        if (canManageCustomers) {
            payload.flagStatus = flagStatus;
            payload.flagReason = flagStatus === 'NORMAL' ? '' : cleanFlagReason;
        }
        if (canManageTier) {
            if (tierOverrideSelect === 'AUTO') {
                if (profile.tierOverride) {
                    payload.clearTierOverride = true;
                }
            } else {
                payload.tierOverride = tierOverrideSelect;
                payload.tierOverrideReason = cleanTierReason;
            }
        }
        setIsSavingCrm(true);
        try {
            const res = await ApiService.updateCustomerCrm(profile.id, payload);
            if (res?.ok && res.data) {
                applyDetailState(res.data);
                onCustomerUpdated?.(res.data);
                addToast?.(
                    tx('Đã lưu hồ sơ CSKH', 'CRM profile saved'),
                    tx(
                        'Đã cập nhật thông tin chăm sóc cho {name}.',
                        'Updated care details for {name}.',
                        { name: res.data.profile?.fullName || tx('khách hàng', 'guest') }
                    ),
                    'success'
                );
            } else {
                addToast?.(
                    tx('Không thể cập nhật', 'Update failed'),
                    res?.message || tx('Có lỗi xảy ra khi lưu thông tin CSKH.', 'An error occurred while saving CRM details.'),
                    'danger'
                );
            }
        } finally {
            setIsSavingCrm(false);
        }
    };

    const handleAddNote = async (event) => {
        event.preventDefault();
        if (!profile?.id || isAddingNote || !canManageNotes) return;
        const cleanNote = noteContent.trim();
        if (!cleanNote) {
            setNoteError(tx('Vui lòng nhập nội dung ghi chú CSKH.', 'Please enter a care note.'));
            return;
        }
        if (cleanNote.length > 1000) {
            setNoteError(tx('Nội dung ghi chú tối đa 1000 ký tự.', 'Note must be at most 1000 characters.'));
            return;
        }
        setNoteError('');
        setIsAddingNote(true);
        try {
            const res = await ApiService.addCustomerNote(profile.id, {
                category: noteCategory,
                content: cleanNote,
            });
            if (res?.ok && res.data) {
                applyDetailState(res.data);
                setNoteContent('');
                onCustomerUpdated?.(res.data);
                addToast?.(
                    tx('Đã thêm ghi chú CSKH', 'CRM note added'),
                    tx('Ghi chú đã được lưu cho ca trực tiếp theo.', 'Note saved for the next shift.'),
                    'success'
                );
            } else {
                addToast?.(
                    tx('Lỗi thêm ghi chú', 'Failed to add note'),
                    res?.message || tx('Không thể lưu ghi chú.', 'Unable to save note.'),
                    'danger'
                );
            }
        } finally {
            setIsAddingNote(false);
        }
    };

    const handleDeleteNote = async (noteId) => {
        if (!profile?.id || !canManageCustomers || deletingNoteId) return;
        setDeletingNoteId(noteId);
        try {
            const res = await ApiService.deleteCustomerNote(profile.id, noteId);
            if (res?.ok && res.data) {
                applyDetailState(res.data);
                onCustomerUpdated?.(res.data);
                addToast?.(
                    tx('Đã xóa ghi chú', 'Note deleted'),
                    tx('Ghi chú CSKH đã được gỡ bỏ.', 'CRM note has been removed.'),
                    'info'
                );
            } else {
                addToast?.(
                    tx('Không thể xóa', 'Delete failed'),
                    res?.message || tx('Có lỗi xảy ra khi xóa ghi chú.', 'An error occurred while deleting the note.'),
                    'danger'
                );
            }
        } finally {
            setDeletingNoteId('');
        }
    };

    const tabs = [
        { id: 'overview', label: tx('Tổng quan & CSKH', 'Overview & CRM') },
        { id: 'bookings', label: tx('Lịch sử đặt phòng ({count})', 'Booking history ({count})', { count: detail?.bookings?.length || 0 }) },
        { id: 'notes', label: tx('Ghi chú CSKH ({count})', 'CRM notes ({count})', { count: detail?.careNotes?.length || 0 }) },
    ];

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="xl"
            title={
                profile
                    ? tx('Thông tin khách hàng — {name}', 'Customer Profile — {name}', { name: profile.fullName })
                    : tx('Thông tin khách hàng', 'Customer Profile')
            }
            subtitle={
                profile
                    ? `${profile.id} · ${profile.hasAccount ? tx('Tài khoản Online', 'Online Account') : tx('Khách Walk-in', 'Walk-in Guest')}`
                    : tx('Đang tải thông tin CSKH...', 'Loading CRM details...')
            }
            headerBadge={
                profile ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <LoyaltyTierBadge tier={profile.effectiveTier} showDiscount={profile.discountPercent > 0} />
                        <CustomerFlagBadge flagStatus={profile.flagStatus} />
                    </div>
                ) : null
            }
            footer={
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <span className="font-mono text-mono-xs text-on-surface-subtle">
                        {canManageTier
                            ? tx('Quyền Admin/Giám đốc: toàn quyền chỉnh sửa CSKH & hạng khách hàng.', 'Admin/Director access: full CRM & loyalty tier control.')
                            : canManageCustomers
                              ? tx('Quyền Quản lý: cập nhật CSKH & gắn cờ (chỉ Admin/Giám đốc được chỉnh hạng tay).', 'Manager access: CRM & flag updates (manual tier override is Admin/Director only).')
                              : canManageNotes
                                ? tx('Quyền Lễ tân: cập nhật sở thích & ghi chú CSKH theo ca.', 'Reception access: update preferences & shift CRM notes.')
                                : tx('Chế độ chỉ xem hồ sơ khách hàng.', 'Read-only customer profile mode.')}
                    </span>
                    <div className="flex items-center justify-end gap-2">
                        <Button variant="secondary" onClick={onClose}>
                            {tx('Đóng', 'Close')}
                        </Button>
                        {activeTab === 'overview' && canManageNotes && profile && (
                            <Button
                                variant="primary"
                                loading={isSavingCrm}
                                leftIcon={<Check size={16} weight="bold" aria-hidden="true" />}
                                onClick={handleSaveCrm}
                            >
                                {tx('Lưu cập nhật CSKH', 'Save CRM updates')}
                            </Button>
                        )}
                    </div>
                </div>
            }
        >
            {isLoading ? (
                <div className="flex flex-col gap-3 py-4">
                    <SkeletonBlock className="h-24 w-full" />
                    <SkeletonBlock className="h-40 w-full" />
                    <SkeletonBlock className="h-32 w-full" />
                </div>
            ) : loadError ? (
                <div className="rounded-card border border-status-occupied-dot/30 bg-status-occupied-bg/50 p-5 flex items-start gap-3 text-status-occupied-text">
                    <WarningCircle size={20} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                        <p className="font-label text-label-md font-semibold">{tx('Không tải được hồ sơ', 'Unable to load profile')}</p>
                        <p className="font-body text-body-sm mt-0.5">{loadError}</p>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-5">
                    {/* Sub-navigation Tabs */}
                    <div className="flex flex-wrap gap-1.5 border-b border-hairline pb-3">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={[
                                    'min-h-[38px] px-3.5 rounded-control font-label text-label-md transition-colors cursor-pointer',
                                    activeTab === tab.id
                                        ? 'bg-primary text-surface font-semibold'
                                        : 'bg-canvas border border-hairline text-on-surface-muted hover:text-on-surface hover:bg-surface-recessed',
                                ].join(' ')}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* TAB 1: OVERVIEW & CSKH */}
                    {activeTab === 'overview' && profile && (
                        <div className="flex flex-col gap-5">
                            {/* Loyalty Banner */}
                            <section className={`rounded-card p-4 sm:p-5 flex flex-col gap-3 ${tierMeta.bannerClass}`}>
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="flex items-start gap-2.5">
                                        <Crown
                                            size={22}
                                            weight={tierMeta.id === 'VIP' || tierMeta.id === 'GOLD' ? 'fill' : 'regular'}
                                            className="shrink-0 mt-0.5"
                                            aria-hidden="true"
                                        />
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-headline text-[16px] font-semibold">
                                                    {tierMeta.label}
                                                    {profile.discountPercent > 0
                                                        ? tx(' — Giảm tự động {pct}% tiền phòng', ' — Auto {pct}% room discount', { pct: profile.discountPercent })
                                                        : ''}
                                                </h3>
                                                {profile.tierOverride && (
                                                    <span className="px-2 py-0.5 rounded-full bg-surface/80 border border-current/25 font-mono text-[10px] font-semibold uppercase">
                                                        {tx('Chỉnh tay', 'Manual')}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="font-body text-[12px] opacity-90 mt-0.5">
                                                {tx('Hạng tính tự động:', 'Auto-calculated tier:')}{' '}
                                                <strong>{getLoyaltyTierMeta(profile.computedTier, locale).label}</strong>
                                                {profile.tierOverride
                                                    ? ` · ${tx('Đang ghi đè bởi {by}', 'Overridden by {by}', { by: profile.tierOverrideBy || 'Admin' })}${profile.tierOverrideReason ? ` (${profile.tierOverrideReason})` : ''}`
                                                    : ` · ${tx('Tự động cập nhật ngay khi đơn hoàn thành trả phòng', 'Updates automatically upon checkout completion')}`}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="font-mono text-right shrink-0">
                                        <div className="text-[11px] uppercase opacity-75">{tx('Điểm tin cậy', 'Trust score')}</div>
                                        <div className="text-[20px] font-semibold tabular-nums">{profile.trustScore}/100</div>
                                    </div>
                                </div>

                                {!progress.isMax && progress.nextTier && (
                                    <div className="flex flex-col gap-1 pt-2 border-t border-current/15">
                                        <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px]">
                                            <span>
                                                {tx('Tiến độ lên', 'Progress to')} <strong>{progress.nextTier.label}</strong>
                                            </span>
                                            <span className="tabular-nums">
                                                {tx('Còn {stays} lần ở hoặc {spent}', '{stays} more stays or {spent}', {
                                                    stays: progress.staysRemaining,
                                                    spent: formatVND(progress.spentRemaining),
                                                })}
                                            </span>
                                        </div>
                                        <div className="h-2 rounded-full bg-surface/70 overflow-hidden">
                                            <div
                                                className="h-full bg-primary transition-all duration-300"
                                                style={{ width: `${progress.overallProgress}%` }}
                                            />
                                        </div>
                                    </div>
                                )}

                                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12px] pt-1">
                                    {tierMeta.perks.map((perk) => (
                                        <li key={perk} className="flex items-start gap-1.5">
                                            <ShieldCheck size={14} weight="fill" className="shrink-0 mt-0.5 opacity-80" aria-hidden="true" />
                                            <span>{perk}</span>
                                        </li>
                                    ))}
                                </ul>
                            </section>

                            {/* Admin/Director-only Tier Override & Flag Status */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <h4 className="font-label text-label-md font-semibold text-on-surface flex items-center gap-1.5">
                                            <Crown size={16} className="text-[#92400E]" aria-hidden="true" />
                                            <span>{tx('Điều chỉnh hạng thủ công', 'Manual tier override')}</span>
                                        </h4>
                                        {!canManageTier && (
                                            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-on-surface-subtle">
                                                <LockSimple size={12} aria-hidden="true" />
                                                {tx('Chỉ Admin / Giám đốc', 'Admin / Director only')}
                                            </span>
                                        )}
                                    </div>
                                    <select
                                        aria-label={tx('Chọn hạng khách hàng thủ công', 'Select manual loyalty tier')}
                                        disabled={!canManageTier}
                                        value={tierOverrideSelect}
                                        onChange={(e) => setTierOverrideSelect(e.target.value)}
                                        className="min-h-[40px] rounded-control border border-hairline bg-surface px-3 font-body text-body-sm text-on-surface disabled:opacity-60 disabled:cursor-not-allowed"
                                    >
                                        <option value="AUTO">
                                            {tx('Tự động theo lịch sử thanh toán ({tier})', 'Automatic from payment history ({tier})', {
                                                tier: getLoyaltyTierMeta(profile.computedTier, locale).label,
                                            })}
                                        </option>
                                        {LOYALTY_TIER_ORDER.map((key) => {
                                            const tierItem = getLoyaltyTierMeta(key, locale);
                                            return (
                                                <option key={key} value={key}>
                                                    {tx('Gán cứng: {tier}', 'Force: {tier}', { tier: tierItem.label })}
                                                    {tierItem.discountPercent > 0
                                                        ? ` (-${tierItem.discountPercent}%)`
                                                        : ''}
                                                </option>
                                            );
                                        })}
                                    </select>
                                    {tierOverrideSelect !== 'AUTO' && (
                                        <div className="flex flex-col gap-1">
                                            <input
                                                type="text"
                                                maxLength={500}
                                                aria-invalid={crmErrors.tierOverrideReason ? 'true' : 'false'}
                                                disabled={!canManageTier}
                                                value={tierOverrideReason}
                                                onChange={(e) => {
                                                    setTierOverrideReason(e.target.value);
                                                    clearCrmError('tierOverrideReason');
                                                }}
                                                placeholder={tx('Lý do điều chỉnh (VD: Đối tác doanh nghiệp, KOL, khách đoàn)...', 'Override reason (e.g., corporate partner, VIP referral, group)...')}
                                                className={`min-h-[40px] rounded-control border bg-surface px-3 font-body text-body-sm text-on-surface disabled:opacity-60 ${crmErrors.tierOverrideReason ? 'border-status-occupied-dot' : 'border-hairline'}`}
                                            />
                                            {crmErrors.tierOverrideReason && (
                                                <p className="text-[12px] text-status-occupied-text">{crmErrors.tierOverrideReason}</p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <h4 className="font-label text-label-md font-semibold text-on-surface flex items-center gap-1.5">
                                            <WarningCircle size={16} className="text-status-occupied-text" aria-hidden="true" />
                                            <span>{tx('Cờ trạng thái chăm sóc', 'CRM attention flag')}</span>
                                        </h4>
                                        {!canManageCustomers && (
                                            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-on-surface-subtle">
                                                <LockSimple size={12} aria-hidden="true" />
                                                {tx('Chỉ Quản lý / Admin', 'Manager / Admin only')}
                                            </span>
                                        )}
                                    </div>
                                    <select
                                        aria-label={tx('Chọn cờ trạng thái CSKH', 'Select CRM attention flag')}
                                        disabled={!canManageCustomers}
                                        value={flagStatus}
                                        onChange={(e) => setFlagStatus(e.target.value)}
                                        className="min-h-[40px] rounded-control border border-hairline bg-surface px-3 font-body text-body-sm text-on-surface disabled:opacity-60 disabled:cursor-not-allowed"
                                    >
                                        {Object.keys(CUSTOMER_FLAG_META).map((flagId) => (
                                            <option key={flagId} value={flagId}>
                                                {getCustomerFlagMeta(flagId, locale).label}
                                            </option>
                                        ))}
                                    </select>
                                    {flagStatus !== 'NORMAL' && (
                                        <div className="flex flex-col gap-1">
                                            <input
                                                type="text"
                                                maxLength={500}
                                                aria-invalid={crmErrors.flagReason ? 'true' : 'false'}
                                                disabled={!canManageCustomers}
                                                value={flagReason}
                                                onChange={(e) => {
                                                    setFlagReason(e.target.value);
                                                    clearCrmError('flagReason');
                                                }}
                                                placeholder={tx('Ghi chú lý do gắn cờ để lễ tân lưu ý...', 'Reason for flag so reception can take note...')}
                                                className={`min-h-[40px] rounded-control border bg-surface px-3 font-body text-body-sm text-on-surface disabled:opacity-60 ${crmErrors.flagReason ? 'border-status-occupied-dot' : 'border-hairline'}`}
                                            />
                                            {crmErrors.flagReason && (
                                                <p className="text-[12px] text-status-occupied-text">{crmErrors.flagReason}</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Preferences & Contact / VAT */}
                            <div className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-3">
                                <h4 className="font-label text-label-md font-semibold text-on-surface">
                                    {tx('Sở thích lưu trú & Thông tin phục vụ CSKH', 'Stay Preferences & CRM Details')}
                                </h4>
                                <div className="flex flex-wrap gap-1.5">
                                    {CUSTOMER_PREFERENCE_PRESETS.map((tag) => {
                                        const selected = preferences.includes(tag);
                                        return (
                                            <button
                                                key={tag}
                                                type="button"
                                                disabled={!canManageNotes}
                                                onClick={() => togglePreference(tag)}
                                                className={[
                                                    'px-2.5 py-1 rounded-full font-body text-[12px] border transition-colors cursor-pointer disabled:cursor-not-allowed',
                                                    selected
                                                        ? 'bg-primary text-surface border-primary font-medium'
                                                        : 'bg-surface text-on-surface-muted border-hairline hover:border-primary/40',
                                                ].join(' ')}
                                            >
                                                {translatePreferencePreset(tag, locale)}
                                            </button>
                                        );
                                    })}
                                    {preferences
                                        .filter((t) => !CUSTOMER_PREFERENCE_PRESETS.includes(t))
                                        .map((tag) => (
                                            <button
                                                key={tag}
                                                type="button"
                                                disabled={!canManageNotes}
                                                onClick={() => togglePreference(tag)}
                                                className="px-2.5 py-1 rounded-full font-body text-[12px] bg-primary text-surface border border-primary font-medium cursor-pointer"
                                            >
                                                {tag} ×
                                            </button>
                                        ))}
                                </div>
                                {canManageNotes && (
                                    <div className="flex flex-col gap-1">
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                maxLength={60}
                                                aria-invalid={tagError ? 'true' : 'false'}
                                                value={customTag}
                                                onChange={(e) => {
                                                    setCustomTag(e.target.value);
                                                    if (tagError) setTagError('');
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        handleAddCustomTag();
                                                    }
                                                }}
                                                placeholder={tx('Thêm thẻ sở thích tùy chỉnh (VD: Thích trà sen, Dị ứng hải sản)...', 'Add a custom preference tag (e.g., Lotus tea, Seafood allergy)...')}
                                                className={`flex-1 min-h-[38px] rounded-control border bg-surface px-3 font-body text-body-sm ${tagError ? 'border-status-occupied-dot' : 'border-hairline'}`}
                                            />
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                size="sm"
                                                leftIcon={<Plus size={14} aria-hidden="true" />}
                                                onClick={handleAddCustomTag}
                                            >
                                                {tx('Thêm thẻ', 'Add tag')}
                                            </Button>
                                        </div>
                                        {tagError && <p className="text-[12px] text-status-occupied-text">{tagError}</p>}
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-hairline">
                                    <div>
                                        <label className="block font-mono text-[10px] uppercase text-on-surface-subtle mb-1">
                                            {tx('Kênh liên hệ ưa thích', 'Preferred channel')}
                                        </label>
                                        <select
                                            disabled={!canManageNotes}
                                            value={preferredChannel}
                                            onChange={(e) => setPreferredChannel(e.target.value)}
                                            className="w-full min-h-[38px] rounded-control border border-hairline bg-surface px-3 font-body text-body-sm disabled:opacity-60"
                                        >
                                            {Object.keys(PREFERRED_CHANNEL_LABELS).map((k) => (
                                                <option key={k} value={k}>
                                                    {getPreferredChannelLabel(k, locale)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block font-mono text-[10px] uppercase text-on-surface-subtle mb-1">
                                            {tx('Công ty / Đoàn', 'Company / Group')}
                                        </label>
                                        <input
                                            type="text"
                                            maxLength={150}
                                            aria-invalid={crmErrors.companyName ? 'true' : 'false'}
                                            disabled={!canManageNotes}
                                            value={companyName}
                                            onChange={(e) => {
                                                setCompanyName(e.target.value);
                                                clearCrmError('companyName');
                                            }}
                                            placeholder={tx('Nếu khách công tác', 'For corporate stays')}
                                            className={`w-full min-h-[38px] rounded-control border bg-surface px-3 font-body text-body-sm disabled:opacity-60 ${crmErrors.companyName ? 'border-status-occupied-dot' : 'border-hairline'}`}
                                        />
                                        {crmErrors.companyName && (
                                            <p className="text-[12px] text-status-occupied-text mt-1">{crmErrors.companyName}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block font-mono text-[10px] uppercase text-on-surface-subtle mb-1">
                                            {tx('Mã số thuế (VAT)', 'Tax ID (VAT)')}
                                        </label>
                                        <input
                                            type="text"
                                            maxLength={30}
                                            aria-invalid={crmErrors.taxCode ? 'true' : 'false'}
                                            disabled={!canManageNotes}
                                            value={taxCode}
                                            onChange={(e) => {
                                                setTaxCode(e.target.value);
                                                clearCrmError('taxCode');
                                            }}
                                            placeholder={tx('MST 10 hoặc 10-3 số', '10 or 10-3 digit Tax ID')}
                                            className={`w-full min-h-[38px] rounded-control border bg-surface px-3 font-mono text-mono-xs disabled:opacity-60 ${crmErrors.taxCode ? 'border-status-occupied-dot' : 'border-hairline'}`}
                                        />
                                        {crmErrors.taxCode && (
                                            <p className="text-[12px] text-status-occupied-text mt-1">{crmErrors.taxCode}</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Identity & CCCD */}
                            <div className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-3">
                                <h4 className="font-label text-label-md font-semibold text-on-surface flex items-center gap-1.5">
                                    <IdentificationCard size={17} className="text-primary" aria-hidden="true" />
                                    <span>{tx('Thông tin định danh & Liên hệ', 'Identity & Contact Information')}</span>
                                    {profile.upcomingBirthday && (
                                        <span className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-info-bg text-status-info-text font-mono text-[11px]">
                                            <Cake size={12} weight="fill" aria-hidden="true" />
                                            {profile.daysUntilBirthday === 0
                                                ? tx('Sinh nhật hôm nay', 'Birthday today')
                                                : tx('Sắp sinh nhật ({days} ngày)', 'Birthday in {days}d', { days: profile.daysUntilBirthday })}
                                        </span>
                                    )}
                                </h4>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-body text-body-sm">
                                    <div>
                                        <span className="block font-mono text-[10px] uppercase text-on-surface-subtle">{tx('Số điện thoại', 'Phone')}</span>
                                        <strong className="font-mono tabular-nums">{profile.phone || '---'}</strong>
                                    </div>
                                    <div>
                                        <span className="block font-mono text-[10px] uppercase text-on-surface-subtle">{tx('CCCD / Passport', 'National ID / Passport')}</span>
                                        <strong className="font-mono tabular-nums">{profile.cccd || '---'}</strong>
                                    </div>
                                    <div>
                                        <span className="block font-mono text-[10px] uppercase text-on-surface-subtle">{tx('Ngày sinh', 'Date of birth')}</span>
                                        <strong className="font-mono tabular-nums">{profile.dob ? formatDateVi(profile.dob) : '---'}</strong>
                                    </div>
                                    <div>
                                        <span className="block font-mono text-[10px] uppercase text-on-surface-subtle">Email</span>
                                        <strong className="break-all text-[13px]">{profile.email || '---'}</strong>
                                    </div>
                                </div>
                                {(detail?.cccdFront || detail?.cccdBack) && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-hairline">
                                        {detail?.cccdFront && (
                                            <div className="aspect-[16/10] rounded-control overflow-hidden border border-hairline bg-surface">
                                                <img src={detail.cccdFront} alt={tx('CCCD Mặt trước', 'ID Front Side')} className="w-full h-full object-cover" />
                                            </div>
                                        )}
                                        {detail?.cccdBack && (
                                            <div className="aspect-[16/10] rounded-control overflow-hidden border border-hairline bg-surface">
                                                <img src={detail.cccdBack} alt={tx('CCCD Mặt sau', 'ID Back Side')} className="w-full h-full object-cover" />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* TAB 2: BOOKING HISTORY */}
                    {activeTab === 'bookings' && profile && (
                        <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                                {[
                                    { label: tx('Tổng đơn', 'Total bookings'), value: profile.totalBookings || 0 },
                                    { label: tx('Đã hoàn thành', 'Completed'), value: profile.completedStays || 0, cls: 'text-primary' },
                                    { label: tx('Tổng đêm ở', 'Total nights'), value: tx('{n} đêm', '{n} nights', { n: profile.totalNights || 0 }) },
                                    { label: tx('Tổng thanh toán', 'Total spent'), value: formatVND(profile.totalSpent || 0), cls: 'text-primary' },
                                    { label: tx('Hủy / Hết hạn', 'Cancelled / Expired'), value: `${profile.cancelledCount || 0} / ${profile.expiredHoldCount || 0}`, cls: 'text-status-occupied-text' },
                                ].map((item) => (
                                    <div key={item.label} className="bg-canvas border border-hairline rounded-control p-3">
                                        <span className="block font-mono text-[10px] uppercase text-on-surface-subtle">{item.label}</span>
                                        <strong className={`font-mono text-mono-md font-semibold tabular-nums ${item.cls || 'text-on-surface'}`}>
                                            {item.value}
                                        </strong>
                                    </div>
                                ))}
                            </div>

                            {(!detail?.bookings || detail.bookings.length === 0) ? (
                                <div className="bg-canvas border border-hairline rounded-card p-6 text-center text-on-surface-muted font-body text-body-sm">
                                    <CalendarBlank size={28} className="mx-auto mb-2 opacity-60" aria-hidden="true" />
                                    {tx('Khách hàng chưa có đơn đặt phòng nào.', 'This guest has no bookings yet.')}
                                </div>
                            ) : (
                                <div className="border border-hairline rounded-card overflow-x-auto bg-surface">
                                    <table className="w-full min-w-[680px] text-left border-collapse">
                                        <thead>
                                            <tr className="bg-surface-recessed border-b border-hairline font-mono text-[11px] uppercase text-on-surface-muted">
                                                <th className="px-3.5 py-2.5">{tx('Mã đơn & Phòng', 'Booking & Room')}</th>
                                                <th className="px-3.5 py-2.5">{tx('Ngày lưu trú', 'Stay Dates')}</th>
                                                <th className="px-3.5 py-2.5 text-right">{tx('Tổng tiền', 'Total')}</th>
                                                <th className="px-3.5 py-2.5">{tx('Trạng thái', 'Status')}</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-hairline">
                                            {detail.bookings.map((b) => (
                                                <tr key={b.id} className="hover:bg-canvas">
                                                    <td className="px-3.5 py-3">
                                                        <div className="font-mono text-mono-xs font-semibold text-on-surface">{b.id}</div>
                                                        <div className="font-body text-[12px] text-on-surface-muted">
                                                            {tx('Phòng {room}', 'Room {room}', { room: b.roomId })}{b.roomName ? ` · ${b.roomName}` : ''}
                                                        </div>
                                                    </td>
                                                    <td className="px-3.5 py-3 font-mono text-mono-xs tabular-nums text-on-surface-muted">
                                                        {formatDateVi(b.checkIn)} → {formatDateVi(b.checkOut)} ({tx('{n} đêm', '{n} nights', { n: b.nights || 1 })})
                                                    </td>
                                                    <td className="px-3.5 py-3 text-right font-mono tabular-nums">
                                                        <div className="text-mono-xs font-semibold text-on-surface">
                                                            {formatVND(b.totalAmount)}
                                                        </div>
                                                        {Number(b.loyaltyDiscountAmount) > 0 && (
                                                            <div className="text-[11px] text-primary">
                                                                {tx('Giảm -{pct}% (-{amt})', 'Discount -{pct}% (-{amt})', {
                                                                    pct: b.loyaltyDiscountPercent,
                                                                    amt: formatVND(b.loyaltyDiscountAmount),
                                                                })}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-3.5 py-3">
                                                        <StatusPill status={b.status} size="sm" />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 3: CARE NOTES */}
                    {activeTab === 'notes' && profile && (
                        <div className="flex flex-col gap-4">
                            {canManageNotes && (
                                <form onSubmit={handleAddNote} className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-label text-label-md font-semibold text-on-surface flex items-center gap-1.5">
                                            <ChatText size={16} className="text-primary" aria-hidden="true" />
                                            <span>{tx('Thêm ghi chú CSKH cho ca tiếp theo', 'Add CRM note for next shift')}</span>
                                        </span>
                                        <select
                                            aria-label={tx('Loại ghi chú CSKH', 'CRM note category')}
                                            value={noteCategory}
                                            onChange={(e) => setNoteCategory(e.target.value)}
                                            className="ml-auto min-h-[36px] rounded-control border border-hairline bg-surface px-2.5 font-body text-[13px]"
                                        >
                                            {Object.keys(CUSTOMER_NOTE_CATEGORY_META).map((catId) => (
                                                <option key={catId} value={catId}>
                                                    {getCustomerNoteCategoryMeta(catId, locale).label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <textarea
                                        rows={3}
                                        maxLength={1000}
                                        aria-invalid={noteError ? 'true' : 'false'}
                                        value={noteContent}
                                        onChange={(e) => {
                                            setNoteContent(e.target.value);
                                            if (noteError) setNoteError('');
                                        }}
                                        placeholder={tx('Ví dụ: Khách thích gối mềm, uống trà nóng buổi sáng, lần trước khen view phòng 203...', 'Example: Prefers soft pillows, morning hot tea, complimented the view from Room 203...')}
                                        className={`w-full rounded-control border bg-surface px-3 py-2 font-body text-body-sm text-on-surface focus:outline-none focus:ring-2 ${noteError ? 'border-status-occupied-dot focus:ring-status-occupied-dot/20' : 'border-hairline focus:border-primary focus:ring-primary/20'}`}
                                    />
                                    <div className="flex items-center justify-between gap-2">
                                        <span className={`text-[12px] ${noteError ? 'text-status-occupied-text' : 'text-on-surface-subtle font-mono'}`}>
                                            {noteError || `${noteContent.length}/1000`}
                                        </span>
                                        <Button
                                            type="submit"
                                            variant="primary"
                                            size="sm"
                                            loading={isAddingNote}
                                            disabled={!noteContent.trim()}
                                            leftIcon={<Plus size={14} weight="bold" aria-hidden="true" />}
                                        >
                                            {tx('Lưu ghi chú CSKH', 'Save CRM note')}
                                        </Button>
                                    </div>
                                </form>
                            )}

                            {(!detail?.careNotes || detail.careNotes.length === 0) ? (
                                <div className="bg-canvas border border-hairline rounded-card p-6 text-center text-on-surface-muted font-body text-body-sm">
                                    {tx('Chưa có ghi chú chăm sóc khách hàng nào.', 'No guest care notes yet.')}
                                </div>
                            ) : (
                                <div className="flex flex-col gap-2.5">
                                    {detail.careNotes.map((note) => {
                                        const catMeta = getCustomerNoteCategoryMeta(note.category, locale);
                                        return (
                                            <div key={note.id} className="bg-surface border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold ${catMeta.badgeClass}`}>
                                                            {catMeta.label}
                                                        </span>
                                                        <span className="font-label text-[12px] font-medium text-on-surface">
                                                            {note.createdByName || tx('Nhân viên', 'Staff')}
                                                        </span>
                                                        <span className="font-mono text-[11px] text-on-surface-subtle tabular-nums">
                                                            {note.createdAt ? new Date(note.createdAt).toLocaleString(dateLocaleTag) : ''}
                                                        </span>
                                                    </div>
                                                    {canManageCustomers && (
                                                        <button
                                                            type="button"
                                                            disabled={deletingNoteId === note.id}
                                                            onClick={() => handleDeleteNote(note.id)}
                                                            aria-label={tx('Xóa ghi chú', 'Delete note')}
                                                            className="p-1.5 rounded-control text-on-surface-subtle hover:text-status-occupied-text hover:bg-status-occupied-bg/50 cursor-pointer"
                                                        >
                                                            <Trash size={14} aria-hidden="true" />
                                                        </button>
                                                    )}
                                                </div>
                                                <p className="font-body text-body-sm text-on-surface whitespace-pre-wrap">
                                                    {note.content}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </ModalShell>
    );
}
