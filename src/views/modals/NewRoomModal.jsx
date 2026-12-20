import React, { useEffect, useId, useState } from 'react';
import { FloppyDisk, Image as ImageIcon, Plus, WarningCircle } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';

const ROOM_TIERS = [
    { value: 'Standard', label: 'Standard Deluxe' },
    { value: 'Superior', label: 'Superior Ocean' },
    { value: 'Suite', label: 'Executive Suite' },
    { value: 'Villa', label: 'Presidential Villa' },
];

export default function NewRoomModal({
    isOpen = true,
    roomToEdit = null,
    existingRooms = [],
    onClose,
    onCreateRoom,
    onUpdateRoom,
}) {
    const formId = useId();
    const isEdit = Boolean(roomToEdit);

    const [num, setNum] = useState(roomToEdit?.id || '');
    const [type, setType] = useState(roomToEdit?.type || 'Standard');
    const [name, setName] = useState(roomToEdit?.name || '');
    const [price, setPrice] = useState(
        roomToEdit?.price != null ? String(roomToEdit.price) : ''
    );
    const [maxGuests, setMaxGuests] = useState(
        roomToEdit?.maxGuests != null ? String(roomToEdit.maxGuests) : '2'
    );
    const [beds, setBeds] = useState(roomToEdit?.beds || '');
    const [view, setView] = useState(roomToEdit?.view || '');
    const [size, setSize] = useState(roomToEdit?.size || '');
    const [img, setImg] = useState(roomToEdit?.image || '');
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [imgLoadError, setImgLoadError] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setNum(roomToEdit?.id || '');
        setType(roomToEdit?.type || 'Standard');
        setName(roomToEdit?.name || '');
        setPrice(roomToEdit?.price != null ? String(roomToEdit.price) : '');
        setMaxGuests(roomToEdit?.maxGuests != null ? String(roomToEdit.maxGuests) : '2');
        setBeds(roomToEdit?.beds || '');
        setView(roomToEdit?.view || '');
        setSize(roomToEdit?.size || '');
        setImg(roomToEdit?.image || '');
        setErrors({});
        setSubmitError('');
        setIsSubmitting(false);
        setImgLoadError(false);
    }, [isOpen, roomToEdit?.id]);

    const parsedPrice = parseInt(price, 10);
    const trimmedImg = img.trim();
    const showPreview =
        /^https?:\/\//i.test(trimmedImg) && !imgLoadError;

    const isDuplicateRoomId = (rawNum) => {
        if (isEdit) return false;
        const normalized = String(rawNum || '').trim().toLowerCase();
        if (!normalized) return false;
        return existingRooms.some(
            (r) => String(r?.id || '').trim().toLowerCase() === normalized
        );
    };

    const clearError = (field) => {
        if (submitError) setSubmitError('');
        if (!errors[field]) return;
        setErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const handleRoomNumBlur = () => {
        const trimmedNum = num.trim();
        if (!isEdit && trimmedNum && isDuplicateRoomId(trimmedNum)) {
            setErrors((prev) => ({
                ...prev,
                num: `Phòng số ${trimmedNum} đã tồn tại trong hệ thống. Vui lòng nhập số phòng khác.`,
            }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        const nextErrors = {};
        const trimmedNum = num.trim();
        const trimmedName = name.trim();
        const parsedMaxGuests = Number(maxGuests);

        if (!trimmedNum) {
            nextErrors.num = 'Vui lòng nhập số phòng.';
        } else if (isDuplicateRoomId(trimmedNum)) {
            nextErrors.num = `Phòng số ${trimmedNum} đã tồn tại trong hệ thống. Vui lòng nhập số phòng khác.`;
        }
        if (!trimmedName) {
            nextErrors.name = 'Vui lòng nhập tên phòng hiển thị.';
        }
        if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
            nextErrors.price = 'Vui lòng nhập giá phòng hợp lệ lớn hơn 0.';
        }
        if (
            maxGuests === '' ||
            !Number.isInteger(parsedMaxGuests) ||
            parsedMaxGuests < 1
        ) {
            nextErrors.maxGuests = 'Số khách tối đa phải là số nguyên từ 1 trở lên.';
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

        setSubmitError('');
        setIsSubmitting(true);
        const payload = {
            id: trimmedNum,
            name: trimmedName,
            type,
            price: parsedPrice,
            maxGuests: parsedMaxGuests,
            beds: beds.trim(),
            view: view.trim(),
            size: size.trim(),
            image: trimmedImg,
            ...(isEdit
                ? {
                      status: roomToEdit.status,
                      currentGuest: roomToEdit.currentGuest ?? null,
                  }
                : {}),
        };

        try {
            const handler = isEdit ? onUpdateRoom : onCreateRoom;
            const res = await handler?.(payload);
            if (res && res.ok === false) {
                const msg = res.message || (isEdit ? 'Không thể cập nhật thông tin phòng.' : 'Không thể tạo phòng mới.');
                if (/tồn tại|trùng/i.test(msg)) {
                    setErrors((prev) => ({
                        ...prev,
                        num: msg,
                    }));
                } else {
                    setSubmitError(msg);
                }
            }
        } finally {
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
                Hủy
            </Button>
            <Button
                type="submit"
                form={formId}
                variant="primary"
                size="md"
                loading={isSubmitting}
                leftIcon={
                    isEdit ? (
                        <FloppyDisk size={16} weight="bold" aria-hidden="true" />
                    ) : (
                        <Plus size={16} weight="bold" aria-hidden="true" />
                    )
                }
                className="w-full sm:w-auto"
            >
                {isEdit ? 'Lưu thay đổi' : 'Thêm phòng vào hệ thống'}
            </Button>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={isEdit ? `Chỉnh sửa phòng ${roomToEdit.id}` : 'Thêm phòng khách sạn mới'}
            subtitle={
                isEdit
                    ? 'DANH MỤC PHÒNG · CẬP NHẬT THÔNG TIN PHÒNG'
                    : 'DANH MỤC PHÒNG · KHỞI TẠO PHÒNG MỚI'
            }
            headerBadge={
                isEdit && roomToEdit?.status ? (
                    <StatusPill status={roomToEdit.status} size="sm" />
                ) : null
            }
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={footer}
        >
            <form
                id={formId}
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
            >
                {submitError && (
                    <div
                        role="alert"
                        className="bg-status-occupied-bg border border-status-occupied-dot/35 rounded-control p-3 flex items-start gap-2 text-[13px] text-status-occupied-text"
                    >
                        <WarningCircle
                            size={18}
                            weight="fill"
                            className="shrink-0 mt-0.5 text-status-occupied-dot"
                            aria-hidden="true"
                        />
                        <span>{submitError}</span>
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label="Số phòng"
                        required
                        mono
                        error={errors.num}
                        helperText={
                            isEdit ? 'Mã số phòng không thể thay đổi khi chỉnh sửa.' : undefined
                        }
                    >
                        <FormInput
                            type="text"
                            mono
                            disabled={isEdit}
                            data-autofocus={!isEdit ? 'true' : undefined}
                            placeholder="VD: 501"
                            value={num}
                            onBlur={handleRoomNumBlur}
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
                            data-autofocus={isEdit ? 'true' : undefined}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                        label="Số khách tối đa"
                        required
                        mono
                        error={errors.maxGuests}
                    >
                        <FormInput
                            type="number"
                            mono
                            min="1"
                            step="1"
                            placeholder="VD: 2"
                            value={maxGuests}
                            onChange={(e) => {
                                setMaxGuests(e.target.value);
                                clearError('maxGuests');
                            }}
                        />
                    </FormField>

                    <FormField label="Diện tích phòng">
                        <FormInput
                            type="text"
                            placeholder="VD: 45 m²"
                            value={size}
                            onChange={(e) => setSize(e.target.value)}
                        />
                    </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Loại giường">
                        <FormInput
                            type="text"
                            placeholder="VD: 1 Giường King / 2 Giường Đơn"
                            value={beds}
                            onChange={(e) => setBeds(e.target.value)}
                        />
                    </FormField>

                    <FormField label="Hướng nhìn (View)">
                        <FormInput
                            type="text"
                            placeholder="VD: Hướng biển / Hướng thành phố"
                            value={view}
                            onChange={(e) => setView(e.target.value)}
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
