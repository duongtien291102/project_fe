/**
 * Sao chép chuỗi văn bản vào clipboard có fallback cho trình duyệt/môi trường hạn chế.
 */

function fallbackCopyText(text) {
    if (typeof document === 'undefined') return false;
    let textarea = null;
    try {
        textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        return Boolean(document.execCommand('copy'));
    } catch {
        return false;
    } finally {
        if (textarea && textarea.parentNode) {
            textarea.parentNode.removeChild(textarea);
        }
    }
}

export async function copyTextToClipboard(text) {
    const value = String(text ?? '');
    try {
        if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
            await navigator.clipboard.writeText(value);
            return true;
        }
    } catch {
        // Fallback sang execCommand nếu Clipboard API bị chặn
    }
    return fallbackCopyText(value);
}
