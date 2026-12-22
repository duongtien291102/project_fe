/**
 * Xác thực định dạng, dung lượng ảnh CCCD và chuyển đổi sang DataURL.
 * Trả về kết quả có cấu trúc để hiển thị lỗi inline, không dùng hộp thoại trình duyệt.
 */

import { tr } from '../../i18n/localeStore.js';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_CCCD_FILE_BYTES = 2 * 1024 * 1024; // 2MB

/**
 * Kiểm tra tính hợp lệ của tệp ảnh CCCD trước khi đọc.
 * @param {File | null | undefined} file
 * @returns {{ ok: boolean, error: string | null }}
 */
function validateImageFile(file) {
    if (!file) {
        return { ok: false, error: tr('Chưa chọn tệp ảnh.', 'No image file selected.') };
    }
    if (file.size === 0) {
        return {
            ok: false,
            error: tr('Tệp ảnh rỗng hoặc bị lỗi. Vui lòng chọn tệp khác.', 'Image file is empty or corrupted. Please choose another file.'),
        };
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return {
            ok: false,
            error: tr('Định dạng ảnh không hợp lệ. Vui lòng chọn ảnh JPG, PNG hoặc WEBP.', 'Invalid image format. Please choose a JPG, PNG, or WEBP file.'),
        };
    }
    if (file.size === 0) {
        return { ok: false, error: 'Tệp ảnh trống hoặc bị lỗi. Vui lòng chọn ảnh khác.' };
    }
    if (file.size > MAX_CCCD_FILE_BYTES) {
        return {
            ok: false,
            error: tr('Dung lượng ảnh vượt quá 2MB. Vui lòng chọn ảnh nhẹ hơn.', 'Image exceeds 2MB. Please choose a smaller file.'),
        };
    }
    return { ok: true, error: null };
}

/**
 * Kiểm tra "magic bytes" của tệp để chắc chắn đó thật sự là ảnh JPG/PNG/WEBP,
 * không chỉ tin vào đuôi tệp hoặc file.type (có thể bị đổi tên giả mạo).
 * @param {File} file
 * @returns {Promise<boolean>}
 */
export async function hasValidImageSignature(file) {
    try {
        const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
        const startsWith = (bytes, offset = 0) => bytes.every((b, i) => head[offset + i] === b);
        const isJpeg = startsWith([0xff, 0xd8, 0xff]);
        const isPng = startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        const isWebp = startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8);
        return isJpeg || isPng || isWebp;
    } catch {
        // Trình duyệt không hỗ trợ đọc byte: bỏ qua bước này, vẫn còn kiểm tra type + dung lượng.
        return true;
    }
}

/**
 * Đọc tệp ảnh đã qua kiểm tra thành chuỗi DataURL.
 * @param {File | null | undefined} file
 * @returns {Promise<{ ok: boolean, dataUrl: string | null, error: string | null }>}
 */
function readValidatedImageFile(file) {
    const validation = validateImageFile(file);
    if (!validation.ok) {
        return Promise.resolve({
            ok: false,
            dataUrl: null,
            error: validation.error,
        });
    }

    return hasValidImageSignature(file).then((signatureOk) => {
        if (!signatureOk) {
            return {
                ok: false,
                dataUrl: null,
                error: 'Tệp không phải ảnh hợp lệ (nội dung không khớp định dạng JPG, PNG hoặc WEBP).',
            };
        }
        return readAsDataUrl(file);
    });
}

function readAsDataUrl(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            resolve({
                ok: true,
                dataUrl: String(ev?.target?.result || ''),
                error: null,
            });
        };
        reader.onerror = () => {
            resolve({
                ok: false,
                dataUrl: null,
                error: tr('Không thể đọc tệp ảnh. Vui lòng thử lại.', 'Unable to read image file. Please try again.'),
            });
        };
        reader.onabort = () => {
            resolve({
                ok: false,
                dataUrl: null,
                error: tr('Quá trình đọc tệp ảnh đã bị hủy.', 'Image reading was aborted.'),
            });
        };
        reader.readAsDataURL(file);
    });
}

/**
 * Xử lý sự kiện onChange của <input type="file"> và reset input để chọn lại được cùng tệp.
 * @param {import('react').ChangeEvent<HTMLInputElement>} event
 * @returns {Promise<{ ok: boolean, dataUrl: string | null, error: string | null, cancelled?: boolean }>}
 */
export async function handleImageInputChange(event) {
    const input = event?.target;
    const file = input?.files?.[0];
    if (input) {
        input.value = '';
    }
    if (!file) {
        return { ok: false, dataUrl: null, error: null, cancelled: true };
    }
    return readValidatedImageFile(file);
}
