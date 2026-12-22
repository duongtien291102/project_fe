import React, { useId, useRef, useState } from 'react';
import { Eye, EyeSlash, SignIn } from '@phosphor-icons/react';
import { Button, FormField, FormInput } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { focusFirstInvalidField } from '../../../utils/validationUtils.js';

export function LoginForm({ isSubmitting, onSubmit }) {
    const { tx } = useI18n();
    const formRef = useRef(null);
    const loginPassId = useId();
    const loginPassErrorId = `${loginPassId}-error`;
    const [loginUsername, setLoginUsername] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});

    const clearFieldError = (field) => {
        if (!fieldErrors[field]) return;
        setFieldErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        const nextErrors = {};
        const trimmedUsername = loginUsername.trim();
        if (!trimmedUsername) {
            nextErrors.username = tx(
                'Vui lòng nhập tên đăng nhập, email hoặc số CCCD.',
                'Please enter your username, email, or ID number.'
            );
        } else if (trimmedUsername.length > 150) {
            nextErrors.username = tx(
                'Tên đăng nhập tối đa 150 ký tự.',
                'Username must not exceed 150 characters.'
            );
        }
        if (!loginPassword || !loginPassword.trim()) {
            nextErrors.password = tx('Vui lòng nhập mật khẩu.', 'Please enter your password.');
        } else if (loginPassword.length > 128) {
            nextErrors.password = tx(
                'Mật khẩu tối đa 128 ký tự.',
                'Password must not exceed 128 characters.'
            );
        }
        if (Object.keys(nextErrors).length > 0) {
            setFieldErrors(nextErrors);
            focusFirstInvalidField(formRef.current);
            return;
        }
        setFieldErrors({});
        onSubmit?.({
            username: trimmedUsername,
            password: loginPassword,
        });
    };

    return (
        <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
            <FormField
                label={tx('Tên đăng nhập, Email hoặc Số CCCD', 'Username, Email, or ID Number')}
                required
                error={fieldErrors.username}
                inputProps={{
                    type: 'text',
                    maxLength: 150,
                    placeholder: tx(
                        'Nhập tên đăng nhập, email hoặc số CCCD',
                        'Enter username, email, or ID number'
                    ),
                    autoComplete: 'username',
                    value: loginUsername,
                    onChange: (e) => {
                        setLoginUsername(e.target.value);
                        clearFieldError('username');
                    },
                    'data-autofocus': true,
                }}
            />

            <FormField id={loginPassId} label={tx('Mật khẩu', 'Password')} required error={fieldErrors.password}>
                <div className="relative">
                    <FormInput
                        id={loginPassId}
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        maxLength={128}
                        error={Boolean(fieldErrors.password)}
                        aria-invalid={fieldErrors.password ? 'true' : 'false'}
                        aria-describedby={fieldErrors.password ? loginPassErrorId : undefined}
                        autoComplete="current-password"
                        placeholder={tx('Nhập mật khẩu', 'Enter password')}
                        value={loginPassword}
                        onChange={(e) => {
                            setLoginPassword(e.target.value);
                            clearFieldError('password');
                        }}
                        className="pr-11"
                    />
                    <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={
                            showLoginPassword
                                ? tx('Ẩn mật khẩu', 'Hide password')
                                : tx('Hiện mật khẩu', 'Show password')
                        }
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
                    {tx('Đăng nhập vào hệ thống', 'Sign in')}
                </Button>
            </div>
        </form>
    );
}
