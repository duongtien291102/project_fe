import React, { useId, useState } from 'react';
import { Eye, EyeSlash, SignIn } from '@phosphor-icons/react';
import { Button, FormField, FormInput } from '../../../components/ui/index.js';

export function LoginForm({ isSubmitting, onSubmit }) {
    const loginPassId = useId();
    const [loginUsername, setLoginUsername] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [showLoginPassword, setShowLoginPassword] = useState(false);

    const handleSubmit = (event) => {
        event.preventDefault();
        onSubmit?.({
            username: loginUsername.trim(),
            password: loginPassword,
        });
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
    );
}
