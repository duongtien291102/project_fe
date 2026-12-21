import { tr } from '../../../i18n/localeStore.js';

export const ROOM_TIERS = [
    { value: 'Standard', label: 'Standard Deluxe' },
    { value: 'Superior', label: 'Superior Ocean' },
    { value: 'Suite', label: 'Executive Suite' },
    { value: 'Villa', label: 'Presidential Villa' },
];

export function isDuplicateRoomId(rawNum, existingRooms, isEdit) {
    if (isEdit) return false;
    const normalized = String(rawNum || '').trim().toLowerCase();
    if (!normalized) return false;
    return existingRooms.some(
        (r) => String(r?.id || '').trim().toLowerCase() === normalized
    );
}

export function validateNewRoomForm({
    num,
    name,
    price,
    maxGuests,
    img,
    existingRooms,
    isEdit,
}) {
    const errors = {};
    const trimmedNum = num.trim();
    const trimmedName = name.trim();
    const trimmedImg = img.trim();
    const parsedPrice = parseInt(price, 10);
    const parsedMaxGuests = Number(maxGuests);

    if (!trimmedNum) {
        errors.num = tr('Vui lòng nhập số phòng.', 'Please enter a room number.');
    } else if (isDuplicateRoomId(trimmedNum, existingRooms, isEdit)) {
        errors.num = tr(
            'Phòng số {num} đã tồn tại trong hệ thống. Vui lòng nhập số phòng khác.',
            'Room {num} already exists. Please choose another room number.',
            { num: trimmedNum }
        );
    }
    if (!trimmedName) {
        errors.name = tr('Vui lòng nhập tên phòng hiển thị.', 'Please enter a display name for the room.');
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        errors.price = tr('Vui lòng nhập giá phòng hợp lệ lớn hơn 0.', 'Please enter a valid room rate greater than 0.');
    }
    if (
        maxGuests === '' ||
        !Number.isInteger(parsedMaxGuests) ||
        parsedMaxGuests < 1
    ) {
        errors.maxGuests = tr('Số khách tối đa phải là số nguyên từ 1 trở lên.', 'Max guests must be a whole number of at least 1.');
    }
    if (trimmedImg) {
        try {
            const url = new URL(trimmedImg);
            if (url.protocol !== 'http:' && url.protocol !== 'https:') {
                errors.img = tr('URL ảnh phải bắt đầu bằng http:// hoặc https://.', 'Image URL must start with http:// or https://.');
            }
        } catch {
            errors.img = tr('Đường dẫn ảnh không hợp lệ.', 'Invalid image URL.');
        }
    }

    return {
        errors,
        normalized: {
            trimmedNum,
            trimmedName,
            trimmedImg,
            parsedPrice,
            parsedMaxGuests,
        },
    };
}

export function buildRoomPayload({
    normalized,
    type,
    beds,
    view,
    size,
    isEdit,
    roomToEdit,
}) {
    return {
        id: normalized.trimmedNum,
        name: normalized.trimmedName,
        type,
        price: normalized.parsedPrice,
        maxGuests: normalized.parsedMaxGuests,
        beds: beds.trim(),
        view: view.trim(),
        size: size.trim(),
        image: normalized.trimmedImg,
        ...(isEdit
            ? {
                  status: roomToEdit.status,
                  currentGuest: roomToEdit.currentGuest ?? null,
              }
            : {}),
    };
}
