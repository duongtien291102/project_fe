import React, { useId, useState } from 'react';
import { Eye, EyeSlash, UserCheck, UserPlus } from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import {
    LIMITS,
    normalizePhone,
    sanitizeText,
    validateStaffForm,
} from '../../utils/validators.js';
import { focusFirstInvalid } from '../../utils/useFormErrors.js';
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
    staffUsers = [],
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

    const normalizedRoleOptions = rolesConfig.reduce((acc, role) => {
        const canonicalId = normalizeRoleId(role?.id);
        if (!canonicalId || acc.some((item) => item.id === canonicalId)) {
            return acc;
        }
        acc.push({
            id: canonicalId,
            name: role.name || canonicalId,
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

    const handleSubmit = (e) => {
        e.preventDefault();
        const formEl = e.currentTarget;
        const trimmedName = sanitizeText(name);
        const trimmedUsername = username.trim();
        const trimmedEmail = email.trim();
        const trimmedPhone = normalizePhone(phone);

        // Danh sách để kiểm tra trùng (loại chính nhân sự đang sửa)
        const others = staffUsers.filter((st) => !staffToEdit || st.id !== staffToEdit.id);
        const nextErrors = validateStaffForm({
            name: trimmedName,
            username: trimmedUsername,
            password,
            email: trimmedEmail,
            phone,
            roleId,
            status,
            isEdit,
            existingUsernames: others.map((st) => st.username),
            existingEmails: others.map((st) => st.email),
        });

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            focusFirstInvalid(formEl);
            return;
        }

        onSaveStaff({
            editId: staffToEdit?.id,
            username: trimmedUsername,
            password,
            name: trimmedName,
            email: trimmedEmail,
            phone: trimmedPhone,
            roleId: normalizeRoleId(roleId),
            status,
        });
    };

    const footer = (
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <Button
                variant="secondary"
                size="md"
                onClick={onClose}
                className="w-full sm:w-auto"
            >
                Hủy
            </Button>
            <Button
                type="submit"
                form={formId}
                variant="primary"
                size="md"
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

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={isEdit ? `Chỉnh sửa nhân sự (${staffToEdit.id})` : 'Thêm nhân viên mới'}
            subtitle={
                isEdit
                    ? 'QUẢN TRỊ NHÂN SỰ · CẬP NHẬT HỒ SƠ & VAI TRÒ'
                    : 'QUẢN TRỊ NHÂN SỰ · CẤP TÀI KHOẢN NỘI BỘ'
            }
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
                        maxLength={LIMITS.NAME_MAX}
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
                            maxLength={LIMITS.USERNAME_MAX}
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
                                : 'Từ 8 đến 64 ký tự, gồm cả chữ cái và chữ số.'
                        }
                    >
                        <div className="relative">
                            <FormInput
                                id={passwordInputId}
                                type={showPassword ? 'text' : 'password'}
                                error={Boolean(errors.password)}
                                autoComplete="new-password"
                                maxLength={LIMITS.PASSWORD_MAX}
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
                            maxLength={LIMITS.EMAIL_MAX}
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
                            maxLength={20}
                            value={phone}
                            onChange={(e) => {
                                setPhone(e.target.value);
                                clearError('phone');
                            }}
                        />
                    </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Phân gán vai trò (RBAC)" required>
                        <FormSelect
                            value={roleId}
                            onChange={(e) => setRoleId(normalizeRoleId(e.target.value))}
                        >
                            {!hasSelectedRoleOption && roleId && (
                                <option value={roleId}>{roleId}</option>
                            )}
                            {normalizedRoleOptions.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.name} ({r.id})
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
