import React, { useEffect, useId, useRef, useState } from 'react';
import {
    ArrowsClockwise,
    Crown,
    FloppyDisk,
    WarningCircle,
} from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { getLoyaltyTierMeta, getNextTierProgress } from '../../utils/loyaltyUtils.js';
import { LoyaltyTierBadge } from '../common/LoyaltyTierBadge.jsx';
import {
    Button,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';
import { handleImageInputChange } from './imageUploadUtils.js';
import { validatePhone } from '../../utils/phoneUtils.js';
import {
    validateHumanName,
    validateCccd,
    validateDob,
    validateCccdDate,
    focusFirstInvalidField,
} from '../../utils/validationUtils.js';
import { getAvatarInitials } from '../../utils/avatarUtils.js';
import { ProfileFormSections } from './profile/ProfileFormSections.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function CustomerProfileModal({
    isOpen = true,
    currentUser,
    onClose,
    onRefreshProfile,
    onUpdateProfileSuccess,
}) {
    const { locale, tx } = useI18n();
    const formId = useId();
    const frontSlotId = useId();
    const backSlotId = useId();
    const frontInputRef = useRef(null);
    const backInputRef = useRef(null);
    const formRef = useRef(null);
    const conflictAlertRef = useRef(null);
    const isMountedRef = useRef(true);

    const [name, setName] = useState(currentUser?.name || '');
    const [phone, setPhone] = useState(currentUser?.phone || '');
    const [email, setEmail] = useState(currentUser?.email || currentUser?.username || '');
    const [dob, setDob] = useState(currentUser?.dob || '');
    const [gender, setGender] = useState(currentUser?.gender || 'Nam');
    const [address, setAddress] = useState(currentUser?.address || '');
    const [cccd, setCccd] = useState(currentUser?.cccd || '');
    const [cccdDate, setCccdDate] = useState(currentUser?.cccdDate || '');
    const [cccdPlace, setCccdPlace] = useState(currentUser?.cccdPlace || '');
    const [frontImg, setFrontImg] = useState(currentUser?.cccdFront || '');
    const [backImg, setBackImg] = useState(currentUser?.cccdBack || '');
    const [formProfileVersion, setFormProfileVersion] = useState(currentUser?.profileVersion ?? 0);

    const [frontError, setFrontError] = useState('');
    const [backError, setBackError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [isRefreshingProfile, setIsRefreshingProfile] = useState(Boolean(onRefreshProfile));
    const [conflictMessage, setConflictMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    const applyUserToForm = (user) => {
        if (!user) return;
        setName(user.name || user.fullName || '');
        setPhone(user.phone || '');
        setEmail(user.email || user.username || '');
        setDob(user.dob || '');
        setGender(user.gender || 'Nam');
        setAddress(user.address || '');
        setCccd(user.cccd || '');
        setCccdDate(user.cccdDate || '');
        setCccdPlace(user.cccdPlace || '');
        setFrontImg(user.cccdFront || '');
        setBackImg(user.cccdBack || '');
        setFormProfileVersion(user.profileVersion ?? 0);
    };

    const handleReloadLatestProfile = async () => {
        if (!onRefreshProfile) return;
        setIsRefreshingProfile(true);
        try {
            const res = await onRefreshProfile();
            if (!isMountedRef.current) return;
            if (res?.ok && res.data) {
                applyUserToForm(res.data);
                setConflictMessage('');
                setFieldErrors({});
                setFrontError('');
                setBackError('');
            }
        } finally {
            if (isMountedRef.current) {
                setIsRefreshingProfile(false);
            }
        }
    };

    useEffect(() => {
        if (!isOpen || !onRefreshProfile) return undefined;
        let cancelled = false;
        setIsRefreshingProfile(true);
        (async () => {
            try {
                const res = await onRefreshProfile();
                if (cancelled || !isMountedRef.current) return;
                if (res?.ok && res.data) {
                    applyUserToForm(res.data);
                    setConflictMessage('');
                    setFieldErrors({});
                    setFrontError('');
                    setBackError('');
                }
            } finally {
                if (!cancelled && isMountedRef.current) {
                    setIsRefreshingProfile(false);
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isOpen]);

    const clearFieldError = (key) => {
        setFieldErrors((prev) => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    if (!currentUser) return null;

    const initials = getAvatarInitials(
        name || currentUser?.name || currentUser?.fullName || currentUser?.avatar || currentUser?.username,
        'U'
    );
    const isValidCccdNumber = CCCD_REGEX.test(String(cccd || '').trim());
    const hasBothCccdImages = Boolean(String(frontImg || '').trim() && String(backImg || '').trim());
    const hasVerifiedCccd = isValidCccdNumber && hasBothCccdImages;
    const hasPartialCccd = isValidCccdNumber && !hasBothCccdImages;
    const isCustomerRole = !currentUser?.hasAdminAccess && currentUser?.role !== 'staff';
    const loyaltyMeta = getLoyaltyTierMeta(currentUser?.loyaltyTier || 'NEW', locale);
    const loyaltyProgress = getNextTierProgress(
        currentUser?.completedStays || 0,
        currentUser?.totalSpent || 0,
        loyaltyMeta.id,
        locale
    );

    const handleFrontUpload = async (event) => {
        const result = await handleImageInputChange(event);
        if (result.cancelled) return;
        if (result.ok) {
            setFrontImg(result.dataUrl);
            setFrontError('');
        } else {
            setFrontError(result.error || tx('Tải ảnh thất bại.', 'Upload failed.'));
        }
    };

    const handleBackUpload = async (event) => {
        const result = await handleImageInputChange(event);
        if (result.cancelled) return;
        if (result.ok) {
            setBackImg(result.dataUrl);
            setBackError('');
        } else {
            setBackError(result.error || tx('Tải ảnh thất bại.', 'Upload failed.'));
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (isSubmitting || isRefreshingProfile) return;

        const cleanName = name.trim();
        const phoneCheck = validatePhone(phone);
        const cleanPhone = phoneCheck.normalized;
        const cleanCccd = cccd.trim();
        const cleanCccdPlace = cccdPlace.trim();
        const cleanAddress = address.trim();

        const nextErrors = {};
        const nameErr = validateHumanName(cleanName, { required: true, min: 2, max: 100 });
        if (nameErr) nextErrors.name = nameErr;
        if (!phoneCheck.valid) nextErrors.phone = phoneCheck.error;
        const dobErr = validateDob(dob, { required: false, minAge: 14, maxAge: 120 });
        if (dobErr) nextErrors.dob = dobErr;
        if (cleanAddress.length > 255) {
            nextErrors.address = tx('Địa chỉ tối đa 255 ký tự.', 'Address must be at most 255 characters.');
        }
        const cccdErr = validateCccd(cleanCccd, { required: true });
        if (cccdErr) nextErrors.cccd = cccdErr;
        const cccdDateErr = validateCccdDate(cccdDate, { required: true, dob });
        if (cccdDateErr) nextErrors.cccdDate = cccdDateErr;
        if (!cleanCccdPlace) {
            nextErrors.cccdPlace = tx('Vui lòng nhập nơi cấp CCCD.', 'Please enter place of issue.');
        } else if (cleanCccdPlace.length > 150) {
            nextErrors.cccdPlace = tx('Nơi cấp CCCD tối đa 150 ký tự.', 'Place of issue must be at most 150 characters.');
        }

        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            focusFirstInvalidField(formRef.current);
            return;
        }
        setFieldErrors({});

        setIsSubmitting(true);
        try {
            const res = await onUpdateProfileSuccess?.({
                ...currentUser,
                name: cleanName,
                phone: cleanPhone,
                dob,
                gender,
                address: cleanAddress,
                cccd: cleanCccd,
                cccdDate,
                cccdPlace: cleanCccdPlace,
                cccdFront: frontImg,
                cccdBack: backImg,
                avatar: getAvatarInitials(cleanName, 'U'),
                profileVersion: formProfileVersion,
            });
            if (res && !res.ok && res.status === 409) {
                setConflictMessage(
                    res.message ||
                        tx(
                            'Hồ sơ đã được cập nhật ở tab/thiết bị khác. Vui lòng tải lại trước khi lưu.',
                            'Profile was updated in another tab/device. Please reload before saving.'
                        )
                );
                window.requestAnimationFrame(() => {
                    conflictAlertRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                    });
                });
            }
        } finally {
            if (isMountedRef.current) {
                setIsSubmitting(false);
            }
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            aria-label={tx('Hồ sơ cá nhân và định danh CCCD', 'Personal profile and ID verification')}
            headerContent={
                <div className="flex items-center gap-3.5 min-w-0">
                    <div
                        aria-hidden="true"
                        className="w-12 h-12 rounded-control bg-primary-soft border border-primary-border text-primary font-mono text-[15px] font-semibold flex items-center justify-center shrink-0"
                    >
                        {initials}
                    </div>
                    <div className="min-w-0 flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-headline text-title-md text-on-surface truncate">
                                {name || currentUser.username || tx('Khách hàng', 'Guest')}
                            </h2>
                            <StatusPill
                                tone={
                                    hasVerifiedCccd
                                        ? 'available'
                                        : hasPartialCccd
                                          ? 'pending'
                                          : 'neutral'
                                }
                                label={
                                    hasVerifiedCccd
                                        ? tx('Đã đủ hồ sơ CCCD', 'ID profile verified')
                                        : hasPartialCccd
                                          ? tx('Đã khai báo số (thiếu ảnh)', 'ID entered (photos missing)')
                                          : tx('Chưa cập nhật CCCD', 'ID not provided')
                                }
                                size="sm"
                            />
                        </div>
                        <p className="font-mono text-mono-xs text-on-surface-subtle uppercase tracking-[0.06em]">
                            {tx('Hồ sơ cá nhân & Định danh CCCD', 'Personal Profile & ID Verification')}
                        </p>
                    </div>
                </div>
            }
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button variant="secondary" onClick={onClose}>
                        {tx('Đóng', 'Close')}
                    </Button>
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        loading={isSubmitting}
                        disabled={isRefreshingProfile}
                        leftIcon={<FloppyDisk size={17} weight="regular" aria-hidden="true" />}
                    >
                        {tx('Lưu thay đổi hồ sơ & CCCD', 'Save profile & ID')}
                    </Button>
                </div>
            }
        >
            <form ref={formRef} id={formId} noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
                {isCustomerRole && (
                    <section
                        aria-label={tx('Hạng thành viên và ưu đãi', 'Loyalty tier and benefits')}
                        className={`rounded-card p-4 sm:p-5 flex flex-col gap-3 ${loyaltyMeta.bannerClass}`}
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                                <Crown
                                    size={22}
                                    weight={loyaltyMeta.id === 'VIP' || loyaltyMeta.id === 'GOLD' ? 'fill' : 'regular'}
                                    className="shrink-0 mt-0.5"
                                    aria-hidden="true"
                                />
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-headline text-[16px] font-semibold">
                                            {tx('Hạng thành viên hiện tại', 'Current membership tier')}
                                        </span>
                                        <LoyaltyTierBadge
                                            tier={loyaltyMeta.id}
                                            showDiscount={loyaltyMeta.discountPercent > 0}
                                        />
                                    </div>
                                    <p className="font-body text-[13px] leading-[18px] mt-0.5 opacity-90">
                                        {loyaltyMeta.discountPercent > 0
                                            ? tx(
                                                  `Quý khách đang được tự động chiết khấu ${loyaltyMeta.discountPercent}% tiền phòng khi đặt trực tuyến và tại quầy.`,
                                                  `You automatically receive ${loyaltyMeta.discountPercent}% off room rates online and at the front desk.`
                                              )
                                            : tx(
                                                  'Tích lũy đơn đặt phòng hoàn thành để tự động nâng hạng và nhận chiết khấu 3% – 10%.',
                                                  'Complete stays to upgrade automatically and unlock 3%–10% discounts.'
                                              )}
                                    </p>
                                </div>
                            </div>
                            <div className="text-left sm:text-right shrink-0">
                                <div className="font-mono text-[11px] uppercase opacity-75">
                                    {tx('Đã hoàn thành / Tổng thanh toán', 'Completed stays / Total spend')}
                                </div>
                                <div className="font-mono text-mono-md font-semibold tabular-nums">
                                    {tx(
                                        `${currentUser?.completedStays || 0} lần`,
                                        `${currentUser?.completedStays || 0} stays`
                                    )}{' '}
                                    · {formatVND(currentUser?.totalSpent || 0)}
                                </div>
                            </div>
                        </div>

                        {!loyaltyProgress.isMax && loyaltyProgress.nextTier && (
                            <div className="flex flex-col gap-1.5 pt-2 border-t border-current/15">
                                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                                    <span>
                                        {tx('Tiến độ lên', 'Progress to')} <strong>{loyaltyProgress.nextTier.label}</strong>
                                        {loyaltyProgress.nextTier.discountPercent > 0
                                            ? ` (-${loyaltyProgress.nextTier.discountPercent}%)`
                                            : ''}
                                    </span>
                                    <span className="tabular-nums">
                                        {tx(
                                            `Còn ${loyaltyProgress.staysRemaining} lần ở hoặc ${formatVND(loyaltyProgress.spentRemaining)}`,
                                            `${loyaltyProgress.staysRemaining} stays or ${formatVND(loyaltyProgress.spentRemaining)} to go`
                                        )}
                                    </span>
                                </div>
                                <div className="h-2 rounded-full bg-surface/65 overflow-hidden border border-hairline/40">
                                    <div
                                        className="h-full bg-primary transition-all duration-300"
                                        style={{ width: `${loyaltyProgress.overallProgress}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {isRefreshingProfile && (
                    <div
                        role="status"
                        aria-live="polite"
                        className="flex items-center gap-2 rounded-control border border-primary-border bg-primary-soft/60 px-3.5 py-2.5 text-[13px] font-body text-primary"
                    >
                        <ArrowsClockwise size={16} className="animate-spin shrink-0" aria-hidden="true" />
                        <span>{tx('Đang đồng bộ dữ liệu hồ sơ mới nhất...', 'Syncing latest profile data...')}</span>
                    </div>
                )}

                {conflictMessage && (
                    <div
                        ref={conflictAlertRef}
                        role="alert"
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-control border border-status-pending-dot/40 bg-status-pending-bg px-4 py-3 text-status-pending-text"
                    >
                        <div className="flex items-start gap-2.5 min-w-0">
                            <WarningCircle
                                size={18}
                                weight="fill"
                                className="shrink-0 mt-0.5"
                                aria-hidden="true"
                            />
                            <div className="min-w-0">
                                <p className="font-label text-label-md font-semibold">
                                    {tx('Hồ sơ đã thay đổi ở tab/thiết bị khác', 'Profile changed in another tab or device')}
                                </p>
                                <p className="font-body text-[13px] leading-[18px] mt-0.5">
                                    {conflictMessage}
                                </p>
                            </div>
                        </div>
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            loading={isRefreshingProfile}
                            onClick={handleReloadLatestProfile}
                            leftIcon={<ArrowsClockwise size={14} weight="regular" aria-hidden="true" />}
                            className="shrink-0"
                        >
                            {tx('Tải lại dữ liệu mới nhất', 'Reload latest')}
                        </Button>
                    </div>
                )}

                <fieldset
                    disabled={isRefreshingProfile || isSubmitting}
                    className="flex flex-col gap-6 border-0 p-0 m-0 min-w-0"
                >
                    <ProfileFormSections
                        name={name}
                        onNameChange={setName}
                        phone={phone}
                        onPhoneChange={setPhone}
                        email={email}
                        dob={dob}
                        onDobChange={setDob}
                        gender={gender}
                        onGenderChange={setGender}
                        address={address}
                        onAddressChange={setAddress}
                        cccd={cccd}
                        onCccdChange={setCccd}
                        cccdDate={cccdDate}
                        onCccdDateChange={setCccdDate}
                        cccdPlace={cccdPlace}
                        onCccdPlaceChange={setCccdPlace}
                        frontSlotId={frontSlotId}
                        backSlotId={backSlotId}
                        frontInputRef={frontInputRef}
                        backInputRef={backInputRef}
                        frontImg={frontImg}
                        backImg={backImg}
                        frontError={frontError}
                        backError={backError}
                        onFrontUpload={handleFrontUpload}
                        onBackUpload={handleBackUpload}
                        onRemoveFront={() => {
                            setFrontImg('');
                            setFrontError('');
                        }}
                        onRemoveBack={() => {
                            setBackImg('');
                            setBackError('');
                        }}
                        fieldErrors={fieldErrors}
                        clearFieldError={clearFieldError}
                    />
                </fieldset>
            </form>
        </ModalShell>
    );
}
