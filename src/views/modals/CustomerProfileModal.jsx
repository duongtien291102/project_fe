import React, { useEffect, useId, useRef, useState } from 'react';
import {
    ArrowsClockwise,
    Camera,
    FloppyDisk,
    IdentificationCard,
    Trash,
    UserCheck,
    WarningCircle,
} from '@phosphor-icons/react';
import {
    Button,
    FormField,
    FormSelect,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';
import { handleImageInputChange } from './imageUploadUtils.js';
import { validatePhone } from '../../utils/phoneUtils.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CCCD_REGEX = /^(\d{9}|\d{12})$/;

function cleanTokens(value) {
    return String(value || '')
        .trim()
        .split(/\s+/)
        .map((token) => token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
        .filter(Boolean);
}

function getFirstAlnumChar(value) {
    const tokens = cleanTokens(value);
    if (tokens.length === 0) return 'U';
    return tokens[0].charAt(0).toUpperCase();
}

function getInitials(user, fallbackName) {
    const candidates = [
        fallbackName,
        user?.name,
        user?.fullName,
        user?.avatar,
        user?.username,
    ];
    for (const candidate of candidates) {
        const tokens = cleanTokens(candidate);
        if (tokens.length >= 2) {
            return `${tokens[0].charAt(0)}${tokens[tokens.length - 1].charAt(0)}`.toUpperCase();
        }
        if (tokens.length === 1) {
            return tokens[0].slice(0, 2).toUpperCase();
        }
    }
    return 'U';
}

function ProfileCccdUploadBox({
    id,
    label,
    previewSrc,
    error,
    inputRef,
    onFileChange,
    onRemove,
}) {
    const triggerSelect = () => {
        inputRef.current?.click();
    };

    const handleKeyDown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            triggerSelect();
        }
    };

    return (
        <div className="flex flex-col gap-1.5">
            <input
                ref={inputRef}
                id={id}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={onFileChange}
            />

            {previewSrc ? (
                <div className="border border-hairline bg-surface rounded-control p-2.5 flex flex-col gap-2.5">
                    <div className="relative overflow-hidden rounded-[8px] border border-hairline bg-surface-recessed">
                        <img
                            src={previewSrc}
                            alt={label}
                            className="w-full h-36 object-cover block"
                        />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-[12px] leading-[16px] text-on-surface truncate">
                            {label}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={triggerSelect}
                                className="min-h-[32px] px-2.5 rounded-[8px] border border-hairline bg-surface hover:bg-surface-recessed text-on-surface font-label text-[12px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <ArrowsClockwise size={14} weight="regular" aria-hidden="true" />
                                <span>Đổi ảnh</span>
                            </button>
                            <button
                                type="button"
                                onClick={onRemove}
                                aria-label={`Xóa ${label}`}
                                className="min-h-[32px] px-2 rounded-[8px] border border-hairline bg-surface hover:bg-status-occupied-bg text-status-occupied-text font-label text-[12px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <Trash size={14} weight="regular" aria-hidden="true" />
                                <span>Xóa</span>
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div
                    role="button"
                    tabIndex={0}
                    onClick={triggerSelect}
                    onKeyDown={handleKeyDown}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={[
                        'border border-dashed rounded-control p-5 min-h-[156px] flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors duration-150',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                        error
                            ? 'border-status-occupied-dot bg-status-occupied-bg/30 hover:bg-status-occupied-bg/40'
                            : 'border-primary-border bg-primary-soft/40 hover:bg-primary-soft/75',
                    ].join(' ')}
                >
                    <Camera size={24} weight="regular" className="text-primary" aria-hidden="true" />
                    <span className="font-label text-label-md text-on-surface">{label}</span>
                    <span className="font-mono text-mono-xs text-on-surface-subtle">
                        JPG / PNG / WEBP &le; 2MB
                    </span>
                </div>
            )}

            {error && (
                <p
                    id={`${id}-error`}
                    role="alert"
                    className="font-body text-[13px] leading-[18px] text-status-occupied-text flex items-start gap-1.5"
                >
                    <WarningCircle
                        size={15}
                        weight="fill"
                        className="shrink-0 mt-[1.5px]"
                        aria-hidden="true"
                    />
                    <span>{error}</span>
                </p>
            )}
        </div>
    );
}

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

    const initials = getInitials(currentUser, name);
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
                avatar: getFirstAlnumChar(cleanName),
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
                {/* Phần 1: Thông tin liên hệ */}
                <section className="flex flex-col gap-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                        <UserCheck
                            size={17}
                            weight="regular"
                            className="text-primary shrink-0"
                            aria-hidden="true"
                        />
                        <h3 className="font-mono text-mono-xs uppercase tracking-[0.06em] text-on-surface font-semibold">
                            01 · Cập nhật thông tin liên hệ
                        </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                            label="Họ và tên"
                            required
                            error={fieldErrors.name}
                            inputProps={{
                                type: 'text',
                                value: name,
                                onChange: (e) => {
                                    setName(e.target.value);
                                    clearFieldError('name');
                                },
                            }}
                        />
                        <FormField
                            label="Số điện thoại"
                            required
                            mono
                            error={fieldErrors.phone}
                            inputProps={{
                                type: 'tel',
                                placeholder: '0901234567 hoặc +84 912 345 678',
                                autoComplete: 'tel',
                                value: phone,
                                onChange: (e) => {
                                    setPhone(e.target.value);
                                    clearFieldError('phone');
                                },
                            }}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <FormField
                            label="Email"
                            error={fieldErrors.email}
                            helperText="Email đăng nhập không thể thay đổi"
                            inputClassName="bg-surface-recessed text-on-surface-subtle cursor-not-allowed"
                            inputProps={{
                                type: 'email',
                                readOnly: true,
                                value: email,
                            }}
                        />
                        <FormField
                            label="Ngày sinh"
                            mono
                            inputProps={{
                                type: 'date',
                                value: dob,
                                onChange: (e) => setDob(e.target.value),
                            }}
                        />
                        <FormField label="Giới tính">
                            <FormSelect
                                value={gender}
                                onChange={(e) => setGender(e.target.value)}
                            >
                                <option value="Nam">Nam</option>
                                <option value="Nữ">Nữ</option>
                                <option value="Khác">Khác</option>
                            </FormSelect>
                        </FormField>
                    </div>

                    <FormField
                        label="Địa chỉ thường trú"
                        inputProps={{
                            type: 'text',
                            placeholder: 'Nhập địa chỉ thường trú',
                            value: address,
                            onChange: (e) => setAddress(e.target.value),
                        }}
                    />
                </section>

                {/* Phần 2: Căn cước công dân & Ảnh chụp */}
                <section className="flex flex-col gap-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                        <IdentificationCard
                            size={17}
                            weight="regular"
                            className="text-primary shrink-0"
                            aria-hidden="true"
                        />
                        <h3 className="font-mono text-mono-xs uppercase tracking-[0.06em] text-on-surface font-semibold">
                            02 · Cập nhật Căn cước công dân &amp; Ảnh chụp
                        </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <FormField
                            label="Số CCCD / CMND (9 hoặc 12 số)"
                            required
                            mono
                            error={fieldErrors.cccd}
                            inputClassName="font-semibold tracking-[0.04em]"
                            inputProps={{
                                type: 'text',
                                maxLength: 15,
                                value: cccd,
                                onChange: (e) => {
                                    setCccd(e.target.value);
                                    clearFieldError('cccd');
                                },
                            }}
                        />
                        <FormField
                            label="Ngày cấp"
                            required
                            mono
                            error={fieldErrors.cccdDate}
                            inputProps={{
                                type: 'date',
                                value: cccdDate,
                                onChange: (e) => {
                                    setCccdDate(e.target.value);
                                    clearFieldError('cccdDate');
                                },
                            }}
                        />
                        <FormField
                            label="Nơi cấp"
                            required
                            error={fieldErrors.cccdPlace}
                            inputProps={{
                                type: 'text',
                                value: cccdPlace,
                                onChange: (e) => {
                                    setCccdPlace(e.target.value);
                                    clearFieldError('cccdPlace');
                                },
                            }}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <ProfileCccdUploadBox
                            id={frontSlotId}
                            label="Ảnh CCCD Mặt trước"
                            previewSrc={frontImg}
                            error={frontError}
                            inputRef={frontInputRef}
                            onFileChange={handleFrontUpload}
                            onRemove={() => {
                                setFrontImg('');
                                setFrontError('');
                            }}
                        />
                        <ProfileCccdUploadBox
                            id={backSlotId}
                            label="Ảnh CCCD Mặt sau"
                            previewSrc={backImg}
                            error={backError}
                            inputRef={backInputRef}
                            onFileChange={handleBackUpload}
                            onRemove={() => {
                                setBackImg('');
                                setBackError('');
                            }}
                        />
                    </div>
                </section>
                </fieldset>
            </form>
        </ModalShell>
    );
}
