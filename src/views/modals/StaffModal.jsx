import React, { useId, useRef, useState } from 'react';
import { Eye, EyeSlash, UserCheck, UserPlus } from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { validatePhone } from '../../utils/phoneUtils.js';
import {
    validateHumanName,
    validateUsername,
    validatePassword,
    validateEmail,
    focusFirstInvalidField,
} from '../../utils/validationUtils.js';
import { getRoleDisplayName, isMongoObjectId } from '../../utils/displayLabels.js';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
    PhoneInputField,
} from '../../components/ui/index.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function StaffModal({
    isOpen = true,
    staffToEdit = null,
    rolesConfig = [],
    staffUsers = [],
    currentUser = null,
    onClose,
    onSaveStaff,
}) {
    const { locale, isEn, tx } = useI18n();
    const formId = useId();
    const formRef = useRef(null);
    const passwordInputId = useId();
    const isEdit = Boolean(staffToEdit);
    const isEditingSelf = Boolean(
        isEdit &&
            currentUser &&
            (currentUser.id === staffToEdit?.id || currentUser.staffId === staffToEdit?.id)
    );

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
                !isEn && role.name && !/^ROLE_/i.test(role.name)
                    ? role.name
                    : getRoleDisplayName(canonicalId, rolesConfig, locale),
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

        const nameErr = validateHumanName(trimmedName, {
            required: true,
            min: 2,
            max: 100,
            labelVi: 'họ và tên nhân viên',
            labelEn: "staff member's full name",
        });
        if (nameErr) nextErrors.name = nameErr;

        const usernameErr = validateUsername(trimmedUsername, { required: true });
        if (usernameErr) {
            nextErrors.username = usernameErr;
        } else if (
            staffUsers.some(
                (s) =>
                    s.id !== staffToEdit?.id &&
                    String(s.username || '').trim().toLowerCase() === trimmedUsername.toLowerCase()
            )
        ) {
            nextErrors.username = tx('Tên đăng nhập đã tồn tại trong danh sách nhân sự.', 'This username is already taken.');
        }

        const passErr = validatePassword(password, { required: !isEdit, min: 8, max: 100 });
        if (passErr) nextErrors.password = passErr;

        const emailErr = validateEmail(trimmedEmail, { required: true });
        if (emailErr) {
            nextErrors.email = emailErr;
        } else if (
            staffUsers.some(
                (s) =>
                    s.id !== staffToEdit?.id &&
                    String(s.email || '').trim().toLowerCase() === trimmedEmail.toLowerCase()
            )
        ) {
            nextErrors.email = tx('Email này đã được sử dụng bởi nhân sự khác.', 'This email is already in use by another staff member.');
        }

        if (!phoneValidation.valid) {
            nextErrors.phone = phoneValidation.error;
        }
        const canonicalRoleId = normalizeRoleId(roleId);
        if (!canonicalRoleId) {
            nextErrors.roleId = tx('Vui lòng chọn vai trò cho nhân sự.', 'Please select a role.');
        }
        if (isEditingSelf && status === 'locked') {
            nextErrors.status = tx('Không thể tự khóa tài khoản của chính mình.', 'You cannot lock your own account.');
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            focusFirstInvalidField(formRef.current);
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
                {tx('Hủy', 'Cancel')}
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
                {isEdit ? tx('Lưu thay đổi', 'Save changes') : tx('Thêm nhân sự', 'Add staff')}
            </Button>
        </div>
    );

    const editTitle = isEdit
        ? isMongoObjectId(staffToEdit.id)
            ? tx('Chỉnh sửa nhân sự: {name}', 'Edit Staff: {name}', { name: staffToEdit.name || staffToEdit.fullName || staffToEdit.username || '' })
            : tx('Chỉnh sửa nhân sự ({id})', 'Edit Staff ({id})', { id: staffToEdit.id })
        : tx('Thêm nhân viên mới', 'Add New Staff Member');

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
                    ? tx('QUẢN TRỊ NHÂN SỰ · CẬP NHẬT HỒ SƠ & VAI TRÒ', 'STAFF MANAGEMENT · UPDATE PROFILE & ROLE')
                    : tx('QUẢN TRỊ NHÂN SỰ · CẤP TÀI KHOẢN NỘI BỘ', 'STAFF MANAGEMENT · PROVISION INTERNAL ACCOUNT')
            }
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={footer}
        >
            <form
                ref={formRef}
                id={formId}
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
            >
                <FormField
                    label={tx('Họ và tên nhân viên', 'Full name')}
                    required
                    error={errors.name}
                >
                    <FormInput
                        type="text"
                        maxLength={100}
                        data-autofocus="true"
                        placeholder={tx('VD: Vũ Hoàng Long', 'e.g. Alex Tran')}
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            clearError('name');
                        }}
                    />
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label={tx('Tên đăng nhập', 'Username')}
                        required
                        mono
                        error={errors.username}
                    >
                        <FormInput
                            type="text"
                            mono
                            maxLength={100}
                            placeholder={tx('VD: long.vu', 'e.g. alex.tran')}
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
                        label={isEdit ? tx('Mật khẩu mới', 'New password') : tx('Mật khẩu', 'Password')}
                        required={!isEdit}
                        error={errors.password}
                        helperText={
                            isEdit
                                ? tx('Để trống nếu giữ nguyên mật khẩu hiện tại.', 'Leave blank to keep the current password.')
                                : tx('Tối thiểu 8 ký tự.', 'At least 8 characters.')
                        }
                    >
                        <div className="relative">
                            <FormInput
                                id={passwordInputId}
                                type={showPassword ? 'text' : 'password'}
                                maxLength={100}
                                error={Boolean(errors.password)}
                                aria-invalid={errors.password ? 'true' : 'false'}
                                aria-describedby={errors.password ? `${passwordInputId}-error` : undefined}
                                autoComplete="new-password"
                                placeholder={
                                    isEdit ? tx('Nhập nếu muốn thay đổi', 'Enter to change') : tx('Tối thiểu 8 ký tự', 'At least 8 characters')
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
                                aria-label={showPassword ? tx('Ẩn mật khẩu', 'Hide password') : tx('Hiện mật khẩu', 'Show password')}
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
                        label={tx('Email nội bộ', 'Internal email')}
                        required
                        error={errors.email}
                    >
                        <FormInput
                            type="email"
                            maxLength={150}
                            placeholder="long.vu@grandhotel.vn"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                clearError('email');
                            }}
                        />
                    </FormField>

                    <PhoneInputField
                        label={tx('Số điện thoại', 'Phone number')}
                        required
                        error={errors.phone}
                        value={phone}
                        placeholder="0912345678"
                        onChange={(nextVal) => {
                            setPhone(nextVal);
                            clearError('phone');
                        }}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label={tx('Phân gán vai trò', 'Assigned role')} required error={errors.roleId}>
                        <FormSelect
                            value={roleId}
                            onChange={(e) => {
                                setRoleId(normalizeRoleId(e.target.value));
                                clearError('roleId');
                            }}
                        >
                            {!hasSelectedRoleOption && roleId && (
                                <option value={roleId}>{getRoleDisplayName(roleId, rolesConfig, locale)}</option>
                            )}
                            {normalizedRoleOptions.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.name}
                                </option>
                            ))}
                        </FormSelect>
                    </FormField>

                    <FormField label={tx('Trạng thái tài khoản', 'Account status')} required error={errors.status}>
                        <FormSelect
                            value={status}
                            disabled={isEditingSelf}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                clearError('status');
                            }}
                        >
                            <option value="active">{tx('Đang hoạt động', 'Active')}</option>
                            <option value="locked">{tx('Tạm khóa', 'Locked')}</option>
                        </FormSelect>
                    </FormField>
                </div>
            </form>
        </ModalShell>
    );
}
