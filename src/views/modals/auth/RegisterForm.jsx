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
} from '../../../components/ui/index.js';
import { handleImageInputChange } from '../imageUploadUtils.js';
import { buildRegistrationPayload, validateRegistrationFields } from './authValidation.js';

export function RegisterForm({ isSubmitting, onSubmit }) {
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
    );
}
