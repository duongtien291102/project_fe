import React from 'react';
import { IdentificationCard, UserCheck } from '@phosphor-icons/react';
import {
    CccdUploadSlot,
    FormField,
    FormSelect,
} from '../../../components/ui/index.js';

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
                                onNameChange(e.target.value);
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
                                onPhoneChange(e.target.value);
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
                            onChange: (e) => onDobChange(e.target.value),
                        }}
                    />
                    <FormField label="Giới tính">
                        <FormSelect
                            value={gender}
                            onChange={(e) => onGenderChange(e.target.value)}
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
                        onChange: (e) => onAddressChange(e.target.value),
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
                                onCccdChange(e.target.value);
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
                                onCccdDateChange(e.target.value);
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
                                onCccdPlaceChange(e.target.value);
                                clearFieldError('cccdPlace');
                            },
                        }}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <CccdUploadSlot
                        id={frontSlotId}
                        label="Ảnh CCCD Mặt trước"
                        previewSrc={frontImg}
                        error={frontError}
                        inputRef={frontInputRef}
                        onFileChange={onFrontUpload}
                        onRemove={onRemoveFront}
                    />
                    <CccdUploadSlot
                        id={backSlotId}
                        label="Ảnh CCCD Mặt sau"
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
