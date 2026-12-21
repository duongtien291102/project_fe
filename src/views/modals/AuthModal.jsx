import React, { useState } from 'react';
import { ModalShell } from '../../components/ui/index.js';
import { LoginForm } from './auth/LoginForm.jsx';
import { RegisterForm } from './auth/RegisterForm.jsx';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function AuthModal({
    isOpen = true,
    onClose,
    onLoginSuccess,
    onRegisterSuccess,
}) {
    const { tx } = useI18n();
    const [authTab, setAuthTab] = useState('login');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleLoginSubmit = async (payload) => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            await onLoginSuccess?.(payload);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRegisterSubmit = async (payload) => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            await onRegisterSuccess?.(payload);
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
                    ? tx('Đăng ký khách VIP & Định danh CCCD', 'Guest Registration & ID Verification')
                    : tx('Đăng nhập tài khoản', 'Sign in to your account')
            }
            subtitle={
                isRegister
                    ? tx(
                          'Hoàn tất hồ sơ lưu trú trước khi đến để nhận chìa khóa ngay tại quầy',
                          'Complete your stay profile in advance for express key collection'
                      )
                    : tx(
                          'Dành cho khách hàng lưu trú và nhân sự vận hành',
                          'For hotel guests and operations staff'
                      )
            }
            headerBadge={
                isRegister ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-soft border border-primary-border text-primary font-mono text-mono-xs whitespace-nowrap">
                        {tx('CHUẨN LƯU TRÚ', 'VERIFIED STAY')}
                    </span>
                ) : null
            }
        >
            {/* Segmented Tab Control */}
            <div
                role="tablist"
                aria-label={tx('Chế độ tài khoản', 'Account mode')}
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
                    {tx('Đăng nhập', 'Sign in')}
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
                    <span className="sm:hidden">{tx('Đăng ký (CCCD)', 'Register (ID)')}</span>
                    <span className="hidden sm:inline">{tx('Đăng ký khách mới (Kèm CCCD)', 'New Guest Registration (ID)')}</span>
                </button>
            </div>

            {authTab === 'login' ? (
                <LoginForm isSubmitting={isSubmitting} onSubmit={handleLoginSubmit} />
            ) : (
                <RegisterForm isSubmitting={isSubmitting} onSubmit={handleRegisterSubmit} />
            )}
        </ModalShell>
    );
}
