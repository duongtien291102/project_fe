import React, { useId, useState } from 'react';
import { Image as ImageIcon, Plus } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
} from '../../components/ui/index.js';

const ROOM_TIERS = [
    { value: 'Standard', label: 'Standard Deluxe' },
    { value: 'Superior', label: 'Superior Ocean' },
    { value: 'Suite', label: 'Executive Suite' },
    { value: 'Villa', label: 'Presidential Villa' },
];

export default function NewRoomModal({ isOpen = true, onClose, onCreateRoom }) {
    const formId = useId();
    const [num, setNum] = useState('');
    const [type, setType] = useState('Standard');
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [img, setImg] = useState('');
    const [errors, setErrors] = useState({});
    const [imgLoadError, setImgLoadError] = useState(false);

    const parsedPrice = parseInt(price, 10);
    const trimmedImg = img.trim();
    const showPreview =
        /^https?:\/\//i.test(trimmedImg) && !imgLoadError;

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
        const nextErrors = {};

        if (!num.trim()) {
            nextErrors.num = 'Vui lòng nhập số phòng.';
        }
        if (!name.trim()) {
            nextErrors.name = 'Vui lòng nhập tên phòng hiển thị.';
        }
        if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
            nextErrors.price = 'Vui lòng nhập giá phòng hợp lệ lớn hơn 0.';
        }
        if (trimmedImg) {
            try {
                const url = new URL(trimmedImg);
                if (url.protocol !== 'http:' && url.protocol !== 'https:') {
                    nextErrors.img = 'URL ảnh phải bắt đầu bằng http:// hoặc https://.';
                }
            } catch {
                nextErrors.img = 'Đường dẫn ảnh không hợp lệ.';
            }
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        onCreateRoom({
            id: num.trim(),
            name: name.trim(),
            type,
            price: parsedPrice,
            image: trimmedImg,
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
                Thêm phòng vào hệ thống
            </Button>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title="Thêm phòng khách sạn mới"
            subtitle="DANH MỤC PHÒNG · KHỞI TẠO PHÒNG MỚI"
            footer={footer}
        >
            <form
                id={formId}
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label="Số phòng"
                        required
                        mono
                        error={errors.num}
                    >
                        <FormInput
                            type="text"
                            mono
                            data-autofocus="true"
                            placeholder="VD: 501"
                            value={num}
                            onChange={(e) => {
                                setNum(e.target.value);
                                clearError('num');
                            }}
                        />
                    </FormField>

                    <FormField label="Hạng phòng" required>
                        <FormSelect
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                        >
                            {ROOM_TIERS.map((tier) => (
                                <option key={tier.value} value={tier.value}>
                                    {tier.label}
                                </option>
                            ))}
                        </FormSelect>
                    </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label="Tên phòng hiển thị"
                        required
                        error={errors.name}
                    >
                        <FormInput
                            type="text"
                            placeholder="VD: Horizon Sunset Suite"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                clearError('name');
                            }}
                        />
                    </FormField>

                    <FormField
                        label="Giá mỗi đêm (VNĐ)"
                        required
                        mono
                        error={errors.price}
                        helperText={
                            Number.isFinite(parsedPrice) && parsedPrice > 0
                                ? `Hiển thị: ${formatVND(parsedPrice)} / đêm`
                                : undefined
                        }
                    >
                        <FormInput
                            type="number"
                            mono
                            min="0"
                            step="50000"
                            placeholder="VD: 2500000"
                            value={price}
                            onChange={(e) => {
                                setPrice(e.target.value);
                                clearError('price');
                            }}
                        />
                    </FormField>
                </div>

                <FormField
                    label="URL ảnh"
                    error={errors.img}
                    helperText="Không bắt buộc. Để trống nếu chưa có ảnh đại diện phòng."
                >
                    <FormInput
                        type="url"
                        placeholder="https://..."
                        value={img}
                        onChange={(e) => {
                            setImg(e.target.value);
                            setImgLoadError(false);
                            clearError('img');
                        }}
                    />
                </FormField>

                {showPreview && (
                    <div className="border border-hairline rounded-control p-3 bg-canvas flex flex-col gap-2">
                        <div className="flex items-center gap-1.5 font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                            <ImageIcon size={14} weight="regular" aria-hidden="true" />
                            <span>Xem trước ảnh phòng</span>
                        </div>
                        <div className="aspect-[16/9] w-full rounded-control overflow-hidden border border-hairline bg-surface">
                            <img
                                src={trimmedImg}
                                alt={name.trim() || 'Xem trước ảnh phòng'}
                                onError={() => setImgLoadError(true)}
                                className="w-full h-full object-cover"
                            />
                        </div>
                    </div>
                )}
            </form>
        </ModalShell>
    );
}
