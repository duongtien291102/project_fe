import React, { useId, useRef, useState } from 'react';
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

function getInitials(user, fallbackName) {
    const raw = String(user?.avatar || fallbackName || 'U').trim();
    if (!raw) return 'U';
    const parts = raw.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
    }
    return raw.slice(0, 2).toUpperCase();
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
    onUpdateProfileSuccess,
}) {
    const formId = useId();
    const frontSlotId = useId();
    const backSlotId = useId();
    const frontInputRef = useRef(null);
    const backInputRef = useRef(null);

    const [name, setName] = useState(currentUser?.name || '');
    const [phone, setPhone] = useState(currentUser?.phone || '');
    const [email] = useState(currentUser?.email || currentUser?.username || '');
    const [dob, setDob] = useState(currentUser?.dob || '');
    const [gender, setGender] = useState(currentUser?.gender || 'Nam');
    const [address, setAddress] = useState(currentUser?.address || '');
    const [cccd, setCccd] = useState(currentUser?.cccd || '');
    const [cccdDate, setCccdDate] = useState(currentUser?.cccdDate || '');
    const [cccdPlace, setCccdPlace] = useState(currentUser?.cccdPlace || '');
    const [frontImg, setFrontImg] = useState(currentUser?.cccdFront || '');
    const [backImg, setBackImg] = useState(currentUser?.cccdBack || '');

    const [frontError, setFrontError] = useState('');
    const [backError, setBackError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!currentUser) return null;

    const initials = getInitials(currentUser, name);
    const hasVerifiedCccd = Boolean(cccd && cccd.trim());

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
        if (isSubmitting) return;

        setIsSubmitting(true);
        try {
            const cleanName = name.trim().toUpperCase();
            await onUpdateProfileSuccess?.({
                ...currentUser,
                name: cleanName,
                phone: phone.trim(),
                dob,
                gender,
                address: address.trim(),
                cccd: cccd.trim(),
                cccdDate,
                cccdPlace: cccdPlace.trim(),
                cccdFront: frontImg,
                cccdBack: backImg,
                avatar: (cleanName.charAt(0) || 'U').toUpperCase(),
            });
        } finally {
            setIsSubmitting(false);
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
                                tone={hasVerifiedCccd ? 'available' : 'pending'}
                                label={hasVerifiedCccd ? 'Đã xác minh CCCD' : 'Chưa cập nhật CCCD'}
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
                        leftIcon={<FloppyDisk size={17} weight="regular" aria-hidden="true" />}
                    >
                        Lưu thay đổi hồ sơ &amp; CCCD
                    </Button>
                </div>
            }
        >
            <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-6">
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
                            inputClassName="uppercase"
                            inputProps={{
                                type: 'text',
                                value: name,
                                onChange: (e) => setName(e.target.value),
                            }}
                        />
                        <FormField
                            label="Số điện thoại"
                            required
                            mono
                            inputProps={{
                                type: 'tel',
                                value: phone,
                                onChange: (e) => setPhone(e.target.value),
                            }}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <FormField
                            label="Email"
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
                            label="Số CCCD / Hộ chiếu"
                            required
                            mono
                            inputClassName="font-semibold tracking-[0.04em]"
                            inputProps={{
                                type: 'text',
                                maxLength: 15,
                                value: cccd,
                                onChange: (e) => setCccd(e.target.value),
                            }}
                        />
                        <FormField
                            label="Ngày cấp"
                            required
                            mono
                            inputProps={{
                                type: 'date',
                                value: cccdDate,
                                onChange: (e) => setCccdDate(e.target.value),
                            }}
                        />
                        <FormField
                            label="Nơi cấp"
                            required
                            inputProps={{
                                type: 'text',
                                value: cccdPlace,
                                onChange: (e) => setCccdPlace(e.target.value),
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
            </form>
        </ModalShell>
    );
}
