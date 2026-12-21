import React, { useState } from 'react';
import { ModalShell } from '../../components/ui/index.js';
import { LoginForm } from './auth/LoginForm.jsx';
import { RegisterForm } from './auth/RegisterForm.jsx';

export default function AuthModal({
    isOpen = true,
    onClose,
    onLoginSuccess,
    onRegisterSuccess,
}) {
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
                    ? 'Đăng ký khách VIP & Định danh CCCD'
                    : 'Đăng nhập tài khoản'
            }
            subtitle={
                isRegister
                    ? 'Hoàn tất hồ sơ lưu trú trước khi đến để nhận chìa khóa ngay tại quầy'
                    : 'Dành cho khách hàng lưu trú và nhân sự vận hành'
            }
            headerBadge={
                isRegister ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-soft border border-primary-border text-primary font-mono text-mono-xs whitespace-nowrap">
                        CHUẨN LƯU TRÚ
                    </span>
                ) : null
            }
        >
            {/* Segmented Tab Control */}
            <div
                role="tablist"
                aria-label="Chế độ tài khoản"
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
                    Đăng nhập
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
                    <span className="sm:hidden">Đăng ký (CCCD)</span>
                    <span className="hidden sm:inline">Đăng ký khách mới (Kèm CCCD)</span>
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
