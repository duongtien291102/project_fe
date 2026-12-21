import React from 'react';
import {
    ArrowsClockwise,
    Camera,
    Trash,
    WarningCircle,
} from '@phosphor-icons/react';
import { useI18n } from '../../i18n/I18nContext.jsx';

export function CccdUploadSlot({
    id,
    label,
    previewSrc,
    error,
    icon: Icon = Camera,
    inputRef,
    onFileChange,
    onRemove,
}) {
    const { tx } = useI18n();
    const triggerSelect = () => {
        inputRef.current?.click();
    };

    const handleKeyDown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            triggerSelect();
        }
    };

    return (
        <div className="flex flex-col gap-1.5">
            <input
                ref={inputRef}
                id={id}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={onFileChange}
            />

            {previewSrc ? (
                <div className="border border-hairline bg-surface rounded-control p-2.5 flex flex-col gap-2.5">
                    <div className="relative overflow-hidden rounded-[8px] border border-hairline bg-surface-recessed">
                        <img
                            src={previewSrc}
                            alt={label}
                            className="w-full h-36 object-cover block"
                        />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-[12px] leading-[16px] text-on-surface truncate">
                            {label}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={triggerSelect}
                                className="min-h-[32px] px-2.5 rounded-[8px] border border-hairline bg-surface hover:bg-surface-recessed text-on-surface font-label text-[12px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <ArrowsClockwise size={14} weight="regular" aria-hidden="true" />
                                <span>{tx('Đổi ảnh', 'Replace')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={onRemove}
                                aria-label={tx('Xóa {label}', 'Remove {label}', { label })}
                                className="min-h-[32px] px-2 rounded-[8px] border border-hairline bg-surface hover:bg-status-occupied-bg text-status-occupied-text font-label text-[12px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <Trash size={14} weight="regular" aria-hidden="true" />
                                <span>{tx('Xóa', 'Remove')}</span>
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div
                    role="button"
                    tabIndex={0}
                    onClick={triggerSelect}
                    onKeyDown={handleKeyDown}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={[
                        'border border-dashed rounded-control p-5 min-h-[156px] flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors duration-150',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                        error
                            ? 'border-status-occupied-dot bg-status-occupied-bg/30 hover:bg-status-occupied-bg/40'
                            : 'border-primary-border bg-primary-soft/40 hover:bg-primary-soft/75',
                    ].join(' ')}
                >
                    <Icon size={24} weight="regular" className="text-primary" aria-hidden="true" />
                    <span className="font-label text-label-md text-on-surface">{label}</span>
                    <span className="font-mono text-mono-xs text-on-surface-subtle">
                        JPG / PNG / WEBP &le; 2MB
                    </span>
                </div>
            )}

            {error && (
                <p
                    id={`${id}-error`}
                    role="alert"
                    className="font-body text-[13px] leading-[18px] text-status-occupied-text flex items-start gap-1.5"
                >
                    <WarningCircle
                        size={15}
                        weight="fill"
                        className="shrink-0 mt-[1.5px]"
                        aria-hidden="true"
                    />
                    <span>{error}</span>
                </p>
            )}
        </div>
    );
}

export default CccdUploadSlot;
