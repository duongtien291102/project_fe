import React, { useId, useRef, useState } from 'react';
import {
    ArrowsClockwise,
    Eye,
    EyeSlash,
    IdentificationCard,
    Lock,
    QrCode,
    ShieldCheck,
    SignIn,
    Trash,
    UserCheck,
    WarningCircle,
} from '@phosphor-icons/react';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
} from '../../components/ui/index.js';
import { handleImageInputChange } from './imageUploadUtils.js';
import { validatePhone } from '../../utils/phoneUtils.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CCCD_REGEX = /^(\d{9}|\d{12})$/;

function getFirstAlnumChar(name) {
    const cleaned = String(name || '')
        .trim()
        .replace(/^[^\p{L}\p{N}]+/u, '');
    return (cleaned.charAt(0) || 'U').toUpperCase();
}

function CccdUploadSlot({
    id,
    label,
    previewSrc,
    error,
    icon: Icon,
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
                    <Icon size={24} weight="regular" className="text-primary" aria-hidden="true" />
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

export default function AuthModal({
    isOpen = true,
    onClose,
    onLoginSuccess,
    onRegisterSuccess,
}) {
    const loginPassId = useId();
    const regPassId = useId();
    const frontSlotId = useId();
    const backSlotId = useId();

    const frontInputRef = useRef(null);
    const backInputRef = useRef(null);
    const registerFormRef = useRef(null);

    const [authTab, setAuthTab] = useState('login');

    // Login state
    const [loginUsername, setLoginUsername] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [showLoginPassword, setShowLoginPassword] = useState(false);

    // Register state
    const [regFullName, setRegFullName] = useState('');
    const [regPhone, setRegPhone] = useState('');
    const [regEmail, setRegEmail] = useState('');
    const [regDob, setRegDob] = useState('');
    const [regGender, setRegGender] = useState('Nam');
    const [regNationality, setRegNationality] = useState('Việt Nam');
    const [regAddress, setRegAddress] = useState('');
    const [regCccdNumber, setRegCccdNumber] = useState('');
    const [regCccdDate, setRegCccdDate] = useState('');
    const [regCccdPlace, setRegCccdPlace] = useState('');
    const [regFrontImg, setRegFrontImg] = useState('');
    const [regBackImg, setRegBackImg] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [showRegPassword, setShowRegPassword] = useState(false);

    const [frontError, setFrontError] = useState('');
    const [backError, setBackError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const clearFieldError = (key) => {
        setFieldErrors((prev) => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    const handleFrontUpload = async (event) => {
        const result = await handleImageInputChange(event);
        if (result.cancelled) return;
        if (result.ok) {
            setRegFrontImg(result.dataUrl);
            setFrontError('');
        } else {
            setFrontError(result.error || 'Tải ảnh thất bại.');
        }
    };

    const handleBackUpload = async (event) => {
        const result = await handleImageInputChange(event);
        if (result.cancelled) return;
        if (result.ok) {
            setRegBackImg(result.dataUrl);
            setBackError('');
        } else {
            setBackError(result.error || 'Tải ảnh thất bại.');
        }
    };

    const handleLoginSubmit = async (event) => {
        event.preventDefault();
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            await onLoginSuccess?.({
                username: loginUsername.trim(),
                password: loginPassword,
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRegisterSubmit = async (event) => {
        event.preventDefault();
        if (isSubmitting) return;

        const cleanName = regFullName.trim();
        const phoneCheck = validatePhone(regPhone);
        const cleanPhone = phoneCheck.normalized;
        const cleanEmail = regEmail.trim();
        const cleanNationality = regNationality.trim();
        const cleanAddress = regAddress.trim();
        const cleanCccd = regCccdNumber.trim();
        const cleanCccdPlace = regCccdPlace.trim();

        const nextErrors = {};
        if (!cleanName) {
            nextErrors.fullName = 'Vui lòng nhập họ và tên.';
        }
        if (!phoneCheck.valid) {
            nextErrors.phone = phoneCheck.error;
        }
        if (!EMAIL_REGEX.test(cleanEmail)) {
            nextErrors.email = 'Email không hợp lệ (VD: ten@domain.com).';
        }
        if (!regDob) {
            nextErrors.dob = 'Vui lòng chọn ngày sinh.';
        }
        if (!cleanNationality) {
            nextErrors.nationality = 'Vui lòng nhập quốc tịch.';
        }
        if (!cleanAddress) {
            nextErrors.address = 'Vui lòng nhập địa chỉ thường trú.';
        }
        if (!CCCD_REGEX.test(cleanCccd)) {
            nextErrors.cccd = 'Số CCCD/CMND phải gồm đúng 9 hoặc 12 chữ số.';
        }
        if (!regCccdDate) {
            nextErrors.cccdDate = 'Vui lòng chọn ngày cấp CCCD.';
        }
        if (!cleanCccdPlace) {
            nextErrors.cccdPlace = 'Vui lòng nhập nơi cấp CCCD.';
        }
        if (regPassword.length < 8) {
            nextErrors.password = 'Mật khẩu phải có tối thiểu 8 ký tự.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            window.requestAnimationFrame(() => {
                const firstInvalid = registerFormRef.current?.querySelector('[aria-invalid="true"]');
                firstInvalid?.focus();
            });
            return;
        }
        setFieldErrors({});

        setIsSubmitting(true);
        try {
            await onRegisterSuccess?.({
                username: cleanEmail,
                name: cleanName,
                fullName: cleanName,
                phone: cleanPhone,
                email: cleanEmail,
                password: regPassword,
                dob: regDob,
                gender: regGender,
                nationality: cleanNationality,
                address: cleanAddress,
                cccd: cleanCccd,
                cccdDate: regCccdDate,
                cccdPlace: cleanCccdPlace,
                cccdFront: regFrontImg,
                cccdBack: regBackImg,
                role: 'customer',
                avatar: getFirstAlnumChar(cleanName),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const isRegister = authTab === 'register';

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            title={
                isRegister
                    ? 'Đăng ký khách VIP & Định danh CCCD'
                    : 'Đăng nhập tài khoản'
            }
            subtitle={
                isRegister
                    ? 'Hoàn tất hồ sơ lưu trú trước khi đến để nhận chìa khóa ngay tại quầy'
                    : 'Dành cho khách hàng lưu trú và nhân sự vận hành'
            }
            headerBadge={
                isRegister ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-soft border border-primary-border text-primary font-mono text-mono-xs whitespace-nowrap">
                        CHUẨN LƯU TRÚ
                    </span>
                ) : null
            }
        >
            {/* Segmented Tab Control */}
            <div
                role="tablist"
                aria-label="Chế độ tài khoản"
                className="grid grid-cols-2 gap-1 bg-surface-recessed p-1 rounded-control border border-hairline mb-5"
            >
                <button
                    type="button"
                    role="tab"
                    aria-selected={authTab === 'login'}
                    onClick={() => setAuthTab('login')}
                    className={[
                        'min-h-[40px] px-3 rounded-[8px] font-label text-label-md transition-all duration-150 cursor-pointer',
                        authTab === 'login'
                            ? 'bg-surface text-on-surface shadow-sm font-semibold'
                            : 'text-on-surface-muted hover:text-on-surface',
                    ].join(' ')}
                >
                    Đăng nhập
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={authTab === 'register'}
                    onClick={() => setAuthTab('register')}
                    className={[
                        'min-h-[40px] px-2 sm:px-3 rounded-[8px] font-label text-label-md transition-all duration-150 cursor-pointer whitespace-nowrap',
                        authTab === 'register'
                            ? 'bg-surface text-on-surface shadow-sm font-semibold'
                            : 'text-on-surface-muted hover:text-on-surface',
                    ].join(' ')}
                >
                    <span className="sm:hidden">Đăng ký (CCCD)</span>
                    <span className="hidden sm:inline">Đăng ký khách mới (Kèm CCCD)</span>
                </button>
            </div>

            {authTab === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
                    <FormField
                        label="Tên đăng nhập, Email hoặc Số CCCD"
                        required
                        inputProps={{
                            type: 'text',
                            placeholder: 'Nhập tên đăng nhập, email hoặc số CCCD',
                            autoComplete: 'username',
                            value: loginUsername,
                            onChange: (e) => setLoginUsername(e.target.value),
                            'data-autofocus': true,
                        }}
                    />

                    <FormField id={loginPassId} label="Mật khẩu" required>
                        <div className="relative">
                            <FormInput
                                id={loginPassId}
                                type={showLoginPassword ? 'text' : 'password'}
                                required
                                autoComplete="current-password"
                                placeholder="Nhập mật khẩu"
                                value={loginPassword}
                                onChange={(e) => setLoginPassword(e.target.value)}
                                className="pr-11"
                            />
                            <button
                                type="button"
                                onClick={() => setShowLoginPassword((prev) => !prev)}
                                aria-label={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-[8px] flex items-center justify-center text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface transition-colors cursor-pointer"
                            >
                                {showLoginPassword ? (
                                    <EyeSlash size={18} weight="regular" aria-hidden="true" />
                                ) : (
                                    <Eye size={18} weight="regular" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </FormField>

                    <div className="pt-2">
                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            loading={isSubmitting}
                            leftIcon={<SignIn size={18} weight="regular" aria-hidden="true" />}
                        >
                            Đăng nhập vào hệ thống
                        </Button>
                    </div>
                </form>
            ) : (
                <form ref={registerFormRef} noValidate onSubmit={handleRegisterSubmit} className="flex flex-col gap-6">
                    {/* Phần 1: Thông tin cá nhân */}
                    <section className="flex flex-col gap-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                            <UserCheck
                                size={17}
                                weight="regular"
                                className="text-primary shrink-0"
                                aria-hidden="true"
                            />
                            <h3 className="font-mono text-mono-xs uppercase tracking-[0.06em] text-on-surface font-semibold">
                                01 · Thông tin cá nhân cơ bản
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormField
                                label="Họ và tên"
                                required
                                error={fieldErrors.fullName}
                                inputProps={{
                                    type: 'text',
                                    placeholder: 'Nguyễn Văn An',
                                    autoComplete: 'name',
                                    value: regFullName,
                                    onChange: (e) => {
                                        setRegFullName(e.target.value);
                                        clearFieldError('fullName');
                                    },
                                    'data-autofocus': true,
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
                                    value: regPhone,
                                    onChange: (e) => {
                                        setRegPhone(e.target.value);
                                        clearFieldError('phone');
                                    },
                                }}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <FormField
                                label="Email liên hệ"
                                required
                                error={fieldErrors.email}
                                inputProps={{
                                    type: 'email',
                                    placeholder: 'an.nguyen@email.com',
                                    autoComplete: 'email',
                                    value: regEmail,
                                    onChange: (e) => {
                                        setRegEmail(e.target.value);
                                        clearFieldError('email');
                                    },
                                }}
                            />
                            <FormField
                                label="Ngày sinh"
                                required
                                mono
                                error={fieldErrors.dob}
                                inputProps={{
                                    type: 'date',
                                    value: regDob,
                                    onChange: (e) => {
                                        setRegDob(e.target.value);
                                        clearFieldError('dob');
                                    },
                                }}
                            />
                            <FormField label="Giới tính" required>
                                <FormSelect
                                    value={regGender}
                                    onChange={(e) => setRegGender(e.target.value)}
                                >
                                    <option value="Nam">Nam</option>
                                    <option value="Nữ">Nữ</option>
                                    <option value="Khác">Khác</option>
                                </FormSelect>
                            </FormField>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormField
                                label="Quốc tịch"
                                required
                                error={fieldErrors.nationality}
                                inputProps={{
                                    type: 'text',
                                    value: regNationality,
                                    onChange: (e) => {
                                        setRegNationality(e.target.value);
                                        clearFieldError('nationality');
                                    },
                                }}
                            />
                            <FormField
                                label="Địa chỉ thường trú (Tỉnh / TP)"
                                required
                                error={fieldErrors.address}
                                inputProps={{
                                    type: 'text',
                                    placeholder: 'Quận 1, TP. Hồ Chí Minh',
                                    autoComplete: 'street-address',
                                    value: regAddress,
                                    onChange: (e) => {
                                        setRegAddress(e.target.value);
                                        clearFieldError('address');
                                    },
                                }}
                            />
                        </div>
                    </section>

                    {/* Phần 2: Định danh CCCD */}
                    <section className="flex flex-col gap-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                            <IdentificationCard
                                size={17}
                                weight="regular"
                                className="text-primary shrink-0"
                                aria-hidden="true"
                            />
                            <h3 className="font-mono text-mono-xs uppercase tracking-[0.06em] text-on-surface font-semibold">
                                02 · Định danh Căn cước công dân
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
                                    placeholder: '079095001234',
                                    maxLength: 15,
                                    value: regCccdNumber,
                                    onChange: (e) => {
                                        setRegCccdNumber(e.target.value);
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
                                    value: regCccdDate,
                                    onChange: (e) => {
                                        setRegCccdDate(e.target.value);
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
                                    placeholder: 'Cục CS QLHC về TTXH',
                                    value: regCccdPlace,
                                    onChange: (e) => {
                                        setRegCccdPlace(e.target.value);
                                        clearFieldError('cccdPlace');
                                    },
                                }}
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="font-label text-label-md text-on-surface-muted">
                                Đính kèm ảnh chụp CCCD (Mặt trước &amp; Mặt sau)
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <CccdUploadSlot
                                    id={frontSlotId}
                                    label="Ảnh CCCD Mặt trước"
                                    previewSrc={regFrontImg}
                                    error={frontError}
                                    icon={IdentificationCard}
                                    inputRef={frontInputRef}
                                    onFileChange={handleFrontUpload}
                                    onRemove={() => {
                                        setRegFrontImg('');
                                        setFrontError('');
                                    }}
                                />
                                <CccdUploadSlot
                                    id={backSlotId}
                                    label="Ảnh CCCD Mặt sau"
                                    previewSrc={regBackImg}
                                    error={backError}
                                    icon={QrCode}
                                    inputRef={backInputRef}
                                    onFileChange={handleBackUpload}
                                    onRemove={() => {
                                        setRegBackImg('');
                                        setBackError('');
                                    }}
                                />
                            </div>
                        </div>
                    </section>

                    {/* Phần 3: Mật khẩu đăng nhập */}
                    <section className="flex flex-col gap-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-hairline">
                            <Lock
                                size={17}
                                weight="regular"
                                className="text-primary shrink-0"
                                aria-hidden="true"
                            />
                            <h3 className="font-mono text-mono-xs uppercase tracking-[0.06em] text-on-surface font-semibold">
                                03 · Mật khẩu đăng nhập
                            </h3>
                        </div>

                        <FormField
                            id={regPassId}
                            label="Mật khẩu khởi tạo"
                            required
                            helperText="Tối thiểu 8 ký tự"
                            error={fieldErrors.password}
                        >
                            <div className="relative">
                                <FormInput
                                    id={regPassId}
                                    type={showRegPassword ? 'text' : 'password'}
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
                                    placeholder="Nhập mật khẩu an toàn (tối thiểu 8 ký tự)"
                                    error={Boolean(fieldErrors.password)}
                                    value={regPassword}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setRegPassword(val);
                                        if (fieldErrors.password && val.length >= 8) {
                                            clearFieldError('password');
                                        }
                                    }}
                                    className="pr-11"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowRegPassword((prev) => !prev)}
                                    aria-label={showRegPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-[8px] flex items-center justify-center text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface transition-colors cursor-pointer"
                                >
                                    {showRegPassword ? (
                                        <EyeSlash size={18} weight="regular" aria-hidden="true" />
                                    ) : (
                                        <Eye size={18} weight="regular" aria-hidden="true" />
                                    )}
                                </button>
                            </div>
                        </FormField>
                    </section>

                    <div className="pt-1">
                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            loading={isSubmitting}
                            leftIcon={<ShieldCheck size={18} weight="fill" aria-hidden="true" />}
                        >
                            Hoàn tất đăng ký &amp; Xác thực CCCD
                        </Button>
                    </div>
                </form>
            )}
        </ModalShell>
    );
}
