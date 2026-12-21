import React, { useId, useRef, useState } from 'react';
import { Eye, EyeSlash, UserCheck, UserPlus } from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { validatePhone } from '../../utils/phoneUtils.js';
import { getRoleDisplayName, isMongoObjectId } from '../../utils/displayLabels.js';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
} from '../../components/ui/index.js';

export default function StaffModal({
    isOpen = true,
    staffToEdit = null,
    rolesConfig = [],
    onClose,
    onSaveStaff,
}) {
    const formId = useId();
    const passwordInputId = useId();
    const isEdit = Boolean(staffToEdit);

    const initialRoleId = normalizeRoleId(
        staffToEdit?.roleId ||
            (Array.isArray(staffToEdit?.roles) && staffToEdit.roles[0]) ||
            rolesConfig[0]?.id ||
            'ROLE_RECEPTIONIST'
    );

    const [name, setName] = useState(staffToEdit?.name || staffToEdit?.fullName || '');
    const [username, setUsername] = useState(staffToEdit?.username || '');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState(staffToEdit?.email || '');
    const [phone, setPhone] = useState(staffToEdit?.phone || '');
    const [roleId, setRoleId] = useState(initialRoleId);
    const [status, setStatus] = useState(
        staffToEdit?.status || (staffToEdit?.active === false ? 'locked' : 'active')
    );
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isSubmittingRef = useRef(false);

    const normalizedRoleOptions = rolesConfig.reduce((acc, role) => {
        const canonicalId = normalizeRoleId(role?.id);
        if (!canonicalId || acc.some((item) => item.id === canonicalId)) {
            return acc;
        }
        acc.push({
            id: canonicalId,
            name:
                role.name && !/^ROLE_/i.test(role.name)
                    ? role.name
                    : getRoleDisplayName(canonicalId, rolesConfig),
        });
        return acc;
    }, []);

    const hasSelectedRoleOption = normalizedRoleOptions.some((r) => r.id === roleId);

    const clearError = (field) => {
        if (!errors[field]) return;
        setErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting || isSubmittingRef.current) return;
        const nextErrors = {};
        const trimmedName = name.trim();
        const trimmedUsername = username.trim();
        const trimmedEmail = email.trim();
        const phoneValidation = validatePhone(phone, { required: true });

        if (!trimmedName) {
            nextErrors.name = 'Vui lòng nhập họ và tên nhân viên.';
        }
        if (!trimmedUsername) {
            nextErrors.username = 'Vui lòng nhập tên đăng nhập.';
        }
        if (!isEdit) {
            if (!password || password.length < 8) {
                nextErrors.password = 'Mật khẩu khởi tạo phải có tối thiểu 8 ký tự.';
            }
        } else if (password && password.length < 8) {
            nextErrors.password = 'Mật khẩu mới phải có tối thiểu 8 ký tự.';
        }
        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            nextErrors.email = 'Vui lòng nhập địa chỉ email nội bộ hợp lệ.';
        }
        if (!phoneValidation.valid) {
            nextErrors.phone = phoneValidation.error;
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        isSubmittingRef.current = true;
        setIsSubmitting(true);
        try {
            await onSaveStaff({
                editId: staffToEdit?.id,
                username: trimmedUsername || trimmedEmail,
                password,
                name: trimmedName,
                email: trimmedEmail,
                phone: phoneValidation.normalized,
                roleId: normalizeRoleId(roleId),
                status,
            });
        } finally {
            isSubmittingRef.current = false;
            setIsSubmitting(false);
        }
    };

    const footer = (
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <Button
                variant="secondary"
                size="md"
                onClick={onClose}
                disabled={isSubmitting}
                className="w-full sm:w-auto"
            >
                Hủy
            </Button>
            <Button
                type="submit"
                form={formId}
                variant="primary"
                size="md"
                loading={isSubmitting}
                disabled={isSubmitting}
                leftIcon={
                    isEdit ? (
                        <UserCheck size={17} weight="regular" aria-hidden="true" />
                    ) : (
                        <UserPlus size={17} weight="regular" aria-hidden="true" />
                    )
                }
                className="w-full sm:w-auto"
            >
                {isEdit ? 'Lưu thay đổi' : 'Thêm nhân sự'}
            </Button>
        </div>
    );

    const editTitle = isEdit
        ? isMongoObjectId(staffToEdit.id)
            ? `Chỉnh sửa nhân sự: ${staffToEdit.name || staffToEdit.fullName || staffToEdit.username || ''}`
            : `Chỉnh sửa nhân sự (${staffToEdit.id})`
        : 'Thêm nhân viên mới';

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            closeOnBackdrop={!isSubmitting}
            closeOnEsc={!isSubmitting}
            size="md"
            title={editTitle}
            subtitle={
                isEdit
                    ? 'QUẢN TRỊ NHÂN SỰ · CẬP NHẬT HỒ SƠ & VAI TRÒ'
                    : 'QUẢN TRỊ NHÂN SỰ · CẤP TÀI KHOẢN NỘI BỘ'
            }
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={footer}
        >
            <form
                id={formId}
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
            >
                <FormField
                    label="Họ và tên nhân viên"
                    required
                    error={errors.name}
                >
                    <FormInput
                        type="text"
                        data-autofocus="true"
                        placeholder="VD: Vũ Hoàng Long"
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            clearError('name');
                        }}
                    />
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label="Tên đăng nhập"
                        required
                        mono
                        error={errors.username}
                    >
                        <FormInput
                            type="text"
                            mono
                            placeholder="VD: long.vu"
                            autoComplete="username"
                            value={username}
                            onChange={(e) => {
                                setUsername(e.target.value);
                                clearError('username');
                            }}
                        />
                    </FormField>

                    <FormField
                        id={passwordInputId}
                        label={isEdit ? 'Mật khẩu mới' : 'Mật khẩu'}
                        required={!isEdit}
                        error={errors.password}
                        helperText={
                            isEdit
                                ? 'Để trống nếu giữ nguyên mật khẩu hiện tại.'
                                : 'Tối thiểu 8 ký tự.'
                        }
                    >
                        <div className="relative">
                            <FormInput
                                id={passwordInputId}
                                type={showPassword ? 'text' : 'password'}
                                error={Boolean(errors.password)}
                                autoComplete="new-password"
                                placeholder={
                                    isEdit ? 'Nhập nếu muốn thay đổi' : 'Tối thiểu 8 ký tự'
                                }
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    clearError('password');
                                }}
                                className="pr-11"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-control flex items-center justify-center text-on-surface-muted hover:bg-surface-recessed hover:text-on-surface transition-colors cursor-pointer"
                            >
                                {showPassword ? (
                                    <EyeSlash size={17} weight="regular" aria-hidden="true" />
                                ) : (
                                    <Eye size={17} weight="regular" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label="Email nội bộ"
                        required
                        error={errors.email}
                    >
                        <FormInput
                            type="email"
                            placeholder="long.vu@grandhotel.vn"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                clearError('email');
                            }}
                        />
                    </FormField>

                    <FormField
                        label="Số điện thoại"
                        required
                        mono
                        error={errors.phone}
                    >
                        <FormInput
                            type="tel"
                            mono
                            placeholder="0912 345 678"
                            value={phone}
                            onChange={(e) => {
                                setPhone(e.target.value);
                                clearError('phone');
                            }}
                        />
                    </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Phân gán vai trò" required>
                        <FormSelect
                            value={roleId}
                            onChange={(e) => setRoleId(normalizeRoleId(e.target.value))}
                        >
                            {!hasSelectedRoleOption && roleId && (
                                <option value={roleId}>{getRoleDisplayName(roleId, rolesConfig)}</option>
                            )}
                            {normalizedRoleOptions.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.name}
                                </option>
                            ))}
                        </FormSelect>
                    </FormField>

                    <FormField label="Trạng thái tài khoản" required>
                        <FormSelect
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value="active">Đang hoạt động</option>
                            <option value="locked">Tạm khóa</option>
                        </FormSelect>
                    </FormField>
                </div>
            </form>
        </ModalShell>
    );
}
