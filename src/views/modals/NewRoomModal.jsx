import React, { useEffect, useId, useRef, useState } from 'react';
import { FloppyDisk, Image as ImageIcon, Plus, WarningCircle } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { focusFirstInvalidField, MAX_GUESTS, MAX_ROOM_PRICE_VND } from '../../utils/validationUtils.js';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';
import {
    ROOM_TIERS,
    buildRoomPayload,
    isDuplicateRoomId,
    validateNewRoomForm,
} from './new-room/newRoomValidation.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function NewRoomModal({
    isOpen = true,
    roomToEdit = null,
    existingRooms = [],
    onClose,
    onCreateRoom,
    onUpdateRoom,
}) {
    const { tx } = useI18n();
    const formId = useId();
    const formRef = useRef(null);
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

    const parsedPrice = /^\d+$/.test(String(price || '').trim()) ? Number(String(price).trim()) : Number.NaN;
    const trimmedImg = img.trim();
    const showPreview = /^https?:\/\//i.test(trimmedImg) && !imgLoadError;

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
        if (!isEdit && trimmedNum && isDuplicateRoomId(trimmedNum, existingRooms, isEdit)) {
            setErrors((prev) => ({
                ...prev,
                num: tx(
                    'Phòng số {num} đã tồn tại trong hệ thống. Vui lòng nhập số phòng khác.',
                    'Room {num} already exists. Please choose another room number.',
                    { num: trimmedNum }
                ),
            }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        const { errors: nextErrors, normalized } = validateNewRoomForm({
            num,
            type,
            name,
            price,
            maxGuests,
            beds,
            view,
            size,
            img,
            imgLoadError,
            existingRooms,
            isEdit,
        });

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            focusFirstInvalidField(formRef.current);
            return;
        }

        setSubmitError('');
        setIsSubmitting(true);
        const payload = buildRoomPayload({
            normalized,
            type,
            beds,
            view,
            size,
            isEdit,
            roomToEdit,
        });

        try {
            const handler = isEdit ? onUpdateRoom : onCreateRoom;
            const res = await handler?.(payload);
            if (res && res.ok === false) {
                const msg =
                    res.message ||
                    (isEdit
                        ? tx('Không thể cập nhật thông tin phòng.', 'Unable to update room details.')
                        : tx('Không thể tạo phòng mới.', 'Unable to create new room.'));
                if (/tồn tại|trùng/i.test(msg)) {
                    setErrors((prev) => ({ ...prev, num: msg }));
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
                {tx('Hủy', 'Cancel')}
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
                {isEdit ? tx('Lưu thay đổi', 'Save changes') : tx('Thêm phòng vào hệ thống', 'Add room')}
            </Button>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={isEdit ? tx('Chỉnh sửa phòng {id}', 'Edit Room {id}', { id: roomToEdit.id }) : tx('Thêm phòng khách sạn mới', 'Add New Hotel Room')}
            subtitle={
                isEdit
                    ? tx('DANH MỤC PHÒNG · CẬP NHẬT THÔNG TIN PHÒNG', 'ROOM INVENTORY · UPDATE ROOM DETAILS')
                    : tx('DANH MỤC PHÒNG · KHỞI TẠO PHÒNG MỚI', 'ROOM INVENTORY · CREATE NEW ROOM')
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
                ref={formRef}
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
                        label={tx('Số phòng', 'Room number')}
                        required
                        mono
                        error={errors.num}
                        helperText={
                            isEdit ? tx('Mã số phòng không thể thay đổi khi chỉnh sửa.', 'Room number cannot be changed while editing.') : undefined
                        }
                    >
                        <FormInput
                            type="text"
                            mono
                            maxLength={64}
                            disabled={isEdit}
                            data-autofocus={!isEdit ? 'true' : undefined}
                            placeholder={tx('VD: 501', 'e.g. 501')}
                            value={num}
                            onBlur={handleRoomNumBlur}
                            onChange={(e) => {
                                setNum(e.target.value);
                                clearError('num');
                            }}
                        />
                    </FormField>

                    <FormField label={tx('Hạng phòng', 'Room type')} required>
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
                        label={tx('Tên phòng hiển thị', 'Display name')}
                        required
                        error={errors.name}
                    >
                        <FormInput
                            type="text"
                            maxLength={150}
                            data-autofocus={isEdit ? 'true' : undefined}
                            placeholder={tx('VD: Horizon Sunset Suite', 'e.g. Horizon Sunset Suite')}
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                clearError('name');
                            }}
                        />
                    </FormField>

                    <FormField
                        label={tx('Giá mỗi đêm (VNĐ)', 'Rate per night (VND)')}
                        required
                        mono
                        error={errors.price}
                        helperText={
                            Number.isFinite(parsedPrice) && parsedPrice > 0
                                ? tx('Hiển thị: {price} / đêm', 'Display: {price} / night', { price: formatVND(parsedPrice) })
                                : undefined
                        }
                    >
                        <FormInput
                            type="number"
                            mono
                            min="1"
                            max={MAX_ROOM_PRICE_VND}
                            step="50000"
                            placeholder={tx('VD: 2500000', 'e.g. 2500000')}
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
                        label={tx('Số khách tối đa', 'Max guests')}
                        required
                        mono
                        error={errors.maxGuests}
                    >
                        <FormInput
                            type="number"
                            mono
                            min="1"
                            max={MAX_GUESTS}
                            step="1"
                            placeholder={tx('VD: 2', 'e.g. 2')}
                            value={maxGuests}
                            onChange={(e) => {
                                setMaxGuests(e.target.value);
                                clearError('maxGuests');
                            }}
                        />
                    </FormField>

                    <FormField label={tx('Diện tích phòng', 'Room size')} error={errors.size}>
                        <FormInput
                            type="text"
                            maxLength={64}
                            placeholder={tx('VD: 45 m²', 'e.g. 45 m²')}
                            value={size}
                            onChange={(e) => {
                                setSize(e.target.value);
                                clearError('size');
                            }}
                        />
                    </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label={tx('Loại giường', 'Bed configuration')} error={errors.beds}>
                        <FormInput
                            type="text"
                            maxLength={150}
                            placeholder={tx('VD: 1 Giường King / 2 Giường Đơn', 'e.g. 1 King Bed / 2 Twin Beds')}
                            value={beds}
                            onChange={(e) => {
                                setBeds(e.target.value);
                                clearError('beds');
                            }}
                        />
                    </FormField>

                    <FormField label={tx('Hướng nhìn (View)', 'View')} error={errors.view}>
                        <FormInput
                            type="text"
                            maxLength={150}
                            placeholder={tx('VD: Hướng biển / Hướng thành phố', 'e.g. Ocean view / City view')}
                            value={view}
                            onChange={(e) => {
                                setView(e.target.value);
                                clearError('view');
                            }}
                        />
                    </FormField>
                </div>

                <FormField
                    label={tx('URL ảnh', 'Image URL')}
                    error={errors.img}
                    helperText={tx('Không bắt buộc. Để trống nếu chưa có ảnh đại diện phòng.', 'Optional. Leave blank if no cover photo is ready yet.')}
                >
                    <FormInput
                        type="url"
                        maxLength={2048}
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
                            <span>{tx('Xem trước ảnh phòng', 'Room image preview')}</span>
                        </div>
                        <div className="aspect-[16/9] w-full rounded-control overflow-hidden border border-hairline bg-surface">
                            <img
                                src={trimmedImg}
                                alt={name.trim() || tx('Xem trước ảnh phòng', 'Room image preview')}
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
