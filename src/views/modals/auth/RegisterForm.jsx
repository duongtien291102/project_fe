import React, { useId, useRef, useState } from 'react';
import {
    Eye,
    EyeSlash,
    IdentificationCard,
    Lock,
    QrCode,
    ShieldCheck,
    UserCheck,
} from '@phosphor-icons/react';
import {
    Button,
    CccdUploadSlot,
    FormField,
    FormInput,
    FormSelect,
    PhoneInputField,
} from '../../../components/ui/index.js';
import { handleImageInputChange } from '../imageUploadUtils.js';
import { buildRegistrationPayload, validateRegistrationFields } from './authValidation.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export function RegisterForm({ isSubmitting, onSubmit }) {
    const { tx } = useI18n();
    const regPassId = useId();
    const frontSlotId = useId();
    const backSlotId = useId();

    const frontInputRef = useRef(null);
    const backInputRef = useRef(null);
    const registerFormRef = useRef(null);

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
            setFrontError(result.error || tx('Tải ảnh thất bại.', 'Image upload failed.'));
        }
    };

    const handleBackUpload = async (event) => {
        const result = await handleImageInputChange(event);
        if (result.cancelled) return;
        if (result.ok) {
            setRegBackImg(result.dataUrl);
            setBackError('');
        } else {
            setBackError(result.error || tx('Tải ảnh thất bại.', 'Image upload failed.'));
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        if (isSubmitting) return;

        const values = {
            fullName: regFullName,
            phone: regPhone,
            email: regEmail,
            dob: regDob,
            gender: regGender,
            nationality: regNationality,
            address: regAddress,
            cccd: regCccdNumber,
            cccdDate: regCccdDate,
            cccdPlace: regCccdPlace,
            frontImg: regFrontImg,
            backImg: regBackImg,
            password: regPassword,
        };

        const { errors: nextErrors, normalized } = validateRegistrationFields(values);
        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            window.requestAnimationFrame(() => {
                const firstInvalid = registerFormRef.current?.querySelector('[aria-invalid="true"]');
                firstInvalid?.focus();
            });
            return;
        }
        setFieldErrors({});
        onSubmit?.(buildRegistrationPayload(values, normalized));
    };

    return (
        <form ref={registerFormRef} noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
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
                        {tx('01 · Thông tin cá nhân cơ bản', '01 · Personal Information')}
                    </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label={tx('Họ và tên', 'Full name')}
                        required
                        error={fieldErrors.fullName}
                        inputProps={{
                            type: 'text',
                            maxLength: 100,
                            placeholder: tx('Nguyễn Văn An', 'John Doe'),
                            autoComplete: 'name',
                            value: regFullName,
                            onChange: (e) => {
                                setRegFullName(e.target.value);
                                clearFieldError('fullName');
                            },
                            'data-autofocus': true,
                        }}
                    />
                    <PhoneInputField
                        label={tx('Số điện thoại', 'Phone number')}
                        required
                        error={fieldErrors.phone}
                        value={regPhone}
                        autoComplete="tel-national"
                        placeholder="0987612345"
                        onChange={(nextVal) => {
                            setRegPhone(nextVal);
                            clearFieldError('phone');
                        }}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField
                        label={tx('Email liên hệ', 'Email address')}
                        required
                        error={fieldErrors.email}
                        inputProps={{
                            type: 'email',
                            maxLength: 150,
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
                        label={tx('Ngày sinh', 'Date of birth')}
                        required
                        mono
                        error={fieldErrors.dob}
                        inputProps={{
                            type: 'date',
                            max: new Date().toISOString().slice(0, 10),
                            value: regDob,
                            onChange: (e) => {
                                setRegDob(e.target.value);
                                clearFieldError('dob');
                            },
                        }}
                    />
                    <FormField label={tx('Giới tính', 'Gender')} required>
                        <FormSelect
                            value={regGender}
                            onChange={(e) => setRegGender(e.target.value)}
                        >
                            <option value="Nam">{tx('Nam', 'Male')}</option>
                            <option value="Nữ">{tx('Nữ', 'Female')}</option>
                            <option value="Khác">{tx('Khác', 'Other')}</option>
                        </FormSelect>
                    </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label={tx('Quốc tịch', 'Nationality')}
                        required
                        error={fieldErrors.nationality}
                        inputProps={{
                            type: 'text',
                            maxLength: 80,
                            value: regNationality,
                            onChange: (e) => {
                                setRegNationality(e.target.value);
                                clearFieldError('nationality');
                            },
                        }}
                    />
                    <FormField
                        label={tx('Địa chỉ thường trú (Tỉnh / TP)', 'Permanent address (City / Province)')}
                        required
                        error={fieldErrors.address}
                        inputProps={{
                            type: 'text',
                            maxLength: 255,
                            placeholder: tx('Quận 1, TP. Hồ Chí Minh', 'District 1, Ho Chi Minh City'),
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
                        {tx('02 · Định danh Căn cước công dân', '02 · Identity Verification (ID / Passport)')}
                    </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField
                        label={tx('Số CCCD / CMND (9 hoặc 12 số)', 'National ID (9 or 12 digits)')}
                        required
                        mono
                        error={fieldErrors.cccd}
                        inputClassName="font-semibold tracking-[0.04em]"
                        inputProps={{
                            type: 'text',
                            placeholder: '079095001234',
                            maxLength: 12,
                            value: regCccdNumber,
                            onChange: (e) => {
                                setRegCccdNumber(e.target.value);
                                clearFieldError('cccd');
                            },
                        }}
                    />
                    <FormField
                        label={tx('Ngày cấp', 'Issue date')}
                        required
                        mono
                        error={fieldErrors.cccdDate}
                        inputProps={{
                            type: 'date',
                            max: new Date().toISOString().slice(0, 10),
                            value: regCccdDate,
                            onChange: (e) => {
                                setRegCccdDate(e.target.value);
                                clearFieldError('cccdDate');
                            },
                        }}
                    />
                    <FormField
                        label={tx('Nơi cấp', 'Place of issue')}
                        required
                        error={fieldErrors.cccdPlace}
                        inputProps={{
                            type: 'text',
                            maxLength: 150,
                            placeholder: tx('Cục CS QLHC về TTXH', 'Issuing Authority'),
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
                        {tx('Đính kèm ảnh chụp CCCD (Mặt trước & Mặt sau)', 'Attach ID photos (Front & Back)')}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <CccdUploadSlot
                            id={frontSlotId}
                            label={tx('Ảnh CCCD Mặt trước', 'ID Front Side')}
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
                            label={tx('Ảnh CCCD Mặt sau', 'ID Back Side')}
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
                        {tx('03 · Mật khẩu đăng nhập', '03 · Account Password')}
                    </h3>
                </div>

                <FormField
                    id={regPassId}
                    label={tx('Mật khẩu khởi tạo', 'Password')}
                    required
                    helperText={tx('Tối thiểu 8 ký tự', 'Minimum 8 characters')}
                    error={fieldErrors.password}
                >
                    <div className="relative">
                        <FormInput
                            id={regPassId}
                            type={showRegPassword ? 'text' : 'password'}
                            required
                            minLength={8}
                            maxLength={100}
                            autoComplete="new-password"
                            placeholder={tx('Nhập mật khẩu an toàn (tối thiểu 8 ký tự)', 'Enter a strong password (min 8 characters)')}
                            error={Boolean(fieldErrors.password)}
                            aria-invalid={fieldErrors.password ? 'true' : 'false'}
                            aria-describedby={fieldErrors.password ? `${regPassId}-error` : undefined}
                            value={regPassword}
                            onChange={(e) => {
                                const val = e.target.value;
                                setRegPassword(val);
                                if (fieldErrors.password && val.trim().length >= 8) {
                                    clearFieldError('password');
                                }
                            }}
                            className="pr-11"
                        />
                        <button
                            type="button"
                            onClick={() => setShowRegPassword((prev) => !prev)}
                            aria-label={showRegPassword ? tx('Ẩn mật khẩu', 'Hide password') : tx('Hiện mật khẩu', 'Show password')}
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
                    {tx('Hoàn tất đăng ký & Xác thực CCCD', 'Complete Registration & Verify ID')}
                </Button>
            </div>
        </form>
    );
}
