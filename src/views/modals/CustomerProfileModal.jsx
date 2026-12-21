import React, { useEffect, useId, useRef, useState } from 'react';
import {
    ArrowsClockwise,
    FloppyDisk,
    WarningCircle,
} from '@phosphor-icons/react';
import {
    Button,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';
import { handleImageInputChange } from './imageUploadUtils.js';
import { validatePhone } from '../../utils/phoneUtils.js';
import { getAvatarInitials } from '../../utils/avatarUtils.js';
import { ProfileFormSections } from './profile/ProfileFormSections.jsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CCCD_REGEX = /^(\d{9}|\d{12})$/;

export default function CustomerProfileModal({
    isOpen = true,
    currentUser,
    onClose,
    onRefreshProfile,
    onUpdateProfileSuccess,
}) {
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

    const handleFrontUpload = async (event) => {
        const result = await handleImageInputChange(event);
        if (result.cancelled) return;
        if (result.ok) {
            setFrontImg(result.dataUrl);
            setFrontError('');
        } else {
            setFrontError(result.error || 'Tải ảnh thất bại.');
        }
    };

    const handleBackUpload = async (event) => {
        const result = await handleImageInputChange(event);
        if (result.cancelled) return;
        if (result.ok) {
            setBackImg(result.dataUrl);
            setBackError('');
        } else {
            setBackError(result.error || 'Tải ảnh thất bại.');
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (isSubmitting || isRefreshingProfile) return;

        const cleanName = name.trim();
        const phoneCheck = validatePhone(phone);
        const cleanPhone = phoneCheck.normalized;
        const cleanEmail = String(email || '').trim();
        const cleanCccd = cccd.trim();
        const cleanCccdPlace = cccdPlace.trim();

        const nextErrors = {};
        if (!cleanName) {
            nextErrors.name = 'Vui lòng nhập họ và tên.';
        }
        if (!phoneCheck.valid) {
            nextErrors.phone = phoneCheck.error;
        }
        if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
            nextErrors.email = 'Email không hợp lệ.';
        }
        if (!CCCD_REGEX.test(cleanCccd)) {
            nextErrors.cccd = 'Số CCCD/CMND phải gồm đúng 9 hoặc 12 chữ số.';
        }
        if (!cccdDate) {
            nextErrors.cccdDate = 'Vui lòng chọn ngày cấp CCCD.';
        }
        if (!cleanCccdPlace) {
            nextErrors.cccdPlace = 'Vui lòng nhập nơi cấp CCCD.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            window.requestAnimationFrame(() => {
                const firstInvalid = formRef.current?.querySelector('[aria-invalid="true"]');
                firstInvalid?.focus();
            });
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
                address: address.trim(),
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
                        'Hồ sơ đã được cập nhật ở tab/thiết bị khác. Vui lòng tải lại trước khi lưu.'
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
            aria-label="Hồ sơ cá nhân và định danh CCCD"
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
                                {name || currentUser.username || 'Khách hàng'}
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
                                        ? 'Đã đủ hồ sơ CCCD'
                                        : hasPartialCccd
                                          ? 'Đã khai báo số (thiếu ảnh)'
                                          : 'Chưa cập nhật CCCD'
                                }
                                size="sm"
                            />
                        </div>
                        <p className="font-mono text-mono-xs text-on-surface-subtle uppercase tracking-[0.06em]">
                            Hồ sơ cá nhân &amp; Định danh CCCD
                        </p>
                    </div>
                </div>
            }
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button variant="secondary" onClick={onClose}>
                        Đóng
                    </Button>
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        loading={isSubmitting}
                        disabled={isRefreshingProfile}
                        leftIcon={<FloppyDisk size={17} weight="regular" aria-hidden="true" />}
                    >
                        Lưu thay đổi hồ sơ &amp; CCCD
                    </Button>
                </div>
            }
        >
            <form ref={formRef} id={formId} noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
                {isRefreshingProfile && (
                    <div
                        role="status"
                        aria-live="polite"
                        className="flex items-center gap-2 rounded-control border border-primary-border bg-primary-soft/60 px-3.5 py-2.5 text-[13px] font-body text-primary"
                    >
                        <ArrowsClockwise size={16} className="animate-spin shrink-0" aria-hidden="true" />
                        <span>Đang đồng bộ dữ liệu hồ sơ mới nhất...</span>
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
                                    Hồ sơ đã thay đổi ở tab/thiết bị khác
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
                            Tải lại dữ liệu mới nhất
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
