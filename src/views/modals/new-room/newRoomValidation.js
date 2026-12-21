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
        errors.num = 'Vui lòng nhập số phòng.';
    } else if (isDuplicateRoomId(trimmedNum, existingRooms, isEdit)) {
        errors.num = `Phòng số ${trimmedNum} đã tồn tại trong hệ thống. Vui lòng nhập số phòng khác.`;
    }
    if (!trimmedName) {
        errors.name = 'Vui lòng nhập tên phòng hiển thị.';
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        errors.price = 'Vui lòng nhập giá phòng hợp lệ lớn hơn 0.';
    }
    if (
        maxGuests === '' ||
        !Number.isInteger(parsedMaxGuests) ||
        parsedMaxGuests < 1
    ) {
        errors.maxGuests = 'Số khách tối đa phải là số nguyên từ 1 trở lên.';
    }
    if (trimmedImg) {
        try {
            const url = new URL(trimmedImg);
            if (url.protocol !== 'http:' && url.protocol !== 'https:') {
                errors.img = 'URL ảnh phải bắt đầu bằng http:// hoặc https://.';
            }
        } catch {
            errors.img = 'Đường dẫn ảnh không hợp lệ.';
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
