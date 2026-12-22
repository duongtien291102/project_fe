import React from 'react';
import { IdentificationCard, UserCheck } from '@phosphor-icons/react';
import {
    CccdUploadSlot,
    FormField,
    FormSelect,
    PhoneInputField,
} from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';

export function ProfileFormSections({
    name,
    onNameChange,
    phone,
    onPhoneChange,
    email,
    dob,
    onDobChange,
    gender,
    onGenderChange,
    address,
    onAddressChange,
    cccd,
    onCccdChange,
    cccdDate,
    onCccdDateChange,
    cccdPlace,
    onCccdPlaceChange,
    frontSlotId,
    backSlotId,
    frontInputRef,
    backInputRef,
    frontImg,
    backImg,
    frontError,
    backError,
    onFrontUpload,
    onBackUpload,
    onRemoveFront,
    onRemoveBack,
    fieldErrors,
    clearFieldError,
}) {
    const { tx } = useI18n();
    return (
        <>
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
                        {tx('01 · Cập nhật thông tin liên hệ', '01 · Contact Information')}
                    </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label={tx('Họ và tên', 'Full name')}
                        required
                        error={fieldErrors.name}
                        inputProps={{
                            type: 'text',
                            maxLength: 100,
                            value: name,
                            onChange: (e) => {
                                onNameChange(e.target.value);
                                clearFieldError('name');
                            },
                        }}
                    />
                    <PhoneInputField
                        label={tx('Số điện thoại', 'Phone number')}
                        required
                        error={fieldErrors.phone}
                        value={phone}
                        autoComplete="tel-national"
                        placeholder="0987612345"
                        onChange={(nextVal) => {
                            onPhoneChange(nextVal);
                            clearFieldError('phone');
                        }}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField
                        label="Email"
                        error={fieldErrors.email}
                        helperText={tx('Email đăng nhập không thể thay đổi', 'Sign-in email cannot be changed')}
                        inputClassName="bg-surface-recessed text-on-surface-subtle cursor-not-allowed"
                        inputProps={{
                            type: 'email',
                            readOnly: true,
                            value: email,
                        }}
                    />
                    <FormField
                        label={tx('Ngày sinh', 'Date of birth')}
                        mono
                        error={fieldErrors.dob}
                        inputProps={{
                            type: 'date',
                            max: new Date().toISOString().slice(0, 10),
                            value: dob,
                            onChange: (e) => {
                                onDobChange(e.target.value);
                                clearFieldError('dob');
                            },
                        }}
                    />
                    <FormField label={tx('Giới tính', 'Gender')}>
                        <FormSelect
                            value={gender}
                            onChange={(e) => onGenderChange(e.target.value)}
                        >
                            <option value="Nam">{tx('Nam', 'Male')}</option>
                            <option value="Nữ">{tx('Nữ', 'Female')}</option>
                            <option value="Khác">{tx('Khác', 'Other')}</option>
                        </FormSelect>
                    </FormField>
                </div>

                <FormField
                    label={tx('Địa chỉ thường trú', 'Permanent address')}
                    error={fieldErrors.address}
                    inputProps={{
                        type: 'text',
                        maxLength: 255,
                        placeholder: tx('Nhập địa chỉ thường trú', 'Enter address'),
                        value: address,
                        onChange: (e) => {
                            onAddressChange(e.target.value);
                            clearFieldError('address');
                        },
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
                        {tx('02 · Cập nhật Căn cước công dân & Ảnh chụp', '02 · Identity Card & Photos')}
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
                            maxLength: 12,
                            value: cccd,
                            onChange: (e) => {
                                onCccdChange(e.target.value);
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
                            value: cccdDate,
                            onChange: (e) => {
                                onCccdDateChange(e.target.value);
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
                            value: cccdPlace,
                            onChange: (e) => {
                                onCccdPlaceChange(e.target.value);
                                clearFieldError('cccdPlace');
                            },
                        }}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <CccdUploadSlot
                        id={frontSlotId}
                        label={tx('Ảnh CCCD Mặt trước', 'ID Front Side')}
                        previewSrc={frontImg}
                        error={frontError}
                        inputRef={frontInputRef}
                        onFileChange={onFrontUpload}
                        onRemove={onRemoveFront}
                    />
                    <CccdUploadSlot
                        id={backSlotId}
                        label={tx('Ảnh CCCD Mặt sau', 'ID Back Side')}
                        previewSrc={backImg}
                        error={backError}
                        inputRef={backInputRef}
                        onFileChange={onBackUpload}
                        onRemove={onRemoveBack}
                    />
                </div>
            </section>
        </>
    );
}
