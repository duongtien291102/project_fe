import { tr } from '../../../i18n/localeStore.js';
import {
    ROOM_ID_REGEX,
    MAX_ROOM_PRICE_VND,
    MAX_GUESTS,
    validateVndAmount,
} from '../../../utils/validationUtils.js';

export const ROOM_TIERS = [
    { value: 'Standard', label: 'Standard Deluxe' },
    { value: 'Superior', label: 'Superior Ocean' },
    { value: 'Suite', label: 'Executive Suite' },
    { value: 'Villa', label: 'Presidential Villa' },
];

const VALID_ROOM_TYPE_VALUES = new Set(ROOM_TIERS.map((t) => t.value));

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
    type,
    name,
    price,
    maxGuests,
    beds = '',
    view = '',
    size = '',
    img,
    imgLoadError = false,
    existingRooms,
    isEdit,
}) {
    const errors = {};
    const trimmedNum = String(num ?? '').trim();
    const trimmedName = String(name ?? '').trim();
    const trimmedImg = String(img ?? '').trim();
    const trimmedBeds = String(beds ?? '').trim();
    const trimmedView = String(view ?? '').trim();
    const trimmedSize = String(size ?? '').trim();
    const priceStr = String(price ?? '').trim();
    const parsedPrice = /^\d+$/.test(priceStr) ? Number(priceStr) : Number.NaN;
    const maxGuestsStr = String(maxGuests ?? '').trim();
    const parsedMaxGuests = /^\d+$/.test(maxGuestsStr) ? Number(maxGuestsStr) : Number.NaN;

    if (!trimmedNum) {
        errors.num = tr('Vui lòng nhập số phòng.', 'Please enter a room number.');
    } else if (!ROOM_ID_REGEX.test(trimmedNum)) {
        errors.num = tr(
            'Mã phòng từ 1–64 ký tự, chỉ gồm chữ không dấu, số, _ hoặc -.',
            'Room code must be 1–64 characters using ASCII letters, digits, _ or -.'
        );
    } else if (isDuplicateRoomId(trimmedNum, existingRooms, isEdit)) {
        errors.num = tr(
            'Phòng số {num} đã tồn tại trong hệ thống. Vui lòng nhập số phòng khác.',
            'Room {num} already exists. Please choose another room number.',
            { num: trimmedNum }
        );
    }
    if (type !== undefined && !VALID_ROOM_TYPE_VALUES.has(type)) {
        errors.type = tr('Hạng phòng không hợp lệ.', 'Invalid room type.');
    }
    if (!trimmedName) {
        errors.name = tr('Vui lòng nhập tên phòng hiển thị.', 'Please enter a display name for the room.');
    } else if (trimmedName.length < 2 || trimmedName.length > 150) {
        errors.name = tr('Tên phòng phải từ 2 đến 150 ký tự.', 'Room name must be between 2 and 150 characters.');
    }
    const priceErr = validateVndAmount(priceStr, {
        required: true,
        min: 1,
        max: MAX_ROOM_PRICE_VND,
        labelVi: 'giá phòng',
        labelEn: 'room rate',
    });
    if (priceErr) {
        errors.price = priceErr;
    }
    if (
        !maxGuestsStr ||
        !Number.isInteger(parsedMaxGuests) ||
        parsedMaxGuests < 1 ||
        parsedMaxGuests > MAX_GUESTS
    ) {
        errors.maxGuests = tr(
            `Số khách tối đa phải là số nguyên từ 1 đến ${MAX_GUESTS}.`,
            `Max guests must be a whole number between 1 and ${MAX_GUESTS}.`
        );
    }
    if (trimmedSize.length > 64) {
        errors.size = tr('Diện tích phòng tối đa 64 ký tự.', 'Room size must be at most 64 characters.');
    }
    if (trimmedBeds.length > 150) {
        errors.beds = tr('Thông tin giường tối đa 150 ký tự.', 'Bed configuration must be at most 150 characters.');
    }
    if (trimmedView.length > 150) {
        errors.view = tr('Thông tin hướng nhìn tối đa 150 ký tự.', 'View description must be at most 150 characters.');
    }
    if (trimmedImg) {
        if (/^data:image\/(?:jpeg|jpg|png|webp);base64,/i.test(trimmedImg)) {
            if (trimmedImg.length > 3_000_000) {
                errors.img = tr('Ảnh phòng vượt quá dung lượng cho phép.', 'Room image exceeds the maximum size.');
            }
        } else if (trimmedImg.length > 2048) {
            errors.img = tr('URL ảnh tối đa 2048 ký tự.', 'Image URL must be at most 2048 characters.');
        } else {
            try {
                const url = new URL(trimmedImg);
                if (url.protocol !== 'http:' && url.protocol !== 'https:') {
                    errors.img = tr('URL ảnh phải bắt đầu bằng http:// hoặc https://.', 'Image URL must start with http:// or https://.');
                } else if (imgLoadError) {
                    errors.img = tr('Không thể tải ảnh từ URL này. Vui lòng kiểm tra lại liên kết.', 'Unable to load image from this URL. Please check the link.');
                }
            } catch {
                errors.img = tr('Đường dẫn ảnh không hợp lệ.', 'Invalid image URL.');
            }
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
