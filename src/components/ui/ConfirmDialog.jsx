import React from 'react';
import { Info, Warning, WarningCircle } from '@phosphor-icons/react';
import ModalShell from './ModalShell.jsx';
import Button from './Button.jsx';

const TONE_CONFIG = {
    danger: {
        Icon: WarningCircle,
        squircleClass: 'bg-status-occupied-bg text-status-occupied-text',
        confirmVariant: 'danger-solid',
    },
    warning: {
        Icon: Warning,
        squircleClass: 'bg-status-pending-bg text-status-pending-text',
        confirmVariant: 'primary',
    },
    primary: {
        Icon: Info,
        squircleClass: 'bg-primary-soft text-primary',
        confirmVariant: 'primary',
    },
};

export function ConfirmDialog({
    isOpen,
    onClose,
    onCancel,
    onConfirm,
    title = 'Xác nhận thao tác',
    description,
    confirmLabel = 'Xác nhận',
    cancelLabel = 'Hủy bỏ',
    tone = 'danger',
    isLoading = false,
}) {
    const config = TONE_CONFIG[tone] || TONE_CONFIG.danger;
    const { Icon, squircleClass, confirmVariant } = config;

    const handleCancel = () => {
        if (isLoading) return;
        if (onCancel) {
            onCancel();
        } else {
            onClose?.();
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={handleCancel}
            size="sm"
            hideCloseButton
            closeOnBackdrop={!isLoading}
            closeOnEsc={!isLoading}
            aria-label={title}
            footer={
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                    <Button
                        variant="secondary"
                        size="md"
                        onClick={handleCancel}
                        disabled={isLoading}
                        data-autofocus={tone === 'danger' ? 'true' : undefined}
                    >
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={confirmVariant}
                        size="md"
                        loading={isLoading}
                        onClick={onConfirm}
                    >
                        {confirmLabel}
                    </Button>
                </div>
            }
        >
            <div className="flex items-start gap-4">
                <div
                    className={`w-11 h-11 rounded-control flex items-center justify-center shrink-0 ${squircleClass}`}
                >
                    <Icon size={22} weight="fill" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                    <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface text-balance">
                        {title}
                    </h2>
                    {description && (
                        <p className="font-body text-body-sm text-on-surface-muted mt-1.5 text-pretty">
                            {description}
                        </p>
                    )}
                </div>
            </div>
        </ModalShell>
    );
}

export default ConfirmDialog;
