import React, { useId, useRef, useState } from 'react';
import { Plus, ShieldCheck } from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { HEX_COLOR_REGEX, focusFirstInvalidField } from '../../utils/validationUtils.js';
import {
    Button,
    FormField,
    FormInput,
    FormTextarea,
    ModalShell,
} from '../../components/ui/index.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

const PRESET_COLORS = [
    '#0F5132',
    '#0284C7',
    '#92400E',
    '#991B1B',
    '#52525B',
    '#1E3A5F',
];

export default function NewRoleModal({ isOpen = true, rolesConfig = [], onClose, onCreateRole }) {
    const { tx } = useI18n();
    const formId = useId();
    const formRef = useRef(null);
    const colorInputId = useId();
    const [name, setName] = useState('');
    const [id, setId] = useState('');
    const [color, setColor] = useState('#0F5132');
    const [desc, setDesc] = useState('');
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isSubmittingRef = useRef(false);

    const normalizedPreview = /^ROLE_?$/i.test(id.trim()) ? '' : normalizeRoleId(id);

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
        const rawId = id.trim();
        const strippedRawId = rawId.replace(/^ROLE_/i, '');
        const canonicalId = normalizedPreview;

        if (!trimmedName) {
            nextErrors.name = tx('Vui lòng nhập tên vai trò chức danh.', 'Please enter a role title.');
        } else if (trimmedName.length < 2 || trimmedName.length > 100) {
            nextErrors.name = tx('Tên vai trò phải từ 2 đến 100 ký tự.', 'Role name must be between 2 and 100 characters.');
        }
        if (!rawId || !strippedRawId) {
            nextErrors.id = tx('Vui lòng nhập mã vai trò hợp lệ (VD: CONCIERGE).', 'Please enter a valid role code (e.g. CONCIERGE).');
        } else if (!/^[A-Za-z0-9_]+$/.test(rawId)) {
            nextErrors.id = tx(
                'Mã vai trò chỉ chấp nhận chữ cái không dấu, chữ số và dấu gạch dưới (_).',
                'Role code may only contain ASCII letters, digits, and underscores (_).'
            );
        } else if (!canonicalId || canonicalId.length > 64) {
            nextErrors.id = tx('Mã vai trò tối đa 64 ký tự.', 'Role code must be at most 64 characters.');
        } else if (rolesConfig.some((r) => normalizeRoleId(r?.id) === canonicalId)) {
            nextErrors.id = tx('Mã vai trò này đã tồn tại trong hệ thống.', 'This role code already exists.');
        }
        if (!HEX_COLOR_REGEX.test(color)) {
            nextErrors.color = tx('Mã màu phải theo định dạng HEX (#RRGGBB).', 'Color must be a valid HEX code (#RRGGBB).');
        }
        if (desc.trim().length > 500) {
            nextErrors.desc = tx('Mô tả nhiệm vụ tối đa 500 ký tự.', 'Description must be at most 500 characters.');
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            focusFirstInvalidField(formRef.current);
            return;
        }

        isSubmittingRef.current = true;
        setIsSubmitting(true);
        try {
            await onCreateRole({
                id: canonicalId,
                name: trimmedName,
                badgeColor: color,
                description: desc.trim() || trimmedName,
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
                leftIcon={<Plus size={16} weight="bold" aria-hidden="true" />}
                className="w-full sm:w-auto"
            >
                {tx('Tạo vai trò', 'Create role')}
            </Button>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            closeOnBackdrop={!isSubmitting}
            closeOnEsc={!isSubmitting}
            size="md"
            title={tx('Tạo vai trò mới', 'Create New Role')}
            subtitle={tx('PHÂN QUYỀN HỆ THỐNG · KHỞI TẠO VAI TRÒ', 'ACCESS CONTROL · DEFINE ROLE')}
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
                    label={tx('Tên vai trò (chức danh)', 'Role name (title)')}
                    required
                    error={errors.name}
                >
                    <FormInput
                        type="text"
                        maxLength={100}
                        data-autofocus="true"
                        placeholder={tx('VD: Quản lý F&B Nhà hàng', 'e.g. F&B Manager')}
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            clearError('name');
                        }}
                    />
                </FormField>

                <FormField
                    label={tx('Mã vai trò (ID không dấu)', 'Role code (ASCII ID)')}
                    required
                    mono
                    error={errors.id}
                    helperText={
                        normalizedPreview
                            ? tx('Mã chuẩn hóa: {code}', 'Normalized code: {code}', { code: normalizedPreview })
                            : tx('Tự chuẩn hóa thành ROLE_* (chỉ gồm chữ không dấu, số, gạch dưới).', 'Automatically formatted as ROLE_* (ASCII letters, numbers, underscores).')
                    }
                >
                    <FormInput
                        type="text"
                        mono
                        maxLength={59}
                        placeholder={tx('VD: CONCIERGE hoặc fnb_manager', 'e.g. CONCIERGE or fnb_manager')}
                        value={id}
                        onChange={(e) => {
                            setId(e.target.value);
                            clearError('id');
                        }}
                    />
                </FormField>

                <div className="flex flex-col gap-2">
                    <label
                        htmlFor={colorInputId}
                        className="font-label text-label-md text-on-surface-muted"
                    >
                        {tx('Màu nhận diện', 'Badge color')}
                    </label>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-1.5">
                            {PRESET_COLORS.map((preset) => {
                                const isSelected = color.toUpperCase() === preset.toUpperCase();
                                return (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => setColor(preset)}
                                        aria-label={tx('Chọn màu {color}', 'Select color {color}', { color: preset })}
                                        aria-pressed={isSelected}
                                        className={[
                                            'w-8 h-8 rounded-control border transition-transform duration-150 cursor-pointer',
                                            isSelected
                                                ? 'border-on-surface ring-2 ring-primary ring-offset-1 scale-105'
                                                : 'border-hairline hover:scale-105',
                                        ].join(' ')}
                                        style={{ backgroundColor: preset }}
                                    />
                                );
                            })}
                        </div>

                        <label
                            htmlFor={colorInputId}
                            className="inline-flex items-center gap-2 min-h-[38px] px-2.5 rounded-control border border-hairline bg-surface cursor-pointer hover:bg-surface-recessed transition-colors"
                        >
                            <input
                                id={colorInputId}
                                type="color"
                                value={color}
                                onChange={(e) => setColor(e.target.value)}
                                className="w-6 h-6 rounded border-0 bg-transparent p-0 cursor-pointer"
                            />
                            <span className="font-mono text-mono-xs uppercase text-on-surface tabular-nums">
                                {color}
                            </span>
                        </label>
                    </div>
                </div>

                <FormField label={tx('Mô tả nhiệm vụ', 'Description')} error={errors.desc}>
                    <FormTextarea
                        rows={2}
                        maxLength={500}
                        placeholder={tx('Mô tả ngắn gọn phạm vi trách nhiệm của vai trò...', 'Briefly describe this role\'s responsibilities...')}
                        value={desc}
                        onChange={(e) => {
                            setDesc(e.target.value);
                            clearError('desc');
                        }}
                    />
                </FormField>

                <div className="rounded-control border border-hairline bg-canvas p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-on-surface-subtle">
                        <ShieldCheck size={16} weight="regular" aria-hidden="true" />
                        <span className="font-mono text-mono-xs uppercase">{tx('Xem trước nhãn', 'Badge preview')}</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-hairline font-label text-[12px] font-medium text-on-surface max-w-[230px]">
                        <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                        />
                        <span className="truncate">{name.trim() || tx('Vai trò mới', 'New role')}</span>
                        <span className="font-mono text-[11px] text-on-surface-subtle shrink-0">
                            {normalizedPreview || 'ROLE_NEW'}
                        </span>
                    </span>
                </div>
            </form>
        </ModalShell>
    );
}
