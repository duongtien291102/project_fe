import React, { useId, useState } from 'react';
import { Plus, ShieldCheck } from '@phosphor-icons/react';
import { normalizeRoleId } from '../../models/UserModel.js';
import { LIMITS, sanitizeText, validateRoleForm } from '../../utils/validators.js';
import { focusFirstInvalid } from '../../utils/useFormErrors.js';
import {
    Button,
    FormField,
    FormInput,
    FormTextarea,
    ModalShell,
} from '../../components/ui/index.js';

const PRESET_COLORS = [
    '#0F5132',
    '#0284C7',
    '#92400E',
    '#991B1B',
    '#52525B',
    '#1E3A5F',
];

export default function NewRoleModal({ isOpen = true, rolesConfig = [], onClose, onCreateRole }) {
    const formId = useId();
    const colorInputId = useId();
    const [name, setName] = useState('');
    const [id, setId] = useState('');
    const [color, setColor] = useState('#0F5132');
    const [desc, setDesc] = useState('');
    const [errors, setErrors] = useState({});

    const normalizedPreview = normalizeRoleId(id);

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
        const canonicalId = normalizeRoleId(id);
        const nextErrors = validateRoleForm({
            name: trimmedName,
            id,
            desc,
            color,
            normalize: normalizeRoleId,
            existingIds: rolesConfig.map((r) => r.id),
        });

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            focusFirstInvalid(formEl);
            return;
        }

        onCreateRole({
            id: canonicalId,
            name: trimmedName,
            badgeColor: color,
            description: sanitizeText(desc) || trimmedName,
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
                leftIcon={<Plus size={16} weight="bold" aria-hidden="true" />}
                className="w-full sm:w-auto"
            >
                Tạo vai trò
            </Button>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title="Tạo vai trò RBAC mới"
            subtitle="PHÂN QUYỀN HỆ THỐNG · KHỞI TẠO VAI TRÒ"
            footer={footer}
        >
            <form
                id={formId}
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
            >
                <FormField
                    label="Tên vai trò (chức danh)"
                    required
                    error={errors.name}
                >
                    <FormInput
                        type="text"
                        data-autofocus="true"
                        placeholder="VD: Quản lý F&B Nhà hàng"
                        maxLength={LIMITS.ROLE_NAME_MAX}
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            clearError('name');
                        }}
                    />
                </FormField>

                <FormField
                    label="Mã vai trò (ID không dấu)"
                    required
                    mono
                    error={errors.id}
                    helperText={
                        normalizedPreview
                            ? `Mã chuẩn hóa: ${normalizedPreview}`
                            : 'Tự chuẩn hóa thành ROLE_* (chỉ gồm chữ không dấu, số, gạch dưới).'
                    }
                >
                    <FormInput
                        type="text"
                        mono
                        placeholder="VD: CONCIERGE hoặc fnb_manager"
                        maxLength={LIMITS.ROLE_CODE_MAX}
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
                        Màu nhận diện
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
                                        aria-label={`Chọn màu ${preset}`}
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

                <FormField
                    label="Mô tả nhiệm vụ"
                    error={errors.desc}
                    helperText={`${desc.length}/${LIMITS.ROLE_DESC_MAX} ký tự`}
                >
                    <FormTextarea
                        rows={2}
                        maxLength={LIMITS.ROLE_DESC_MAX}
                        placeholder="Mô tả ngắn gọn phạm vi trách nhiệm của vai trò..."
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
                        <span className="font-mono text-mono-xs uppercase">Xem trước nhãn</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-hairline font-label text-[12px] font-medium text-on-surface max-w-[230px]">
                        <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                        />
                        <span className="truncate">{name.trim() || 'Vai trò mới'}</span>
                        <span className="font-mono text-[11px] text-on-surface-subtle shrink-0">
                            {normalizedPreview || 'ROLE_NEW'}
                        </span>
                    </span>
                </div>
            </form>
        </ModalShell>
    );
}
